# Active Recall, Spaced Repetition & Feynman Mastery Rules

## 1. Minimum Information Principle (Good vs. Bad Flashcards)
| Weak "Encyclopedia" Card (Forbidden) | Atomic High-Retention Replacement (Required) |
| --- | --- |
| Q: Explain PostgreSQL MVCC and all 4 SQL isolation levels. | Split into 5 atomic cards: (1) How MVCC avoids reader-writer blocks; (2) Which anomaly `Read Committed` still permits; (3) What `Repeatable Read` prevents vs. `Write Skew`; (4) What `Serializable` adds (SSI); (5) Why `VACUUM` is needed. |
| Q: What is the time complexity of heaps? *(Ambiguous!)* | Q: What is the **worst-case** time complexity of `build-heap` (`heapify` from an unsorted array of `N` items) vs. `N` sequential insertions? -> A: `O(N)` for bottom-up `heapify` vs. `O(N log N)` for `N` pushes. |
| Q: List the 6 causes of thrashing. *(Long unanchored list)* | Convert to causal mechanism + cloze: Q: Why does adding more processes during OS thrashing *decrease* CPU utilization? -> A: Working sets exceed RAM -> continuous page faults -> processes block waiting on disk I/O. |

## 2. Four-Level Retrieval Ladder (Target `>= 50%` at Levels 3–4)
1. **Level 1 — Atomic Definition / Fact (`<= 20%`)**: Precise formula, invariant, or threshold.
2. **Level 2 — Discriminative Contrast (`~30%`)**: `"How does X differ from Y under condition Z?"` (destroys exam confusion between siblings!).
3. **Level 3 — Causal Mechanism / Failure Mode (`~30%`)**: `"What breaks if step K is omitted?"` or `"Why does A cause B?"`.
4. **Level 4 — Applied Prediction / Mini-Debug (`~20%`)**: Concrete 4-line code/SQL/math trace asking learner to predict output or spot the single flaw.

## 3. Spaced-Repetition Horizon Schedules
| Horizon | Daily Split | Review Spacing Cadence | Hard Focus Rule |
| --- | --- | --- | --- |
| **Emergency (`3–5` Days to Exam)** | `20%` high-yield gaps / `80%` timed interleaved practice | `4h -> Day 1 -> Day 2 -> Day 4` | Focus strictly on past-paper weak spots & contrasts; skip obscure fringe trivia |
| **Sprint (`2–3` Weeks)** | `20` new cards/day + interleaved problem sets | `Day 1 -> 3 -> 7 -> 14` | End every session with 10-min closed-book blank-sheet Feynman dump |
| **Deep Mastery (`6+` Weeks)** | `15` new cards/day (Anki/FSRS scheduler) | `1d -> 4d -> 10d -> 25d -> 60d` | Build 1 real applied mini-project or teaching note per major module |

## 4. The 4-Step Feynman Gap-Detection Protocol
1. **Explain Simply (Closed-Book)**: Learner writes/speaks a 5-sentence explanation of concept `C` without consulting notes or hiding behind buzzwords.
2. **Pinpoint the Hand-Wave**: Coach highlights the exact phrase where jargon masked a missing causal link (e.g., `"and then the OS handles memory safely"`).
3. **Targeted Micro-Repair**: Supply ONE crisp concrete counterexample or diagram fixing ONLY that broken link.
4. **Re-State + Transfer Test**: Learner re-explains cleanly and answers one novel transfer scenario confirming genuine understanding.

## 5. Anki-Ready Import & Hygiene Checklist
- [ ] Every card tests ONE unambiguous question (`<= 35` words on answer side).
- [ ] Zero verbatim multi-sentence textbook copy-pastes.
- [ ] Every concept cluster contains at least 1 **Compare/Contrast** card and 1 **What Breaks If...** card.
- [ ] Delimiter-safe export (`TAB` or `;` separated, no unescaped newlines) tagged cleanly (`db::isolation`, `os::vm`).
- [ ] Review schedule caps daily new cards (`<= 25/day`) and schedules cumulative interleaved practice.

## 5. Self-Grading Calibration Rubric (Preventing Self-Deception)
Grade every closed-book recall attempt strictly on an honest binary pass/fail scale (`Again` vs. `Good`):
- **Pass (`Good`)**: Recalled the exact causal mechanism, contrast, or edge case cleanly from memory without peeking at hints.
- **Partial / Hand-Waved (`Again`)**: Recognized the answer *after* flipping the card (`"Oh right, I knew that!"`) — that is **recognition**, NOT recall! Always grade `Again` so spaced repetition resurfaces it tomorrow.
- **Card Rewrite Trigger (Leeches)**: Any card failed `>= 4` times (`leech`) is almost always poorly worded or tests 2+ ideas at once -> split immediately into 2 simpler atomic cards plus a concrete counterexample.
- **Interleaving Rule**: Never review a deck sorted strictly in textbook chapter order; enable shuffled mixed-tag review once `>= 2` chapters are unlocked.
