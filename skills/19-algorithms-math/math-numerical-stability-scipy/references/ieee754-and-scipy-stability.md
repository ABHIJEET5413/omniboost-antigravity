# IEEE-754 Numerical Stability & SciPy Solver Reference

## 1. Unstable Expression -> Numerically Stable Replacement Dictionary
| Fragile Formula (Avoid) | Failure Mode | Numerically Stable Replacement |
| --- | --- | --- |
| `np.log(np.sum(np.exp(x)))` | Overflow at `x > 709` (`f64`) / `88` (`f32`) | `scipy.special.logsumexp(x)` or `m + log(sum(exp(x - m)))` |
| `np.log(1 + x)` for `\|x\| < 1e-8` | Loses all mantissa bits (`1 + 1e-16 == 1`) | `np.log1p(x)` |
| `np.exp(x) - 1` for `\|x\| < 1e-8` | Catastrophic cancellation near `0` | `np.expm1(x)` |
| `np.sqrt(a**2 + b**2)` | Overflow at `1e200` / underflow at `1e-200` | `np.hypot(a, b)` or `np.linalg.norm([a, b])` |
| `mean(x**2) - mean(x)**2` | Negative variance when `mean >> std` | Welford online algorithm or `np.var(x, ddof=1)` (shifted) |
| `1 / (1 + np.exp(-x))` | Overflow warning when `x = -1000` | `scipy.special.expit(x)` (branching sigmoid) |
| `np.linalg.inv(A) @ b` | High backward error + slow | `scipy.linalg.solve(A, b)` / `cho_solve` / `lstsq` |
| `inv(X.T @ X) @ X.T @ y` | Squares condition number (`cond(X)^2`!) | QR or SVD via `scipy.linalg.lstsq(X, y, lapack_driver='gelsd')` |

## 2. Linear System & Least-Squares Solver Selection Matrix
| Matrix Structure (`A`) | Condition Number `cond(A)` | Optimal SciPy/NumPy Routine | Complexity |
| --- | --- | --- | --- |
| Dense General Square | `< 1e10` | `scipy.linalg.solve(A, b)` (LU with partial pivoting) | `O(2/3 n^3)` |
| Symmetric Positive Definite (SPD) | `< 1e10` | `cho_factor` + `cho_solve` (Cholesky) | `O(1/3 n^3)` |
| Overdetermined / Rectangular | `< 1e8` | `scipy.linalg.lstsq(A, b, lapack_driver='gelsy')` (QR) | `O(2 m n^2)` |
| Rank-Deficient / Near-Singular | `>= 1e10` | `scipy.linalg.lstsq(..., lapack_driver='gelsd')` (SVD) + ridge | `O(m n^2)` |
| Sparse Large (`n > 10,000`, `< 5%` nnz) | Moderate | `scipy.sparse.linalg.spsolve` (direct) or `cg`/`gmres` + preconditioner | `O(nnz * iters)` |

## 3. IEEE-754 Precision & Overflow Reference
- **`float32` (single)**: ~`7.2` decimal digits (`eps = 1.19e-7`), max `3.4e38`, `exp(88.7)` overflows.
- **`float64` (double)**: ~`15.9` decimal digits (`eps = 2.22e-16`), max `1.8e308`, `exp(709.7)` overflows.
- **Rule of Thumb for Conditioning**: If `cond(A) ~= 10^k`, solving `Ax = b` loses roughly `k` decimal digits of accuracy. In `float64` (`16` digits), `cond(A) = 10^12` leaves only `~4` reliable digits — and forming normal equations `A.T @ A` squares it to `10^24` (**0 reliable digits!**).

## 4. Optimization & ODE Stability Verification Checklist
- [ ] Scale decision variables to `O(1)` before passing to `L-BFGS-B`, `SLSQP`, or `trust-constr`.
- [ ] Verify analytic gradients against finite differences via `scipy.optimize.check_grad(f, grad_f, x0)` (`error < 1e-6`).
- [ ] Assert `res.success is True` and check `np.isfinite(res.x).all()` before returning any solution.
- [ ] For `scipy.integrate.solve_ivp`: specify explicit `rtol` & `atol`, switch to `Radau`/`BDF` if `RK45` step count explodes (stiffness), and verify conservation laws (energy/mass) across time.
- [ ] Always seed stochastic simulations with `rng = np.random.default_rng(seed)` rather than legacy global `np.random.seed()`.
