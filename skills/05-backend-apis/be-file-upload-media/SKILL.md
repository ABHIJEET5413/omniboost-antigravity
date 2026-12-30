---
name: be-file-upload-media
category: 05-backend-apis
tags: [file-uploads, presigned-urls, magic-bytes, malware-scanning, media-cdn]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Architects hardened file upload and media ingestion pipelines using direct-to-object-storage
  presigned uploads, binary magic-byte MIME inspection, strict size and decompression-bomb limits,
  asynchronous antivirus scanning and EXIF stripping, and sandboxed CDN delivery. Use when
  issuing S3/R2/GCS presigned upload URLs, verifying binary file signatures instead of filename
  extensions, enforcing upload byte or pixel-bomb quotas, orchestrating ClamAV scans and EXIF
  sanitization, or serving user-uploaded assets safely from an isolated CDN domain. Do not use
  when designing JSON OpenAPI REST contracts (use be-rest-openapi-contracts), building general
  async worker queues unrelated to media ingestion (use be-background-jobs-queues), implementing
  HTTP request rate throttling (use be-rate-limiting-abuse), isolating multi-tenant database tables
  (use be-multi-tenancy-isolation), or caching JSON API responses in Redis (use be-caching-redis-patterns).
---

# Safe File Upload & Media Ingestion Pipelines

Eliminate application-server memory exhaustion, stored XSS, polyglot uploads, EXIF geolocation leaks, and malware propagation across every user-supplied binary artifact.

## Pre-Flight Inspection Gate

Audit object storage, CDN domains, and ingestion limits before implementing upload routes:

1. **Verify Object Storage & Bucket Separation**: Confirm whether AWS S3, Cloudflare R2, or GCS is configured with two distinct buckets (or strict prefixes + IAM boundaries): a private **`quarantine` / staging** bucket and a promoted **`clean` / delivery** bucket.
2. **Verify Isolated Delivery Origin**: Confirm user-uploaded assets are served from a **separate cookie-less domain** (e.g., `usercontent.example-cdn.net` rather than `app.example.com`) so no active content can inherit primary session cookies or SameSite origins.
3. **Inspect Media & Scanner Tooling**: Check for `sharp`/`libvips`, `file-type` (binary header sniffing), `clamd`/`clamscan`, or cloud AV webhook pipelines, and confirm container RAM/CPU limits for media workers.
4. **Confirm Allowed MIME Policy**: Obtain an explicit allowlist of required file types (`image/jpeg`, `image/png`, `image/webp`, `application/pdf`) and exact per-type maximum byte caps before writing presign endpoints.

## Deterministic Execution Protocol

Execute this six-stage zero-trust upload lifecycle (magic-byte signatures, presigned policy conditions, and CDN security headers live in [references/presigned-magic-bytes-cdn-guide.md](references/presigned-magic-bytes-cdn-guide.md)):

1. **Issue Short-Lived Presigned Uploads to Quarantine Storage**:
   - Never proxy multi-megabyte binary uploads through application API pods.
   - Generate server-controlled opaque object keys (`quarantine/{tenantId}/{uuidv7}`)—never interpolating user filenames into storage paths—and issue S3 Presigned `POST` policies (preferred over `PUT` because `POST` enforces `content-length-range` `[1, maxBytes]` and exact `Content-Type` server-side at object storage) expiring in `<= 300s`.
   - Record an upload intent row (`status = 'pending_upload'`, `expected_sha256`, `max_bytes`, `tenant_id`) in Postgres.
2. **Verify Magic Bytes & True Container Structure Asynchronously**:
   - Trigger an async ingestion worker from object-storage creation events (S3 EventBridge/SQS) or a verified `/uploads/:id/complete` handshake.
   - Read the initial `4,100` bytes (and container trailer where applicable) to sniff actual binary magic signatures; immediately quarantine and delete any blob whose sniffed MIME differs from the declared allowlist or mismatches the presigned intent.
3. **Defend Against Decompression Bombs & Parser Exploits**:
   - Enforce strict pixel dimension ceilings before image decoding (`limitInputPixels <= 40_000_000`, e.g., `6324 x 6324`) and reject nested ZIP/GZIP/PDF objects exceeding `100:1` compression ratio or `50 MiB` uncompressed ceiling.
4. **Scan for Malware & Re-Encode / Strip Sensitive Metadata**:
   - Stream quarantined bytes to `clamd` (`INSTREAM` protocol) with a strict `15s` scan timeout; on detection, mark `status = 'infected'`, purge the staging object, and emit a security audit event.
   - Re-encode raster images through `libvips`/`sharp` (`rotate()` auto-orient first, then strip all EXIF/GPS/XMP/IPTC/ICC metadata and re-serialize clean WebP/JPEG/PNG bytes) so steganographic trailing payloads and embedded scripts cannot survive.
5. **Promote Clean Artifacts Atomically**:
   - Copy verified, re-encoded bytes into the clean bucket under an immutable content-addressed or versioned key, delete the quarantine object, and transition DB metadata to `status = 'ready'` with verified `byte_size`, `mime_type`, `sha256`, and `width`/`height`.
6. **Serve Safely via Sandboxed CDN & Hardened Headers**:
   - Serve clean assets from the separate cookie-less CDN domain with `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'; sandbox`, and `Content-Disposition: attachment; filename="..."` for downloadable documents (`application/pdf`, Office files) or `inline` strictly for re-encoded raster images.
   - For private tenant documents, serve short-lived (`<= 300s`) signed CloudFront/R2/S3 GET URLs verified behind tenant authorization rather than public bucket ACLs.

## Quantitative & Structural Guardrails

- **Zero API-Server Buffering**: 100% of file uploads `> 256 KiB` transfer directly from client to object storage via presigned `POST` policies (`TTL <= 300s`).
- **Strict Byte & Pixel Caps**: Presigned policy enforces `content-length-range: [1, maxBytes]` (e.g., `10 MiB` images, `25 MiB` PDFs); image decoder enforces `<= 40 MP` (`limitInputPixels`) and `<= 10s` transcode timeout.
- **100% Magic-Byte Verification**: Zero files are promoted to `ready` based solely on filename extension (`.jpg`, `.pdf`) or client `Content-Type` header.
- **Zero Active Content on App Origin**: 100% of user uploads are served from a distinct cookie-less CDN hostname with `X-Content-Type-Options: nosniff` and `Content-Security-Policy: default-src 'none'; sandbox`; raw untrusted `image/svg+xml` and `text/html` are blocked unless explicitly sanitized and sandbox-forced.
- **Zero EXIF GPS Leakage**: 100% of promoted user photos have EXIF GPS coordinates, camera serial numbers, and raw EXIF blocks stripped via re-encoding.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Trusting `file.originalname` extensions or HTTP `Content-Type` headers to allow uploads (trivially bypassed by renaming `payload.html` or `shell.php` to `avatar.png`).
- **Strictly Forbidden**: Using user-supplied filenames directly as S3/filesystem paths (enables `../../` path traversal, object overwrite collisions, and header injection).
- **Strictly Forbidden**: Serving user-uploaded SVG, HTML, or PDF files inline from the primary application origin (`app.example.com`), granting attackers full same-origin XSS and session theft.
- **Strictly Forbidden**: Accepting raw presigned `PUT` URLs without `Content-Length` enforcement when public users can upload gigabytes to a single URL before quotas run.
- **Strictly Forbidden**: Decoding arbitrary user PNG/JPEG/TIFF images without `limitInputPixels`, letting a 50 KiB pixel bomb allocate 4 GiB of RAM and OOM-kill worker pods.

## Progressive References & Worked Example

- Binary magic-byte signatures, S3 Presigned POST conditions, ClamAV `INSTREAM` & CDN header matrix: [references/presigned-magic-bytes-cdn-guide.md](references/presigned-magic-bytes-cdn-guide.md)
- Complete S3 Presigned POST + magic-byte sniffer + `sharp` EXIF strip + promotion worker walkthrough: [examples/document-upload-pipeline-walkthrough.md](examples/document-upload-pipeline-walkthrough.md)
