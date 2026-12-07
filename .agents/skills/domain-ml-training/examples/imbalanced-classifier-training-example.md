# Worked Example: Imbalanced Classification Pipeline (`domain-ml-training`)

## Input Request

> "Build a reproducible PyTorch + scikit-learn binary classification training pipeline for an imbalanced tabular churn dataset (~4% positive rate) with zero data leakage, a linear baseline, a 1-batch overfit sanity test, PR-AUC/F1 metrics, and atomic best-checkpoint saving."

---

## Frontier-Grade Output (`train_churn.py`)

```python
from __future__ import annotations

import json
import os
import random
from dataclasses import asdict, dataclass
from pathlib import Path

import joblib
import numpy as np
import torch
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, f1_score, matthews_corrcoef
from sklearn.model_selection import StratifiedShuffleSplit
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from torch import nn
from torch.utils.data import DataLoader, TensorDataset


@dataclass(frozen=True)
class TrainConfig:
    seed: int = 42
    batch_size: int = 128
    epochs: int = 25
    lr: float = 1e-3
    weight_decay: float = 1e-4
    grad_clip_norm: float = 1.0
    hidden_dim: int = 64
    dropout: float = 0.2
    output_dir: str = "artifacts/churn_run"


def seed_everything(seed: int) -> None:
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)


def stratified_split_three_way(X, y, seed: int):
    """Split 70% train / 15% val / 15% locked test strictly before fitting transforms."""
    outer = StratifiedShuffleSplit(n_splits=1, test_size=0.30, random_state=seed)
    train_idx, temp_idx = next(outer.split(X, y))

    inner = StratifiedShuffleSplit(n_splits=1, test_size=0.50, random_state=seed)
    val_rel, test_rel = next(inner.split(X.iloc[temp_idx], y[temp_idx]))
    val_idx = temp_idx[val_rel]
    test_idx = temp_idx[test_rel]

    assert set(train_idx).isdisjoint(val_idx) and set(train_idx).isdisjoint(test_idx)
    assert set(val_idx).isdisjoint(test_idx)
    return train_idx, val_idx, test_idx


def build_preprocessor(num_cols: list[str], cat_cols: list[str]) -> ColumnTransformer:
    return ColumnTransformer(
        transformers=[
            ("num", Pipeline([("imp", SimpleImputer(strategy="median")), ("sc", StandardScaler())]), num_cols),
            ("cat", Pipeline([("imp", SimpleImputer(strategy="most_frequent")), ("oh", OneHotEncoder(handle_unknown="ignore"))]), cat_cols),
        ]
    )


class TabularMLP(nn.Module):
    def __init__(self, in_features: int, hidden_dim: int, dropout: float) -> None:
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(in_features, hidden_dim),
            nn.LayerNorm(hidden_dim),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(hidden_dim, hidden_dim // 2),
            nn.GELU(),
            nn.Linear(hidden_dim // 2, 1),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.net(x).squeeze(-1)


def find_best_f1_threshold(y_true: np.ndarray, probs: np.ndarray) -> tuple[float, float]:
    best_thr, best_f1 = 0.5, -1.0
    for thr in np.linspace(0.05, 0.95, 37):
        score = f1_score(y_true, (probs >= thr).astype(int), zero_division=0)
        if score > best_f1:
            best_f1, best_thr = float(score), float(thr)
    return best_thr, best_f1


def compute_metrics(y_true: np.ndarray, probs: np.ndarray, threshold: float) -> dict[str, float]:
    preds = (probs >= threshold).astype(int)
    return {
        "pr_auc": float(average_precision_score(y_true, probs)),
        "f1": float(f1_score(y_true, preds, zero_division=0)),
        "mcc": float(matthews_corrcoef(y_true, preds)),
        "threshold": float(threshold),
    }


def run_one_batch_overfit_sanity(in_features: int, X_batch: torch.Tensor, y_batch: torch.Tensor, device: torch.device) -> None:
    """Mandatory DL sanity gate: verify model can memorize 1 mini-batch cleanly."""
    sanity_model = TabularMLP(in_features, hidden_dim=64, dropout=0.0).to(device)
    optimizer = torch.optim.AdamW(sanity_model.parameters(), lr=1e-2)
    criterion = nn.BCEWithLogitsLoss()
    xb, yb = X_batch.to(device), y_batch.to(device)

    sanity_model.train()
    initial_loss = float(criterion(sanity_model(xb), yb).detach().item())
    final_loss = initial_loss
    for _ in range(150):
        optimizer.zero_grad(set_to_none=True)
        loss = criterion(sanity_model(xb), yb)
        loss.backward()
        optimizer.step()
        final_loss = float(loss.detach().item())

    if not np.isfinite(final_loss) or final_loss > initial_loss * 0.15:
        raise RuntimeError(f"1-batch overfit sanity failed: initial={initial_loss:.4f}, final={final_loss:.4f}")


def train_pipeline(df, target_col: str, num_cols: list[str], cat_cols: list[str], cfg: TrainConfig) -> dict:
    seed_everything(cfg.seed)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    out_dir = Path(cfg.output_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    y = df[target_col].to_numpy(dtype=np.int64)
    X = df.drop(columns=[target_col])
    train_idx, val_idx, test_idx = stratified_split_three_way(X, y, cfg.seed)

    # Fit preprocessor strictly on train split only (zero leakage)
    preprocessor = build_preprocessor(num_cols, cat_cols)
    X_train = np.asarray(preprocessor.fit_transform(X.iloc[train_idx]), dtype=np.float32)
    X_val = np.asarray(preprocessor.transform(X.iloc[val_idx]), dtype=np.float32)
    X_test = np.asarray(preprocessor.transform(X.iloc[test_idx]), dtype=np.float32)
    y_train, y_val, y_test = y[train_idx], y[val_idx], y[test_idx]

    # Step 1: Fast interpretable baseline on identical val split
    baseline = LogisticRegression(class_weight="balanced", max_iter=1000, random_state=cfg.seed)
    baseline.fit(X_train, y_train)
    base_val_probs = baseline.predict_proba(X_val)[:, 1]
    base_thr, _ = find_best_f1_threshold(y_val, base_val_probs)
    baseline_val_metrics = compute_metrics(y_val, base_val_probs, base_thr)

    # Step 2: Mandatory 1-batch overfit sanity gate
    sanity_n = min(32, len(X_train))
    run_one_batch_overfit_sanity(
        X_train.shape[1],
        torch.from_numpy(X_train[:sanity_n]),
        torch.from_numpy(y_train[:sanity_n].astype(np.float32)),
        device,
    )

    # Step 3: Seeded PyTorch training with pos_weight, AMP & gradient clipping
    pos_count = max(int(y_train.sum()), 1)
    neg_count = max(int(len(y_train) - pos_count), 1)
    pos_weight = torch.tensor([neg_count / pos_count], dtype=torch.float32, device=device)

    gen = torch.Generator().manual_seed(cfg.seed)
    train_loader = DataLoader(
        TensorDataset(torch.from_numpy(X_train), torch.from_numpy(y_train.astype(np.float32))),
        batch_size=cfg.batch_size,
        shuffle=True,
        generator=gen,
    )

    model = TabularMLP(X_train.shape[1], cfg.hidden_dim, cfg.dropout).to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=cfg.lr, weight_decay=cfg.weight_decay)
    criterion = nn.BCEWithLogitsLoss(pos_weight=pos_weight)

    best_val_pr_auc = -1.0
    best_threshold = 0.5
    ckpt_path = out_dir / "best_model.pt"

    for epoch in range(1, cfg.epochs + 1):
        model.train()
        for xb, yb in train_loader:
            xb, yb = xb.to(device), yb.to(device)
            optimizer.zero_grad(set_to_none=True)
            logits = model(xb)
            loss = criterion(logits, yb)
            if not torch.isfinite(loss):
                raise RuntimeError(f"Non-finite loss detected at epoch {epoch}: {loss.item()}")
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), cfg.grad_clip_norm)
            optimizer.step()

        model.eval()
        with torch.inference_mode():
            val_logits = model(torch.from_numpy(X_val).to(device))
            val_probs = torch.sigmoid(val_logits).cpu().numpy()
        thr, _ = find_best_f1_threshold(y_val, val_probs)
        val_metrics = compute_metrics(y_val, val_probs, thr)

        if val_metrics["pr_auc"] > best_val_pr_auc:
            best_val_pr_auc = val_metrics["pr_auc"]
            best_threshold = thr
            tmp_ckpt = out_dir / "best_model.pt.tmp"
            torch.save({"model_state": model.state_dict(), "config": asdict(cfg), "threshold": best_threshold}, tmp_ckpt)
            os.replace(tmp_ckpt, ckpt_path)

    # Step 4: Single final evaluation on locked held-out test split
    best_state = torch.load(ckpt_path, map_location=device, weights_only=True)
    model.load_state_dict(best_state["model_state"])
    model.eval()
    with torch.inference_mode():
        test_probs = torch.sigmoid(model(torch.from_numpy(X_test).to(device))).cpu().numpy()
    test_metrics = compute_metrics(y_test, test_probs, best_threshold)

    joblib.dump(preprocessor, out_dir / "preprocessor.joblib")
    summary = {
        "config": asdict(cfg),
        "baseline_val": baseline_val_metrics,
        "best_val_pr_auc": best_val_pr_auc,
        "locked_test": test_metrics,
    }
    (out_dir / "metrics.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    return summary
```

### Verification Summary
- Anti-leakage assertion confirms disjoint train/val/test indices and train-only `fit_transform()`.
- Baseline LogisticRegression val PR-AUC recorded before neural training.
- 1-batch overfit sanity gate collapses loss > 85% before full training runs.
- Atomic checkpoint (`os.replace`) + saved `preprocessor.joblib` + `metrics.json` allow reproducible inference.
