# Worked Example: Self-Serve Bulk Team Invitations PRD

## Input Request
> "Write a crisp PRD with Gherkin acceptance criteria for adding bulk email team invitations (with role assignment and seat-limit enforcement) to a B2B SaaS workspace currently requiring admins to invite teammates one by one."

## Frontier-Grade Output (`docs/prd/bulk-team-invitations.md`)

```markdown
# PRD: Self-Serve Bulk Workspace Invitations

- **Owner**: Product Lead (Growth & Collaboration) | **Target Release**: Q3 Sprint 14
- **Status**: Ready for Engineering Design

## 1. Problem & Success Metrics
Workspace Admins onboarding teams of 10+ members must submit the single-email invite form repeatedly, causing `41%` of newly created B2B workspaces to invite fewer than 3 teammates during their first 7 days (`[Source: Amplitude Q2 Onboarding Funnel]`). Adding bulk invite entry with clear role & seat-cap feedback removes multi-seat setup friction.
- **Primary Metric**: Raise % of paid workspaces inviting `>= 5` members in Week 1 from `28%` to `>= 42%` within 45 days of GA.
- **Secondary Metric**: Reduce median time from workspace creation to 5th accepted invite from `4.2 days` to `<= 24 hours`.
- **Guardrail Counter-Metric**: Email bounce/spam complaint rate MUST stay `<= 0.3%` and billing dispute tickets per 1k upgrades MUST stay `<= +2%`.

## 2. Scope Boundaries
### In-Scope (v1)
- Paste up to `50` comma/newline-separated email addresses OR upload a single-column CSV (`<= 50` rows).
- Assign one workspace role (`Member` or `Viewer`) per batch; `Admin` invites stay single-entry with confirmation.
- Pre-submit seat quota check showing remaining seats vs. requested invites, plus partial-error preview before sending.
- Pending-invite table with 7-day expiry countdown, individual `Resend` (rate-limited), and `Revoke`.

### Explicit Non-Goals (Out of Scope)
- SCIM / Okta directory sync (tracked separately under Enterprise Identity Q4).
- Per-row heterogeneous roles inside a single CSV upload (deferred until usage validates demand).
- Custom HTML branding on invitation emails.
- Automatic credit-card seat auto-billing without explicit Admin confirmation.

## 3. Permissions Matrix
| Action | Owner | Admin | Member | Viewer |
| --- | --- | --- | --- | --- |
| Bulk invite `Member` / `Viewer` | Allowed | Allowed | Denied (`403`) | Denied (`403`) |
| Invite `Admin` (single flow only) | Allowed | Allowed | Denied (`403`) | Denied (`403`) |
| Revoke / Resend pending invite | Allowed | Allowed | Denied (`403`) | Denied (`403`) |

## 4. User Stories & Acceptance Criteria

### US-01: Validate & Preview Bulk Email List Before Sending
As a **Workspace Admin**, I want invalid emails, existing members, and seat overages flagged before invites send so I never spam wrong addresses or trigger unexpected charges.
- **AC-1 (Valid Batch)**: **Given** an Admin pastes 12 unique valid emails into a workspace with 15 available seats, **When** they click `Preview Invites`, **Then** the UI displays `12 ready to send`, `0 skipped`, and enables `Send 12 Invites`.
- **AC-2 (Partial Invalid / Duplicate Input)**: **Given** the batch contains 8 valid emails, 2 malformed strings, and 1 already-active member, **When** validated, **Then** the 2 malformed rows highlight inline with reason `"Invalid email syntax"`, the active member is flagged `"Already in workspace"`, and the Admin can either fix inline or proceed with the 8 valid recipients.
- **AC-3 (Seat Limit Overage)**: **Given** the workspace has 3 remaining seats and the Admin pastes 10 valid emails, **When** validated, **Then** `Send Invites` stays disabled, the banner states `"Exceeds plan limit by 7 seats"`, and a non-destructive `Upgrade Seats` link opens billing in a new tab preserving the pasted draft.
- **AC-4 (Unauthorized Caller)**: **Given** a `Member` attempts to access `/settings/members/bulk-invite` or invoke the bulk invite API, **Then** the server returns `403 Forbidden` and sends zero emails.

### US-02: Enforce Batch Cap, Idempotency & Expiry
As a **Workspace Admin**, I want duplicate clicks and stale links handled safely so invitees receive clean onboarding links.
- **AC-1 (Max Batch Size)**: **Given** an Admin uploads a CSV with `51` rows, **When** parsed, **Then** the system rejects the upload cleanly with `"Maximum 50 invites per batch"` without sending partial emails.
- **AC-2 (Duplicate Submit / Pending Deduplication)**: **Given** `alice@acme.test` already has an unexpired pending invite, **When** included in a new bulk batch, **Then** no duplicate invite row or second email is emitted; row status displays `"Already invited"`.
- **AC-3 (Expired Link Recovery)**: **Given** an invitee clicks a link older than `7 days`, **Then** the landing screen explains expiration and offers a `Request New Invite` button notifying the Workspace Admin.

## 5. Telemetry & Phased Rollout
- **Events**: `bulk_invite_previewed` (`valid_count`, `invalid_count`, `seat_blocked`), `bulk_invite_sent` (`sent_count`, `role`, `input_mode`), `workspace_invite_accepted` (`hours_to_accept`).
- **Flag**: `feat_bulk_workspace_invites` -> Internal (`48h`) -> `10%` paid orgs (`5d`) -> `100%` GA.
- **Kill-Switch Trigger**: Auto-disable if email bounce rate exceeds `1.5%` in any 1-hour window or `5xx` error rate on invite endpoint exceeds `1%`.
```
