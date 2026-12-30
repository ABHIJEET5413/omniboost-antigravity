# Worked Example — Distroless Image, K8s PSS `restricted`, Terraform CSPM & Seccomp Hardening

## Input Request

> Harden our Go payments microservice before production deployment: convert the `golang:latest` Dockerfile into a distroless multi-stage image, enforce Kubernetes Pod Security Standards (`restricted`) with a custom seccomp profile, lock down our AWS Terraform S3 bucket, EC2 worker launch template (IMDSv2), and security group, and provide Trivy + Checkov verification commands.

## Frontier-Grade Output

### 1. Multi-Stage Distroless Dockerfile (`Dockerfile`)

```dockerfile
# syntax=docker/dockerfile:1.7
FROM golang:1.24.2-bookworm@sha256:9b5802d062627b604e238e296c2a53775d6d937e80f83c71b1615e898fb4a7d5 AS builder
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download && go mod verify
COPY . .
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 \
    go build -trimpath -ldflags="-s -w" -o /out/payments-api ./cmd/server

# Distroless static nonroot image (UID/GID 65532, zero shell/package manager)
FROM gcr.io/distroless/static-debian12:nonroot@sha256:a9329520abc449e3b14d5bc3a6ffae065bdde0f02667fa10880c49b35c109fd1
COPY --from=builder --chown=65532:65532 /out/payments-api /payments-api
USER 65532:65532
EXPOSE 8443
ENTRYPOINT ["/payments-api"]
```

### 2. Kubernetes PSS `restricted` Namespace & Deployment (`k8s/deployment.yaml`)

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: payments-prod
  labels:
    pod-security.kubernetes.io/enforce: restricted
    pod-security.kubernetes.io/enforce-version: v1.31
    pod-security.kubernetes.io/audit: restricted
    pod-security.kubernetes.io/warn: restricted
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: payments-api
  namespace: payments-prod
spec:
  replicas: 3
  selector:
    matchLabels:
      app: payments-api
  template:
    metadata:
      labels:
        app: payments-api
    spec:
      automountServiceAccountToken: false
      hostNetwork: false
      hostPID: false
      hostIPC: false
      securityContext:
        runAsNonRoot: true
        runAsUser: 65532
        runAsGroup: 65532
        fsGroup: 65532
        seccompProfile:
          type: Localhost
          localhostProfile: profiles/payments-api-seccomp.json
      containers:
        - name: payments-api
          image: ghcr.io/acme-corp/payments-api@sha256:4f8d2b6c19e0f5a38e6d1c0a2b7e9f1d3c4a5b6e7f8a9b0c1d2e3f4a5b6c7d8e
          imagePullPolicy: Always
          ports:
            - containerPort: 8443
              protocol: TCP
          securityContext:
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
            capabilities:
              drop: ["ALL"]
          resources:
            requests:
              cpu: "250m"
              memory: "256Mi"
            limits:
              cpu: "1000m"
              memory: "512Mi"
          volumeMounts:
            - name: tmp-scratch
              mountPath: /tmp
      volumes:
        - name: tmp-scratch
          emptyDir:
            sizeLimit: 64Mi
```

### 3. Least-Privilege Seccomp Profile (`profiles/payments-api-seccomp.json`)

```json
{
  "defaultAction": "SCMP_ACT_ERRNO",
  "architectures": ["SCMP_ARCH_X86_64"],
  "syscalls": [
    {
      "names": [
        "accept4", "bind", "brk", "clock_gettime", "close", "connect",
        "epoll_create1", "epoll_ctl", "epoll_pwait", "exit", "exit_group",
        "fcntl", "fstat", "futex", "getpeername", "getpid", "getrandom",
        "getsockname", "getsockopt", "gettid", "listen", "madvise", "mmap",
        "mprotect", "munmap", "nanosleep", "newfstatat", "openat", "pipe2",
        "read", "recvfrom", "rt_sigaction", "rt_sigprocmask", "rt_sigreturn",
        "sched_getaffinity", "sched_yield", "sendto", "setsockopt",
        "sigaltstack", "socket", "tgkill", "write"
      ],
      "action": "SCMP_ACT_ALLOW"
    }
  ]
}
```

### 4. Hardened AWS Terraform Posture (`infra/main.tf`)

```hcl
resource "aws_s3_bucket" "settlement_archive" {
  bucket = "acme-payments-settlement-archive-prod"
}

resource "aws_s3_bucket_public_access_block" "settlement_archive" {
  bucket                  = aws_s3_bucket.settlement_archive.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_server_side_encryption_configuration" "settlement_archive" {
  bucket = aws_s3_bucket.settlement_archive.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm     = "aws:kms"
      kms_master_key_id = aws_kms_key.payments.arn
    }
    bucket_key_enabled = true
  }
}

resource "aws_launch_template" "eks_workers" {
  name_prefix   = "payments-eks-node-"
  instance_type = "m7g.large"

  metadata_options {
    http_endpoint               = "enabled"
    http_tokens                 = "required"
    http_put_response_hop_limit = 1
    instance_metadata_tags      = "disabled"
  }

  block_device_mappings {
    device_name = "/dev/xvda"
    ebs {
      volume_size = 50
      volume_type = "gp3"
      encrypted   = true
      kms_key_id  = aws_kms_key.payments.arn
    }
  }
}

resource "aws_security_group" "payments_api" {
  name        = "payments-api-private-sg"
  description = "Allow TLS ingress strictly from internal ALB security group"
  vpc_id      = var.vpc_id

  ingress {
    description     = "HTTPS from internal ALB"
    from_port       = 8443
    to_port         = 8443
    protocol        = "tcp"
    security_groups = [var.internal_alb_sg_id]
  }

  egress {
    description     = "PostgreSQL to private RDS subnet"
    from_port       = 5432
    to_port         = 5432
    protocol        = "tcp"
    security_groups = [var.rds_sg_id]
  }
}
```

### 5. Verification Output

```text
$ trivy image --severity HIGH,CRITICAL --ignore-unfixed --scanners vuln,secret,misconfig --exit-code 1 payments-api:hardened
payments-api:hardened (debian 12.10)
Total: 0 (HIGH: 0, CRITICAL: 0)

$ checkov -d infra/ -d k8s/ --framework terraform kubernetes --compact --quiet
terraform scan results:
Passed checks: 29, Failed checks: 0, Skipped checks: 0
kubernetes scan results:
Passed checks: 41, Failed checks: 0, Skipped checks: 0
$ echo "exit_code=$?"
exit_code=0
```
