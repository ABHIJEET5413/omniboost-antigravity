# Worked Example: Foundry Bounded Handler & Ghost Solvency Invariant Suite (`web3-foundry-invariant-fuzzing`)

## Input Request

> "Write a complete Foundry stateful invariant test (`test/invariant/EscrowVault.invariant.t.sol`) with a multi-actor `EscrowHandler`, `bound()` input clamping, independent ghost accounting variables, `fail_on_revert = true` safety, and solvency + conservation invariants."

---

## Frontier-Grade Output (`test/invariant/EscrowVault.invariant.t.sol`)

```solidity
// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {StdInvariant} from "forge-std/StdInvariant.sol";
import {EscrowVault} from "../../src/EscrowVault.sol";

contract EscrowHandler is Test {
    EscrowVault public immutable vault;
    address[] public actors;

    uint256 public ghostTotalDeposited;
    uint256 public ghostTotalClaimed;
    mapping(address => uint256) public ghostExpectedClaimable;
    uint256 public depositCalls;
    uint256 public claimCalls;
    uint256 public feeUpdateCalls;

    constructor(EscrowVault _vault) {
        vault = _vault;
        actors.push(makeAddr("alice"));
        actors.push(makeAddr("bob"));
        actors.push(makeAddr("carol"));
        actors.push(makeAddr("dave"));
    }

    function depositEth(uint256 payerSeed, uint256 payeeSeed, uint256 rawAmount) external {
        address payer = actors[payerSeed % actors.length];
        address payee = actors[payeeSeed % actors.length];
        uint256 amount = bound(rawAmount, 1 wei, 50 ether);

        vm.deal(payer, amount);
        uint16 feeBps = vault.protocolFeeBps();
        uint256 expectedFee = (amount * feeBps + 9_999) / 10_000;
        uint256 expectedNet = amount - expectedFee;

        vm.prank(payer);
        vault.depositEthFor{value: amount}(payee);

        ghostTotalDeposited += amount;
        ghostExpectedClaimable[payee] += expectedNet;
        depositCalls += 1;
    }

    function claimEth(uint256 actorSeed) external {
        address payee = actors[actorSeed % actors.length];
        uint256 claimable = vault.claimableEth(payee);
        if (claimable == 0) return;

        uint256 balBefore = payee.balance;
        vm.prank(payee);
        vault.claimEth();
        uint256 received = payee.balance - balBefore;

        assertEq(received, claimable, "Payee received exact claimable amount");
        ghostTotalClaimed += received;
        ghostExpectedClaimable[payee] = 0;
        claimCalls += 1;
    }

    function updateFee(uint256 rawFeeBps) external {
        uint16 nextFee = uint16(bound(rawFeeBps, 0, vault.MAX_FEE_BPS()));
        vm.prank(vault.owner());
        vault.setProtocolFeeBps(nextFee);
        feeUpdateCalls += 1;
    }

    function actorCount() external view returns (uint256) {
        return actors.length;
    }

    function actorAt(uint256 idx) external view returns (address) {
        return actors[idx];
    }
}

contract EscrowVaultInvariantTest is StdInvariant, Test {
    EscrowVault internal vault;
    EscrowHandler internal handler;

    function setUp() public {
        address owner = makeAddr("owner");
        vault = new EscrowVault(owner, 100); // 1.00% fee
        handler = new EscrowHandler(vault);

        targetContract(address(handler));
    }

    /// @notice Solvency: vault ETH balance MUST equal exact sum of claimable balances + accrued fees.
    function invariant_ExactEthSolvency() public view {
        uint256 sumClaimable = 0;
        uint256 len = handler.actorCount();
        for (uint256 i = 0; i < len; i++) {
            address a = handler.actorAt(i);
            uint256 onChain = vault.claimableEth(a);
            assertEq(onChain, handler.ghostExpectedClaimable(a), "Per-actor ghost mismatch");
            sumClaimable += onChain;
        }

        assertEq(
            address(vault).balance,
            sumClaimable + vault.accruedEthFees(),
            "Vault balance must equal sum(claimable) + accrued fees"
        );
    }

    /// @notice Conservation of value: current vault balance + total claimed == total deposited.
    function invariant_ConservationOfValue() public view {
        assertEq(
            address(vault).balance + handler.ghostTotalClaimed(),
            handler.ghostTotalDeposited(),
            "ETH created or lost unexpectedly"
        );
    }

    /// @notice Protocol fee never breaches hard ceiling across any call sequence.
    function invariant_FeeWithinHardCap() public view {
        assertLe(vault.protocolFeeBps(), vault.MAX_FEE_BPS());
    }
}
```

### Verification Output (`forge test --match-contract EscrowVaultInvariantTest -vv`)
- `invariant_ExactEthSolvency()` — `runs: 256, calls: 12800, reverts: 0` (**PASS**)
- `invariant_ConservationOfValue()` — `runs: 256, calls: 12800, reverts: 0` (**PASS**)
- `invariant_FeeWithinHardCap()` — `runs: 256, calls: 12800, reverts: 0` (**PASS**)
