# Anti-Leakage Splits & Task-Appropriate Evaluation Playbook

## 1. Choosing the Correct Split Strategy

Using naive random `train_test_split` silently destroys generalization whenever data has class skew, grouped subjects, or time dependence:

| Data Topology | Mandatory Split Method | Why Naive Random Split Leaks |
| --- | --- | --- |
| Imbalanced tabular/text (`i.i.d.`) | `StratifiedShuffleSplit` / `StratifiedKFold` | Random split can leave too few minority examples in val/test |
| Multi-record entities (users, patients, repos) | `StratifiedGroupKFold` / `GroupShuffleSplit` | Same user/patient appearing in train and test lets the model memorize identity instead of signal |
| Time-ordered events (fraud, churn, forecasting) | Chronological cutoff (`T_train < T_val < T_test`) + embargo gap | Future statistics and trends leak backward into past predictions |
| Duplicate or near-duplicate text/images | Deduplicate *before* splitting (MinHash / exact hash) | Identical samples split across train and test inflate test metrics artificially |

## 2. The Seven Silent Data Leakage Traps

Audit every pipeline against all seven traps before running training:
1. **Pre-Split Scaling/Imputation**: Computing mean/std/median on the whole dataframe leaks test distribution statistics into training. Always wrap transforms inside `sklearn.pipeline.Pipeline` / `ColumnTransformer` fitted ONLY on `X_train`.
2. **Pre-Split Oversampling (SMOTE)**: Generating synthetic minority samples before splitting places near-clones of validation records inside training. Apply resampling strictly inside each training fold.
3. **Target Encoding Outside CV**: Fit target encoders out-of-fold on training data only.
4. **Post-Outcome Feature Leakage**: Exclude columns recorded *after* the prediction timestamp (e.g., `refund_issued_at` when predicting checkout fraud).
5. **Group ID Leakage**: Verify `set(train_groups).isdisjoint(val_groups)` and `set(train_groups).isdisjoint(test_groups)` with an explicit `assert` in code.
6. **Early Stopping on Test Set**: Select epochs, thresholds, and hyperparameters strictly on `validation`; touch `test` exactly once after freezing the pipeline.
7. **Threshold Tuning on Test Set**: Pick the classification probability threshold (e.g., maximizing F1 or achieving Recall@1%FPR) on `validation`, then apply that fixed threshold to `test`.

## 3. Task-Appropriate Metric Selection Matrix

| ML Task | Primary Metrics (Required) | Forbidden Standalone Metric |
| --- | --- | --- |
| Imbalanced Binary Classification (<25% positive) | **PR-AUC (Average Precision)**, **F1**, **Recall@Fixed-FPR**, **MCC** | Raw Accuracy (a constant all-zero classifier gets 99.6% accuracy on 0.4% fraud!) |
| Multi-Class Imbalanced Classification | **Macro-F1**, **Balanced Accuracy**, per-class confusion matrix | Micro-Accuracy alone |
| Regression | **MAE**, **RMSE**, **R^2**, error distribution across target deciles | Single global MSE hiding extreme outlier skew |
| Object Detection | **mAP@0.5:0.95**, per-class AP, inference latency (ms/frame) | Raw box count or training loss |
| LLM / Causal LM Fine-Tuning | **Held-out Perplexity** + **Task-specific exact/rubric eval** + format validity rate | Training loss alone |

## 4. Mandatory Sanity Checks Before Full Runs

1. **Deterministic Seed Verification**: Two consecutive 2-step dry runs with the same seed produce identical initial loss within floating-point tolerance (`< 1e-5`).
2. **1-Batch Overfit Test**: Freeze 1 mini-batch, disable dropout/weight decay, train 50–200 steps. Loss MUST collapse cleanly (e.g., `> 90%` drop). Failure proves a bug in loss function, label alignment, optimizer step, or frozen gradients.
3. **Dummy / Linear Baseline**: Verify your deep model meaningfully beats both a DummyClassifier and a fast regularized linear/tree baseline on the identical validation split.
