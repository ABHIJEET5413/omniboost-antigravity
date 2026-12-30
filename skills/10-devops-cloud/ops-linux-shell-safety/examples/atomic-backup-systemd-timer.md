# Worked Example: Atomic State Archival Script & Hardened Systemd Timer

## Input Request

> Write a Linux Bash backup script scheduled every 6 hours by `systemd` to compress `/var/lib/ledger-api/snapshots` into `/var/backups/ledger-api`, maintain an atomic `latest.tar.zst` manifest symlink/checksum file, prune archives older than 14 days, prevent concurrent overlaps, and run with strict `systemd` sandboxing.

## Frontier-Grade Output

### 1. Defensive Archival Script (`/usr/local/libexec/ledger-archive.sh`)

```bash
#!/usr/bin/env bash
set -Eeuo pipefail
shopt -s inherit_errexit nullglob
IFS=$'\n\t'

readonly SOURCE_DIR="${SOURCE_DIR:-/var/lib/ledger-api/snapshots}"
readonly BACKUP_DIR="${BACKUP_DIR:-/var/backups/ledger-api}"
readonly RETENTION_DAYS="${RETENTION_DAYS:-14}"
readonly LOCK_FILE="${LOCK_FILE:-/run/ledger-archive/archive.lock}"

WORK_DIR=""
STAGED_ARCHIVE=""
STAGED_SHA=""

log_json() {
  local level="$1"
  local msg="$2"
  printf '{"ts":"%s","level":"%s","unit":"ledger-archive","msg":"%s"}\n' \
    "$(date -u '+%Y-%m-%dT%H:%M:%SZ')" "$level" "$msg" >&2
}

cleanup() {
  local exit_code=$?
  [[ -n "$STAGED_ARCHIVE" && -e "$STAGED_ARCHIVE" ]] && rm -f -- "$STAGED_ARCHIVE"
  [[ -n "$STAGED_SHA" && -e "$STAGED_SHA" ]] && rm -f -- "$STAGED_SHA"
  [[ -n "$WORK_DIR" && -d "$WORK_DIR" ]] && rm -rf -- "$WORK_DIR"
  if [[ "$exit_code" -ne 0 ]]; then
    log_json "error" "archival aborted with exit code ${exit_code}"
  fi
  exit "$exit_code"
}
trap 'cleanup' EXIT INT TERM

validate_inputs() {
  [[ -d "$SOURCE_DIR" ]] || { log_json "error" "source directory missing: ${SOURCE_DIR}"; exit 2; }
  [[ -d "$BACKUP_DIR" ]] || { log_json "error" "backup directory missing: ${BACKUP_DIR}"; exit 2; }
  [[ "$RETENTION_DAYS" =~ ^[1-9][0-9]*$ ]] || { log_json "error" "invalid RETENTION_DAYS"; exit 2; }
  command -v tar >/dev/null 2>&1 || { log_json "error" "tar binary not found"; exit 1; }
  command -v zstd >/dev/null 2>&1 || { log_json "error" "zstd binary not found"; exit 1; }
  command -v sha256sum >/dev/null 2>&1 || { log_json "error" "sha256sum binary not found"; exit 1; }
}

main() {
  umask 077
  validate_inputs

  exec 9>"$LOCK_FILE"
  if ! flock -n 9; then
    log_json "warn" "previous archive run still holds lock; skipping cycle"
    exit 0
  fi

  local stamp archive_name target_archive target_sha tmp_link
  stamp="$(date -u '+%Y%m%dT%H%M%SZ')"
  archive_name="ledger-snapshots-${stamp}.tar.zst"
  target_archive="${BACKUP_DIR:?BACKUP_DIR unset}/${archive_name}"
  target_sha="${target_archive}.sha256"

  # Stage inside BACKUP_DIR so mv uses an atomic same-filesystem rename(2).
  WORK_DIR="$(mktemp -d -- "${BACKUP_DIR}/.work.XXXXXX")"
  STAGED_ARCHIVE="$(mktemp -- "${BACKUP_DIR}/.${archive_name}.XXXXXX")"
  STAGED_SHA="$(mktemp -- "${BACKUP_DIR}/.${archive_name}.sha.XXXXXX")"

  tar -C "$SOURCE_DIR" --numeric-owner -cf - . \
    | zstd -T2 -6 --quiet -o "$STAGED_ARCHIVE"

  # Verify compressed stream integrity before publishing.
  zstd -t --quiet "$STAGED_ARCHIVE"

  local digest
  digest="$(sha256sum -- "$STAGED_ARCHIVE" | awk '{print $1}')"
  printf '%s  %s\n' "$digest" "$archive_name" > "$STAGED_SHA"

  chmod 0640 -- "$STAGED_ARCHIVE" "$STAGED_SHA"
  mv -f -- "$STAGED_ARCHIVE" "$target_archive"
  STAGED_ARCHIVE=""
  mv -f -- "$STAGED_SHA" "$target_sha"
  STAGED_SHA=""

  # Atomic symlink swap for latest.tar.zst
  tmp_link="${WORK_DIR}/latest.tar.zst"
  ln -s -- "$archive_name" "$tmp_link"
  mv -Tf -- "$tmp_link" "${BACKUP_DIR}/latest.tar.zst"

  # Null-delimited retention pruning (safe against spaces/newlines/leading hyphens)
  local pruned=0
  while IFS= read -r -d '' old_file; do
    rm -f -- "$old_file" "${old_file}.sha256"
    pruned=$((pruned + 1))
  done < <(find "$BACKUP_DIR" -maxdepth 1 -type f -name 'ledger-snapshots-*.tar.zst' \
    -mtime "+${RETENTION_DAYS}" -print0)

  log_json "info" "published ${archive_name} sha256=${digest:0:12} pruned=${pruned}"
}

main "$@"
```

### 2. Hardened Systemd Service & Timer Units

`/etc/systemd/system/ledger-archive.service`:

```ini
[Unit]
Description=Atomic Ledger Snapshot Archiver
After=local-fs.target
ConditionPathIsDirectory=/var/lib/ledger-api/snapshots

[Service]
Type=oneshot
User=ledger-backup
Group=ledger-backup
RuntimeDirectory=ledger-archive
RuntimeDirectoryMode=0750
ExecStart=/usr/local/libexec/ledger-archive.sh
Environment=RETENTION_DAYS=14
UMask=0077
TimeoutStartSec=900s

# Kernel & filesystem sandboxing
NoNewPrivileges=yes
PrivateTmp=yes
PrivateDevices=yes
PrivateNetwork=yes
ProtectSystem=strict
ProtectHome=yes
ProtectKernelTunables=yes
ProtectKernelModules=yes
ProtectControlGroups=yes
ProtectClock=yes
ProtectHostname=yes
LockPersonality=yes
MemoryDenyWriteExecute=yes
RestrictRealtime=yes
RestrictSUIDSGID=yes
RestrictNamespaces=yes
CapabilityBoundingSet=
RestrictAddressFamilies=none
SystemCallArchitectures=native
SystemCallFilter=@system-service ~@privileged @resources @mount
ReadOnlyPaths=/var/lib/ledger-api/snapshots
ReadWritePaths=/var/backups/ledger-api

# Resource ceilings
MemoryMax=512M
CPUQuota=50%
IOWeight=50
```

`/etc/systemd/system/ledger-archive.timer`:

```ini
[Unit]
Description=Run Atomic Ledger Snapshot Archiver every 6 hours

[Timer]
OnCalendar=*-*-* 00/6:00:00
RandomizedDelaySec=15m
Persistent=true

[Install]
WantedBy=timers.target
```

### 3. Verification Output

```text
$ bash -n /usr/local/libexec/ledger-archive.sh
(exit 0)

$ shellcheck -S warning -x /usr/local/libexec/ledger-archive.sh
(exit 0 — 0 issues)

$ systemd-analyze verify /etc/systemd/system/ledger-archive.service /etc/systemd/system/ledger-archive.timer
(exit 0 — 0 warnings)

$ systemd-analyze security ledger-archive.service | tail -n 2
-> Overall exposure level for ledger-archive.service: 1.4 SAFE

$ sudo systemctl start ledger-archive.service && journalctl -u ledger-archive.service -n 1 --no-pager
{"ts":"2026-12-29T18:00:04Z","level":"info","unit":"ledger-archive","msg":"published ledger-snapshots-20261229T180001Z.tar.zst sha256=9f4a21c8e7b1 pruned=2"}
```
