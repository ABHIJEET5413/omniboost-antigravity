# Open-Source README Conversion & Architecture Playbook

## 1. Above-the-Fold Anatomy (First 600px Viewport Budget)

Developers evaluate an open-source repository in 8–15 seconds before deciding whether to install, star, or bounce. Every element above the fold must earn its vertical pixels:

| Slot | Target Budget | Purpose | Failure Mode to Avoid |
| --- | --- | --- | --- |
| **1. Title + 1-Line Hook** | `1–2 lines` (`<= 28 words`) | Concrete problem + mechanism + target audience | Buzzwords without stating what the binary/library actually accepts or emits |
| **2. Badge Strip** | `1 line` (`<= 5 badges`) | Machine-verified liveness (CI, latest release, license, runtime) | Multi-row badge walls pushing content down 250px |
| **3. Proof Visual / Terminal GIF / Diagram** | `8–14 lines` | Instant mental model of input -> transformation -> output | Oversized marketing hero banner with zero technical information |
| **4. 30-Second Quickstart** | `<= 15 lines` | Copy-paste install + runnable example + expected stdout | Requiring 6 prerequisite services before first Hello World |

## 2. Strict Badge Discipline Matrix

| Badge Type | Include? | Exact Signal Provided |
| --- | --- | --- |
| GitHub Actions CI (`main` branch workflow) | **Yes** | Proves tests pass on HEAD today |
| Package Registry Version (npm / PyPI / crates.io / Go) | **Yes** | Shows current SemVer maturity & release activity |
| License (`MIT`, `Apache-2.0`, `MPL-2.0`) | **Yes** | Unblocks enterprise legal adoption instantly |
| Runtime / Size Floor (`Node >= 20`, `zero deps`, `gzipped size`) | **Optional** | Differentiates lightweight tools quantitatively |
| OpenSSF Scorecard / Coverage | **Optional (Pick 1)** | Signals security hygiene or test rigor |
| Stars, Forks, Contributors, "Made with Love", Hit Counters | **Never** | GitHub sidebar already shows Stars/Forks; pure visual noise |

## 3. Verifiable Benchmark Table Requirements

Never present bare speedup multipliers. Every benchmark section must supply:

1. **Environment Block**: Exact CPU model, core count, RAM, OS kernel, and compiler/runtime version (e.g., `Apple M2 Pro 10-core, 16 GB RAM, macOS 15.2, Rust 1.84.0`).
2. **Workload Spec**: Exact fixture file size, row/record count, and command flags passed to every tool tested.
3. **Methodology**: Warmup runs (`--warmup 3`), measured runs (`--runs 10` via `hyperfine`), and metric definition (`median`, `p95`, `peak RSS`).
4. **Reproduction Command**: One command referencing a versioned script (`./benchmarks/run.sh`) so skeptics can verify results locally.

## 4. Progressive Disclosure Map (`<= 350` Line Root README)

Keep root `README.md` crisp by routing specialized audiences to dedicated files:

| Audience | What Stays in `README.md` | Where Deep Material Moves |
| --- | --- | --- |
| **Evaluator** | Value prop, 3-bullet tradeoffs, architecture diagram, benchmarks | `docs/comparison.md` |
| **First-Time User** | 1-command install, minimal runnable snippet, expected output | `docs/quickstart.md` |
| **Power User** | Top 5 CLI flags or core API signature | `docs/reference.md`, `docs/configuration.md` |
| **Contributor** | Local dev test command (`npm test` / `cargo test`) + link | `CONTRIBUTING.md`, `docs/architecture.md` |
| **Security Team** | Link to private reporting channel | `SECURITY.md` |

## 5. Pre-Publish README Verification Checklist

- [ ] Does `README.md` stay under `350` lines with `<= 5` badges?
- [ ] Do all Mermaid diagrams render cleanly on GitHub Dark & Light themes (quoted labels, zero raw HTML, balanced blocks)?
- [ ] Did every quickstart command run verbatim in a clean temp directory with exit code `0`?
- [ ] Do 100% of relative links (`docs/...`, `CONTRIBUTING.md`, `LICENSE`) resolve to files committed on `main`?
- [ ] Is there an explicit **"Non-Goals / When Not to Use"** subsection preventing mismatched user expectations?
