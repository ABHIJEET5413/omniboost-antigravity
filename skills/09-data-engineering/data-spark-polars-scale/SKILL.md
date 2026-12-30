---
name: data-spark-polars-scale
category: 09-data-engineering
tags: [pyspark, polars, parquet, catalyst-optimizer, skew-tuning]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Optimizes large-scale columnar dataframe pipelines in PySpark and Polars through lazy
  query planning, Parquet predicate pushdown, skew-safe joins, vectorized expressions, and
  executor spill tuning.
  Use when authoring PySpark or Polars LazyFrame pipelines, inspecting Catalyst or Polars
  optimized physical plans, sizing Parquet row groups and hive partitions, resolving join
  skew via broadcast hints or key salting, eliminating Python row-wise UDF bottlenecks, or
  tuning shuffle partitions and executor memory spill.
  Do not use when structuring SQL warehouse models in dbt (use data-dbt-modeling-tests),
  scheduling Airflow or Dagster DAG runs (use data-airflow-dagster-pipelines), writing
  relational database MERGE ETL scripts (use data-idempotent-sql-etl), building continuous
  Kafka or Flink event streams (use data-streaming-kafka-events), enforcing Soda or Great
  Expectations contracts (use data-quality-contracts), or automating small local CSV/Excel
  workbooks (use data-spreadsheet-csv-automation).
---

# Large-Scale Dataframe Engineering with PySpark & Polars

Push computation down to columnar storage and native Rust/JVM execution engines—keeping Python strictly as a query-plan builder so multi-gigabyte and terabyte workloads run without OOM crashes, straggler skew tasks, or serialization tax.

## Pre-Flight Inspection Gate

Before authoring or tuning any PySpark job or Polars pipeline:

1. **Profile Data Footprint & Skew Distribution**: Measure compressed vs. uncompressed Parquet size, partition count, average file size (targeting 128 MB–512 MB per file), and top-10 heaviest join key cardinalities to detect hot-key skew before writing joins.
2. **Verify Runtime Topology & Memory Ceiling**: Confirm whether execution belongs on single-node **Polars** (`< 250 GB` compressed / fits NVMe + streaming engine on 1 high-RAM host) vs. distributed **PySpark** (`> 250 GB` or multi-node cluster), and record executor cores, heap (`spark.executor.memory`), and off-heap overhead (`spark.executor.memoryOverhead`).
3. **Check Storage Layout & Schema Evolution Mode**: Inspect Parquet partition columns (`dt=`, `region=`), sort/Z-order columns, compression codec (`zstd` / `snappy`), and whether source files carry mismatched numeric/timestamp types requiring explicit `StructType` / `pl.Schema` enforcement.

## Deterministic Execution Protocol

Execute these five performance disciplines on every dataframe workload (consult [references/spark-polars-execution-tuning.md](references/spark-polars-execution-tuning.md) for Catalyst/Polars plan checks, AQE flags, and Parquet sizing tables):

1. **Stay Lazy Until Final Sink & Verify Physical Plan Pushdown**:
   - **Polars**: Start with `pl.scan_parquet(...)` (never eager `pl.read_parquet`), compose all `.filter()`, `.select()`, `.with_columns()`, and `.group_by()` expressions lazily, inspect `lf.explain(optimized=True)` to confirm `SELECTION` (projection pushdown) and `FILTER` (predicate pushdown) appear inside the Parquet scan node, and finalize with `.sink_parquet(...)` or `.collect(engine="streaming")` for larger-than-RAM outputs.
   - **PySpark**: Inspect `df.explain("formatted")` before running full datasets; confirm `PushedFilters` and `PartitionFilters` are non-empty on `FileScan parquet` and zero unnecessary `Exchange` (shuffle) stages appear.
2. **Eliminate Python Row-Wise UDFs Completely**:
   - Replace Python `@udf` (PySpark) and `.map_elements()` (Polars) with built-in expressions (`pyspark.sql.functions`, `pl.col(...).str/dt/list/struct`).
   - Where custom numerical/ML logic is genuinely unavailable natively, use **Arrow-backed `@pandas_udf` (PySpark)** or **Polars Rust plugins / NumPy ufunc batches** (`map_batches`) to avoid row-by-row JVM-to-CPython pickling.
3. **Select Broadcast Joins vs. Skew-Salted Shuffle Joins Deliberately**:
   - Broadcast small dimension tables (`< 100 MB` in memory; `spark.sql.autoBroadcastJoinThreshold` tuned explicitly) via `F.broadcast(dim_df)` to avoid shuffling the large fact table.
   - Enable Spark Adaptive Query Execution (`spark.sql.adaptive.enabled=true`, `spark.sql.adaptive.skewJoin.enabled=true`, `spark.sql.adaptive.coalescePartitions.enabled=true`). When a hot key (e.g., `NULL`, `"UNKNOWN"`, or a mega-tenant) still stalls a single task (`> 10x` median task duration), apply deterministic **key salting** (`0..N-1` salt bucket on the skewed side, `explode(array(0..N-1))` on the build side) or isolate hot keys into a separate broadcast branch.
4. **Control Output File Sizes & Parquet Row Groups**:
   - Prevent the small-files problem (`10,000+` tiny 200 KB files): coalesce or `repartition(num_files, "partition_col")` before writing, targeting `128 MB–256 MB` compressed Parquet files (`zstd` level 3) and `128k–1M` rows per row group (`row_group_size`).
   - Never apply non-sargable transformations (`F.year(col("ts")) == 2025` or string casting) on partition columns—filter using direct range bounds (`ts >= "2025-01-01"`) so Parquet min/max row-group statistics prune skipped blocks.
5. **Tune Shuffle Partitions, Caching & Memory Spill**:
   - Size `spark.sql.shuffle.partitions` so each shuffle partition holds `128 MB–200 MB` of uncompressed input (never leave the default `200` on 10 TB jobs or 50 MB jobs without AQE coalescing).
   - Call `.persist(StorageLevel.MEMORY_AND_DISK)` **only** on DataFrames reused `>= 2` actions, and explicitly `.unpersist()` immediately after downstream actions finish; monitor `Spill (Memory)` vs. `Spill (Disk)` in Spark UI to keep disk spill `< 5%` of total shuffle bytes.

## Quantitative & Structural Guardrails

- **Zero Row-Wise Python UDFs in Hot Paths**: `0` PySpark `@udf` or Polars `.map_elements()` calls on datasets `> 100,000` rows; 100% native expressions or Arrow-vectorized `pandas_udf` / `map_batches`.
- **Verified Pushdown in Plan**: Every production Parquet scan proves both column pruning (`ReadSchema` / `PROJECT`) and filter pushdown (`PushedFilters` / `SELECTION`) in `.explain()` output.
- **Zero Driver OOM Actions**: `0` calls to `.collect()`, `.toPandas()`, or `.toLocalIterator()` on unaggregated Spark DataFrames (`> 10,000` rows); always aggregate or `.limit()` before driver materialization.
- **Target Parquet File Hygiene**: Output partitions target `128 MB–512 MB` per Parquet file with `zstd` or `snappy` compression and `maxRecordsPerFile` bounded to avoid skewed single-file writes.
- **Skew Ratio Ceiling**: Max task duration / median task duration on shuffle stages MUST stay `<= 3.0x` (otherwise trigger AQE skew join, hot-key split, or salt factor tuning).

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Calling `df.collect()` or `df.toPandas()` on raw multi-million-row Spark DataFrames, detonating driver JVM heap with `OutOfMemoryError`.
- **Strictly Forbidden**: Writing Python row-wise `@udf` or Polars `.map_elements()` loops for string parsing, arithmetic, or conditional logic natively supported by Catalyst or Polars expressions.
- **Strictly Forbidden**: Calling `.repartition(1)` on large Spark outputs (`> 500 MB`), collapsing distributed parallelism onto a single executor and triggering disk spill or OOM.
- **Strictly Forbidden**: Using eager `pl.read_parquet()` on 50 GB directories instead of `pl.scan_parquet()` + `.sink_parquet()` / streaming execution, bypassing projection and predicate pushdown.
- **Strictly Forbidden**: Joining on uncleaned `NULL` or mega-tenant keys without filtering/salting, causing 199/200 Spark tasks to finish in 10 seconds while task #200 hangs for 2 hours.

## Progressive References & Worked Example

- Spark AQE config, Polars streaming engine, skew salting math & Parquet sizing: [references/spark-polars-execution-tuning.md](references/spark-polars-execution-tuning.md)
- Complete worked example (skew-salted PySpark join + Polars lazy streaming pipeline with verified explain plans): [examples/skew-salted-spark-and-polars-lazy-pipeline.md](examples/skew-salted-spark-and-polars-lazy-pipeline.md)
