---
name: ml-anti-leakage-training
category: 08-ai-ml-llm
tags: [machine-learning, anti-leakage, stratified-split, evaluation, reproducibility]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces split-before-fit anti-leakage boundaries, deterministic RNG seeding,
  baseline-first benchmarking, 1-batch overfit sanity tests, and imbalanced
  classification metrics (PR-AUC, F1, MCC) for supervised ML training pipelines.
  Use when designing train/val/test splitters, scikit-learn or PyTorch tabular
  training loops, imbalanced dataset evaluation harnesses, or leakage audits. Do
  not use when tuning LoRA/QLoRA GPU VRAM budgets (use ml-pytorch-hf-lora-vram),
  building RAG retrieval pipelines (use ai-rag-chunking-retrieval), engineering
  raw feature transforms (use ml-feature-engineering), or deploying drift monitors
  (use ml-mlops-registry-drift).
---

# Domain Pack — Machine Learning & Model Training

Eliminate silent ML failures—train/test leakage, non-reproducible runs, VRAM OOM crashes, misleading accuracy metrics on skewed classes, and unverified training loops—across PyTorch, Hugging Face, LoRA/QLoRA, and scikit-learn workflows.

## Pre-Flight Inspection Gate

Before writing dataset preprocessing or model training code:

1. **Inspect Hardware & Environment**: Verify Python version, PyTorch/CUDA/MPS/CPU device availability, GPU VRAM capacity, installed `transformers`/`peft`/`scikit-learn` versions, and disk space for checkpoints.
2. **Audit Dataset Structure & Label Distribution**: Inspect row count, target class balance, missing-value rates, duplicate rows, entity/group IDs (e.g., `patient_id`, `user_id`), and temporal ordering before choosing a split strategy.
3. **Lock Experiment Config**: Define a single structured config object/YAML containing dataset path/hash, random seed, split ratios, hyperparameters, metric target, and output checkpoint directory.

## Deterministic Execution Protocol

Follow these steps in order (consult [references/anti-leakage-and-eval-playbook.md](references/anti-leakage-and-eval-playbook.md) and [references/pytorch-hf-lora-vram-guide.md](references/pytorch-hf-lora-vram-guide.md)):

1. **Pin Global Random Seeds**:
   - Seed Python `random`, NumPy, PyTorch CPU & CUDA, and DataLoader workers (`worker_init_fn` + `torch.Generator`) from a single config seed. Log exact library versions and git commit hash alongside metrics.
2. **Enforce Split-Before-Fit Leakage Firewall**:
   - Perform **Stratified** (classification), **Group** (multi-row entities), or **Chronological** (time-series) train/val/test splitting *strictly before* any imputation, scaling, encoding, tokenization vocabulary fitting, feature selection, or oversampling (SMOTE).
   - Fit preprocessors on `train` ONLY (`fit_transform(X_train)`), then apply read-only `transform(X_val)` and `transform(X_test)`. Never touch `test` during hyperparameter tuning.
3. **Establish a Simple Baseline First**:
   - Train and evaluate a fast, interpretable baseline (majority/dummy + LogisticRegression / LightGBM / zero-shot prompt) on the exact same validation split to establish a real floor before complex deep training.
4. **Execute Mandatory 1-Batch Overfit Sanity Test (Deep Learning)**:
   - Before launching a full training run, train the model on a single fixed mini-batch (e.g., 16–32 samples) with dropout/augmentation disabled and verify loss drops sharply near zero. If it cannot memorize 1 batch, fix shapes/labels/loss/learning-rate bugs before spending GPU hours.
5. **Configure Stable Training, VRAM Budget & Checkpointing**:
   - Enable AMP mixed precision (`bf16` on Ampere+ or `fp16` with `GradScaler`), gradient accumulation when micro-batch is VRAM-bound, and gradient norm clipping (`max_norm=1.0`).
   - Save best-validation checkpoint, optimizer/scheduler state, fitted preprocessor, and `metrics.json` atomically; guard against `NaN`/`Inf` loss with immediate halt + diagnostic dump.
6. **Evaluate With Task-Appropriate Metrics**:
   - Use **PR-AUC, Macro/Weighted F1, MCC, and calibration/confusion matrix** for imbalanced classification; **mAP** for detection; **perplexity + task evals** for language models; **RMSE + MAE + residual slices** for regression. Evaluate locked `test` split **once** at the end.

## Quantitative & Structural Guardrails

- **Zero Leakage Invariant**: 0 preprocessors, scalers, imputers, encoders, or resamplers may ever call `.fit()` on combined data or `val`/`test` splits.
- **100% Seeded Reproducibility**: Every training entry script sets deterministic seeds and persists full hyperparameters + metrics to disk.
- **Mandatory Baseline + Sanity Gate**: Every DL pipeline records baseline validation score AND passes a 1-batch overfit check before full training.
- **Explicit VRAM & Stability Controls**: Gradient clipping (`max_norm <= 1.0`), explicit `model.eval()` + `torch.no_grad()` during validation, and `.item()` detachment on logged losses (zero graph retention leaks).
- **Never Blind Accuracy**: Accuracy alone is banned whenever minority class prevalence `< 25%`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Scaling, normalizing, imputing, or applying SMOTE to the full dataset prior to `train_test_split`.
- **Strictly Forbidden**: Using accuracy as the sole headline metric on imbalanced classification datasets.
- **Strictly Forbidden**: Tuning hyperparameters or selecting early-stopping checkpoints using the held-out `test` set.
- **Strictly Forbidden**: Accumulating loss tensors directly in Python lists (`losses.append(loss)` without `.item()`), causing silent GPU VRAM leaks.
- **Strictly Forbidden**: Launching multi-hour fine-tuning runs without first verifying a simple baseline and a 1-batch overfit sanity test.

## Progressive References & Worked Example

- Anti-leakage splits & task-appropriate evaluation playbook: [references/anti-leakage-and-eval-playbook.md](references/anti-leakage-and-eval-playbook.md)
- PyTorch, Hugging Face, LoRA/QLoRA & VRAM budget guide: [references/pytorch-hf-lora-vram-guide.md](references/pytorch-hf-lora-vram-guide.md)
- Complete worked example: [examples/imbalanced-classifier-training-example.md](examples/imbalanced-classifier-training-example.md)
