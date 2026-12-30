# Solidity 0.8+ CEI, SafeERC20, Vault Rounding & Access Safety Playbook

## 1. Checks-Effects-Interactions (CEI) + Reentrancy Matrix

| Reentrancy Variant | Attack Surface | Required Defense |
| --- | --- | --- |
| **Single-Function** | ETH `.call` / ERC-777 hook re-enters `withdraw()` before balance decrements | Strict CEI (decrement first) + `nonReentrant` |
| **Cross-Function** | Callback in `withdraw()` re-enters `transfer()` reading stale `balances[msg.sender]` | Shared `nonReentrant` modifier across ALL state-mutating functions sharing accounting |
| **Cross-Contract / Read-Only** | Callback calls external protocol reading our view function (`getSharePrice()`) while our internal state is half-updated | Complete ALL state effects BEFORE external calls (CEI defeats read-only reentrancy even when `view` lacks `nonReentrant`!) |
| **ERC-721 / ERC-1155 Hook** | `_safeMint` / `safeTransferFrom` triggers `onERC721Received` on recipient contract | Update minted counters/caps BEFORE calling `_safeMint` |

## 2. Weird ERC-20 Edge-Case Checklist

Never assume all ERC-20 tokens behave like vanilla OpenZeppelin `ERC20`:
- **No Boolean Return (USDT, BNB)**: Bare `IERC20.transfer` reverts on ABI decode -> ALWAYS use `SafeERC20.safeTransfer` / `safeTransferFrom`.
- **Approval Race (USDT)**: `approve(spender, newAmt)` reverts if current allowance is non-zero -> use `SafeERC20.forceApprove(spender, amt)`.
- **Different Decimals (USDC = 6, WBTC = 8, DAI = 18)**: Never hardcode `1e18`—scale dynamically via `IERC20Metadata(token).decimals()`.
- **Fee-on-Transfer / Rebasing Tokens**: Either measure `uint256 received = token.balanceOf(address(this)) - before;` or explicitly forbid rebasing tokens in protocol spec.
- **Zero-Value Transfer Reverts (LEND)**: Guard `if (amount == 0) return;` before external transfers.

## 3. Protocol-Favoring Rounding Rules

| Operation | Direction to Round | Formula (`Math.Rounding`) |
| --- | --- | --- |
| User deposits assets -> mint shares | **Down** (user receives fewer shares) | `Math.mulDiv(assets, totalShares, totalAssets, Math.Rounding.Floor)` |
| User requests exact shares -> charge assets | **Up** (user pays more assets) | `Math.mulDiv(shares, totalAssets, totalShares, Math.Rounding.Ceil)` |
| User redeems shares -> receive assets | **Down** (user receives fewer assets) | `Math.mulDiv(shares, totalAssets, totalShares, Math.Rounding.Floor)` |
| User requests exact assets -> burn shares | **Up** (user burns more shares) | `Math.mulDiv(assets, totalShares, totalAssets, Math.Rounding.Ceil)` |

## 4. Access Control & Upgrade Hygiene
- Replace single-step `Ownable` with `Ownable2Step` so transferring ownership to a mistyped address cannot brick the protocol.
- Gate parameter changes (fees, oracle addresses, pause switches) with explicit hard bounds (`MAX_FEE_BPS = 500`) and a timelock (`TimelockController >= 24h`) for user-facing custody contracts.
- Use immutable/constant custom errors (`error Unauthorized();`) rather than long `require(..., "string")` messages.

## 5. Solidity External-Call & Token Integration Safeguards
| Integration Surface | Classic Failure Mode | Hardened Solidity Pattern |
| --- | --- | --- |
| Non-standard ERC-20 (`USDT`) | `transfer()` returns void instead of `bool`, reverting standard ABI decode | Wrap all ERC-20 interactions in OpenZeppelin `SafeERC20.safeTransfer*` |
| Fee-on-transfer tokens | Crediting nominal `amount` instead of actual received tokens drains vault | Measure `balanceAfter - balanceBefore` around `safeTransferFrom` |
| ERC-777 / ERC-721 callbacks | `onERC721Received` re-enters before balances or state flags update | Apply `nonReentrant` + mutate all state before external transfer (CEI) |
| Low-level `.call{value}` | Forwarded gas enables cross-function reentrancy or return-bomb OOG | Use `nonReentrant`, CEI ordering, and cap returndata copy (`ExcessivelySafeCall`) |
| `tx.origin` auth check | Phishing contract tricks owner into calling privileged function | Authenticate strictly against `msg.sender` and explicit role modifiers |
| Unchecked `ecrecover` | Returns `address(0)` on malformed signature, bypassing unset signer | Reject `signer == address(0)`, include EIP-712 `chainId`, `verifyingContract`, and nonce |
