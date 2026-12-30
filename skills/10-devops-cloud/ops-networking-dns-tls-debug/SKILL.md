---
name: ops-networking-dns-tls-debug
category: 10-devops-cloud
tags: [networking, dns, tls, reverse-proxy, tcp-diagnostics]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Executes layered bottom-up network, DNS, TLS handshake, MTU, and reverse-proxy
  fault isolation using deterministic CLI probes instead of blind config edits.
  Use when diagnosing DNS resolution failures, TLS certificate chain or SNI/ALPN
  mismatches, TCP port binding or MTU blackholes, IPv4/IPv6 dual-stack timeouts,
  or reverse-proxy and CORS header stripping.
  Do not use when authoring defensive Bash automation or systemd units (use
  ops-linux-shell-safety), writing Kubernetes Ingress manifests or pod probes (use
  ops-kubernetes-probes-manifests), instrumenting OpenTelemetry distributed traces
  (use ops-observability-otel-logs), executing full incident command runbooks (use
  ops-incident-response-runbooks), or orchestrating zero-downtime traffic cutovers
  (use ops-zero-downtime-deployments).
---

# Network, DNS, TLS & Reverse-Proxy Forensics

Isolate connectivity, handshake, routing, and proxy failures methodically across L3/L4, DNS, TLS, and HTTP layers using reproducible command-line evidence before altering firewall rules, certificates, or proxy blocks.

## Pre-Flight Inspection Gate

Before proposing any network, DNS, or proxy configuration patch:

1. **Pin Exact Failure Coordinates**: Capture exact source host/namespace, destination FQDN + port, protocol (`TCP`/`UDP`, `IPv4`/`IPv6`), HTTP method, exact error string (`NXDOMAIN`, `SERVFAIL`, `ECONNREFUSED`, `ETIMEDOUT`, `ERR_CERT_AUTHORITY_INVALID`, `502`/`504`), and timestamp.
2. **Map Every Hop in the Traffic Path**: Identify client -> DNS resolver -> CDN/WAF -> L4/L7 load balancer -> reverse proxy (Nginx/Envoy/HAProxy/Caddy) -> upstream socket so probes target each boundary independently.
3. **Check Local Resolver & Socket Baseline**: Inspect `/etc/resolv.conf` (`nameserver`, `search`, `options ndots`), listening sockets (`ss -tulpn`), and interface MTUs (`ip -br link`) before running external queries.

## Deterministic Execution Protocol

Walk the stack bottom-up; stop and isolate at the first failing layer (consult [references/layered-dns-tcp-tls-diagnostics.md](references/layered-dns-tcp-tls-diagnostics.md)):

1. **Layer 1 — DNS Authoritative & Resolver Isolation**:
   - Compare local stub resolver output against public/authoritative delegation via `dig +trace <fqdn>` and `dig @<authoritative-ns> <fqdn> A AAAA +noall +answer +ttlunits`.
   - Detect stale negative caching (SOA `MINIMUM`), CNAME loops, missing glue records, DNSSEC `SERVFAIL` (`dig +cd`), and container `ndots:5` search-domain amplification.
2. **Layer 2 — L3 Routing, IPv4/IPv6 Dual-Stack & Path MTU**:
   - Split dual-stack ambiguity immediately by probing `-4` and `-6` independently (`curl -4` vs `curl -6`, `ip route get <ip>`, `ip -6 route get <ip6>`).
   - Confirm socket reachability and local listener bind address (`ss -tulpn` checking `127.0.0.1` vs `0.0.0.0` vs `[::]`) and TCP retransmit/state anomalies (`ss -tanpi`).
   - Test Path MTU blackholes across VPN/GRE/WireGuard/VXLAN overlays with DF-bit pings (`ping -M do -s 1472 -c 3 <host>`, binary-searching down to `1360`–`1420`) when small packets succeed (`SYN/ACK`) while TLS `ServerHello` or large HTTP payloads stall.
3. **Layer 3 — TLS Handshake, SNI, ALPN & Certificate Chain**:
   - Run `openssl s_client -connect <ip>:443 -servername <fqdn> -alpn h2,http/1.1 -showcerts -verify_return_error </dev/null`.
   - Verify exact chain order (leaf -> intermediate(s), never root required), SAN coverage (including apex vs wildcard), `NotBefore`/`NotAfter` validity, negotiated TLS version (`TLSv1.3`/`TLSv1.2`), SNI routing when multiple vhosts share an IP, and ALPN protocol agreement (`h2` vs `http/1.1`, especially for gRPC).
4. **Layer 4 — HTTP Timing Breakdown & Reverse-Proxy / CORS Tracing**:
   - Measure per-phase latency with `curl -svI --resolve <fqdn>:443:<ip>` and `-w` timing metrics (`time_namelookup`, `time_connect`, `time_appconnect`, `time_starttransfer`, `time_total`, `http_version`).
   - Bypass CDN/LB directly against the origin IP (`--resolve`) to bisect proxy vs upstream faults.
   - Audit forwarding and CORS invariants: `Host`, `X-Forwarded-Proto`, `X-Forwarded-For` (rightmost trusted proxy), `Connection`/`Upgrade` for WebSockets, `OPTIONS` preflight returning `204` without hitting auth middleware, and `Vary: Origin` whenever echoing dynamic `Access-Control-Allow-Origin`.

## Quantitative & Structural Guardrails

- **Latency Phase Attribution**: Every timeout or slow-response diagnosis reports all four `curl -w` splits (`namelookup`, `connect`, `appconnect`, `starttransfer`) in milliseconds so DNS, TCP, TLS, and backend app latency are never conflated.
- **Full Certificate Chain & >= 14-Day Expiry Margin**: TLS endpoints must pass `openssl s_client -verify_return_error` with exit code `0`, zero missing intermediates, and SAN exact-match on both IPv4 and IPv6 backends.
- **Deterministic PMTU Ceiling**: Any encapsulated overlay link (WireGuard, IPSec, VXLAN, Geneve) must document effective MTU (e.g., `1420` or `1380`) and TCP MSS clamping (`MTU - 40` IPv4 / `MTU - 60` IPv6).
- **Proxy Timeout Hierarchy**: Upstream timeout budgets follow strict nesting: `client_timeout > edge_lb_idle_timeout > proxy_read_timeout > app_handler_deadline` (with upstream `keepalive_timeout` strictly longer than LB idle timeout by >= `5 s` to avoid `502` race resets).
- **CORS Preflight Purity**: `OPTIONS` preflight requests must return `204` in `< 50 ms` with explicit `Access-Control-Allow-Methods`, `Access-Control-Allow-Headers`, `Access-Control-Max-Age`, and `Vary: Origin` (never wildcard `*` paired with `Access-Control-Allow-Credentials: true`).

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Disabling certificate verification (`curl -k`, `NODE_TLS_REJECT_UNAUTHORIZED=0`, `verify=False`, `proxy_ssl_verify off`) as a "fix" for broken chains or SNI mismatches.
- **Strictly Forbidden**: Guessing between DNS, firewall, TLS, and app faults by blindly restarting proxies or flipping security groups without first capturing `dig`, `ss`, `openssl s_client`, and `curl -w` evidence.
- **Strictly Forbidden**: Publishing an `AAAA` record pointing to an unrouted or firewall-blocked IPv6 listener (triggering 250 ms–30 s fallback delays or hard failures on IPv6-first clients).
- **Strictly Forbidden**: Trusting client-supplied `X-Forwarded-For` leftmost IPs for rate limiting or allowlisting instead of stripping/re-appending at the trusted edge proxy.
- **Strictly Forbidden**: Setting Nginx/Envoy upstream `keepalive_timeout` shorter than the fronting ALB/NLB idle timeout (causes intermittent `502 Bad Gateway` on reused sockets).

## Progressive References & Worked Example

- Layered CLI probe matrix, TLS/SNI/ALPN verification & proxy timeout formulas: [references/layered-dns-tcp-tls-diagnostics.md](references/layered-dns-tcp-tls-diagnostics.md)
- Complete worked example (diagnosing intermittent 502 + TLS stall + CORS preflight failure): [examples/sni-chain-mtu-reverse-proxy-triage.md](examples/sni-chain-mtu-reverse-proxy-triage.md)
