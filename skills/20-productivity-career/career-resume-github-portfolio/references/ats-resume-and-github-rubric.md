# ATS-Safe Technical Resume & GitHub Portfolio Rubric

## 1. Truthful Quantification Patterns (When You Lack Corporate Revenue Numbers)
Students and engineers often think they have "no metrics" — use these 100% verifiable, measurable engineering proxies instead of fabricating percentages:
| Weak Unquantified Claim | Truthful Verifiable Engineering Proxy (Measure Locally!) |
| --- | --- |
| "Made API faster" | Run `k6`/`wrk` locally: `"Cut p95 response time from 410ms to 38ms on 50k seeded rows via composite B-tree index"` |
| "Wrote good tests" | Read test runner output: `"Achieved 88% branch coverage across 64 automated integration & unit tests in GitHub Actions"` |
| "Built a scalable backend" | State exact load/data scale: `"Processed 12,000 webhook events/min in local load benchmark with 0 dropped jobs"` |
| "Improved code quality" | Count real artifacts: `"Reduced Docker image size from 1.1 GB to 118 MB via multi-stage Alpine build"` |
| "Built a CLI tool" | Measure exact scope: `"Shipped zero-dependency Node.js CLI validating 202 Markdown skills across 6 automated checks in < 1.2s"` |
| "Helped team ship faster" | Count manual steps removed: `"Automated lint, schema validation, and release tagging in CI, eliminating 5 manual pre-release checks"` |

## 2. Weak Duty Bullet -> Strong XYZ Bullet Transformations
| Weak Bullet (Avoid) | Strong XYZ Engineering Bullet |
| --- | --- |
| "Worked on authentication for web app" | "Implemented JWT access/refresh rotation and role-based middleware across 18 REST routes, closing 4 IDOR access gaps verified by integration tests." |
| "Used Docker and GitHub Actions for CI/CD" | "Built multi-stage non-root Docker pipeline and GitHub Actions matrix (Node 20/22), shrinking image size 78% (890 MB -> 195 MB) and catching regressions pre-merge." |
| "Built ML model to classify support tickets" | "Trained leakage-free TF-IDF + LightGBM ticket router across 14,500 labeled tickets, raising macro-F1 from 0.71 baseline to 0.84 with < 12ms CPU inference." |
| "Helped fix database performance bugs" | "Eliminated 6 N+1 ORM queries on order-history endpoints using batch eager loading and `EXPLAIN ANALYZE`, cutting query count from 52 to 2 per request." |

## 3. Single-Column ATS Layout Contract
- **Format**: PDF exported from LaTeX (`Jake's Resume` / clean Typst), Google Docs, or Word — NEVER scanned PNGs or multi-column Canva grids.
- **Fonts**: Standard clean sans/serif (`Inter`, `Calibri`, `Helvetica`, `Computer Modern`, `Georgia`), `10–11pt` body, `0.5–0.7 in` margins.
- **Standard Section Headers**: Strictly `Experience`, `Projects`, `Technical Skills`, `Education` (avoid clever headers like `"My Journey"` or `"Toolbox"` that confuse ATS parsers).
- **Header Links**: Name + City/Remote + Email + Phone + clickable `GitHub`, `LinkedIn`, and `Portfolio` URLs (plain readable text URLs, not hidden image icons).

## 4. Six-Point Flagship GitHub Repository Audit (For Pinned Repos)
Every pinned repository linked from a resume MUST pass all 6 checks within 30 seconds of a hiring manager clicking it:
1. **Crisp Repo Description & Topics**: 1-sentence value summary + `5–8` searchable GitHub topics + live demo link if web app.
2. **Visual Proof Above the Fold**: High-resolution screenshot, terminal GIF, or rendered Mermaid architecture diagram visible without scrolling past 1 screen.
3. **Engineering Tradeoffs Section**: 4–6 bullets explaining *why* you chose Postgres over Mongo, fixed-timestep vs variable, or cache strategy (separates real engineers from tutorial copiers!).
4. **One-Command Local Run & Verification**: Clean `git clone -> run -> test` commands that work cleanly with zero leaked `.env` secrets.
5. **Passing CI Badge & Clean Git History**: Real `.github/workflows/ci.yml` passing green + meaningful commit messages (no 20 commits titled `"fix"` / `"asdf"`).
6. **Zero Dead Boilerplate**: Delete unused template files (`create-react-app` default README, stale comments, `node_modules/`).
