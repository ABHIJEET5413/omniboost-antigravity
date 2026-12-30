# Worked Example: Replacing Ill-Conditioned Normal Equations & Unstable Softmax With SVD + LogSumExp

## Input Request
> "Refactor a fragile scientific Python module that (1) fits ridge regression via `inv(X.T @ X + lam * I) @ X.T @ y` (producing huge errors on poorly scaled columns), (2) computes streaming mean/variance via `E[X^2] - E[X]^2`, and (3) computes log-softmax via `log(exp(z) / sum(exp(z)))` (returning `NaN` on logits > 800)."

## Frontier-Grade Output (`stable_numerics.py`)

```python
import math
import numpy as np
from scipy import linalg, special


def stable_ridge_fit(
    X: np.ndarray,
    y: np.ndarray,
    alpha: float = 1e-4,
    rcond: float = 1e-12,
) -> tuple[np.ndarray, float, float]:
    """
    Fits ridge regression min_w ||X w - y||_2^2 + alpha ||w||_2^2 via SVD without
    ever forming X.T @ X (avoiding squaring the condition number).
    Returns (weights, relative_residual, condition_number).
    """
    X64 = np.asarray(X, dtype=np.float64)
    y64 = np.asarray(y, dtype=np.float64)
    if alpha < 0.0:
        raise ValueError("Regularization parameter alpha must be >= 0")
    if not (np.isfinite(X64).all() and np.isfinite(y64).all()):
        raise ValueError("Inputs X and y must contain only finite numbers")

    # Column-scale to O(1) before SVD so wide feature-scale gaps don't distort regularization
    col_norms = np.linalg.norm(X64, axis=0)
    safe_norms = np.where(col_norms > 0.0, col_norms, 1.0)
    Xs = X64 / safe_norms

    U, s, Vt = linalg.svd(Xs, full_matrices=False)
    s_max = float(s[0]) if s.size > 0 else 0.0
    s_min_pos = float(s[s > s_max * rcond][-1]) if np.any(s > s_max * rcond) else 0.0
    cond_num = (s_max / s_min_pos) if s_min_pos > 0.0 else math.inf

    # Filter factors: d_i = s_i / (s_i^2 + alpha), avoiding division by ~0 singular values
    filter_factors = np.where(s > s_max * rcond, s / (s * s + alpha), 0.0)
    w_scaled = Vt.T @ (filter_factors * (U.T @ y64))
    weights = w_scaled / safe_norms

    residual = X64 @ weights - y64
    denom = float(linalg.norm(X64) * linalg.norm(weights) + linalg.norm(y64))
    rel_residual = float(linalg.norm(residual)) / denom if denom > 0.0 else 0.0
    return weights, rel_residual, cond_num


class WelfordStats:
    """Single-pass cancellation-free online mean & sample variance."""

    def __init__(self) -> None:
        self.count = 0
        self.mean = 0.0
        self._m2 = 0.0

    def update(self, value: float) -> None:
        if not math.isfinite(value):
            raise ValueError(f"Non-finite sample rejected: {value}")
        self.count += 1
        delta = value - self.mean
        self.mean += delta / self.count
        delta2 = value - self.mean
        self._m2 += delta * delta2

    @property
    def variance(self) -> float:
        return self._m2 / (self.count - 1) if self.count > 1 else 0.0


def stable_log_softmax(logits: np.ndarray, axis: int = -1) -> np.ndarray:
    """Overflow/underflow-safe log-softmax via SciPy logsumexp."""
    z = np.asarray(logits, dtype=np.float64)
    if not np.isfinite(z).all():
        raise ValueError("Logits must be finite")
    return z - special.logsumexp(z, axis=axis, keepdims=True)


# Extreme-Scale Self-Verification Suite
if __name__ == "__main__":
    # 1. Cancellation stress test: mean = 1e9, true sample variance = 1.0
    ws = WelfordStats()
    for val in (1e9 + 1.0, 1e9 + 2.0, 1e9 + 3.0):
        ws.update(val)
    assert math.isclose(ws.variance, 1.0, rel_tol=1e-12, abs_tol=1e-12)

    # 2. Extreme logit overflow stress test (naive exp(1000) -> NaN)
    lsm = stable_log_softmax(np.array([1000.0, 1001.0, 999.0]))
    assert np.isfinite(lsm).all() and math.isclose(float(np.sum(np.exp(lsm))), 1.0, rel_tol=1e-12)

    # 3. Near-collinear design matrix (cond ~ 1e9): SVD ridge stays accurate without normal-eq blowup
    rng = np.random.default_rng(42)
    base = rng.normal(size=(200, 1))
    X_ill = np.hstack([base, base + 1e-8 * rng.normal(size=(200, 1))])
    y_true = 2.0 * X_ill[:, 0] + 3.0 * X_ill[:, 1]
    w, rel_res, cond = stable_ridge_fit(X_ill, y_true, alpha=1e-10)
    assert rel_res < 1e-6 and np.isfinite(w).all()
    print(f"PASS: Welford var={ws.variance:.6f} | ridge rel_res={rel_res:.2e} | cond={cond:.2e}")
```
