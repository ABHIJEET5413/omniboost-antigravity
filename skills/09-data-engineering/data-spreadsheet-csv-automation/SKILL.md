---
name: data-spreadsheet-csv-automation
category: 09-data-engineering
tags: [csv, excel, parquet, rfc-4180, formula-injection]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Automates deterministic CSV, Excel XLSX, and Parquet batch pipelines with streaming bounded-memory parsers, RFC 4180 and UTF-8 BOM normalization, Excel formula-injection neutralization, explicit string/decimal dtypes, and checksum reconciliation.
  Use when converting or normalizing bulk CSV, Excel XLSX, or Parquet files in streaming chunks, stripping UTF-8 BOM and fixing CRLF/RFC 4180 quoting, neutralizing spreadsheet formula-injection cells, preserving leading-zero identifiers with explicit dtypes, or producing row-count and SHA-256 reconciliation manifests.
  Do not use when scraping remote HTML pages over HTTP (use data-web-scraping-resilience), tuning distributed Spark or Polars multi-node clusters (use data-spark-polars-scale), building SQL warehouse MERGE ETL jobs (use data-idempotent-sql-etl), authoring dbt staging/mart SQL models (use data-dbt-modeling-tests), or enforcing streaming Avro/Protobuf data contracts (use data-quality-contracts).
---

# Deterministic CSV, Excel & Parquet Batch Automation

Process multi-gigabyte tabular drops and finance workbooks reliably with constant memory overhead, lossless identifier formatting, formula-injection immunity, and cryptographic end-to-end reconciliation.

## Pre-Flight Inspection Gate

Before parsing, cleaning, or exporting any CSV, TSV, XLSX, or Parquet batch:

1. **Inspect Byte-Level Encoding & Line Endings**: Probe the first 4 KB for UTF-8 BOM (`0xEF 0xBB 0xBF`), UTF-16LE/BE markers, legacy `cp1252` characters, delimiter (`comma`, `tab`, `pipe`, `semicolon`), quote character, and `CRLF` (`\r\n`) vs `LF` (`\n`) endings.
2. **Audit Sensitive Identifier & Financial Columns**: Flag every column containing postal/ZIP codes, GL accounts, phone numbers, SKU barcodes, or tax IDs that MUST remain `string` (never inferred as integer/float), plus every monetary field that MUST parse as fixed-point `Decimal` (never IEEE-754 binary float).
3. **Measure Input Footprint & Memory Ceiling**: Check uncompressed file size and sheet row counts to confirm streaming chunk parameters (`chunk_rows`, Arrow batch size, `openpyxl` `read_only=True`/`write_only=True`) stay strictly below the worker RAM ceiling.
4. **Determine Security Consumer Boundary**: Identify whether generated CSV/XLSX outputs will be opened in Microsoft Excel, LibreOffice Calc, or Google Sheets—if yes, mandate OWASP spreadsheet formula-injection neutralization on every untrusted string cell.

## Deterministic Execution Protocol

Execute these stages sequentially (consult [references/csv-excel-parquet-batch-playbook.md](references/csv-excel-parquet-batch-playbook.md)):

1. **Stream in Bounded Chunks (Zero Full-File RAM Loads)**:
   - Read CSVs using streaming iterators (`csv.DictReader` / `pyarrow.csv.open_csv` / `polars.scan_csv`) in `10,000`–`100,000` row chunks; read large XLSX files strictly with `openpyxl.load_workbook(..., read_only=True, data_only=True)` or `fastexcel`/`calamine` streaming readers.
   - Write Parquet outputs via incremental `pyarrow.parquet.ParquetWriter` (`compression="zstd"`, deterministic row-group size) and XLSX exports via `openpyxl.Workbook(write_only=True)`.
2. **Normalize UTF-8 BOM, RFC 4180 Quoting & Line Endings**:
   - Open inputs with `encoding="utf-8-sig"` and `newline=""` so leading BOM markers never corrupt the first header column name (`"\ufeffaccount_id"` -> `"account_id"`), and RFC 4180 embedded newlines inside quoted fields remain intact.
   - Emit standardized UTF-8 (no BOM unless a legacy Excel-Windows downstream explicitly contracts for BOM) with RFC 4180 `QUOTE_MINIMAL`, escaped double quotes (`""`), and uniform line terminators (`\n` for pipelines, `\r\n` for strict RFC 4180 interchange).
3. **Enforce Explicit Dtype Schemas & Preserve Leading Zeros**:
   - Reject automatic type inference (`infer_schema_length` / `pandas.read_csv` defaults). Bind an explicit column-to-type map (`string`, `decimal(18,2)`, `date32` with explicit `strptime` format, `int64`).
   - Reject ambiguous slash dates (`03/04/2026`) unless the input contract explicitly declares `MM/DD/YYYY` vs `DD/MM/YYYY`; output canonical ISO-8601 (`YYYY-MM-DD`).
4. **Neutralize Excel Formula Injection (CSV/XLSX Output Hygiene)**:
   - On every string cell written to CSV or XLSX, strip leading ASCII control characters if disallowed, and if the cell (after ignoring leading whitespace/tabs) begins with `=`, `+`, `-`, `@`, `\t`, or `\r`—and is not an explicitly typed numeric column—prefix with a single apostrophe (`'`) or force explicit Excel text cell type (`data_type = "s"` with neutralized prefix).
5. **Atomic Write & Cryptographic Reconciliation Manifest**:
   - Write outputs to `<target>.tmp.<pid>`, flush/fsync, and atomically `os.replace` onto the final path so partial corrupt files never appear on crash.
   - Emit a companion `<target>.reconcile.json` recording `input_sha256`, `output_sha256`, `rows_read`, `rows_written`, `rows_quarantined`, and cent-exact `Decimal` control totals for all monetary columns.

## Quantitative & Structural Guardrails

- **Bounded Worker RSS Memory**: Processing a 2 GB CSV or 1M-row XLSX MUST hold peak process RSS `<= 256 MB` (`O(chunk_size)` memory, never `O(file_size)`).
- **Zero Silent Identifier Corruption**: `100%` of ZIP codes (`"02138"`), SKU codes (`"00049102"`), and 16+ digit IDs (`"4111111111111119"`) preserve exact leading zeros and full digit precision (zero scientific-notation `4.11E+15` truncation).
- **Zero Unescaped Formula Cells**: `0` untrusted string cells in generated CSV/XLSX outputs start with raw `=`, `+`, `-`, `@`, `\t`, or `\r` characters.
- **Exact Control-Total Parity**: `rows_read == rows_written + rows_quarantined` AND `abs(input_monetary_sum - output_monetary_sum - quarantined_monetary_sum) == Decimal("0.00")` before marking exit code `0`.
- **Zero Partial-File Exposure**: 100% of generated Parquet, CSV, XLSX, and manifest files publish via temp-file + atomic rename (`os.replace`).

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Calling `pandas.read_csv(path)` or `openpyxl.load_workbook(path)` without streaming/chunking on multi-hundred-MB files, triggering OOM kills in batch workers.
- **Strictly Forbidden**: Relying on automatic CSV type inference that strips leading zeros from ZIP/account codes (`"07030"` -> `7030`) or converts long numeric IDs into lossy IEEE-754 `float64`.
- **Strictly Forbidden**: Exporting unescaped user-supplied notes, vendor names, or descriptions beginning with `=CMD|...`, `=HYPERLINK(...)`, `+1+1`, or `@SUM(...)` into finance CSV/XLSX spreadsheets.
- **Strictly Forbidden**: Parsing CSV lines by naive `line.split(",")`, silently breaking every record containing quoted commas (`"Acme, Inc."`) or embedded newlines.
- **Strictly Forbidden**: Accumulating currency totals in binary `float` (`0.1 + 0.2 = 0.30000000000000004`), causing reconciliation penny drift against accounting ledgers.

## Progressive References & Worked Example

- Streaming chunk engines, RFC 4180/BOM matrix, formula neutralization & Parquet sizing: [references/csv-excel-parquet-batch-playbook.md](references/csv-excel-parquet-batch-playbook.md)
- Complete streaming settlement CSV -> Zstd Parquet + safe XLSX converter with Decimal/SHA-256 reconciliation: [examples/streaming-ledger-csv-to-parquet-xlsx.md](examples/streaming-ledger-csv-to-parquet-xlsx.md)
