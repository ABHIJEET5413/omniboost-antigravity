---
name: web3-contract-security-audit
category: 15-web3-contracts
tags: [smart-contract-audit, slither, oracle-manipulation, flash-loans, poc]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Conducts adversarial smart-contract security audits covering flash-loan price
  manipulation, oracle staleness, signature replay, proxy storage collisions,
  access-control gaps, and Foundry proof-of-concept exploit reports.
  Use when auditing Solidity protocols before mainnet deployment, triaging
  Slither/Aderyn findings, reviewing proxy upgrades, or proving exploitability
  with Foundry PoCs. Do not use when authoring new CEI contracts from scratch
  (use web3-solidity-cei-safety), building stateful fuzz handlers
  (use web3-foundry-invariant-fuzzing), optimizing gas (use web3-gas-optimization),
  or auditing Web2 REST APIs (use sec-owasp-top10-audit).
---

# Web3 — Adversarial Smart-Contract Security Audit

Assume a sophisticated MEV searcher has infinite flash-loan capital, full mempool visibility, and direct access to every external entry point. Prove every High/Critical finding with an executable Foundry Proof-of-Concept (`PoC`) exploit test before recommending fixes.

## Pre-Flight Inspection Gate

Before starting a smart-contract audit:

1. **Lock Exact Audit Scope & Commit SHA**: Record exact `.sol` file list, compiler version, optimizer runs, target EVM chains (L1 vs L2 sequencer uptime considerations), and external protocol dependencies (Chainlink, Uniswap, Aave, LayerZero).
2. **Run Static Analyzers First**: Execute Slither (`slither . --exclude-dependencies`) and/or Aderyn to capture mechanical baseline findings before deep manual line-by-line review.
3. **Map Value Flows & Trust Assumptions**: Trace every asset entry, mint/burn, fee extraction, oracle read, governance privilege, and upgrade path.

## Deterministic Execution Protocol

Audit every in-scope contract against the 8 exploit vectors in [references/smart-contract-exploit-checklist.md](references/smart-contract-exploit-checklist.md):

1. **Access Control & Initialization Audit**:
   - Verify every state-changing `external`/`public` function has explicit role checks.
   - For upgradeable proxies (UUPS/Transparent): verify `_disableInitializers()` runs in implementation constructor, `initializer` guards cannot be front-run, `_authorizeUpgrade` is strictly restricted, and storage layouts preserve slot order / ERC-7201 namespaces.
2. **Oracle, Flash-Loan & Economic Manipulation Audit**:
   - Reject DEX spot-price reads (`getReserves()` / `slot0()`) for collateral valuation—require Chainlink/Pyth feeds checking `answer > 0`, `updatedAt >= block.timestamp - HEARTBEAT`, `answeredInRound >= roundId`, and L2 Sequencer Uptime Feed grace period!
   - Test 1-wei first-depositor vault inflation, unsolicited token donation skewing internal balances, and cross-block governance flash-loan voting (`ERC20Votes` snapshot at `block.number - 1`).
3. **Reentrancy, External Call & Signature Replay Audit**:
   - Inspect single-function, cross-function, and read-only reentrancy seams; verify `ecrecover` rejects `signer == address(0)` (use OpenZeppelin `ECDSA.recover`), prevents signature malleability (`s <= secp256k1n/2`), and enforces EIP-712 domain separator + nonce + deadline.
4. **Build Executable Foundry PoCs for Every High/Critical Finding**:
   - Write a minimal Foundry test reproducing the exact fund drain, unauthorized takeover, or permanent DoS with exact attacker profit / loss delta.
5. **Emit Prioritized Audit Report (`docs/CONTRACT_AUDIT.md`)**:
   - Classify findings strictly by Impact x Likelihood (`Critical`, `High`, `Medium`, `Low`, `Informational`) citing exact `file:line`, root cause, Foundry PoC, and minimal patch diff.

## Quantitative & Structural Guardrails

- **100% PoC Requirement on Critical/High**: Every reported Critical or High finding MUST include a concrete exploit trace or executable Foundry PoC (zero speculative hand-waving).
- **Zero Unchecked Oracle Feeds**: Every Chainlink/Pyth read verifies positive price, staleness heartbeat, and L2 sequencer status (when targeting Arbitrum/Optimism/Base).
- **Zero Uninitialized Implementations**: Every UUPS/Transparent implementation contract calls `_disableInitializers()` in its constructor.
- **Exact Severity Calibration**: Reserve `Critical`/`High` strictly for direct fund theft, permanent freeze, or unauthorized privilege takeover—never inflate informational style notes.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Rubber-stamping a contract after running Slither alone without manual economic, flash-loan, and multi-function state-transition analysis.
- **Strictly Forbidden**: Reporting false-positive static analyzer noise verbatim without manually verifying reachability and exploitability.
- **Strictly Forbidden**: Missing Chainlink `updatedAt` staleness or L2 sequencer-down checks when auditing lending/collateral protocols.
- **Strictly Forbidden**: Ignoring silent `ecrecover` returning `address(0)` on malformed signatures (allows anyone to impersonate `address(0)`!).

## Progressive References & Worked Example

- 8-vector smart-contract exploit & severity rubric: [references/smart-contract-exploit-checklist.md](references/smart-contract-exploit-checklist.md)
- Lending oracle staleness + read-only reentrancy audit finding & Foundry PoC: [examples/audit-finding-oracle-and-poc.md](examples/audit-finding-oracle-and-poc.md)
