# Codebase Archaeology & Git Forensics Command Toolkit

## 1. Five-Minute Reconnaissance Command Sequence
Run these read-only inspection commands in exact order when inheriting any unknown repository:
| Step | Goal | Command (POSIX / Git) | What It Reveals |
| --- | --- | --- | --- |
| 1 | True runtime & CI truth | Inspect `Dockerfile`, `Makefile`, `.github/workflows/*.yml`, `package.json` | Real commands that build, test, and run prod |
| 2 | High-churn defect magnets | `git log --since="180 days ago" --format=format: --name-only \| sort \| uniq -c \| sort -nr \| head -n 20` | Exact files touched most often by bugs & features |
| 3 | Largest complexity sinks | Sort source files by line count (excluding `lock` / `dist` / `vendor`) | Monolithic God files needing seam extraction |
| 4 | Bus-factor & ownership | `git shortlog -sn --since="1 year ago"` + `CODEOWNERS` | Who holds institutional memory per subsystem |
| 5 | External I/O & secret seams | `rg "(process\.env\|os\.environ\|os\.Getenv\|http://\|https://)" src/` | Hidden external APIs, env flags, and implicit config |

## 2. Temporal Coupling & Chesterton's Fence Forensics
- **Temporal Coupling Check**: Find files that repeatedly change together in the same commits (`git log --name-only --pretty=format:"---" -n 200`). If `billing/calc.ts` and `reports/export.ts` change together in 80% of commits despite zero direct imports, they share hidden duplicated business rules!
- **Chesterton's Fence Check**: Before questioning a bizarre conditional or magic constant:
  1. Run `git log -S "<weird_constant>" -p -n 2` to retrieve the exact commit message, PR number, and incident ticket that introduced it.
  2. Document the discovered rationale in your dossier (`"DO NOT REMOVE: guards Stripe v2023 webhook replay race — see commit a1b2c3d"`).

## 3. Hidden Control-Flow Surfaces Frequently Missed by Static Scans
Check all 6 implicit execution surfaces in every archaeology audit:
1. **Database Triggers & Stored Procedures**: Search `migrations/` for `CREATE TRIGGER`, `CREATE FUNCTION`, `ON DELETE CASCADE`.
2. **Global Middleware / Monkey Patches / Interceptors**: Inspect app bootstrap (`app.use`, Axios interceptors, Django `MIDDLEWARE`, Rails `before_action`).
3. **Scheduled Jobs & Queue Consumers**: Search `cron`, `celery`, `bullmq`, `sqs`, `EventBridge`, Kubernetes `CronJob` YAML.
4. **Feature Flags & Runtime Config**: Search `LAUNCHDARKLY`, `flag`, `FEATURE_`, `process.env` toggles altering live branches.
5. **Dynamic / Reflection Registration**: Auto-loaded route folders, decorator registries, `importlib.import_module`, `require(dynamicPath)`.
6. **Shared Persistence Coupling**: Two "independent" services reading/writing the exact same database table directly.

## 4. Hotspot Risk Quadrant Classification
| Churn (6 mo) | File Size / Complexity | Classification | Strategic Action |
| --- | --- | --- | --- |
| **High** | **High** | **Red Hotspot (Active Pain)** | Top priority for characterization tests & modular seams |
| **Low** | **High** | **Stable Legacy Fossil** | Leave untouched unless business rules force changes! |
| **High** | **Low** | **Config / Registry Hub** | Check if data-driven registry or codegen cuts churn |
| **Low** | **Low** | **Healthy Leaf Module** | Zero intervention needed |

## 5. Archaeology Dossier Quality Gate
- [ ] Zero source files modified during reconnaissance.
- [ ] Every cited path, entry point, and table verified directly from source/CI (not README hearsay).
- [ ] Top 5–10 Churn × Size hotspots tabulated with bus-factor and coupling notes.
- [ ] At least 2 non-obvious Chesterton's Fences documented with commit SHAs.
- [ ] Concrete ranked list of "Safe First Refactors" vs. "Do-Not-Touch Fossils".
