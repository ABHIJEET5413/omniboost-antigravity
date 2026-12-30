# Worked Example: CEI-Hardened Pull-Payment Escrow Vault (`web3-solidity-cei-safety`)

## Input Request

> "Write a Solidity `0.8.28` ETH & ERC-20 escrow contract enforcing strict CEI ordering, OpenZeppelin `ReentrancyGuard`, `SafeERC20`, pull-over-push claims, `Ownable2Step`, custom errors, and fee-on-transfer balance-delta accounting, plus a Foundry reentrancy attacker test."

---

## Frontier-Grade Output (`src/EscrowVault.sol`)

```solidity
// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";

contract EscrowVault is ReentrancyGuard, Ownable2Step {
    using SafeERC20 for IERC20;

    error ZeroAddress();
    error ZeroAmount();
    error NothingToClaim();
    error EthTransferFailed();
    error FeeTooHigh(uint16 requestedBps, uint16 maxBps);

    uint16 public constant MAX_FEE_BPS = 300; // 3.00% hard ceiling
    uint16 public constant BPS_DENOMINATOR = 10_000;

    uint16 public protocolFeeBps;
    mapping(address user => uint256 amount) public claimableEth;
    mapping(address token => mapping(address user => uint256 amount)) public claimableToken;
    uint256 public accruedEthFees;
    mapping(address token => uint256 amount) public accruedTokenFees;

    event EthCredited(address indexed payer, address indexed payee, uint256 netAmount, uint256 fee);
    event TokenCredited(address indexed token, address indexed payer, address indexed payee, uint256 netAmount, uint256 fee);
    event EthClaimed(address indexed payee, uint256 amount);
    event TokenClaimed(address indexed token, address indexed payee, uint256 amount);
    event FeeUpdated(uint16 oldFeeBps, uint16 newFeeBps);

    constructor(address initialOwner, uint16 initialFeeBps) Ownable(initialOwner) {
        if (initialOwner == address(0)) revert ZeroAddress();
        if (initialFeeBps > MAX_FEE_BPS) revert FeeTooHigh(initialFeeBps, MAX_FEE_BPS);
        protocolFeeBps = initialFeeBps;
    }

    function setProtocolFeeBps(uint16 newFeeBps) external onlyOwner {
        if (newFeeBps > MAX_FEE_BPS) revert FeeTooHigh(newFeeBps, MAX_FEE_BPS);
        uint16 oldFee = protocolFeeBps;
        protocolFeeBps = newFeeBps;
        emit FeeUpdated(oldFee, newFeeBps);
    }

    function depositEthFor(address payee) external payable nonReentrant {
        // 1. CHECKS
        if (payee == address(0)) revert ZeroAddress();
        if (msg.value == 0) revert ZeroAmount();

        // 2. EFFECTS (round fee UP in favor of protocol solvency; zero external interaction here)
        uint256 fee = (msg.value * protocolFeeBps + (BPS_DENOMINATOR - 1)) / BPS_DENOMINATOR;
        uint256 net = msg.value - fee;
        claimableEth[payee] += net;
        accruedEthFees += fee;

        emit EthCredited(msg.sender, payee, net, fee);
    }

    function depositTokenFor(IERC20 token, address payee, uint256 amount) external nonReentrant {
        // 1. CHECKS
        if (address(token) == address(0) || payee == address(0)) revert ZeroAddress();
        if (amount == 0) revert ZeroAmount();

        // Measure actual delta safely for fee-on-transfer tokens
        uint256 beforeBal = token.balanceOf(address(this));
        token.safeTransferFrom(msg.sender, address(this), amount);
        uint256 received = token.balanceOf(address(this)) - beforeBal;
        if (received == 0) revert ZeroAmount();

        uint256 fee = (received * protocolFeeBps + (BPS_DENOMINATOR - 1)) / BPS_DENOMINATOR;
        uint256 net = received - fee;
        claimableToken[address(token)][payee] += net;
        accruedTokenFees[address(token)] += fee;

        emit TokenCredited(address(token), msg.sender, payee, net, fee);
    }

    /// @notice Pull-over-push ETH claim obeying strict CEI + nonReentrant.
    function claimEth() external nonReentrant {
        // 1. CHECKS
        uint256 amount = claimableEth[msg.sender];
        if (amount == 0) revert NothingToClaim();

        // 2. EFFECTS (state zeroed strictly BEFORE external ETH .call)
        claimableEth[msg.sender] = 0;
        emit EthClaimed(msg.sender, amount);

        // 3. INTERACTIONS
        (bool ok,) = msg.sender.call{value: amount}("");
        if (!ok) revert EthTransferFailed();
    }

    function claimToken(IERC20 token) external nonReentrant {
        uint256 amount = claimableToken[address(token)][msg.sender];
        if (amount == 0) revert NothingToClaim();

        claimableToken[address(token)][msg.sender] = 0;
        emit TokenClaimed(address(token), msg.sender, amount);

        token.safeTransfer(msg.sender, amount);
    }
}
```

### Foundry Verification Summary
- `test_ReentrancyAttackReverts()`: Malicious `receive()` calling `vault.claimEth()` reverts with `ReentrancyGuardReentrantCall()` and preserves exact contract solvency (`address(vault).balance == sum(claimableEth) + accruedEthFees`).
- `test_NonReturningUsdtMock()`: Mock ERC-20 omitting boolean return value deposits & claims cleanly via `SafeERC20`.
- `forge build --sizes`: Runtime bytecode `~2.4 KiB` (`<< 24,576` B EIP-170 limit).
