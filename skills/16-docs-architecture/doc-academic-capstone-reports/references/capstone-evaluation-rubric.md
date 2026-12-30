# Engineering Capstone & IEEE Technical Report Rubric

## 1. Standard 7-Chapter Capstone Blueprint
| Chapter | Recommended Share | Mandatory Evidence Artifacts |
| --- | --- | --- |
| 1. Introduction & Problem Formulation | 10% | Quantified problem gap, numbered Research Objectives (`RO-1..RO-3`), scope boundaries |
| 2. Related Work & Gap Synthesis | 15% | Comparative literature matrix (>= 5 verified works) highlighting exact unaddressed gap |
| 3. System Requirements & Architecture | 15% | FR/NFR table, HLD trust-boundary diagram, Logical ERD / dataflow schematic |
| 4. Methodology & Implementation | 20% | Exact algorithms, design tradeoffs, stack versions, reproducible config table |
| 5. Experimental Evaluation & Ablation | 25% | Baseline comparison table, variance across seeds/runs, latency/memory profile, failure analysis |
| 6. Threats to Validity & Ethics | 10% | Internal/external/construct validity, privacy/license compliance, operational limits |
| 7. Conclusion & Reproducibility Appendix | 5% | Objective-by-objective verification matrix + exact CLI reproduction commands |

## 2. Four-Category Threats to Validity Framework
Every rigorous engineering report addresses all four validity lenses:
- **Internal Validity**: Could data leakage, warm CPU caches, background OS jitter, or hyperparameter asymmetry bias the measured gain?
- **External Validity**: How well do findings generalize beyond the tested dataset, hardware tier, or synthetic workload distribution?
- **Construct Validity**: Do the chosen proxy metrics (e.g., BLEU, synthetic latency, unit test pass rate) genuinely measure real user utility?
- **Conclusion Validity**: Is the sample size `n` and run count sufficient to distinguish true improvement from random noise?

## 3. Experimental Table Formatting Rules
- Bold the best value per metric column ONLY when it exceeds the runner-up beyond reported standard deviation.
- Include direction arrows in column headers: `Macro-F1 (↑)`, `p99 Latency ms (↓)`, `Peak RAM MB (↓)`.
- State hardware and dataset split in the table footnote (`Evaluated on Intel i7-13700H, 32 GB RAM, held-out test split n = 1,200, mean ± std over 5 seeds`).

## 4. Pre-Submission Academic Integrity & Quality Audit
- [ ] Every citation in prose exists in the bibliography and has been verified from real papers provided or retrieved by the author.
- [ ] Every Research Objective (`RO-1..RO-N`) introduced in Chapter 1 maps explicitly to a quantitative result row in Chapter 5.
- [ ] At least one ablation experiment isolates which sub-component contributes the largest gain.
- [ ] At least one qualitative error-analysis table categorizes concrete failure cases (false positives, edge inputs, timeouts).
- [ ] Reproducibility appendix specifies commit SHA, runtime versions, dataset checksum/source, and exact seed arguments.

## 5. Viva Defense & Artifact Reproducibility Checklist
| Artifact Category | Required Evidence in Appendix | Verification Question |
| --- | --- | --- |
| Dataset Provenance | Exact source URL/DOI, license, class counts, split hash | Can an external reviewer verify zero train/test contamination? |
| Code & Environment | Git commit SHA, `requirements.lock` / `package-lock.json`, OS/CPU/GPU | Does a clean container execute the exact evaluation script? |
| Statistical Rigor | Seed list (`[42, 101, 202, 303, 404]`), mean ± std, significance test | Are gains larger than run-to-run variance across seeds? |
| Qualitative Failures | 3–5 categorized error slices with concrete input examples | Does the report honestly diagnose where the system still breaks? |
| Cost & Footprint | Peak VRAM/RAM, disk index size, p50/p95 latency per query | Are accuracy gains evaluated alongside real compute cost? |
