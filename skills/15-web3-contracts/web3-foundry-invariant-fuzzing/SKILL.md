---
name: web3-foundry-invariant-fuzzing
category: 15-web3-contracts
tags: [foundry, invariant-testing, fuzzing, ghost-variables, handler-testing]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Builds stateful Foundry invariant and stateless fuzz test suites using bounded
  Handler contracts, ghost accounting variables, multi-actor rotation, and
  protocol solvency assertions that uncover multi-step economic exploits.
  Use when writing Foundry Forge fuzz tests, stateful invariant suites, ghost
  handlers, or fork-test regression harnesses for smart contracts. Do not use
  when authoring production contract CEI logic (use web3-solidity-cei-safety),
  micro-tuning gas opcodes (use web3-gas-optimization), or executing manual
  security line-by-line audits (use web3-contract-security-audit).
---

# Web3 — Foundry Stateful Invariant & Fuzz Testing

Unit tests only check scenarios you already imagined. Stateful Foundry invariant fuzzing throws thousands of randomized multi-actor, multi-block action sequences at your protocol to break conservation-of-value, share-price, and solvency invariants before attackers do.

## Pre-Flight Inspection Gate

Before authoring Foundry fuzz or invariant tests:

1. **Inspect `foundry.toml` Fuzz Settings**: Check `[fuzz] runs`, `[invariant] runs`, `depth`, `fail_on_revert`, and remappings so fuzz runs are deep enough (`runs >= 256`, `depth >= 50`) without trivial revert flooding.
2. **Enumerate Protocol Mathematical Invariants**: Write down the 3–6 unbreakable conservation laws (e.g., `vault.balance >= sum(userClaimable) + accruedFees`, `totalSupply == sum(balances)`, `sharePrice never decreases on normal deposits`, `totalBorrowed <= totalSupplied`).
3. **Map Legal Actors & Input Domains**: Identify distinct roles (depositors, borrowers, liquidators, fee-collector, attacker) and valid input bounds so handlers spend 95%+ of calls exercising meaningful state transitions instead of reverting on `address(0)`.

## Deterministic Execution Protocol

Follow [references/foundry-handler-ghost-playbook.md](references/foundry-handler-ghost-playbook.md):

1. **Build Bounded Handler Contracts (Never Fuzz Raw Contracts Directly Alone)**:
   - Wrap target contracts in a `Handler` contract using `bound(rawAmount, min, max)` (not excessive `vm.assume()` which aborts fuzz campaigns!).
   - Rotate deterministically across a fixed pool of `3–5` realistic actors (`actors[actorSeed % actors.length]`) via `vm.startPrank(actor)` and advance `vm.warp` / `vm.roll` between actions to trigger time/interest accrual!
2. **Track Independent Ghost Variables Inside the Handler**:
   - Mirror cumulative deposits (`ghost_totalDeposited`), withdrawals (`ghost_totalWithdrawn`), fees, and per-actor ledgers independently inside the `Handler` so invariants compare on-chain contract accounting against an independent oracle!
3. **Target Only the Handler in `setUp()`**:
   - Call `targetContract(address(handler))` and `targetSelector(...)` so Forge drives stateful calls strictly through bounded handler actions while reporting call-distribution metrics (`--verbosity` summary).
4. **Assert Conservation, Solvency & Call-Distribution Invariants**:
   - Write `invariant_SolvencyHolds()`, `invariant_SumOfBalancesMatchesTotalSupply()`, and `invariant_CallSummary()` (ensuring every critical action—deposit, withdraw, liquidate, warp—actually executed `> 0` times during the campaign!).
5. **Preserve Every Shrunk Counterexample as a Permanent Unit Regression**:
   - Whenever Forge discovers a failing call sequence, copy the minimized sequence into a deterministic `test_Regression_<bug>()` test before patching the contract!

## Quantitative & Structural Guardrails

- **Minimal `vm.assume()` Rejections**: Use `bound()` for numeric ranges so `< 5%` of fuzz runs are discarded by assumptions.
- **Minimum Campaign Depth**: Configure `[fuzz] runs = 1000` and `[invariant] runs = 256`, `depth = 50` for CI verification.
- **100% Action Coverage**: Verify via call-counter ghost metrics that EVERY handler action (`deposit`, `withdraw`, `claim`, `warp`) executes `> 0` times (zero silently dead handler branches!).
- **Zero Tautological Invariants**: Never assert `vault.totalAssets() == vault.totalAssets()`; always compare contract state against real token `balanceOf` or independent ghost variables.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Using `vm.assume(amount > 0 && amount < 1000 ether)` instead of `amount = bound(amount, 1, 1000 ether)` (wastes 99% of fuzz budget or crashes with `TooManyRejections`).
- **Strictly Forbidden**: Fuzzing an unguarded raw contract with `fail_on_revert = false` where 99.8% of calls revert on `Unauthorized()` and give a false green pass!
- **Strictly Forbidden**: Testing only single-actor deposits/withdrawals without time warps (`vm.warp`), multi-actor interleaving, or dust (`1 wei`) boundary values.
- **Strictly Forbidden**: Ignoring a shrunk invariant counterexample by tweaking the handler to hide the bug instead of fixing the contract.

## Progressive References & Worked Example

- Foundry Handler, Ghost Variable & Fuzz Config playbook: [references/foundry-handler-ghost-playbook.md](references/foundry-handler-ghost-playbook.md)
- Complete Foundry Handler + Ghost Solvency Invariant test suite: [examples/foundry-vault-invariant-suite.md](examples/foundry-vault-invariant-suite.md)
