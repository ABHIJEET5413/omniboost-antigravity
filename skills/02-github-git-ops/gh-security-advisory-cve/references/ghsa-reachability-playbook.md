# GHSA Triage, Reachability Analysis & Private Disclosure Playbook

## 1. Multi-Signal Prioritization SLA Matrix

Combine **Reachability**, **CISA KEV** (Known Exploited Vulnerabilities), **EPSS** (Exploit Prediction Scoring System 30-day exploitation probability), and **CVSS v3.1/v4.0** rather than sorting by base CVSS alone:

| Priority | SLA Window | Qualification Criteria | Mandatory Action |
| --- | --- | --- | --- |
| **P0 — Emergency** | `<= 24 hours` | Reachable (`L2/L3`) AND (`CISA KEV = true` OR `EPSS >= 0.50` OR `CVSS >= 9.0` network-exposed) | Immediate hotfix patch, temporary WAF/mitigation rule, emergency release |
| **P1 — Urgent** | `<= 72 hours` | Reachable (`L2/L3`) AND (`CVSS 7.0–8.9` OR `EPSS 0.15–0.49`) | Priority PR with regression test; deploy in next scheduled release train |
| **P2 — Scheduled** | `<= 14 days` | Reachable (`L1/L2`) with `CVSS 4.0–6.9` and `EPSS < 0.15` | Upgrade parent dependency cleanly during normal sprint cadence |
| **P3 — Hygiene** | `<= 30 days` | Unreachable in prod (`L0/L2` negative) OR dev/CI-only tool with trusted inputs | Upgrade at next grouped dependency batch; attach VEX dismissal note |
| **VEX Not-Affected** | Documented | Vulnerable symbol compiled out, OS-inapplicable, or unreachable by static + runtime proof | Record OpenVEX justification + alert dismissal comment with audit date |

## 2. Four-Level Reachability Proof Commands

Execute these concrete checks to separate exploitable paths from dormant transitive packages:

| Level | Question Answered | Verification Commands |
| --- | --- | --- |
| **L0: Artifact Scope** | Does the package enter production builds? | `npm ls --omit=dev <pkg>` / `pnpm why --prod <pkg>` / `cargo tree -e normal -i <crate>` |
| **L1: Module Graph** | Which parent packages import it? | `npm explain <pkg>` / `uv tree --invert --package <pkg>` / `go mod why -m <mod>` |
| **L2: Symbol Invocation** | Is the vulnerable function actually invoked? | `rg -n "<vulnerableSymbol>" src/ node_modules/<parent>/` or `govulncheck ./...` |
| **L3: Input Taint** | Can untrusted user bytes reach the call? | Trace HTTP/queue/file entrypoint -> parser/validation middleware -> call site |

> **Go & Rust Bonus**: Use `govulncheck ./...` (symbol-level call-graph reachability built into Go) and `cargo audit` + `cargo-udeps` to establish mechanical L2 evidence before writing manual greps.

## 3. OpenVEX Justification Taxonomy

When dismissing an alert in GitHub Dependabot or publishing a downstream VEX document, use exact OpenVEX `impact_statement` justifications:

| OpenVEX Justification | Valid Use Condition | Invalid Misuse |
| --- | --- | --- |
| `component_not_present` | Dependency is strictly in `devDependencies` and excluded from shipped artifacts/containers | Package is bundled into client JS or Docker image |
| `vulnerable_code_not_present` | Vulnerable optional submodule or C feature flag is omitted at compile time | Default build compiles the vulnerable object file |
| `vulnerable_code_not_in_execute_path` | Parent library never invokes the affected API (verified via AST/symbol call graph) | Assuming unreachable without inspecting parent source |
| `inline_mitigations_already_exist` | Upstream schema validator or proxy rejects the exploit payload before reaching library | Relying on untested ad-hoc regexes |

## 4. Coordinated GitHub Private Vulnerability Reporting (PVR) Workflow

```mermaid
flowchart LR
    R["Researcher PVR Report"] --> T["Triage & Confirm Repro<br/>(<= 48h Ack)"]
    T --> D["Draft GHSA Advisory<br/>+ Private Fork"]
    D --> F["Implement Patch +<br/>Exploit Regression Test"]
    F --> C["Request CVE via<br/>GitHub CNA"]
    C --> P["Merge Private Fork &<br/>Cut Patched Release"]
    P --> Pub["Publish GHSA +<br/>Notify Downstream"]
```

1. **Acknowledge within 48 hours** inside the private advisory thread without leaking details to public issues.
2. **Spin up the Temporary Private Fork** from the GHSA draft page; push fix + failing-before/passing-after exploit test exclusively to the private fork.
3. **Request a CVE ID** directly via GitHub's CNA workflow on the draft advisory once severity (CVSS v3.1 vector), CWE, and affected version ranges are verified.
4. **Atomic Publish**: Merge the private fork PR, publish the patched package/tag to registries, verify package availability, and immediately publish the GHSA so Dependabot alerts trigger downstream upgrades.

## 5. Transitive Override Safety Patterns

- **npm (`package.json`)**: `"overrides": { "parent-pkg": { "vuln-pkg": "^2.4.1" } }` — scope to the specific parent rather than globally overriding incompatible majors.
- **pnpm (`package.json`)**: `"pnpm": { "overrides": { "parent-pkg>vuln-pkg": ">=2.4.1 <3.0.0" } }`.
- **Rust (`Cargo.toml`)**: Prefer `cargo update -p vuln-crate --precise 1.4.2` before introducing `[patch.crates-io]`.
- **Go (`go.mod`)**: Run `go get module/path@v1.4.2 && go mod tidy` rather than sticky `replace` directives (which do not propagate to downstream Go modules).
