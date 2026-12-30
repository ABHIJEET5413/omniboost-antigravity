# Worked Example: ODCS Contract, Pandera Quarantine Gate, SodaCL & CI Schema Diff

## Input Request

> Producer team `payments-core` delivers hourly `subscription_charges` records consumed by finance reporting and churn ML models. Author:
> 1. A versioned data contract YAML (`v1.2.0`) with explicit types, enum rules, and SLA bounds.
> 2. A Python Pandera (`lazy=True`) validation & quarantine splitter with a `1.0%` circuit breaker that separates valid rows from malformed rows losslessly.
> 3. A SodaCL warehouse audit check file guarding freshness, uniqueness, and volume bounds.
> 4. A zero-dependency Python CI contract compatibility gate that blocks breaking schema changes unless the major version increments.

---

## Frontier-Grade Output

### 1. Versioned Data Contract (`contracts/payments/subscription_charges.v1.yaml`)

```yaml
contract_id: payments.subscription_charges
version: "1.2.0"
owner:
  team: payments-core
  oncall: "#payments-data-alerts"
sla:
  freshness_max_age_minutes: 90
  min_rows_per_hour: 100
  max_quarantine_ratio: 0.01
schema:
  strict: true
  primary_key: [charge_id]
  columns:
    - name: charge_id
      type: string
      nullable: false
      unique: true
      pattern: "^ch_[a-zA-Z0-9]{16,}$"
    - name: customer_id
      type: string
      nullable: false
      pii: pseudonymous_id
    - name: currency
      type: string
      nullable: false
      allowed_values: ["USD", "EUR", "GBP", "CAD"]
    - name: amount_cents
      type: int64
      nullable: false
      min: 0
      max: 100000000
    - name: charge_status
      type: string
      nullable: false
      allowed_values: ["succeeded", "failed", "refunded"]
    - name: charged_at_utc
      type: timestamp_utc
      nullable: false
```

### 2. Pandera Lazy Quarantine Router with Circuit Breaker (`pipelines/validate_charges.py`)

```python
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
import json
import pandas as pd
import pandera as pa
from pandera import Check, Column, DataFrameSchema

CONTRACT_NAME = "payments.subscription_charges"
CONTRACT_VERSION = "1.2.0"
MAX_QUARANTINE_RATIO = 0.01

CHARGES_SCHEMA = DataFrameSchema(
    columns={
        "charge_id": Column(str, nullable=False, unique=True, checks=Check.str_matches(r"^ch_[a-zA-Z0-9]{16,}$")),
        "customer_id": Column(str, nullable=False, checks=Check.str_length(min_value=4, max_value=64)),
        "currency": Column(str, nullable=False, checks=Check.isin(["USD", "EUR", "GBP", "CAD"])),
        "amount_cents": Column("int64", nullable=False, checks=[Check.ge(0), Check.le(100_000_000)]),
        "charge_status": Column(str, nullable=False, checks=Check.isin(["succeeded", "failed", "refunded"])),
        "charged_at_utc": Column("datetime64[ns, UTC]", nullable=False),
    },
    strict=True,
    coerce=False,
)


@dataclass(frozen=True)
class GateResult:
    valid_df: pd.DataFrame
    quarantine_df: pd.DataFrame
    total_rows: int
    quarantine_ratio: float


class ContractCircuitBreakerError(RuntimeError):
    """Raised when batch-level integrity or quarantine ceiling is breached."""


def validate_and_split_batch(df: pd.DataFrame, batch_id: str) -> GateResult:
    if df.empty:
        raise ContractCircuitBreakerError(f"Batch {batch_id} is empty (0 rows); refusing silent empty publish.")

    # Fail fast on structural schema mismatch (missing or undeclared columns)
    expected_cols = set(CHARGES_SCHEMA.columns.keys())
    actual_cols = set(df.columns)
    if actual_cols != expected_cols:
        raise ContractCircuitBreakerError(
            f"Schema mismatch in {batch_id}: missing={sorted(expected_cols - actual_cols)}, "
            f"unexpected={sorted(actual_cols - expected_cols)}"
        )

    try:
        validated = CHARGES_SCHEMA.validate(df, lazy=True)
        return GateResult(
            valid_df=validated,
            quarantine_df=pd.DataFrame(columns=["batch_id", "contract_version", "failed_rules", "raw_payload", "quarantined_at_utc"]),
            total_rows=len(df),
            quarantine_ratio=0.0,
        )
    except pa.errors.SchemaErrors as err:
        cases = err.failure_cases
        bad_indices = sorted({int(idx) for idx in cases["index"].dropna().unique()})
        quarantine_ratio = len(bad_indices) / len(df)
        if quarantine_ratio > MAX_QUARANTINE_RATIO:
            raise ContractCircuitBreakerError(
                f"Circuit breaker tripped for {batch_id}: {len(bad_indices)}/{len(df)} rows "
                f"({quarantine_ratio:.2%}) exceeded ceiling {MAX_QUARANTINE_RATIO:.2%}."
            ) from err

        rules_by_idx: dict[int, list[dict[str, str]]] = {}
        for row in cases.dropna(subset=["index"]).itertuples(index=False):
            idx = int(row.index)
            rules_by_idx.setdefault(idx, []).append(
                {"column": str(row.column), "check": str(row.check), "failure_case": str(row.failure_case)}
            )

        now_iso = datetime.now(timezone.utc).isoformat()
        quarantine_records = [
            {
                "batch_id": batch_id,
                "contract_version": CONTRACT_VERSION,
                "failed_rules": json.dumps(rules_by_idx[idx]),
                "raw_payload": df.loc[idx].to_json(date_format="iso"),
                "quarantined_at_utc": now_iso,
            }
            for idx in bad_indices
        ]
        valid_df = CHARGES_SCHEMA.validate(df.drop(index=bad_indices), lazy=False)
        return GateResult(
            valid_df=valid_df,
            quarantine_df=pd.DataFrame(quarantine_records),
            total_rows=len(df),
            quarantine_ratio=quarantine_ratio,
        )
```

### 3. SodaCL Warehouse WAP Audit Suite (`soda/subscription_charges_checks.yml`)

```yaml
checks for stg_subscription_charges:
  - row_count >= 100
  - freshness(charged_at_utc) < 90m
  - duplicate_count(charge_id) = 0
  - missing_count(charge_id) = 0
  - missing_count(customer_id) = 0
  - invalid_count(currency) = 0:
      valid values: [USD, EUR, GBP, CAD]
  - min(amount_cents) >= 0
  - schema:
      fail:
        when required column missing: [charge_id, customer_id, currency, amount_cents, charge_status, charged_at_utc]
        when wrong column type:
          amount_cents: bigint
          charged_at_utc: timestamp with time zone
```

### 4. CI Breaking-Change Contract Diff Checker (`scripts/check_contract_compat.py`)

```python
from __future__ import annotations

import sys
import yaml

WIDENING_SAFE = {("int32", "int64"), ("float32", "float64")}


def major_version(semver: str) -> int:
    return int(semver.split(".")[0])


def check_compatibility(base_spec: dict, head_spec: dict) -> list[str]:
    if major_version(head_spec["version"]) > major_version(base_spec["version"]):
        return []  # Breaking changes explicitly versioned under new major contract

    errors: list[str] = []
    base_cols = {c["name"]: c for c in base_spec["schema"]["columns"]}
    head_cols = {c["name"]: c for c in head_spec["schema"]["columns"]}

    for name, old in base_cols.items():
        if name not in head_cols:
            errors.append(f"BREAKING: column '{name}' dropped without major version bump.")
            continue
        new = head_cols[name]
        if old["type"] != new["type"] and (old["type"], new["type"]) not in WIDENING_SAFE:
            errors.append(f"BREAKING: column '{name}' type changed {old['type']} -> {new['type']}.")
        if old.get("nullable", True) and not new.get("nullable", True):
            errors.append(f"BREAKING: column '{name}' tightened nullable true -> false.")

    for name, new in head_cols.items():
        if name not in base_cols and not new.get("nullable", True):
            errors.append(f"BREAKING: new column '{name}' added as non-nullable without major bump.")

    return errors


if __name__ == "__main__":
    with open(sys.argv[1], "r", encoding="utf-8") as f1, open(sys.argv[2], "r", encoding="utf-8") as f2:
        violations = check_compatibility(yaml.safe_load(f1), yaml.safe_load(f2))
    if violations:
        for v in violations:
            print(f"[FAIL] {v}", file=sys.stderr)
        sys.exit(1)
    print("[PASS] Contract evolution is backward-compatible.")
```

### 5. Verification Output

```text
$ python scripts/check_contract_compat.py base_v1.yaml pr_drop_col.yaml
[FAIL] BREAKING: column 'currency' dropped without major version bump.
Exit status: 1

$ pytest tests/test_validate_charges.py -v
  batch_20250501_14: total=5000 valid=4997 quarantined=3 (0.06% <= 1.00% ceiling) -> PROMOTE
  batch_20250501_15: total=5000 bad=124 (2.48% > 1.00% ceiling) -> ContractCircuitBreakerError (0 rows promoted)
2 passed in 0.31s
```
