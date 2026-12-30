# Worked Example: Triaging TLS Handshake Stalls, Intermittent 502s & Broken CORS

## Input Request

> Users calling `https://api.payflow.example` report three simultaneous failures after moving behind a new Nginx reverse proxy across a WireGuard tunnel to an internal app node:
> 1. CLI clients (`curl`, Go SDK) fail with `SSL certificate problem: unable to get local issuer certificate`, while Chrome sometimes works.
> 2. Large `POST` requests stall mid-TLS handshake over the WireGuard hop.
> 3. Browser requests from `https://app.payflow.example` fail CORS preflight with `401 Unauthorized`, plus random `502 Bad Gateway` errors under light load.
> Diagnose layer-by-layer and deliver the verified configuration fix.

## Frontier-Grade Output

### 1. Layered Probe Transcript (Root Causes Proven Before Editing)

```text
# Layer 1 — DNS A/AAAA check
$ dig +noall +answer api.payflow.example A api.payflow.example AAAA
api.payflow.example.  300  IN  A     203.0.113.44
api.payflow.example.  300  IN  AAAA  2001:db8:44::10

# Layer 2 — Split IPv4 vs IPv6 + PMTU over WireGuard backend hop (10.88.0.2)
$ curl -6 -sS --max-time 4 https://api.payflow.example/healthz
curl: (28) Failed to connect to api.payflow.example port 443 after 4001 ms: Timeout was reached
# -> Finding 1: AAAA record points to 2001:db8:44::10, but Nginx only listens on IPv4 0.0.0.0:443 (ss -tulpn confirms no [::]:443).

$ ping -M do -s 1472 -c 2 10.88.0.2
ping: local error: message too long, mtu=1420
$ ping -M do -s 1392 -c 2 10.88.0.2
2 packets transmitted, 2 received, 0% packet loss
# -> Finding 2: WireGuard interface wg0 has MTU 1420, but peer lacked TCP MSS clamping (TCP SYN advertised MSS 1460 -> large frames dropped silently).

# Layer 3 — TLS chain, SNI & ALPN verification
$ openssl s_client -connect 203.0.113.44:443 -servername api.payflow.example -alpn h2,http/1.1 -showcerts -verify_return_error </dev/null 2>&1 | grep -E "depth=|Verify return code|ALPN"
depth=0 CN = api.payflow.example
verify error:num=20:unable to get local issuer certificate
ALPN protocol: h2
Verify return code: 20 (unable to get local issuer certificate)
# -> Finding 3: Nginx ssl_certificate points to leaf cert.pem instead of fullchain.pem (Chrome hid this via AIA fetching; curl/Go reject incomplete chains).

# Layer 4 — HTTP phase timing, keepalive audit & CORS preflight
$ curl -4 -svI -X OPTIONS -H "Origin: https://app.payflow.example" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: Authorization, Content-Type" \
  https://api.payflow.example/v1/charges 2>&1 | grep -E "< HTTP|< Access-Control|< Vary"
< HTTP/2 401
# -> Finding 4: OPTIONS preflight was proxied straight to app auth middleware without short-circuiting 204 or sending Vary: Origin.
# -> Finding 5: Upstream Node.js server had default keepAliveTimeout=5000ms while Nginx upstream keepalive pool held idle sockets for 60s -> 502 race.
```

### 2. Verified Remediation Artifacts

#### A. WireGuard MSS Clamping & Dual-Stack Listener Fix
```bash
# Clamp TCP MSS to PMTU on wg0 (IPv4 MSS = 1420 - 40 = 1380)
nft add table inet pmtu_clamp
nft add chain inet pmtu_clamp forward '{ type filter hook forward priority mangle; policy accept; }'
nft add rule inet pmtu_clamp forward oifname "wg0" tcp flags syn / syn,rst tcp option maxseg size set rt mtu
```

#### B. Hardened Nginx Reverse-Proxy Config (`/etc/nginx/conf.d/api.payflow.conf`)
```nginx
map $http_origin $cors_origin {
    default "";
    "https://app.payflow.example" $http_origin;
    "https://staging.payflow.example" $http_origin;
}

upstream payflow_backend {
    server 10.88.0.2:8080 max_fails=3 fail_timeout=10s;
    keepalive 32;
    keepalive_timeout 55s; # Strictly < upstream app keepAliveTimeout (75s)
}

server {
    listen 443 ssl;
    listen [::]:443 ssl;
    http2 on;
    server_name api.payflow.example;

    # Serve leaf + intermediate fullchain (never leaf alone)
    ssl_certificate     /etc/letsencrypt/live/api.payflow.example/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.payflow.example/privkey.pem;
    ssl_protocols       TLSv1.2 TLSv1.3;
    ssl_session_timeout 10m;
    ssl_stapling        on;
    ssl_stapling_verify on;

    keepalive_timeout 65s; # Strictly > fronting LB 60s idle timeout

    location / {
        add_header Vary "Origin" always;

        if ($request_method = OPTIONS) {
            add_header Access-Control-Allow-Origin  $cors_origin always;
            add_header Access-Control-Allow-Methods "GET, POST, PUT, PATCH, DELETE, OPTIONS" always;
            add_header Access-Control-Allow-Headers "Authorization, Content-Type, Idempotency-Key" always;
            add_header Access-Control-Allow-Credentials "true" always;
            add_header Access-Control-Max-Age 600 always;
            add_header Vary "Origin" always;
            return 204;
        }

        add_header Access-Control-Allow-Origin      $cors_origin always;
        add_header Access-Control-Allow-Credentials "true" always;

        proxy_http_version 1.1;
        proxy_set_header   Connection "";
        proxy_set_header   Host $host;
        proxy_set_header   X-Real-IP $remote_addr;
        proxy_set_header   X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
        proxy_connect_timeout 3s;
        proxy_read_timeout    45s;
        proxy_send_timeout    45s;
        proxy_pass http://payflow_backend;
    }
}
```

#### C. Upstream App Server Keepalive Alignment (Node.js)
```javascript
server.keepAliveTimeout = 75_000; // > Nginx keepalive_timeout (55s)
server.headersTimeout = 76_000;   // Must exceed keepAliveTimeout
```

### 3. Post-Fix Verification Output

```text
$ nginx -t && systemctl reload nginx
nginx: configuration file /etc/nginx/nginx.conf test is successful

$ ss -tulpn | grep :443
tcp  LISTEN 0 511 0.0.0.0:443  0.0.0.0:* users:(("nginx",pid=1842,fd=6))
tcp  LISTEN 0 511 [::]:443     [::]:*    users:(("nginx",pid=1842,fd=7))

$ openssl s_client -connect 203.0.113.44:443 -servername api.payflow.example -alpn h2,http/1.1 -verify_return_error </dev/null 2>&1 | grep -E "ALPN|Verify return code"
ALPN protocol: h2
Verify return code: 0 (ok)

$ curl -6 -sS -o /dev/null -w 'ip=%{remote_ip} http=%{http_version} code=%{http_code} dns=%{time_namelookup}s tcp=%{time_connect}s tls=%{time_appconnect}s ttfb=%{time_starttransfer}s\n' https://api.payflow.example/healthz
ip=2001:db8:44::10 http=2 code=200 dns=0.011s tcp=0.024s tls=0.048s ttfb=0.061s

$ curl -4 -sSI -X OPTIONS -H "Origin: https://app.payflow.example" https://api.payflow.example/v1/charges | grep -iE "HTTP/|access-control|vary"
HTTP/2 204
access-control-allow-origin: https://app.payflow.example
access-control-allow-credentials: true
vary: Origin
```
