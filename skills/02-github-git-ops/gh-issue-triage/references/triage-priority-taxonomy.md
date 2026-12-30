# Issue Triage Priority Matrix & Orthogonal Label Taxonomy

## 1. Orthogonal Label Schema

Structure repository labels across four non-overlapping namespaces so automation, dashboards, and filters stay predictable:

| Namespace | Purpose | Canonical Label Set | Cardinality |
| --- | --- | --- | --- |
| `type/*` | Nature of the request | `type/bug`, `type/feature`, `type/docs`, `type/perf`, `type/chore` | Exactly 1 |
| `priority/*` | Scheduling urgency & blast radius | `priority/p0`, `priority/p1`, `priority/p2`, `priority/p3` | Exactly 1 (once confirmed) |
| `status/*` | Lifecycle gate | `status/needs-triage`, `status/needs-repro`, `status/confirmed`, `status/blocked`, `status/duplicate`, `status/wontfix` | Exactly 1 |
| `area/*` | Subsystem ownership | `area/cli`, `area/api`, `area/auth`, `area/storage`, `area/ui`, `area/ci` | 1 to 3 |
| Contributor hints | Onboarding discovery | `good first issue`, `help wanted` | Optional (strictly gated) |

## 2. Priority & Severity Grading Matrix

| Priority | Blast Radius & Symptoms | Workaround Availability | Triage Action & Target Response |
| --- | --- | --- | --- |
| `priority/p0` | Data corruption/loss, production outage, broken build on `main`, unmitigated crash affecting >= 25% users | None | Escalate immediately to on-call / CODEOWNERS; block release cut; hotfix path |
| `priority/p1` | Core workflow broken for a meaningful cohort, severe latency/memory regression (> 2x), broken upgrade path | Painful or manual workaround only | Reproduce on `main`; schedule in active milestone / next patch release |
| `priority/p2` | Edge-case defect, non-critical UI layout defect, helpful UX/DX enhancement with clear demand | Clean workaround exists | Mark `status/confirmed`; place in prioritized backlog or scope for contributors |
| `priority/p3` | Cosmetic typo, niche platform quirk, speculative polish or low-impact request | Trivial workaround or optional | Keep in icebox or mark `help wanted`; avoid distracting sprint focus |

## 3. Minimal Reproducible Example (MRE) Verification Gate

A bug report passes `status/needs-repro` -> `status/confirmed` only when all four artifacts are present and verified:

1. **Environment Fingerprint**: Exact library/CLI version (not "latest"), runtime version (`node -v`, `python --version`), and OS/arch.
2. **Isolated Reproducer**: Standalone script, failing unit test, or exact CLI command sequence (`<= 40` lines) free of private enterprise wrappers or unrelated plugins.
3. **Observed Failure**: Verbatim exit code, stack trace, HTTP response payload, or screenshot (never paraphrased as "it crashed").
4. **Expected Contract**: Exact documented behavior or assertion that should have succeeded instead.

## 4. `good first issue` Qualification Checklist

Before applying `good first issue`, verify all six conditions hold true:

- [ ] **Bounded File Footprint**: Solvable in `<= 3` source/test files with zero cross-service coordination.
- [ ] **Zero Breaking Risk**: Does not alter wire protocols, public database schemas, or authentication invariants.
- [ ] **Deterministic Verification**: Local test suite runs cleanly in `< 60s` with no paid cloud credentials required.
- [ ] **Starter Pointers Provided**: Comment names exact file paths and symbol names where the change belongs.
- [ ] **Falsifiable Acceptance Criteria**: Lists 2–4 concrete assertions defining "done".
- [ ] **No Unsettled Design Debate**: Maintainers already agree on the exact desired behavior and API shape.

## 5. `gh` CLI Triage Command Reference

```bash
# Search duplicates across open AND closed issues by exact error token
gh issue list --state all --limit 30 --search '"ERR_INVALID_CONFIG" in:title,body'

# Inspect an untriaged issue in structured JSON
gh issue view 842 --json number,title,author,labels,body,comments

# Transition a verified bug from needs-triage to confirmed P1
gh issue edit 842 \
  --remove-label "status/needs-triage" \
  --add-label "type/bug,priority/p1,status/confirmed,area/cli" \
  --milestone "v2.4.0"

# Close a duplicate with canonical reason "not planned"
gh issue comment 849 --body "Duplicate of #842 (same Windows CRLF parser crash). Tracking environment details there."
gh issue close 849 --reason "not planned"
gh issue edit 849 --remove-label "status/needs-triage" --add-label "status/duplicate"
```
