# Worked Example: Complete Brand Voice Charter for a Developer Platform

## Input Request
> "Create an actionable brand voice & tone charter for `SchemaGuard` (a PostgreSQL migration-safety CLI and CI platform used by backend engineers and CTOs), including `This, Not That` pillars, banned vocabulary table, 5 real before/after rewrites, and a compact AI editorial prompt card."

## Frontier-Grade Output (`docs/brand/voice-and-tone-charter.md`)

### 1. Brand Persona Anchor
We write like a **calm, battle-tested Staff Infrastructure Engineer**: generous with hard-won practical knowledge, respectful of the reader's time, candid about tradeoffs, and allergic to hype.

### 2. Core Voice Pillars (`This, Not That`)
| Pillar | We Are... | We Are NOT... | On-Brand Example |
| --- | --- | --- | --- |
| **1. Concrete** | Grounded in real SQL, milliseconds, lock modes, and reproducible outputs. | Vague, futuristic, or full of unprovable adjectives. | `"Blocks ACCESS EXCLUSIVE table rewrites in 4 seconds."` |
| **2. Direct** | Economy of words; put the conclusion and command first. | Curt, condescending, or dismissive of beginners. | `"Add CONCURRENTLY to avoid blocking writes on orders."` |
| **3. Candid** | Honest about edge cases, limitations, and when another tool fits better. | Defensive, spin-heavy, or claiming 100% perfection. | `"Static analysis cannot inspect dynamic PL/pgSQL EXECUTE strings yet."` |
| **4. Composed** | Steady under pressure—especially during outages and CI failures. | Panicky, cutesy, or sarcastic when something breaks. | `"Check failed on line 14: lock timeout unset. Run with --fix to inspect patch."` |

### 3. Vocabulary Allow / Deny Dictionary
| Strictly Avoid (Off-Brand) | Use Instead (On-Brand) |
| --- | --- |
| `Supercharge / revolutionize your DB` | `Catch unsafe migrations before merge` |
| `Seamlessly integrates` | `Runs in one 6-line GitHub Action step` |
| `Oopsie! Something went wrong :(` | `Connection timed out after 5s — check proxy settings` |
| `Simply / just add the flag` | `Pass --strict to fail CI on warnings` |
| `Enterprise-grade security` | `Zero production DB credentials; runs locally in CI` |
| `Game-changing / next-gen` | *(Delete entirely; cite the measured benchmark)* |
| `Users / customers` (in CLI output) | `you` / `your repository` |
| `Master / slave database` | `primary / replica` |
| `Whitelist / blacklist` | `allowlist / denylist` |
| `Leverage / utilize` | `use` |

### 4. Five Side-by-Side Before -> After Rewrites
1. **Homepage Hero**:
   - *Before*: `"Revolutionize your database DevOps seamlessly with our next-gen AI migration platform!"`
   - *After*: `"Catch locking Postgres migrations in CI before they freeze production."` *(Concrete mechanism + zero buzzwords.)*
2. **CLI Error Message**:
   - *Before*: `"Oops! Invalid config file detected. Please check your syntax!"`
   - *After*: `"Config error in .schemaguard.yml (line 8): unknown rule 'no_lock'. Valid rules: run 'schemaguard rules --list'."` *(Exact file, line, and fix command.)*
3. **Dashboard Empty State**:
   - *Before*: `"Nothing to see here yet! Your journey begins soon!"`
   - *After*: `"No migration checks yet. Add the 6-line GitHub Action to inspect your next pull request."` *(Clear next action.)*
4. **Incident Status Update**:
   - *Before*: `"We're experiencing a minor hiccup with some webhook delays—hang tight while our ninjas investigate!"`
   - *After*: `"14:18 UTC — GitHub check status updates are delayed ~4 minutes due to queue backlog. Local CLI checks are unaffected. Next update at 14:35 UTC."` *(Calm, factual, timestamped.)*
5. **Release Note Entry**:
   - *Before*: `"We're thrilled to announce awesome new support for Postgres 17!"`
   - *After*: `"Added PostgreSQL 17 parser support (libpg_query 17.2), covering MERGE ... RETURNING and JSON_TABLE syntax."` *(Specific & scannable.)*

### 5. Copy-Paste AI / Editor Voice Check Card
> **SchemaGuard Editorial Lint**: Use sentence-case headings, active voice, numerals (`4s`, `3 steps`), and Oxford commas. Lead every paragraph with the concrete takeaway or command. Zero exclamation marks in UI/docs/errors, zero jokes in failure/outage copy, zero minimizing words (`just`, `simply`), and zero hype adjectives (`seamless`, `supercharge`, `revolutionary`). Always verify every numeric claim against real logs or mark `[VERIFY]`.
