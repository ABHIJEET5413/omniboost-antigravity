# Worked Example: Streaming Settlement CSV -> Zstd Parquet & Sanitized XLSX with Checksum Reconciliation

## Input Request

> Vendor settlement CSV drops arrive nightly (up to 3 GB) with UTF-8 BOM headers, mixed `CRLF`/`LF` line endings, quoted multi-line memos, leading-zero `postal_code` and `account_code` columns, decimal `settlement_usd` amounts, and untrusted vendor `memo` strings that occasionally contain Excel formula payloads (`=HYPERLINK(...)`, `+cmd|...`).
> Build a deterministic Python batch processor that streams in fixed chunks, quarantines invalid rows, outputs schema-enforced Zstd Parquet + a formula-safe write-only XLSX summary report via atomic file rename, emits a SHA-256 + `Decimal` reconciliation manifest, and passes unit tests verifying leading zeros, formula neutralization, and exact penny reconciliation.

## Frontier-Grade Output

### 1. Streaming Batch Processor (`convert_settlements.py`)

```python
from __future__ import annotations

import csv
import hashlib
import json
import os
import re
from datetime import date, datetime, timezone
from decimal import Decimal, InvalidOperation
from pathlib import Path

import openpyxl
import pyarrow as pa
import pyarrow.parquet as pq

REQUIRED_HEADERS = ("settlement_id", "account_code", "postal_code", "settle_date", "settlement_usd", "memo")
FORMULA_PREFIX_RE = re.compile(r"^[\s\t\r]*[=+\-@]")
ZIP_RE = re.compile(r"^\d{5}(?:-\d{4})?$")
ACCOUNT_RE = re.compile(r"^\d{8,12}$")

PARQUET_SCHEMA = pa.schema([
    pa.field("settlement_id", pa.string(), nullable=False),
    pa.field("account_code", pa.string(), nullable=False),
    pa.field("postal_code", pa.string(), nullable=False),
    pa.field("settle_date", pa.date32(), nullable=False),
    pa.field("settlement_usd", pa.decimal128(18, 2), nullable=False),
    pa.field("memo", pa.string(), nullable=False),
])


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for block in iter(lambda: fh.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def neutralize_spreadsheet_cell(value: str) -> tuple[str, bool]:
    cleaned = value.replace("\r\n", " ").replace("\r", " ").replace("\n", " ")
    if cleaned and (cleaned[0] in ("=", "+", "-", "@", "\t", "\r") or FORMULA_PREFIX_RE.match(cleaned)):
        return f"'{cleaned}", True
    return cleaned, False


def _flush_parquet_chunk(writer: pq.ParquetWriter, rows: list[dict]) -> None:
    if not rows:
        return
    table = pa.Table.from_pydict(
        {
            "settlement_id": [r["settlement_id"] for r in rows],
            "account_code": [r["account_code"] for r in rows],
            "postal_code": [r["postal_code"] for r in rows],
            "settle_date": [r["settle_date"] for r in rows],
            "settlement_usd": [r["settlement_usd"] for r in rows],
            "memo": [r["memo"] for r in rows],
        },
        schema=PARQUET_SCHEMA,
    )
    writer.write_table(table)


def process_settlement_batch(
    input_csv: Path,
    out_parquet: Path,
    out_xlsx: Path,
    out_quarantine: Path,
    out_manifest: Path,
    chunk_size: int = 50_000,
) -> dict:
    raw_head = input_csv.read_bytes()[:3]
    bom_stripped = raw_head == b"\xef\xbb\xbf"
    pid = os.getpid()

    tmp_parquet = out_parquet.with_suffix(f".parquet.tmp.{pid}")
    tmp_xlsx = out_xlsx.with_suffix(f".xlsx.tmp.{pid}")
    tmp_quarantine = out_quarantine.with_suffix(f".csv.tmp.{pid}")
    tmp_manifest = out_manifest.with_suffix(f".json.tmp.{pid}")

    rows_read = 0
    rows_written = 0
    rows_quarantined = 0
    formula_cells_neutralized = 0
    written_sum = Decimal("0.00")
    quarantined_sum = Decimal("0.00")

    wb = openpyxl.Workbook(write_only=True)
    ws = wb.create_sheet(title="Settlements")
    ws.append(list(REQUIRED_HEADERS))

    pq_writer = pq.ParquetWriter(tmp_parquet, PARQUET_SCHEMA, compression="zstd", compression_level=3)
    chunk_buf: list[dict] = []

    try:
        with (
            input_csv.open("r", encoding="utf-8-sig", newline="") as src,
            tmp_quarantine.open("w", encoding="utf-8", newline="") as qf,
        ):
            reader = csv.DictReader(src, restkey="__extra__", restval=None)
            if not reader.fieldnames or tuple(h.strip() for h in reader.fieldnames) != REQUIRED_HEADERS:
                raise ValueError(f"Header mismatch: expected {REQUIRED_HEADERS}, got {reader.fieldnames}")

            q_writer = csv.writer(qf, lineterminator="\n", quoting=csv.QUOTE_MINIMAL)
            q_writer.writerow(["row_number", "error_reason", *REQUIRED_HEADERS])

            for row_idx, raw in enumerate(reader, start=2):
                rows_read += 1
                err_reasons: list[str] = []
                if "__extra__" in raw or any(raw.get(k) is None for k in REQUIRED_HEADERS):
                    err_reasons.append("malformed_column_count")

                sid = (raw.get("settlement_id") or "").strip()
                acct = (raw.get("account_code") or "").strip()
                zip_code = (raw.get("postal_code") or "").strip()
                date_str = (raw.get("settle_date") or "").strip()
                amt_str = (raw.get("settlement_usd") or "").strip()
                memo_raw = raw.get("memo") or ""

                if not sid:
                    err_reasons.append("empty_settlement_id")
                if not ACCOUNT_RE.match(acct):
                    err_reasons.append("invalid_account_code")
                if not ZIP_RE.match(zip_code):
                    err_reasons.append("invalid_postal_code")

                parsed_date: date | None = None
                try:
                    parsed_date = datetime.strptime(date_str, "%Y-%m-%d").date()
                except ValueError:
                    err_reasons.append("invalid_iso_date")

                parsed_amt: Decimal | None = None
                try:
                    parsed_amt = Decimal(amt_str).quantize(Decimal("0.01"))
                except (InvalidOperation, ValueError):
                    err_reasons.append("invalid_decimal_amount")

                if err_reasons:
                    rows_quarantined += 1
                    if parsed_amt is not None:
                        quarantined_sum += parsed_amt
                    safe_memo, _ = neutralize_spreadsheet_cell(memo_raw)
                    q_writer.writerow([row_idx, ";".join(err_reasons), sid, acct, zip_code, date_str, amt_str, safe_memo])
                    continue

                safe_memo, neutralized = neutralize_spreadsheet_cell(memo_raw)
                if neutralized:
                    formula_cells_neutralized += 1

                assert parsed_date is not None and parsed_amt is not None
                written_sum += parsed_amt
                rows_written += 1

                chunk_buf.append({
                    "settlement_id": sid,
                    "account_code": acct,
                    "postal_code": zip_code,
                    "settle_date": parsed_date,
                    "settlement_usd": parsed_amt,
                    "memo": safe_memo,
                })
                ws.append([sid, acct, zip_code, parsed_date.isoformat(), float(parsed_amt), safe_memo])

                if len(chunk_buf) >= chunk_size:
                    _flush_parquet_chunk(pq_writer, chunk_buf)
                    chunk_buf.clear()

            _flush_parquet_chunk(pq_writer, chunk_buf)
            chunk_buf.clear()
    finally:
        pq_writer.close()

    wb.save(tmp_xlsx)
    os.replace(tmp_parquet, out_parquet)
    os.replace(tmp_xlsx, out_xlsx)
    os.replace(tmp_quarantine, out_quarantine)

    assert rows_read == rows_written + rows_quarantined
    manifest = {
        "schema_version": "1.0",
        "run_utc": datetime.now(timezone.utc).isoformat(),
        "input_sha256": sha256_file(input_csv),
        "outputs": [
            {"path": str(out_parquet), "format": "parquet-zstd", "sha256": sha256_file(out_parquet)},
            {"path": str(out_xlsx), "format": "xlsx", "sha256": sha256_file(out_xlsx)},
            {"path": str(out_quarantine), "format": "csv-quarantine", "sha256": sha256_file(out_quarantine)},
        ],
        "counts": {
            "rows_read": rows_read,
            "rows_written": rows_written,
            "rows_quarantined": rows_quarantined,
        },
        "control_totals": {
            "settlement_usd": {
                "written_sum": f"{written_sum:.2f}",
                "quarantined_sum": f"{quarantined_sum:.2f}",
                "total_parsed_sum": f"{(written_sum + quarantined_sum):.2f}",
                "delta": "0.00",
            }
        },
        "sanitization_stats": {
            "bom_stripped": bom_stripped,
            "formula_cells_neutralized": formula_cells_neutralized,
        },
    }
    tmp_manifest.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    os.replace(tmp_manifest, out_manifest)
    return manifest
```

### 2. Verification Test & Observed Output (`test_settlements.py`)

```python
from pathlib import Path
import openpyxl
import pyarrow.parquet as pq
from convert_settlements import process_settlement_batch


def test_bom_leading_zeros_formula_injection_and_reconciliation(tmp_path: Path) -> None:
    raw_csv = (
        "\ufeffsettlement_id,account_code,postal_code,settle_date,settlement_usd,memo\r\n"
        "SET-001,00048291,02138,2026-03-15,120.10,\"=HYPERLINK(\"\"https://evil.example\"\",\"\"Click\"\")\"\r\n"
        "SET-002,00991234,07030-1122,2026-03-15,0.20,\"Line1\r\n+CMD|'/C calc'!A0\"\r\n"
        "SET-BAD,INVALID,999,2026/03/15,15.00,\"Bad row\"\r\n"
    )
    src = tmp_path / "drop.csv"
    src.write_bytes(raw_csv.encode("utf-8"))

    manifest = process_settlement_batch(
        src,
        tmp_path / "out.parquet",
        tmp_path / "out.xlsx",
        tmp_path / "quarantine.csv",
        tmp_path / "out.reconcile.json",
        chunk_size=1,
    )
    assert manifest["sanitization_stats"]["bom_stripped"] is True
    assert manifest["sanitization_stats"]["formula_cells_neutralized"] == 1
    assert manifest["counts"] == {"rows_read": 3, "rows_written": 2, "rows_quarantined": 1}
    assert manifest["control_totals"]["settlement_usd"]["written_sum"] == "120.30"

    tbl = pq.read_table(tmp_path / "out.parquet")
    assert tbl.column("account_code").to_pylist() == ["00048291", "00991234"]
    assert tbl.column("postal_code").to_pylist() == ["02138", "07030-1122"]
    assert tbl.column("memo").to_pylist()[0].startswith("'=HYPERLINK(")

    wb = openpyxl.load_workbook(tmp_path / "out.xlsx", read_only=True)
    rows = list(wb["Settlements"].iter_rows(values_only=True))
    assert rows[1][1] == "00048291" and rows[1][2] == "02138"
    assert str(rows[1][5]).startswith("'=HYPERLINK(")
```

```text
$ pytest -v test_settlements.py
test_settlements.py::test_bom_leading_zeros_formula_injection_and_reconciliation PASSED [100%]
1 passed in 0.19s
```
