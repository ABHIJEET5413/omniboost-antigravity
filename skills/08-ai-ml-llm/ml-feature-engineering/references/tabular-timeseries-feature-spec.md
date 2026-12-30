# Tabular & Time-Series Feature Engineering Reference

## 1. Point-in-Time Causality & Future-Peek Verification

Silent temporal leakage makes offline validation look stellar while production collapses immediately. Apply the **Future-Mutation Perturbation Test** on every feature module:

1. Generate feature matrix $F_A$ on historical dataset $D$.
2. Corrupt all raw rows strictly after cutoff timestamp $T_0$ (set values to `999999` or random noise) to form $D'$.
3. Recompute feature matrix $F_B$ on $D'$.
4. Assert $\max |F_A[t \le T_0] - F_B[t \le T_0]| == 0.0$. Any non-zero diff proves future leakage (`bfill`, centered window, unshifted rolling, or global scaler).

| Operation | Unsafe (Leaks Future) | Safe Point-in-Time Implementation |
| --- | --- | --- |
| Rolling 7d mean | `g["amt"].rolling(7).mean()` | `g["amt"].shift(1).rolling(7, min_periods=1).mean()` |
| Time-window sum | `rolling("7D", closed="both")` | `rolling("7D", closed="left")` on `ingested_ts` |
| Static attribute join | `left join users on user_id` (latest SCD) | `merge_asof(..., on="ts", by="user_id", direction="backward", allow_exact_matches=False)` |
| Missing value fill | `series.bfill()` or `series.interpolate()` | `series.ffill(limit=max_staleness)` + `is_missing` flag |
| Outlier clipping | Global `df["x"].quantile(0.99)` | Fit `[q005, q995]` on `train` split only; clip `val`/`test`/`online` |

## 2. Out-of-Fold Regularized Target Encoding

For high-cardinality categorical column $C$ with cardinality $> 20$ (e.g., `merchant_id`, `device_model`):

$$\text{TE}(c) = \frac{n_c \cdot \bar{y}_c + m \cdot \bar{y}_{\text{global}}}{n_c + m}$$

- **$n_c$**: Count of training rows in fold complement belonging to category $c$.
- **$\bar{y}_c$**: Target mean in category $c$ (strictly excluding validation fold rows).
- **$m$**: Prior smoothing strength (typical `m = 10` for dense categories, `m = 30–50` for rare/noisy fraud categories).
- **Time-Series Variant (Expanding Window Encoding)**: For temporal data, NEVER use random K-fold target encoding (future labels leak backward into earlier timestamps). Compute cumulative strictly-past sums `(cumsum_y - y_t) / (cumcount - 1)` smoothed with prior `m` using `shift(1)`.

## 3. Feature Transformation Decision Matrix

| Raw Data Type | Distribution / Trait | Recommended Transform | Tree Model Needed? | Linear / NN Needed? |
| --- | --- | --- | --- | --- |
| Periodic Time (`hour`, `dow`, `month`) | Circular wrap-around | Paired `sin(2πx/P)` + `cos(2πx/P)` | Helpful for smooth trends | Mandatory |
| Heavy-Tailed Positive (`spend`, `latency`) | Skewness `> 2.0` | `np.log1p(np.clip(x, 0, p995))` | Optional | Mandatory |
| Informative Nulls (`> 1%` missing) | MAR / MNAR | Binary `<col>__is_missing` + train median fill | Indicator recommended | Mandatory |
| High-Cardinality ID (`> 25` levels) | Long tail | OOF smoothed TE + frequency count (`log1p(freq)`) | High lift | Mandatory |
| Ratio (`refunds / orders`) | Zero denominators | `refunds / np.maximum(orders, 1.0)` + `has_orders` flag | High lift | Mandatory |
| Low-Cardinality Nominal (`<= 15` levels) | Unordered | One-hot (`handle_unknown="ignore"`, rare bucket `< 1%`) | Native categorical / OHE | Mandatory |

## 4. Training-Serving Skew Prevention Protocol

Training-serving skew arises from four recurring failure modes:

1. **Timezone & Calendar Mismatch**: Training SQL runs in UTC while online inference uses server local time, shifting `hour_sin`/`is_weekend`. Always normalize timestamps to UTC epoch seconds before extracting calendar features.
2. **Null / Sentinel Drift**: Offline Parquet encodes nulls as `NaN`, while online JSON payloads omit keys or pass `""` or `-1`. Canonicalize missing sentinels in a single shared schema validator before feature transforms.
3. **Window Boundary Discrepancy**: Batch Spark computes calendar-day tumbling windows while online Redis computes sliding 24-hour windows. Align both to identical sliding millisecond boundaries or document exact approximation error bounds (`<= 1%`).
4. **Floating-Point & Dtype Drift**: Persist a `feature_spec.json` hash checked at service startup:
   - Exact ordered list of output feature names (`column_order`).
   - Exact dtypes (`float32`, `int8`).
   - Frozen scaler/imputer/TE lookup dictionary + SHA-256 checksum.
   - Automated CI parity suite asserting `np.allclose(offline_row, online_row, atol=1e-6, equal_nan=False)`.
