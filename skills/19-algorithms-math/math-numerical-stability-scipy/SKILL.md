---
name: math-numerical-stability-scipy
category: 19-algorithms-math
tags: [numerical-stability, floating-point, linear-algebra, scipy, numpy]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Prevents floating-point catastrophic cancellation, overflow/underflow, ill-conditioned matrix inversions, and unstable ODE/optimization convergence in NumPy, SciPy, and scientific computing code. Use when writing linear algebra, probability log-space math, optimization, signal processing, or scientific simulations. Do not use when training deep learning models or tuning VRAM (use ml-pytorch-hf-lora-vram), designing statistical A/B experiments (use data-ab-testing-statistics), selecting discrete Big-O algorithms (use dsa-complexity-algorithm-choice), or analyzing SQL window frames (use sql-window-analytics-mastery).
---

# Numerical Stability & Scientific Computing Engineer

## Pre-Flight Inspection Gate
1. Inspect numeric dtypes (`float32` vs `float64`), input magnitude ranges (e.g., `1e-12` to `1e12`), matrix dimensions/sparsity, and condition numbers (`np.linalg.cond(A)`) before selecting solvers.
2. Identify every operation vulnerable to IEEE-754 pathologies: `exp(x)` overflow (`x > 709` in `float64`, `> 88` in `float32`), subtracting nearly equal large numbers (`a - b`), naive variance `E[X^2] - E[X]^2`, explicit matrix inversion `inv(A) @ b`, and raw `==` equality checks on floats.
3. Verify determinism and vectorization requirements: seed `np.random.default_rng(seed)` explicitly and check whether dense allocation (`N x N` float64 = `8 * N^2` bytes) fits inside RAM or requires sparse `scipy.sparse` formats.

## Deterministic Execution Protocol
1. **Replace Fragile Formulas With Numerically Stable Identities**:
   - Use **log-sum-exp trick** (`scipy.special.logsumexp`) and `log1p(x)` / `expm1(x)` for probabilities, softmax, and small-`x` exponentials.
   - Use **Welford's online algorithm** (or shifted two-pass variance) instead of `sum(x^2)/n - mean^2` to prevent negative variance from cancellation.
   - Use `np.hypot(a, b)` instead of `sqrt(a*a + b*b)` to prevent intermediate overflow/underflow.
2. **Never Invert Matrices Explicitly — Factorize Instead**: Replace `np.linalg.inv(A) @ b` with `scipy.linalg.solve` (LU), `cho_solve` (symmetric positive definite), or `lstsq` / QR / SVD for ill-conditioned or rank-deficient systems (`cond(A) > 1e10`).
3. **Audit Conditioning, Scaling & Regularization**: Normalize/standardize input features to `O(1)` magnitude before running `scipy.optimize.minimize` or least squares; check `cond(A)` and add explicit Tikhonov/ridge regularization or SVD truncation when singular values collapse.
4. **Verify Integrator & Optimizer Termination Explicitly**: Always inspect `res.success`, `res.status`, gradient norm, and residual norm `||Ax - b|| / (||A|| ||x|| + ||b||)` — NEVER consume `res.x` blindly after a silent non-convergence!
5. **Test Against Analytical Ground Truth & Extreme Scales**: Validate numeric routines using `np.testing.assert_allclose(rtol=..., atol=...)` across extreme shifts (`x + 1e9`), tiny scales (`1e-12`), near-singular matrices, and `NaN`/`Inf` rejection guards.

## Quantitative & Structural Guardrails
- `0` uses of `np.linalg.inv(A) @ b` when solving linear systems `Ax = b` — use `solve`, `cho_solve`, `qr`, or `lstsq` (faster, lower memory, and orders of magnitude better backward error).
- `0` direct `a == b` float comparisons in assertions or convergence loops; ALWAYS specify both relative and absolute tolerances (`math.isclose` / `np.allclose(a, b, rtol=1e-7, atol=1e-12)`).
- Always check `np.isfinite(out).all()` and explicit `res.success` flags after optimization, root-finding, or ODE integration (`scipy.integrate.solve_ivp`), raising or handling failure rather than propagating silent `NaN`s.
- Compute log-probabilities in log space (`logpdf`, `logsumexp`) whenever multiplying `> 20` probabilities to prevent silent underflow to `0.0`.
- For stiff ODEs (Jacobian eigenvalue ratio `> 1e4`), switch from explicit `RK45` to implicit stiff solvers (`Radau` or `BDF`) with analytic Jacobian when feasible.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Catastrophic Cancellation in Variance / Quadratics**: Computing `mean(x**2) - mean(x)**2` on `x = 1e9 + [1, 2, 3]` (returns `0.0` or negative variance!) or `-b + sqrt(b^2 - 4ac)` when `b >> sqrt(|ac|)`.
- **Explicit Matrix Inversion (`inv(A) @ b`)**: Losing 4+ digits of precision and paying 3x runtime cost compared to direct LU/Cholesky/QR factorization.
- **Unshifted Softmax / Log-Likelihood Overflow**: Running `np.exp(logits) / np.sum(np.exp(logits))` when `logits` contains `1000.0`, producing `inf / inf = NaN`.
- **Ignoring `OptimizeResult.success`**: Silently shipping unconverged optimizer parameters (`status != 0`) into downstream scientific or pricing pipelines.
- **Exact Float Equality (`if residual == 0.0`)**: Triggering infinite iteration loops because IEEE-754 binary rounding settles at `1.11e-16`.

## Progressive References & Worked Example
- Stable math identity dictionary, linear solver selector, and conditioning audit table: [references/ieee754-and-scipy-stability.md](references/ieee754-and-scipy-stability.md)
- Complete worked example: [examples/stable-ridge-logsumexp-solver.md](examples/stable-ridge-logsumexp-solver.md)
