# Worked Example: Cross-Session State Handoff (`core-06-state-keeper`)

## Input Context

> "We just finished Milestone M3 (PostgreSQL webhook migration, HMAC signer, and SSRF guard) after a 40-turn session. We need to pause and resume Milestone M4 (Admin CRUD routes + RBAC) in a brand-new Antigravity conversation tomorrow with zero context drift."

---

## Frontier-Grade Output (`PROJECT_STATE.md` — 56 Lines, Strictly < 120 Lines)

```markdown
# Project State Ledger

- **Project**: SaaS Outbound Webhooks Platform
- **Last Updated**: 2026-12-07
- **Current Status**: Milestone M3 Complete -> Ready for Milestone M4
- **Active Tier 2 Packs**: `domain-fullstack`, `domain-systems-devops`, `domain-data-security`
- **Canonical Artifacts**: `docs/SPEC.md` | `docs/SCHEMATICS.md` | `docs/AUDIT_REPORT.md` (pending M6)

## Completed Milestones
- [x] **M1**: Architecture spec & tradeoff matrix locked (`docs/SPEC.md`)
- [x] **M2**: SRH, HLD, Logical ERD & retry sequence validated (`validate-diagrams.mjs` exit 0)
- [x] **M3**: Migration `014_webhooks`, HMAC-SHA256 signer & SSRF IP blocklist verified (18 tests green)

## Upcoming Queue
- [ ] **M4 (Next)**: Admin webhook CRUD endpoints + Zod schemas + `OWNER`/`ADMIN` RBAC
- [ ] **M5**: Outbox worker (`FOR UPDATE SKIP LOCKED`), exponential backoff + SIGTERM drain
- [ ] **M6**: Independent adversarial QA (`docs/AUDIT_REPORT.md`) & final release check

## Key Active Files
| Path | Role |
| --- | --- |
| `db/migrations/014_webhooks.up.sql` | `webhook_endpoints` + `webhook_deliveries` + partial pending index |
| `src/webhooks/signer.mjs` | Constant-time HMAC-SHA256 signer + 300s replay window verifier |
| `src/webhooks/ssrfGuard.mjs` | DNS resolution + RFC1918 / loopback / link-local blocklist |
| `tests/webhooks/security.test.mjs` | Signing, replay, and SSRF unit + integration tests |

## Locked Architecture Decisions (ADRs)
- **ADR-01**: PostgreSQL transactional outbox selected over Redis/BullMQ to eliminate dual-write loss and avoid new infra.
- **ADR-02**: Outbound deliveries enforce 5,000 ms timeout, zero HTTP redirects, and post-DNS IP validation (anti-rebinding).
- **ADR-03**: Signing secrets stored encrypted via `WEBHOOK_KMS_KEY` env var (validated at startup); plaintext never logged.

## Last Verified Commands
| Command | Result |
| --- | --- |
| `npm run db:migrate && npm run db:rollback && npm run db:migrate` | Exit `0` |
| `npm run typecheck && npm run lint` | Exit `0` |
| `npx vitest run tests/webhooks/security.test.mjs` | Exit `0` (18 passed, 0 skipped) |
| `node scripts/check-stubs.mjs --path src/webhooks` | Exit `0` (0 violations) |

## Open Risks & Assumptions
- **R-01**: Secret rotation grace period (supporting current + previous secret for 24h) must be enforced in M4 schema.
- **A-01**: Peak delivery rate <= 200 events/min; revisit queue transport only if sustained load > 300/sec.

## Next Exact Action (Fresh Session Entrypoint)
1. Load `core-03-spec-builder` + `domain-fullstack`.
2. Implement M4 across 3 files: `src/webhooks/schemas.mjs`, `src/webhooks/routes.mjs`, `tests/webhooks/routes.test.mjs`.
3. Run `npm run typecheck && npx vitest run tests/webhooks/routes.test.mjs && node scripts/check-stubs.mjs --path src/webhooks`.
```
