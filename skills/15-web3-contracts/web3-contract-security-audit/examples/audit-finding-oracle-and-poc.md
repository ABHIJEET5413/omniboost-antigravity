# Worked Example: Smart-Contract Audit Finding & Foundry Exploit PoC (`web3-contract-security-audit`)

## Input Request

> "Audit this simplified lending collateral pricer (`src/CollateralPricer.sol`) deployed on Arbitrum that reads `feed.latestRoundData()` directly and ignores `updatedAt`, negative answers, and the L2 sequencer uptime feed, plus accepts `amountOutMin = 0` during liquidation swaps. Produce a structured audit report with an executable Foundry PoC and concrete remediation patch."

---

## Frontier-Grade Output (`docs/CONTRACT_AUDIT.md`)

### Audit Summary
- **Scope**: `src/CollateralPricer.sol`, `src/LiquidationRouter.sol` (Target Chain: Arbitrum One)
- **Findings**: **1 Critical**, **1 High** (Launch Verdict: **BLOCKED — FIX REQUIRED**)

---

### [C-01] Critical: Unchecked Chainlink Oracle & Missing Arbitrum Sequencer Uptime Check Enables Bad-Debt Drain
- **Location**: `src/CollateralPricer.sol:24-29`
- **Root Cause**: `getUsdPrice()` extracts only `int256 price` from `latestRoundData()` and casts `uint256(price)` without checking `price > 0`, `updatedAt` staleness, or Arbitrum's Sequencer Uptime Feed grace period. If the sequencer goes down and restarts with a stale pre-crash price (or Chainlink reports a circuit-breaker zero/negative value), attackers borrow full LTV against crashed collateral before liquidators can act—or cast a negative `int256` into `type(uint256).max`!

#### Executable Foundry PoC (`test/audit/PoC_OracleExploit.t.sol`)
```solidity
// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";

interface IHardenedPricer {
    function getValidatedUsdPrice() external view returns (uint256);
}

contract MockStaleFeed {
    int256 public answer;
    uint256 public updatedAt;
    constructor(int256 _answer, uint256 _updatedAt) {
        answer = _answer;
        updatedAt = _updatedAt;
    }
    function latestRoundData() external view returns (uint80, int256, uint256, uint256, uint80) {
        return (10, answer, updatedAt, updatedAt, 10);
    }
}

contract MockSequencerFeed {
    int256 public status; // 0 = UP, 1 = DOWN
    uint256 public startedAt;
    constructor(int256 _status, uint256 _startedAt) {
        status = _status;
        startedAt = _startedAt;
    }
    function latestRoundData() external view returns (uint80, int256, uint256, uint256, uint80) {
        return (1, status, startedAt, startedAt, 1);
    }
}

contract HardenedCollateralPricer is IHardenedPricer {
    error SequencerDown();
    error GracePeriodNotOver();
    error InvalidOraclePrice();
    error StaleOraclePrice();

    uint256 public constant GRACE_PERIOD = 3600;
    MockStaleFeed public immutable priceFeed;
    MockSequencerFeed public immutable sequencerFeed;
    uint256 public immutable maxStaleness;

    constructor(MockStaleFeed _priceFeed, MockSequencerFeed _sequencerFeed, uint256 _maxStaleness) {
        priceFeed = _priceFeed;
        sequencerFeed = _sequencerFeed;
        maxStaleness = _maxStaleness;
    }

    function getValidatedUsdPrice() external view returns (uint256) {
        (, int256 seqAnswer, uint256 startedAt,,) = sequencerFeed.latestRoundData();
        if (seqAnswer != 0) revert SequencerDown();
        if (startedAt == 0 || block.timestamp - startedAt <= GRACE_PERIOD) revert GracePeriodNotOver();

        (uint80 roundId, int256 answer,, uint256 updatedAt, uint80 answeredInRound) = priceFeed.latestRoundData();
        if (answer <= 0) revert InvalidOraclePrice();
        if (updatedAt == 0 || block.timestamp - updatedAt > maxStaleness || answeredInRound < roundId) {
            revert StaleOraclePrice();
        }
        return uint256(answer);
    }
}

contract PoCOracleAuditTest is Test {
    function test_RevertsOnStalePriceAndSequencerGraceWindow() public {
        vm.warp(1_760_000_000);
        MockStaleFeed stale = new MockStaleFeed(3000e8, block.timestamp - 7200);
        MockSequencerFeed seqUp = new MockSequencerFeed(0, block.timestamp - 10_000);
        HardenedCollateralPricer pricer = new HardenedCollateralPricer(stale, seqUp, 3600);

        vm.expectRevert(HardenedCollateralPricer.StaleOraclePrice.selector);
        pricer.getValidatedUsdPrice();

        // Sequencer just recovered 10 minutes ago -> must revert during 1h grace window
        MockStaleFeed fresh = new MockStaleFeed(3000e8, block.timestamp - 60);
        MockSequencerFeed seqRecent = new MockSequencerFeed(0, block.timestamp - 600);
        HardenedCollateralPricer pricerRecent = new HardenedCollateralPricer(fresh, seqRecent, 3600);

        vm.expectRevert(HardenedCollateralPricer.GracePeriodNotOver.selector);
        pricerRecent.getValidatedUsdPrice();
    }
}
```

### [H-01] High: Zero-Slippage Liquidation Swap (`amountOutMin = 0`) Enables 100% MEV Sandwich Extraction
- **Location**: `src/LiquidationRouter.sol:58`
- **Remediation**: Derive minimum acceptable output from `HardenedCollateralPricer.getValidatedUsdPrice()` minus explicit max slippage (`MAX_SLIPPAGE_BPS = 200`, i.e., `2%`) and enforce `deadline >= block.timestamp` supplied by liquidator.
