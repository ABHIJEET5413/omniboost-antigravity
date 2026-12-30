# Compact `PROJECT_STATE.md` Template (Target: 70–105 Lines, Hard Cap: < 120 Lines)

Copy this exact layout when writing or refreshing `PROJECT_STATE.md` at the repository root.

```markdown
# Project State Ledger

- **Project**: `<Project Name>`
- **Last Updated**: `YYYY-MM-DD`
- **Current Status**: `Phase N — <Short Status>`
- **Active Tier 2 Packs**: `domain-fullstack`, `domain-data-security`
- **Canonical Artifacts**: `docs/SPEC.md` | `docs/SCHEMATICS.md` | `docs/AUDIT_REPORT.md`

## Completed Milestones
- [x] **M1**: Requirements & architecture spec locked (`docs/SPEC.md`)
- [x] **M2**: SRH, HLD, Logical ERD & sequence flows validated (`validate-diagrams.mjs` exit 0)
- [x] **M3**: Core schema & migrations applied (`npm run db:migrate` exit 0)

## In-Progress & Upcoming Queue
- [ ] **M4 (Current)**: Implement billing routes + RBAC guards (<= 3 files/cycle)
- [ ] **M5**: Adversarial pre-handoff audit (`docs/AUDIT_REPORT.md`)

## Key Active Files
| Path | Role |
| --- | --- |
| `db/migrations/001_init.sql` | Normalized core schema + unique idempotency indexes |
| `src/billing/service.mjs` | Atomic credit redemption & invoice aggregation |
| `tests/billing/service.test.mjs` | Concurrency & N+1 regression tests |

## Locked Architecture Decisions (ADRs)
- **ADR-01**: Use PostgreSQL transactional outbox (`FOR UPDATE SKIP LOCKED`) instead of adding Redis/BullMQ (zero dual-write risk, <200 events/min).
- **ADR-02**: Enforce tenant RBAC inside route middleware backed by `workspace_members` lookup—never trust body `workspaceId`.
- **ADR-03**: All mutating billing endpoints require `Idempotency-Key` header with unique DB constraint.

## Last Verified Commands
| Command | Result |
| --- | --- |
| `npm run typecheck && npm run lint` | Exit `0` |
| `npx vitest run` | Exit `0` (24 passed, 0 skipped) |
| `node scripts/check-stubs.mjs` | Exit `0` (0 violations) |

## Open Risks & Assumptions
- **R-01**: Payment webhook secret rotation window not yet tested under concurrent delivery (scheduled in M5).
- **A-01**: Peak invoice burst assumed <= 200 req/min; revisit connection pool if load exceeds 500 req/min.

## Next Exact Action (Fresh Session Entrypoint)
1. Activate `core-03-spec-builder` + `domain-fullstack`.
2. Edit `src/billing/routes.mjs`, `src/billing/schemas.mjs`, and `tests/billing/routes.test.mjs` for M4.
3. Run `npm run typecheck && npx vitest run tests/billing/routes.test.mjs && node scripts/check-stubs.mjs`.
```
