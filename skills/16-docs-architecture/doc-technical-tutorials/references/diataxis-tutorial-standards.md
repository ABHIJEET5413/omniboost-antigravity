# Diataxis Tutorial & Technical Writing Standards

## 1. Diataxis Four-Quadrant Boundary Table
Never mix incompatible documentation modes in a single page:
| Mode | Reader State | Goal | Include | Exclude |
| --- | --- | --- | --- | --- |
| **Tutorial** | Studying / beginner | Safe guided win end-to-end | Exact commands, pinned versions, checkpoints | Option matrices, architecture debates |
| **How-To Guide** | Working / focused | Solve specific real-world problem | Preconditions, targeted steps, rollback | Beginner intro to the whole tool |
| **Reference** | Coding / looking up | Accurate dry facts | Types, limits, error codes, defaults | Narrative coaching or opinionated recipes |
| **Explanation** | Reflecting / designing | Build deep mental model | Tradeoffs, history, diagrams, analogies | Step-by-step installation scripts |

## 2. Progressive Checkpoint Pacing Rule
Structure a 15–25 minute tutorial into five reliable beats:
1. **Scaffold (2–3 min)**: Initialize folder, install pinned deps, confirm tool version prints cleanly.
2. **Minimum Walking Skeleton (4–5 min)**: Build the smallest runnable slice (e.g., `/health` returning `200 OK`) and verify via `curl` or test runner.
3. **Core Mechanism (5–7 min)**: Implement the main concept the tutorial teaches, using explicit filenames and complete imports.
4. **Edge-Case Proof (3–5 min)**: Trigger a deliberate failure or boundary condition (e.g., `429 Too Many Requests` or invalid payload) so the reader sees the guardrail work live.
5. **Teardown & Next Paths (1–2 min)**: Stop local processes/containers and link 2–3 next how-to or reference pages.

## 3. Code Snippet Quality Rubric
- **Complete Imports**: Every newly created file includes its full import header; zero implied global identifiers.
- **Exact File Labels**: Annotate the top of every block (`// File: src/middleware/limit.js`) so readers never paste into the wrong file.
- **Copy-Paste Friendly Commands**: Never prefix terminal commands with `$ ` or `PS> ` inside fenced code blocks when users click GitHub's "Copy" button.
- **Separate Command vs. Output**: Put the command to run in one `bash` block and the expected output in a separate labeled `text` block.

## 4. Technical Editing Checklist (Pre-Publish)
- [ ] Zero occurrences of minimizing words ("simply", "just", "obviously", "trivial", "merely").
- [ ] Every external tool or package specifies an exact tested version.
- [ ] Every step includes a concrete "Verify" command and trimmed expected output.
- [ ] A fresh developer following only the text (with zero prior knowledge of the author's machine) reaches the final working output.
- [ ] Paid cloud or local Docker resources have an explicit final cleanup command.

## 5. Common Learner Drop-Off Points & Troubleshooting Callouts
| Drop-Off Trigger | Reader Experience | Prevention Pattern in Tutorial |
| --- | --- | --- |
| Port already in use (`EADDRINUSE`) | Server crashes on Step 3 | Document `PORT=3051` override or port check command right below start step |
| Missing ESM/module setting | `SyntaxError: Cannot use import` | Set `"type": "module"` explicitly in Step 1 and verify with `node -v` |
| Stale copy-paste indentation | YAML or Python parse error | Provide complete file contents per checkpoint with filename banner |
| Silent empty output | `curl` prints nothing, reader unsure | Use `-i` or explicit HTTP status print so success is visually unmistakable |
| Platform path mismatch | Unix `rm -rf` fails in PowerShell | Prefer cross-platform Node/Python commands or label macOS/Linux vs. Windows tabs |
