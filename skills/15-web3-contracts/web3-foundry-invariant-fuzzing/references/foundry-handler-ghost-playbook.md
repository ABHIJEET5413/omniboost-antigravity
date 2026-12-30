# Foundry Handler, Ghost Variable & Stateful Invariant Playbook

## 1. Stateless Fuzz vs. Stateful Invariant Testing

| Mode | Forge Function Prefix | Best For | Example Invariant |
| --- | --- | --- | --- |
| **Stateless Fuzz** | `testFuzz_*(uint256 x, ...)` | Single-call math bounds, rounding direction, codec round-trips | `deposit(x)` then `redeem(shares)` returns `<= x` (zero free money) |
| **Stateful Invariant** | `invariant_*()` + `Handler` | Multi-step, multi-actor, multi-block protocol solvency & accounting | After 50 random deposits/claims/warps by 5 actors, `token.balanceOf(vault) >= ghost_netDeposits` |
| **Mainnet Fork Test** | `vm.createSelectFork(rpc, blockNum)` | Real external protocol integration (Uniswap/Aave/Chainlink pinned block) | Swap/oracle integration works against live bytecode at deterministic pinned block |

## 2. Recommended `foundry.toml` Profile Split

```toml
[profile.default]
solc_version = "0.8.28"
fuzz = { runs = 500 }
invariant = { runs = 128, depth = 50, fail_on_revert = true }

[profile.ci]
fuzz = { runs = 2000 }
invariant = { runs = 512, depth = 80, fail_on_revert = true }
```

**Why `fail_on_revert = true` on a Bounded Handler Wins**:
If your handler properly bounds inputs and checks preconditions, ANY unexpected revert inside the protocol immediately surfaces as a real bug (arithmetic underflow, broken state transition, unexpected DoS)—instead of getting silently swallowed!

## 3. Ghost Variable Accounting Patterns

1. **Net Conservation Ghost**: `ghost_deposited += actualReceived; ghost_withdrawn += actualSent;` -> assert `token.balanceOf(vault) == ghost_deposited - ghost_withdrawn`.
2. **Actor Set Tracking**: Maintain `address[] internal actors;` and sum `vault.balanceOf(actors[i])` across every known actor -> assert `sum == vault.totalSupply()`.
3. **Monotonic Share-Price Ghost**: Record `prevAssetsPerShare` before and after deposit/redeem -> assert rounding never leaks value out of existing LPs.
4. **Action Call Counters**: Track `calls["deposit"]`, `calls["withdraw"]`, `calls["warp"]` inside the handler and assert non-zero distribution in `afterInvariant()` so dead handlers never create false confidence.

## 4. High-Yield Edge Values to Seed Explicitly
Even with random fuzzing, explicitly include helper handler branches for:
- `1 wei` dust deposits/withdrawals (exposes division-to-zero share inflation exploits)
- Exact `maxDeposit` / `fullBalance` withdrawals (exposes off-by-one `>` vs `>=` bugs)
- Direct unsolicited ERC-20 donation (`token.transfer(address(vault), amt)`) testing donation-attack resilience!

## 5. Foundry Invariant Profiling & Shrinking Playbook
- [ ] Run fast CI fuzzing at `runs = 256, depth = 50` and nightly deep runs at `runs = 2000, depth = 128` in `foundry.toml` profiles (`FOUNDRY_PROFILE=deep`).
- [ ] Assert `ghost_calls_total > 0` and per-action call counters inside `invariant_callSummary()` so silent reverts in handlers never produce fake green invariant passes.
- [ ] Bind fuzzed actor addresses to a bounded `address[] actors` pool (`bound(seed, 0, actors.length - 1)`) so multiple calls target the same accounts and exercise withdrawal/liquidation state transitions.
- [ ] Advance `vm.warp(block.timestamp + bound(dt, 0, 7 days))` inside handler actions to catch interest-accrual rounding drift and cliff-expiry bugs.
- [ ] Save every minimized counterexample from `cache/invariant/failures/` as a permanent deterministic unit regression test before applying the Solidity fix.
