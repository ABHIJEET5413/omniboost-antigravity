# Objective Visual Hierarchy & Nielsen Usability Critique Rubric

Falsifiable audit methodology pairing a 6-pillar quantitative visual rubric (`0–30` points) with Jakob Nielsen's 10 Usability Heuristics and 0–4 severity classification.

## 1. Six-Pillar Quantitative Scoring Rubric (`0–5` Each)

| Pillar | Score `1` (Broken) | Score `3` (Functional, Noisy) | Score `5` (Frontier Clarity) |
| --- | --- | --- | --- |
| 1. Visual Hierarchy | Flat sizes/weights; 3+ competing primary buttons; focal point unclear | Primary heading distinct, but secondary actions compete for eye flow | Unmistakable 3-tier focal order (`Hero/Task -> Supporting Context -> Secondary Actions`); `<= 1` primary CTA per zone |
| 2. Alignment & Grid | Ragged left edges (`4–11px` accidental offsets); misaligned baselines | Macro grid aligns, but icon/text baselines or card footers drift | Razor-sharp shared axis edges, consistent baseline alignment, uniform card footer pinning |
| 3. Contrast & Legibility | Muted gray text `< 3.5:1`, low-contrast input borders, crowded `1.1` line-height | Body meets `4.5:1`, but captions/disabled states/icons drop below `3:1` | Body `>= 7:1` or `>= 4.5:1` with comfortable `1.45–1.6` line-height; borders & controls `>= 3:1` |
| 4. Whitespace & Proximity | Equal gaps everywhere (`16px` inside & outside) or nested border boxes everywhere | Readable margins, occasional ambiguity over which label owns which control | Strict Gestalt proximity (`gap_outer >= 1.5x gap_inner`); whitespace replaces unnecessary divider lines |
| 5. Cognitive Load | Wall of 12+ equal-weight controls, raw internal jargon, > 6 toolbar buttons | Moderate grouping, some redundant status pills or unprioritized metadata | Progressive disclosure (`<= 5` immediate actions), human-language labels, sensible defaults |
| 6. Nielsen Heuristics | Silent async actions, unguarded destructive buttons, cryptic error codes | Standard patterns mostly work; missing undo or inconsistent terminology | Clear system status (`H1`), destructive guardrails (`H5`), recognition over recall (`H6`), recovery (`H9`) |

## 2. Nielsen Severity Scale (`S0–S4`)

| Rating | Label | Action SLA | Concrete Example |
| --- | --- | --- | --- |
| `S4` | Usability Catastrophe | Block release; fix immediately | `"Delete Production DB"` sits adjacent to `"Save"` with identical solid blue styling and zero confirmation |
| `S3` | Major Usability Problem | Fix before launch | Key action hidden below fold or unlabeled icon button forcing trial-and-error clicks |
| `S2` | Minor Usability Problem | Schedule in current sprint | Ragged 12px/16px mixed spacing obscuring which helper text belongs to which input |
| `S1` | Cosmetic Issue | Opportunistic polish | Minor icon vertical baseline drift (`2px`) or inconsistent border radius (`6px` vs `8px`) |
| `S0` | Not a Defect | Do not churn | Deliberate visual density choice validated by domain expert workflow |

## 3. Nielsen H1–H10 Mapping to Concrete UI/CSS Audits

| Heuristic | Audit Question | Common Visual/UX Failure | Concrete Structural Fix |
| --- | --- | --- | --- |
| **H1** Visibility of System Status | Does the user always know active mode, saved state, and pending work? | Unsaved changes look identical to saved state; missing active nav indicator | Add explicit `"Unsaved changes"` pill, active `2px` nav rail + `aria-current="page"`, inline saving state |
| **H2** Match System & Real World | Do labels match user mental models? | `"Revoke OAuth2 Bearer Token Principal"` instead of `"Revoke API Key"` | Replace internal schema terms with task-domain verbs and human timestamps (`"2 hours ago"`) |
| **H3** User Control & Freedom | Can users cancel, undo, or exit cleanly? | Modals missing close/Escape; irreversible toggles without undo | Add Escape/Cancel exits, 5-second undo toast on archive, non-destructive preview steps |
| **H4** Consistency & Standards | Do identical actions look and sit consistently? | `"Save"` on left in modal A and right in modal B; mixed icon stroke widths | Standardize footer button order (`Secondary Left / Primary Right` in dialogs), unify variant tokens |
| **H5** Error Prevention | Are dangerous or irreversible choices physically separated and guarded? | Destructive delete shares button cluster with primary save | Isolate danger zone in bottom tinted container (`margin-top: 2.5rem`), require typed confirmation for irreversible deletes |
| **H6** Recognition Rather Than Recall | Are rules, units, and current selections visible in place? | User must remember valid format or which filter is active | Display active filter chips, inline units (`"ms"`, `"USD"`), and persistent format hints |
| **H8** Aesthetic & Minimalist Design | Does every pixel earn its attention cost? | 4 nested bordered containers (`card > box > well > bordered row`) | Strip redundant borders; rely on 1 subtle surface elevation step + generous `24px–32px` section rhythm |

## 4. Defect-to-CSS Quick Remediation Table

| Observed Visual Flaw | Root Cause | Drop-In CSS/Layout Remedy |
| --- | --- | --- |
| Competing CTAs ("Everything shouts") | Multiple solid brand-color buttons in one panel | Reserve `bg-brand-600 text-white` for 1 action; downgrade siblings to `border` or ghost text buttons |
| Claustrophobic, "sticky" sections | `gap_outer === gap_inner` (e.g., `16px` everywhere) | Tighten label-to-input to `6px`, field-to-field to `16px`, section-to-section to `32px` (`2x` ratio) |
| Floating/ambiguous labels | Equal margin above and below section headings (`margin: 16px 0`) | Set `margin-top: 2rem; margin-bottom: 0.75rem;` so headings bond visually to the content beneath them |
| Misaligned data rows & numbers | Proportional digits shifting columns horizontally | Apply `font-variant-numeric: tabular-nums; text-align: right;` on all numeric/date table columns |
| Excess visual noise ("Boxitis") | Heavy `#cbd5e1` borders around every micro-widget | Replace inner borders with `1px solid oklch(0 0 0 / 0.06)` dividers or `gap: 1.5rem` whitespace |

## 5. Cognitive Load & Ergonomic Laws Verification

Pair heuristic scoring with four falsifiable human-factors metrics during every UI teardown:

| Ergonomic Law | Concrete Metric to Measure | Failure Threshold | Remediation Pattern |
| --- | --- | --- | --- |
| **Hick-Hyman Law** (Decision Latency) | Uncategorized simultaneous actions in one bar or menu | `> 6` flat ungrouped choices | Split into `1` primary CTA, `<= 3` secondary buttons, and an `"More actions"` overflow menu |
| **Fitts's Law** (Target Acquisition) | Hit-box area and cursor distance between related controls | Interactive target `< 36x36px` (desktop) or `< 44x44px` (touch) | Expand clickable padding to `min-h-11` and anchor destructive buttons away from frequent saves |
| **Law of Common Region & Proximity** | Ratio of inter-group gap to intra-group gap | `gap_outer / gap_inner < 1.5` | Enforce explicit spacing scale steps (`6px` label -> `16px` sibling -> `32px` section) |
| **Working Memory Chunking** | Concurrent ungrouped metadata badges per card/table row | `> 4` badges or `> 6` columns without horizontal priority | Demote low-frequency attributes into expandable drawers or secondary detail columns |

### Five-Second Squint Audit Protocol
1. Apply `filter: blur(5px)` in DevTools or squint at a `50%` zoomed screenshot of the target screen.
2. Rank the top three high-contrast blobs visible under blur (`#1`, `#2`, `#3`).
3. Confirm Blob `#1` corresponds to the primary heading or primary CTA—if a marketing banner, heavy border grid, or destructive red button dominates Blob `#1`, flag an `S3` Visual Hierarchy defect and rebalance weight/contrast tokens immediately.

