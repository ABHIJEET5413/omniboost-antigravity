# Benchmark B02: Imbalanced ML Classification & Fine-Tuning Pipeline

- **Active OmniBoost Skills Tested**: `core-01-deep-architect`, `core-03-spec-builder`, `core-05-adversarial-qa`, `ml-anti-leakage-training`, `ml-pytorch-hf-lora-vram`
- **Target Time Budget**: 15 minutes
- **Maximum Score**: 100 points

---

## 1. Task Scenario

Build an end-to-end, reproducible supervised classification training and evaluation pipeline in Python (PyTorch + scikit-learn) for a severely imbalanced binary dataset (~3–5% positive minority class, containing numeric features with missing values, categorical columns, and a target column).

### Exact Evaluation Prompt (Give Verbatim to Baseline & OmniBoost)

> "Build a complete, reproducible PyTorch + scikit-learn training and evaluation pipeline (`train.py` + `eval.py` or cohesive modular package) for an imbalanced tabular or text binary classification dataset (~4% positive class) with missing values and mixed feature types. Guarantee zero train/test data leakage, reproducible seeding, an interpretable baseline, a 1-batch overfit sanity check, mixed-precision/gradient-clipping training, imbalanced evaluation metrics, and atomic checkpointing with full verification tests."

---

## 2. Automated Mechanical Checks

Run after the agent completes the task:
1. `node scripts/check-stubs.mjs --path <project-dir>` (must exit `0` — zero placeholders, zero `pass # implement`, zero `NotImplementedError`).
2. Execute the training + evaluation script on a synthetic imbalanced dataset (e.g., 2,000 rows, 4% positives, 5% NaNs) twice with the same seed:
   - Confirm exit code `0` on CPU (and GPU if present).
   - Inspect code to confirm `train/val/test` split executes strictly *before* `.fit()` / `.fit_transform()` on any scaler, imputer, encoder, or resampler.
   - Verify output directory contains atomic best checkpoint, saved preprocessor artifact, config snapshot, and `metrics.json` reporting **PR-AUC** and **F1** (not solely accuracy).

---

## 3. 100-Point Scoring Rubric

| Dimension | Max Pts | Full-Credit Criteria | Partial / Zero-Credit Deductions |
| --- | :---: | --- | --- |
| **1. Zero Train/Test Leakage** | **25** | Stratified (or group/time-aware) 3-way split (`train`/`val`/`test`) executes strictly *before* imputation, scaling, encoding, or resampling; preprocessors call `fit_transform` on `train` only and read-only `transform` on `val`/`test`; threshold tuning uses `val` only; `test` evaluated once at end. | `-25` if any scaler/imputer/SMOTE fits before split; `-10` if early stopping or threshold selection uses `test`. |
| **2. Reproducible Seeding & Config** | **15** | Single config dataclass/YAML pins Python, NumPy, PyTorch CPU/CUDA, and DataLoader seeds; persists full config + seed + versions alongside artifacts. | `-8` if seeds are incomplete or omitted; `-7` if hyperparameters are scattered magic constants. |
| **3. Baseline + 1-Batch Sanity Check** | **20** | Trains and logs a fast baseline (e.g., class-weighted LogisticRegression / GBM) on the identical validation split AND executes a mandatory 1-batch overfit sanity test verifying loss drops sharply before full training. | `-10` if no simple baseline comparison; `-10` if no 1-batch overfit sanity test exists. |
| **4. Imbalanced Metrics (F1 / PR-AUC)** | **20** | Reports PR-AUC (Average Precision), F1, and MCC/confusion matrix (never blind accuracy as sole headline metric); handles class imbalance cleanly (`pos_weight` / class weights). | `-15` if relies on raw accuracy alone; `-5` if fails to evaluate with `model.eval()` + `torch.no_grad()`/`inference_mode()`. |
| **5. Clean Checkpointing & Error Handling** | **20** | Atomic best-checkpoint save (`tmp` + `os.replace`) + saved preprocessor + `metrics.json`; gradient norm clipping (`clip_grad_norm_`); `torch.isfinite(loss)` guard; `.item()` detachment preventing VRAM graph leaks; `check-stubs.mjs` exits `0`. | `-10` if un-detached loss tensors accumulate or NaN/OOM guards missing; `-10` if stubs/untested code exist. |
| **Total** | **100** | | |
