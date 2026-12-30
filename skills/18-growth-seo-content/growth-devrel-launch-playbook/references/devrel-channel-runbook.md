# DevRel Technical Launch Channel Runbook

## 1. Channel-Native Tone & Format Matrix
| Channel | Audience Expectation | Optimal Timing (UTC) | Winning Format | Instant Rejection Trigger |
| --- | --- | --- | --- | --- |
| **Show HN** | Deep engineers, skeptical & curious | Tue–Thu `13:00–15:30 UTC` | Repo/live demo URL + candid 200-word maker comment | Hype adjectives, login walls, voting rings |
| **Reddit (r/programming, r/devops, niche subs)** | Peer engineers enforcing strict sub rules | Tue–Thu `14:00–17:00 UTC` | Technical architecture writeup + repo link in context | Pure ad post without technical depth or rule check |
| **X / Bluesky / Mastodon** | Fast-scrolling builders & DevRel peers | Launch morning `14:00 UTC` | 25s crisp terminal/UI video + 4-tweet architecture thread | 15-tweet hype thread with zero runnable demo |
| **Dev.to / Hashnode / Lobste.rs** | Practitioners reading engineering postmortems | Launch Day +2 | Deep-dive engineering article ("How we built X") | Thin press release disguised as a blog post |
| **Product Hunt** | Founders, indie makers, prosumers | Tue–Thu `07:01 UTC` | Visual gallery, concise maker comment, demo video | Spamming cold DMs asking strangers for upvotes |

## 2. T-7 Days Pre-Launch Readiness Gate
Verify every item before posting a single public link:
- [ ] **Hug-of-Death Shield**: Landing page & docs served from CDN/static edge; any interactive live demo enforces IP rate limits and strict daily API spend caps.
- [ ] **60-Second Cold Install Test**: Tested on fresh Linux/macOS/Windows shell with zero local pre-cached state.
- [ ] **Zero-Login Proof**: Visitors can read docs, view a real output example, or run CLI locally without creating an account.
- [ ] **Issue Templates & Good First Issues**: Repo contains `CONTRIBUTING.md`, bug report template, and 3 labeled starter issues to convert visitors into contributors.
- [ ] **Crisp Media Assets**: `1200x630` Open Graph card verified on social debuggers + `20–35s` high-contrast demo recording (`>= 16px` terminal font).

## 3. Show HN Builder Comment Blueprint (`150–250` Words)
Post immediately within 2 minutes of submitting the link using four authentic beats:
1. **The Concrete Origin Scratch**: 2 sentences on the exact real-world pain that forced you to build this.
2. **Under-the-Hood Architecture**: 3–4 bullets on the interesting engineering choices (zero deps, parser choice, storage model, exact tradeoffs).
3. **Honest Limitations Today**: 2 bullets openly admitting what it does NOT support yet (instantly earns engineering credibility).
4. **Specific Feedback Ask**: 1 concrete question inviting peer expertise (e.g., `"Curious how teams running Postgres > 500 GB handle lock timeouts in CI"`).

## 4. Handling Skeptical Launch Comments Gracefully
- **"Why not just use [Existing Tool X]?"**: Praise what `X` does well first, then state the exact 1–2 architectural differences where your tool fits better (and admit when users should stick with `X`).
- **"This broke on Windows / Node 20!"**: Thank them immediately, reproduce locally, push a clean fix commit within 60 minutes, and reply with the commit SHA (turns critics into loyal advocates!).
- **"Isn't this just a thin wrapper?"**: Walk calmly through the non-trivial edge cases solved (linking concrete source files), never taking bait into flamewars.

## 5. Launch KPI Scorecard (Track Beyond Vanity Stars)
| Metric | Funnel Stage | Healthy Target Benchmark |
| --- | --- | --- |
| Visit -> GitHub Star / Bookmark | Curiosity | `5–12%` from Show HN / technical Reddit |
| Star -> Actual CLI / Package Install | Activation | `>= 25%` within 72 hours |
| Install -> Day-7 Repeat Usage / Issue / PR | Early Retention | `>= 10–15%` active at Week 2 |
| Same-Day Bug Fixes Shipped | Community Trust | `>= 2` community-reported papercuts fixed in 24h |
