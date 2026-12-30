# Worked Example: Build-vs-Buy Authentication Decision Matrix (Series A B2B SaaS)

## Input Request
> "Evaluate authentication choices for a 6-engineer B2B SaaS product scaling from `500` to `25,000` Monthly Active Users (`MAU`) over 24 months, needing Google OAuth, email/password, MFA, multi-tenant orgs, and Enterprise SAML SSO within 12 months. Compare: (1) Build custom in Postgres/Lucia-style auth, (2) Clerk, (3) Auth0, and (4) Self-hosted Keycloak."

## Frontier-Grade Output (`docs/decisions/auth-stack-tradeoff-matrix.md`)

### 1. Stage 1 — Hard Dealbreaker Gates (`PASS` / `FAIL`)
| Gate ID | Mandatory Requirement | Custom Build | Clerk | Auth0 | Self-Hosted Keycloak |
| --- | --- | --- | --- | --- | --- |
| `G-01` | Supports multi-tenant orgs + SAML SSO within 12m | PASS (high build effort) | PASS | PASS | PASS |
| `G-02` | `<= 2` eng-weeks to launch core v1 auth (`deadline`) | **FAIL** (`~4–5` wks w/ MFA + security audit) | PASS (`2–3` days) | PASS (`3–5` days) | **BORDERLINE** (`~2` wks w/ HA infra + theming) |
| `G-03` | 24-month cash + ops TCO `<= $35,000/yr` at 25k MAU | PASS (`~$18k` eng maint) | PASS (`~$6k–$12k` `[CHECK QUOTE]`) | PASS (`~$15k–$28k` B2B SAML `[CHECK]`) | PASS (`~$4k` infra + `~$14k` ops) |

*(Note: **Custom Build** fails `G-02` hard launch deadline; retained below strictly as a baseline reference for sensitivity comparison.)*

### 2. Stage 2 — Weighted Decision Matrix (Weights Locked Before Scoring = `100%`)
| Criterion | Weight | Custom Build *(Gate Fail Ref)* | Clerk | Auth0 | Self-Hosted Keycloak |
| --- | --- | --- | --- | --- | --- |
| **1. Time-to-Launch & DX** (`5 = < 3d`, `1 = > 4w`) | **25%** | `1` (`~4.5` wks + audit) | `5` (`2` days Next.js SDK + prebuilt org UI) | `4` (`4` days; more boilerplate for orgs) | `2` (`~2` wks Helm/HA/JVM + custom UI theme) |
| **2. 24-Mo TCO @ 25k MAU + SAML** (`5 = < $8k`, `1 = > $40k`) | **25%** | `4` (`$0` vendor; ongoing security patch hrs) | `4` (`~$7k–$11k/yr` est. incl. B2B SSO `[VERIFY]`) | `2` (`~$22k+/yr` B2B Enterprise SSO cliffs `[VERIFY]`) | `3` (`~$3k` cloud + `~6h/mo` SRE upgrades) |
| **3. Enterprise B2B Depth (SAML/SCIM/RBAC)** | **20%** | `2` (must build & maintain SAML/SCIM parsers) | `4` (clean org switcher + SAML/SCIM) | `5` (deepest enterprise rules & legacy protocols) | `5` (full SAML/OIDC/LDAP parity) |
| **4. Operational & Security Burden** (`5 = zero ops`) | **15%** | `2` (team owns CVE patching, brute-force, MFA) | `5` (fully managed) | `5` (fully managed) | `2` (JVM patching, Postgres HA, backup toil) |
| **5. Data Ownership & Reversibility** (`5 = zero lock-in`) | **15%** | `5` (100% owned Postgres tables) | `3` (standard JWT + password-hash export supported) | `3` (user export supported; custom Actions lock-in) | `5` (open-source self-owned DB) |
| **Weighted Total (`max 5.00`)** | **100%** | **`2.65`** *(Disqualified)* | **`4.30` (#1)** | **`3.65` (#2)** | **`3.30` (#3)** |

### 3. Sensitivity & Perturbation Audit
- **Margin**: Clerk (`4.30`) leads Auth0 (`3.65`) by **`+0.65` points** (`>= 0.50` clear-winner threshold) and Keycloak (`3.30`) by **`+1.00` point**.
- **Stress Perturbation**: Even if we shift `+10%` weight from `Time-to-Launch` directly into `Data Ownership & Reversibility` (`15% -> 25%`), Clerk drops only `4.30 -> 4.10` while Keycloak rises `3.30 -> 3.60` — **Clerk still wins by `+0.50`**.
- **Single Unverified Variable (`[VERIFY]`)**: Confirm Clerk's exact enterprise SAML/SCIM per-connection pricing quote at 20 enterprise customers (`>= 10` SAML connections) before signing annual terms.

### 4. Recommendation, Accepted Risks & Reversal Trigger
- **Decision**: Adopt **Clerk** wrapped behind a thin internal `src/auth/sessionAdapter.ts` interface (keeping user IDs mapped to our internal `users.id` UUIDs so app code never leaks vendor SDK types across 100 files).
- **Accepted Risks**: External SaaS auth dependency and potential pricing renegotiation above 100k MAU.
- **Reversal Trigger**: Migrate to self-hosted OIDC/Postgres auth via our adapter seam ONLY IF annual auth vendor spend exceeds **`$30,000/year`** OR enterprise customers mandate strictly air-gapped on-premise deployment.

### 5. Adapter Seam & 48-Hour Verification Spike Before Signing Annual Contract
Before signing a 12-month Clerk Pro/Enterprise order form, run a strict 2-day proof-of-concept checking the 3 highest-risk assumptions:
1. **Quote Verification (`[VERIFY]`)**: Obtain written pricing schedule confirming exact cost at `25,000 MAU` + `20` Enterprise SAML connections + `10` SCIM directories so hidden add-on multipliers cannot blow past `$30,000/yr`.
2. **Thin Adapter Seam Proof**: Prototype `src/auth/sessionAdapter.ts` exposing strictly `{ getSessionUser(req), requireOrgRole(req, role) }` returning our internal PostgreSQL `user_id` and `org_id` — confirm zero vendor SDK imports leak into business controllers or SQL queries.
3. **Export & Exit Drill**: Run Clerk's user-export API on `50` synthetic test users verifying `bcrypt`/`argon2` password hashes and external `org_id` mappings export cleanly, proving Type-2 reversibility if our `$30k/yr` trigger ever fires.
4. **Latency Check**: Benchmark JWT JWKS local signature verification overhead (`target <= 1.5 ms p99` with cached public keys, zero network round-trip per API request).

### 6. Pre-Signed Decision Record Summary (Ready for Stakeholder Sign-Off)
- **Deciders**: CTO, Staff Backend Lead, VP Product | **Review Date**: `2026-06-20`
- **Reversibility Tier**: Type-2 Reversible Door (guarded strictly by `src/auth/sessionAdapter.ts` + verified password-hash export drill).
- **12-Month Review Checkpoint**: Re-run Stage-2 TCO row at `10,000 MAU` (`2027-06`) to confirm real invoice trajectory stays under the `$30,000/yr` migration trigger.
