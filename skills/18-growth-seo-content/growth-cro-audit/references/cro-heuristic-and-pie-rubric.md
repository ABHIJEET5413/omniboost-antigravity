# CRO 6-Lens Heuristic & PIE Prioritization Reference

## 1. Six-Lens Conversion Friction Diagnostic Table
| Audit Lens | Exact Diagnostic Questions | High-Impact Fix Examples |
| --- | --- | --- |
| **1. Clarity (5-Sec Test)** | Does H1 + visual explain *what*, *who*, and *outcome* without scrolling? | Replace vague tagline with specific outcome + live UI/CLI snippet |
| **2. Visual & CTA Focus** | Are 3+ competing CTAs fighting in the hero? Does primary CTA contrast >= 4.5:1? | Elevate 1 unmistakable primary CTA; demote secondary nav/links to ghost style |
| **3. Form & Step Friction** | How many required inputs? Are errors inline? Is credit card demanded prematurely? | Cut fields from 9 -> 3; enable Google/GitHub SSO; preserve inputs on validation error |
| **4. Trust & Risk Reversal** | Are price, cancellation terms, security proof, and real outcomes visible near CTA? | Place `"No credit card • Cancel in 1 click"` + real SOC2/OSS badge directly under CTA |
| **5. Mobile Ergonomics** | Does sticky chat/cookie bar cover the CTA? Are tap targets >= 44x44px? | Defer chat widget by 30s; stack pricing cards cleanly with sticky tier toggle |
| **6. Perceived Speed & Jank** | Does hero LCP load <= 2.5s? Does layout shift (`CLS > 0.1`) cause mis-clicks? | Preload hero image/font; reserve explicit height on banners & dynamic pricing |

## 2. Traffic Volume -> Experiment Strategy Matrix
| Monthly Conversions on Target Page | Statistical A/B Reality | Recommended Action Mode |
| --- | --- | --- |
| `< 100 / month` | Cannot detect even a 30% lift reliably in 6 weeks | Do NOT A/B test; fix clear friction bugs directly + run 5 user tests |
| `100 – 400 / month` | Only massive structural changes (`>= 20–25%` MDE) detectable | Ship obvious bug fixes directly; run bold offer/layout tests only |
| `400 – 2,000 / month` | Can test `10–15%` MDE cleanly in 2–4 weeks | Run 1 sequential high-impact hypothesis per funnel stage |
| `> 2,000 / month` | Supports `5–8%` MDE and segmented experiments | Full PIE-prioritized experimentation roadmap with guardrail checks |

## 3. PIE Prioritization Rubric (1–10 Scale)
Compute `PIE = (Potential + Importance + Ease) / 3`:
- **Potential (1–10)**: How big is the observable gap between current conversion and realistic benchmark?
- **Importance (1–10)**: How much high-intent traffic and revenue flows through this exact page/step?
- **Ease (1–10)**: Combined engineering + design + legal effort (`10` = copy/UI tweak in `< 1 day`; `3` = backend checkout refactor).

## 4. Mandatory Ethical CRO Guardrails (Zero Dark Patterns)
Never approve an experiment that relies on:
- Artificial urgency (fake stock counters or looping countdown timers).
- Obstruction / Roach Motel (1-click subscribe, phone-call-only cancel).
- Hidden fees (revealing mandatory platform fees or VAT only on final submit).
- Confirm-shaming (`"No thanks, I prefer losing customers"` opt-out links).

## 5. Hypothesis Card Template
Every prioritized CRO ticket MUST include:
1. **Observation / Evidence**: Exact UI defect, analytics drop-off %, or session replay quote.
2. **Proposed Change**: Specific element modified (Desktop + Mobile specs).
3. **Primary Metric & Guardrail**: e.g., `Trial Signup Rate (↑)` guarded by `7-Day Activation Rate (>= baseline)`.
4. **Mode & Effort**: `Direct Bug Fix` vs. `A/B Experiment (2 weeks)` + PIE score.
