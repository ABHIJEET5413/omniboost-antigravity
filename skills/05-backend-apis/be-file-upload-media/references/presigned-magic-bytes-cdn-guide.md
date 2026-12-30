# Presigned Uploads, Magic-Byte Signatures & Sandboxed CDN Reference

## 1. Binary Magic-Byte Signature Reference Table

Always inspect leading bytes from the binary stream (never filename extensions):

| Safe MIME Type | Magic Hex Signature (Offset 0 unless noted) | Extra Structural Validation Required |
| --- | --- | --- |
| `image/jpeg` | `FF D8 FF` (followed by `E0`, `E1`, `DB`, `EE`) | Re-encode via `libvips`/`sharp` to drop trailing polyglot bytes & EXIF |
| `image/png` | `89 50 4E 47 0D 0A 1A 0A` | Verify `IHDR` dimensions `<= 40 MP` before full decode |
| `image/webp` | `52 49 46 46` (bytes 0–3 `RIFF`) + `57 45 42 50` (bytes 8–11 `WEBP`) | Check `VP8`/`VP8L`/`VP8X` frame bounds; strip XMP/EXIF |
| `image/avif` | Offset 4: `66 74 79 70 61 76 69 66` (`ftypavif`) | Enforce decoder timeout (`<= 10s`) due to high decode CPU |
| `application/pdf` | `25 50 44 46 2D` (`%PDF-`) | Reject embedded `/JavaScript`, `/Launch`, `/OpenAction` if untrusted; serve `attachment` |
| `application/zip` (`.docx`/`.xlsx`) | `50 4B 03 04` (`PK..`) | Verify Zip bomb ratio (`uncompressed / compressed <= 100`) and max entry count `<= 500` |

### Dangerous Formats Requiring Quarantine or Strict Rejection

- `image/svg+xml`: Full XML document capable of `<script>`, `<foreignObject>`, and XXE/SSRF references. Reject for avatars/photos, or rasterize server-side to PNG/WebP inside a sandboxed container.
- `text/html`, `application/xhtml+xml`, `application/javascript`, `application/x-executable` (`7F 45 4C 46` ELF, `4D 5A` PE/MZ): Always deny outright unless building an explicit artifact registry with isolated download-only domains.

## 2. S3 Presigned `POST` vs Presigned `PUT` Comparison

| Capability | Presigned `POST` Policy (`createPresignedPost`) | Presigned `PUT` (`getSignedUrl`) |
| --- | --- | --- |
| Exact size range `[1, maxBytes]` enforced by S3 | **Yes** (`["content-length-range", 1, 10485760]`) | Only exact single `Content-Length` if signed in advance |
| Exact `Content-Type` condition enforced by S3 | **Yes** (`["eq", "$Content-Type", "image/webp"]`) | Signed header check |
| Multipart browser `<form>` upload | Native | Requires XHR/Fetch binary body |
| SHA-256 checksum pinning | Optional policy field | Native via `ChecksumSHA256` header |
| Resumable > 100 MiB uploads | Not resumable | Use S3 Multipart Upload (signed part URLs with per-part size cap) |

## 3. Quarantine -> Clean Promotion Lifecycle

```mermaid
flowchart LR
    C["Client App"] -->|"1. POST /v1/uploads/presign"| API["API Service"]
    API -->|"2. Presigned POST TTL 300s"| C
    C -->|"3. Direct Upload <= 10 MiB"| QB["Quarantine Bucket (Private)"]
    QB -->|"4. S3 Event -> Queue"| W["Media Sanitizer Worker"]
    W -->|"5. Magic Bytes + ClamAV + libvips Strip"| Decision{"Clean & Valid?"}
    Decision -->|"No"| Purge["Delete Staging + Mark Rejected"]
    Decision -->|"Yes"| CB["Clean Bucket"]
    CB -->|"6. Isolated CDN Domain"| CDN["usercontent.cdn.example"]
```

## 4. Mandatory CDN & Origin Response Headers

Configure CloudFront Response Headers Policy / Cloudflare Transform Rules on the isolated asset domain (`usercontent.example-cdn.net`):

```http
X-Content-Type-Options: nosniff
Content-Security-Policy: default-src 'none'; sandbox
Cross-Origin-Resource-Policy: cross-origin
Cache-Control: public, max-age=31536000, immutable
```

- For non-image downloads (`application/pdf`, `.csv`, `.docx`): force `Content-Disposition: attachment; filename="document.pdf"` with RFC 5987 sanitized ASCII filename (strip CR/LF, quotes, path separators, and control bytes `0x00..0x1F`).
- Set lifecycle auto-expiration rule (`Expiration: 1 day`) on the `quarantine/` bucket so abandoned or crashed uploads never accumulate storage spend.
