# Layered DNS, TCP, TLS & Reverse-Proxy Diagnostics Reference

## 1. Bottom-Up Isolation Matrix

| Layer | Symptom Signature | Primary Probe Command | What Passing Looks Like |
| --- | --- | --- | --- |
| **DNS** | `NXDOMAIN`, `SERVFAIL`, stale IP, 5 s resolution spikes | `dig +trace <fqdn>` and `dig @<ns> <fqdn> A AAAA +stats` | Authoritative `NOERROR`, consistent `A`/`AAAA` across NS, query time `< 50 ms` |
| **L3 / IPv6** | Works on `-4`, hangs on `-6`, `ENETUNREACH` | `ip -6 route get <ip6>` and `curl -6 -v --max-time 5 https://<fqdn>` | Valid default route + immediate TCP `SYN-ACK` on both address families |
| **L3 PMTU** | Small pings & `SYN-ACK` work; TLS `ServerHello` or POST stalls | `ping -M do -s 1472 -c 3 <ip>` (step down: `1452`, `1420`, `1380`) | `0%` packet loss at payload `MTU - 28` (IPv4) or `MTU - 48` (IPv6) |
| **L4 Socket** | `ECONNREFUSED`, `502`, ephemeral port exhaustion | `ss -tulpn \| grep :<port>` and `ss -s` | Process listening on expected interface (`0.0.0.0` / `[::]`), healthy `TIME-WAIT`/`ESTAB` counts |
| **L6 TLS** | `unable to verify first certificate`, wrong CN/SAN, ALPN fail | `openssl s_client -connect <ip>:443 -servername <fqdn> -alpn h2,http/1.1 -showcerts -verify_return_error </dev/null` | `Verify return code: 0 (ok)`, expected leaf SAN + intermediate chain + ALPN |
| **L7 Proxy** | `502`/`504`, redirect loops (`301` -> `https`), CORS blocked | `curl -svI --resolve <fqdn>:443:<ip> -w @curl-fmt.txt https://<fqdn>/healthz` | Single hop timing breakdown isolates edge vs origin; clean headers & status |

## 2. Standard `curl -w` Phase-Timing Format

```bash
curl -sS -o /dev/null --http2 \
  -w 'ip=%{remote_ip} http=%{http_version} code=%{http_code} dns=%{time_namelookup}s tcp=%{time_connect}s tls=%{time_appconnect}s ttfb=%{time_starttransfer}s total=%{time_total}s\n' \
  https://api.example.com/v1/status
```

### Phase Delta Interpretation
- `dns > 0.200 s` (especially exact `5.000 s` multiples): UDP DNS packet loss, broken secondary nameserver in `/etc/resolv.conf`, or Kubernetes `ndots:5` multiplying queries by 5x–10x (mitigate with trailing dot or `ndots:2`).
- `tcp - dns > 0.300 s`: Cross-region routing, SYN packet drop in security group/NACL, or Happy Eyeballs RFC 8305 waiting on a blackholed `AAAA` address.
- `tls - tcp` stalls until timeout: Path MTU blackhole dropping fragmented `Certificate` handshake packets (> 1400 bytes), or firewall inspecting/dropping TLS 1.3 ClientHello.
- `ttfb - tls` high while direct `--resolve` to origin is fast: Reverse-proxy connection pool starvation, TLS renegotiation, or upstream keepalive mismatch.

## 3. TLS Certificate Chain, SNI & ALPN Verification Checklist

1. **Fullchain Bundle Order (RFC 8446)**: Serve `leaf.pem` first, followed immediately by `intermediate.pem`. Never ship the leaf alone (browsers may AIA-fetch intermediates, masking failures that break `curl`, Go, Node.js, and Python clients).
2. **SNI Routing**: On shared IPs hosting multiple domains, omit `-servername` vs include `-servername <fqdn>` in `openssl s_client` to confirm whether a default fallback certificate is accidentally being served.
3. **Expiry & SAN Inspection**:
   ```bash
   openssl s_client -connect api.example.com:443 -servername api.example.com </dev/null 2>/dev/null \
     | openssl x509 -noout -subject -issuer -dates -ext subjectAltName
   ```
4. **ALPN Protocol Negotiation**:
   - gRPC requires `ALPN protocol: h2`. If an L7 proxy downgrades backend connections to HTTP/1.1, gRPC fails with `RST_STREAM` / `HTTP status 464` or `400`.
   - WebSockets over HTTP/1.1 require `proxy_http_version 1.1`, `Upgrade: $http_upgrade`, and `Connection: "upgrade"`.

## 4. Keepalive & Timeout Nesting Rules (Preventing Random `502`s)

When an upstream server closes an idle keepalive connection at the exact millisecond the load balancer dispatches a new request down that socket, the LB returns `502 Bad Gateway` (`upstream prematurely closed connection`).

| Tier | Idle Keepalive Timeout | Request Read Timeout | Rule |
| --- | --- | --- | --- |
| Edge LB (e.g., AWS ALB) | `60 s` | `60 s` | Baseline idle window |
| Reverse Proxy (Nginx/Envoy) | `65 s` (`keepalive_timeout 65s`) | `55 s` (`proxy_read_timeout 55s`) | Keepalive > Edge LB (`+5 s`); read < Edge LB |
| App Server (Node/Go/Gunicorn) | `75 s` (`server.keepAliveTimeout = 75000`, `headersTimeout = 76000`) | `50 s` handler deadline | Keepalive > Proxy (`+10 s`); handler < Proxy |

## 5. Reverse-Proxy & CORS Header Invariants

| Header | Required Proxy Behavior | Common Bug |
| --- | --- | --- |
| `Host` | Pass original `$host` (or explicit upstream SNI host) | Proxy forwards upstream internal IP, breaking virtual host routing |
| `X-Forwarded-Proto` | Set unconditionally at TLS terminator (`$scheme`) | App sees `http`, enters infinite `301 -> https` redirect loop |
| `X-Forwarded-For` | Append at trusted edge; strip spoofed headers at perimeter | Client injects `X-Forwarded-For: 127.0.0.1` to bypass IP allowlist |
| `Access-Control-Allow-Origin` | Reflect allowlisted origin dynamically + send `Vary: Origin` | CDN caches response for Origin A and serves it to Origin B |
| `OPTIONS` Preflight | Return `204` with `Access-Control-Allow-Methods/Headers` | Auth middleware intercepts `OPTIONS` and returns `401`, blocking browser fetch |
