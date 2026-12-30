# Brand Voice, Tone Calibration & Editorial Mechanics System

## 1. Voice vs. Tone Boundary Rule
- **Voice (Immutable Personality)**: Stays constant everywhere — who the brand *is* (e.g., *"A sharp, generous staff engineer sitting beside you"*).
- **Tone (Situational Emotion)**: Shifts deliberately based on the user's stress level and goal right now:
  - User celebrating a launch -> warm, crisp, encouraging.
  - User debugging a `500` error at 2 AM -> zero jokes, calm, ultra-direct, action-first.
  - User reading an outage postmortem -> accountable, transparent, factual, zero spin.

## 2. Six-Surface Situational Tone Matrix
| Surface | User Mental State | Tone Calibration | Exclamation Marks | Humor Allowed? |
| --- | --- | --- | --- | --- |
| **Marketing / Hero** | Skeptical, scanning fast | Confident, concrete, proof-led | `0` | Dry wit only, never puns |
| **Technical Docs** | Focused, solving a task | Neutral, precise, imperative | `0` | No |
| **UI Empty State** | Unsure what to do next | Helpful, brief, single next action | `0` | Subtle warmth only |
| **UI / CLI Error** | Frustrated, blocked | Calm, clear cause + exact fix command | `0` | **Strictly Forbidden** |
| **Incident / Apology** | Anxious, impacted | Direct, accountable, timestamped facts | `0` | **Strictly Forbidden** |
| **Launch / Social** | Curious, browsing | Conversational, candid about tradeoffs | Max `1` per post | Light self-aware wit |

## 3. Standard Technical Editorial Mechanics
Lock these 8 mechanical rules so docs, UI, and marketing read like one cohesive product:
1. **Headings**: Sentence case everywhere (`Set up webhook signing`, NOT `Set Up Webhook Signing`).
2. **Active Voice**: Prefer `"SchemaGuard checks your SQL"` over `"Your SQL is checked by SchemaGuard"`.
3. **Numbers**: Use numerals for quantities, metrics, steps, and time (`3 steps`, `14 days`, `400 ms`).
4. **Punctuation**: Always use the Oxford comma (`logs, traces, and metrics`); omit trailing periods on short UI button labels and `<= 5`-word list fragments.
5. **Pronouns**: Address the reader directly as `"you"`; refer to the product team consistently as `"we"` (never third-person corporate `"the company"`).
6. **Inclusive Technical Language**: Use `allowlist/denylist`, `primary/replica`, `placeholder/synthetic` instead of dated metaphors.
7. **Minimizing Adverbs**: Ban `"simply"`, `"just"`, `"obviously"`, and `"easily"` in technical instructions.
8. **Acronyms**: Spell out uncommon acronyms on first use per page; keep universal ones (`API`, `SQL`, `CLI`, `URL`, `HTTP`) bare.

## 4. Ten-Second Editorial Lint Checklist (For Humans & AI Agents)
- [ ] Does the first sentence state the concrete point instead of warming up with throat-clearing filler?
- [ ] Would a skeptical senior practitioner trust this sentence, or does it sound like a press release?
- [ ] Are zero banned clichés (`supercharge`, `seamless`, `unlock`, `delve`, `next-gen`) present?
- [ ] In error/incident copy, does the reader immediately learn **what happened** and **what to do next**?
- [ ] Do product/feature capitalization and heading case match the Canonical Glossary?
