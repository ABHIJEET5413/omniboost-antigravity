# SaaS Landing Page Conversion Architecture & Wireframe Rubric

## 1. Six-Band Conversion Page Blueprint

| Band Order | Section Role | Max Vertical Height (Desktop) | Core Persuasion Job | Required Proof / UX Element |
| --- | --- | --- | --- | --- |
| **1. Hero** | Positioning + Action | `<= 680px` | Answer What / For Whom / Next Step in `< 5s` | Specific outcome H1, mechanism subhead, 1 primary CTA, friction microcopy, annotated UI/code visual |
| **2. Proof Bar** | Immediate Credibility | `<= 180px` | De-risk attention investment | 5–7 monochrome logos + 3 quantified customer outcomes |
| **3. Feature Proofs (x3)** | Mechanism Walkthrough | `~480px` each | Show *how* the product solves painful workflows | Real product frame with 2–3 numbered callouts + measurable delta |
| **4. Comparison Matrix** | Category Anchoring | `<= 520px` | Contrast status quo / DIY / legacy alternative vs product | `<= 8` decisive evaluation rows (setup time, latency, cost predictability, compliance) |
| **5. Pricing Tiers** | Commercial Clarity | `<= 640px` | Self-qualify buyer without sales friction | 3 tiers, visually anchored middle recommended plan, annual savings toggle, explicit overage policy |
| **6. FAQ + Closing CTA** | Objection Reversal | `<= 620px` | Clear final doubts and capture decision | 5–7 native `<details>` objection answers + focused closing CTA card |

---

## 2. CTA Hierarchy & Friction-Reduction Microcopy Matrix

| Funnel Stage | Weak Generic CTA (Avoid) | High-Clarity Action CTA | Companion Friction Reducer |
| --- | --- | --- | --- |
| Self-Serve Dev/SaaS Trial | `Get Started` / `Submit` | `Deploy Free Cluster` / `Start 14-Day Trial` | `No credit card · Cancel in 1 click` |
| Interactive Sandbox | `Learn More` | `Try Live Query Playground` | `No signup required · Sample dataset loaded` |
| High-ACV Enterprise | `Contact Us` | `Book 20-Min Architecture Review` | `Talk directly with a solutions engineer` |
| Waitlist / Early Access | `Join` | `Request Beta Workspace` | `Rolling weekly invites · Export anytime` |

---

## 3. Five-Second Above-the-Fold Scoring Rubric (Pass >= 9 / 10)

Audit screenshots at both `1440x900` (desktop) and `390x844` (mobile) before shipping:

| Criterion | Points | Objective Pass Condition |
| --- | --- | --- |
| Value Prop Clarity | `2` | Cold reader identifies exact product category and primary measurable outcome from H1 + subhead alone |
| Visual Product Proof | `2` | Real product UI, live interactive preview, or verifiable CLI/API output visible above the fold (zero stock photos) |
| Single Dominant CTA | `2` | One high-contrast solid primary CTA stands visually above all navigation links and secondary ghost actions |
| Immediate Risk Reversal | `2` | Friction reducer (`No card required`, `SOC 2`, `Free tier`) sits within `16px` of primary CTA |
| Zero Layout Shift & Fast LCP | `2` | Hero asset carries `width`, `height`, `fetchpriority="high"`, and renders `<= 2.5s` without font jump |

---

## 4. Objection-to-Section Mapping Table

Never bury buyer objections inside legal footers — allocate explicit UX real estate to resolve them:

| Common Buyer Objection | Target Landing Band | Concrete UX Resolution |
| --- | --- | --- |
| *"How long will migration take?"* | Band 3 (Workflow Proof) + FAQ | Embed 3-step copyable CLI/SDK snippet showing `< 5 min` drop-in setup |
| *"Will usage spikes give us a surprise bill?"* | Band 5 (Pricing) | Publish hard spend-cap toggle callout and exact unit price per 1M events / seat |
| *"Will InfoSec block this tool?"* | Band 1 Trust Line + Band 6 FAQ | Link directly to Trust Center with SOC 2 Type II, GDPR DPA, SSO/SAML, and regional data residency |
| *"Can we leave without lock-in?"* | Band 4 Comparison + FAQ | State open-format export (Parquet/JSON/SQL) and zero egress fees explicitly |
| *"Does it really work at our scale?"* | Band 2 Metrics + Band 3 Proof | Cite reproducible p99 latency / throughput benchmark methodology with dataset size |

---

## 5. Pre-Launch Conversion Instrumentation Checklist

- [ ] **Scroll-Depth & CTA Attribution**: Tag every CTA with `data-cta-location="hero|nav|pricing-growth|footer"` so analytics isolates which band converts best.
- [ ] **Pricing Toggle Event**: Track monthly-vs-annual switch rate and tier selection clicks cleanly without layout jump (`font-variant-numeric: tabular-nums` on price figures).
- [ ] **Zero Dead Nav Links**: Confirm header links scroll smoothly or open real documentation/pricing anchors without forcing visitors away from the funnel mid-evaluation.
- [ ] **Mobile Sticky CTA Parity**: On `< 768px` viewports, verify the primary CTA stays reachable within 1 thumb tap after passing the hero fold.
