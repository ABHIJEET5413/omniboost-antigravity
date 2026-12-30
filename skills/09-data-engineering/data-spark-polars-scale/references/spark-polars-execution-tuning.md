# PySpark & Polars Execution Tuning Reference

## 1. Engine Selection Decision Matrix (Polars vs. PySpark)

| Workload Profile | Recommended Engine | Why | Critical Execution Mode |
| --- | --- | --- | --- |
| **1 GB – 200 GB** Parquet on S3/NVMe (ETL, feature prep, wide joins) | **Polars (`LazyFrame`)** | Zero JVM startup, SIMD Arrow columnar kernels, multi-core Rust threadpool, 5–15x lower cloud cost on 1 large VM | `pl.scan_parquet(...)` + `.sink_parquet(...)` or `.collect(engine="streaming")` |
| **200 GB – 50 TB+** distributed lakehouse (Delta/Iceberg, multi-TB shuffles) | **PySpark 3.5+ (AQE)** | Horizontal memory pooling across executors, native Iceberg/Delta catalog transactions, distributed shuffle service | `spark.sql.adaptive.enabled=true` + Arrow-enabled `pandas_udf` |
| **Sub-100 MB** ad-hoc lookup or config transform | **Polars (eager/lazy)** | Sub-50ms startup vs. 15–40s Spark cluster spin-up | Explicit `schema=` to lock column types |

---

## 2. PySpark Production Configuration Baseline (Spark 3.4 / 3.5+)

| Spark Property | Recommended Value | Engineering Purpose |
| --- | --- | --- |
| `spark.sql.adaptive.enabled` | `true` | Dynamically re-optimizes join strategies and partition counts from runtime stage statistics. |
| `spark.sql.adaptive.coalescePartitions.enabled` | `true` | Merges tiny post-shuffle partitions down to `advisoryPartitionSizeInBytes`. |
| `spark.sql.adaptive.advisoryPartitionSizeInBytes` | `134217728` (128 MiB) | Keeps post-shuffle tasks in the optimal 128–200 MiB CPU/memory sweet spot. |
| `spark.sql.adaptive.skewJoin.enabled` | `true` | Splits skewed sort-merge join partitions automatically when exceeding skew thresholds. |
| `spark.sql.adaptive.skewJoin.skewedPartitionFactor` | `5` | Flags a partition as skewed if size > `5x` median partition size. |
| `spark.sql.adaptive.skewJoin.skewedPartitionThresholdInBytes` | `268435456` (256 MiB) | Minimum partition byte threshold before AQE splits a skewed task. |
| `spark.sql.autoBroadcastJoinThreshold` | `52428800` (50 MiB) | Prevents accidental OOM from oversized auto-broadcasts while accelerating small dims. |
| `spark.sql.execution.arrow.pyspark.enabled` | `true` | Enables zero-copy Arrow columnar batches for `pandas_udf` execution. |
| `spark.sql.parquet.compression.codec` | `zstd` | 25–40% better compression ratio than `snappy` with fast decompression on modern CPUs. |
| `spark.sql.files.maxRecordsPerFile` | `2000000` (tune by row width) | Caps individual output Parquet file size when a single partition holds skewed volume. |
| `spark.serializer` | `org.apache.spark.serializer.KryoSerializer` | Cuts shuffle & cache serialization overhead vs. default Java serializer. |
| `spark.memory.fraction` | `0.6` (default; raise to `0.7` only if user code allocates minimally) | Balances execution/storage unified pool against Python/JVM heap overhead. |

---

## 3. Reading Physical Plans (`explain`) — Red Flags vs. Healthy Signals

### PySpark `df.explain("formatted")`
- **Healthy**:
  - `PartitionFilters: [isnotnull(dt#12), (dt#12 >= 2025-04-01)]`
  - `PushedFilters: [IsNotNull(merchant_id), GreaterThan(amount_cents, 0)]`
  - `BroadcastHashJoin` for small dimension tables (`< 50 MB`)
  - `AQEShuffleRead coalesced` eliminating hundreds of empty shuffle tasks
- **Red Flags (Must Fix Before Merge)**:
  - `BatchEvalPython` -> indicates a slow row-wise Python `@udf` instead of `ArrowEvalPython` (`pandas_udf`) or native Catalyst expressions.
  - `BroadcastNestedLoopJoin` or `CartesianProduct` -> missing equi-join key or non-equality range join causing `O(N * M)` blowup.
  - `PartitionFilters: []` on a hive-partitioned table -> predicate wrapped in a non-pushable expression (e.g., `date_format(dt, ...)`).

### Polars `lf.explain(optimized=True)`
- **Healthy**:
  - `Parquet SCAN ... PROJECT 4/38 COLUMNS` (column pruning active)
  - `SELECTION: [(col("event_date")) >= (2025-04-01)]` pushed directly into scan node
  - `STREAMING` wrapper around sinks when executing out-of-core pipelines
- **Red Flags**:
  - `PYTHON_UDF` inside plan -> replace `.map_elements()` with `pl.when().then().otherwise()`, `.str.extract()`, `.dt.truncate()`, or `.list.eval()`.
  - Full `PROJECT 38/38 COLUMNS` before an immediate `.select()` -> check if an eager `.collect()` broke the lazy optimizer boundary.

---

## 4. Skew Salting Formula & Partition Sizing Math

### Calculating Shuffle Partitions
```text
target_shuffle_partitions = ceil(total_shuffle_input_bytes / 150 MiB)
# Example: 60 GiB shuffle input -> ceil(61440 / 150) = 410 partitions (round to 400 or 448; multiple of total executor cores)
```

### Deterministic Salt Factor (`K`) for Hot-Key Joins
When AQE cannot resolve a skewed join (e.g., `groupBy` aggregation skew or multi-way join where `merchant_id = 'enterprise_001'` holds 35% of rows):
1. Choose salt factor `K = ceil(hot_key_bytes / 150 MiB)` (typically `8`, `16`, or `32`).
2. **Left (fact, skewed)**: append `salt = (F.abs(F.xxhash64(F.col("event_id"))) % K).cast("int")` (deterministic hash beats `F.rand()` for replayability).
3. **Right (dimension, non-skewed)**: expand via `F.explode(F.array([F.lit(i) for i in range(K)])).alias("salt")`.
4. Join on `["merchant_id", "salt"]`, then drop `"salt"`.
5. For **skewed `groupBy`**, perform 2-phase partial aggregation: first `groupBy("merchant_id", "salt").agg(F.sum("amount").alias("partial_sum"))`, then `groupBy("merchant_id").agg(F.sum("partial_sum").alias("total_amount"))`.

---

## 5. Parquet Physical Layout Targets

| Metric | Production Target | Consequence of Violation |
| --- | --- | --- |
| **File Size (compressed)** | `128 MB – 512 MB` | `< 16 MB` triggers S3 LIST/GET metadata throttling; `> 2 GB` reduces read parallelism. |
| **Row Group Size** | `64 MB – 128 MB` (`~500k–1M` rows) | Tiny row groups destroy dictionary encoding; massive row groups kill min/max predicate skipping. |
| **Partition Cardinality** | `<= 10,000` active partitions per table | Partitioning by `user_id` or `timestamp_sec` explodes metastore memory and creates millions of 1 KB files. |
| **Sort Order Within File** | Sort by high-filter cardinality column (`tenant_id`, `event_ts`) | Tightens per-row-group `[min, max]` statistics so Parquet readers skip 80–95% of row groups. |
