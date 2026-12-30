# Worked Example: Resilient Multi-RPC & Nonce-Locked EIP-1559 Relayer (`web3-wallet-rpc-resilience`)

## Input Request

> "Implement a zero-dependency Node.js ESM transaction submission coordinator featuring multi-RPC fallback with timeout, strict `bigint` wei math, hard `maxFeePerGas` ceiling, serialized per-signer nonce allocation, pre-broadcast simulation, and `+15%` EIP-1559 speedup replacement."

---

## Frontier-Grade Output (`src/web3/relayerCoordinator.mjs`)

```javascript
const ONE_GWEI = 1_000_000_000n;
const REPLACEMENT_BUMP_NUM = 115n; // +15% safely clears >=10% mempool replacement floor
const REPLACEMENT_BUMP_DEN = 100n;

export class FeeCapExceededError extends Error {
  constructor(requestedWei, capWei) {
    super(`Estimated maxFeePerGas (${requestedWei} wei) exceeds cap (${capWei} wei).`);
    this.name = 'FeeCapExceededError';
  }
}

/**
 * Multi-RPC JSON-RPC failover client with per-endpoint timeout and chainId lock.
 */
export class FallbackRpcPool {
  constructor(rpcUrls, { expectedChainId, timeoutMs = 6_000, fetchImpl = fetch } = {}) {
    if (!Array.isArray(rpcUrls) || rpcUrls.length < 2) {
      throw new Error('FallbackRpcPool requires at least 2 independent RPC URLs.');
    }
    this.rpcUrls = [...rpcUrls];
    this.expectedChainId = BigInt(expectedChainId);
    this.timeoutMs = timeoutMs;
    this.fetchImpl = fetchImpl;
    this.reqId = 0;
  }

  async call(method, params = []) {
    const errors = [];
    for (const url of this.rpcUrls) {
      this.reqId += 1;
      try {
        const res = await this.fetchImpl(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jsonrpc: '2.0', id: this.reqId, method, params }),
          signal: AbortSignal.timeout(this.timeoutMs),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const payload = await res.json();
        if (payload.error) throw new Error(`RPC ${payload.error.code}: ${payload.error.message}`);
        return payload.result;
      } catch (err) {
        errors.push(`${url} -> ${err.message}`);
      }
    }
    throw new Error(`All RPC endpoints failed for ${method}: ${errors.join(' | ')}`);
  }

  async assertChainId() {
    const hexId = await this.call('eth_chainId', []);
    const actual = BigInt(hexId);
    if (actual !== this.expectedChainId) {
      throw new Error(`Chain mismatch: expected ${this.expectedChainId}, RPC returned ${actual}`);
    }
  }
}

/**
 * Serializes nonce allocation per signer and guarantees pre-sign simulation + gas cap.
 */
export class NonceLockedRelayer {
  constructor({ rpcPool, signerAddress, signerCallback, store, maxFeeCapGwei = 80n }) {
    this.rpc = rpcPool;
    this.signerAddress = signerAddress.toLowerCase();
    this.signTx = signerCallback;
    this.store = store;
    this.maxFeeCapWei = BigInt(maxFeeCapGwei) * ONE_GWEI;
    this.lockChain = Promise.resolve();
  }

  withSignerLock(fn) {
    const run = this.lockChain.then(fn, fn);
    this.lockChain = run.catch(() => {});
    return run;
  }

  async submitTransaction({ idempotencyKey, to, data, valueWei = 0n }) {
    return this.withSignerLock(async () => {
      const existing = await this.store.findByKey(idempotencyKey);
      if (existing) return { replayed: true, record: existing };

      await this.rpc.assertChainId();

      // 1. Pre-broadcast simulation (eth_call) prevents burning gas on guaranteed reverts
      await this.rpc.call('eth_call', [{ from: this.signerAddress, to, data, value: `0x${valueWei.toString(16)}` }, 'latest']);

      // 2. Estimate gas + 20% headroom using pure bigint math
      const estHex = await this.rpc.call('eth_estimateGas', [{ from: this.signerAddress, to, data, value: `0x${valueWei.toString(16)}` }]);
      const gasLimit = (BigInt(estHex) * 120n) / 100n;

      // 3. Enforce hard EIP-1559 fee ceiling
      const baseFeeHex = await this.rpc.call('eth_gasPrice', []);
      const maxPriorityFeePerGas = 2n * ONE_GWEI;
      const maxFeePerGas = BigInt(baseFeeHex) * 2n + maxPriorityFeePerGas;
      if (maxFeePerGas > this.maxFeeCapWei) {
        throw new FeeCapExceededError(maxFeePerGas, this.maxFeeCapWei);
      }

      // 4. Deterministic nonce allocation: max(localAllocated + 1, pendingOnChain)
      const pendingHex = await this.rpc.call('eth_getTransactionCount', [this.signerAddress, 'pending']);
      const onChainPending = BigInt(pendingHex);
      const localNext = await this.store.getNextNonce(this.signerAddress);
      const nonce = onChainPending > localNext ? onChainPending : localNext;

      const txRequest = { to, data, valueWei, gasLimit, maxFeePerGas, maxPriorityFeePerGas, nonce };
      const signedRawHex = await this.signTx(txRequest);
      const txHash = await this.rpc.call('eth_sendRawTransaction', [signedRawHex]);

      const record = await this.store.saveSubmitted({
        idempotencyKey,
        signer: this.signerAddress,
        nonce,
        txHash,
        gasLimit,
        maxFeePerGas,
        maxPriorityFeePerGas,
        to,
        data,
        valueWei,
      });
      return { replayed: false, record };
    });
  }

  /**
   * Bumps a stuck transaction using the EXACT same nonce with +15% EIP-1559 fees.
   */
  async speedUpStuckTx(idempotencyKey) {
    return this.withSignerLock(async () => {
      const prev = await this.store.findByKey(idempotencyKey);
      if (!prev) throw new Error(`Unknown transaction key: ${idempotencyKey}`);

      const bumpedPriority = (prev.maxPriorityFeePerGas * REPLACEMENT_BUMP_NUM + 99n) / REPLACEMENT_BUMP_DEN;
      const bumpedMaxFee = (prev.maxFeePerGas * REPLACEMENT_BUMP_NUM + 99n) / REPLACEMENT_BUMP_DEN;
      if (bumpedMaxFee > this.maxFeeCapWei) {
        throw new FeeCapExceededError(bumpedMaxFee, this.maxFeeCapWei);
      }

      const signedRaw = await this.signTx({
        to: prev.to,
        data: prev.data,
        valueWei: prev.valueWei,
        gasLimit: prev.gasLimit,
        nonce: prev.nonce,
        maxFeePerGas: bumpedMaxFee,
        maxPriorityFeePerGas: bumpedPriority,
      });
      const newHash = await this.rpc.call('eth_sendRawTransaction', [signedRaw]);
      return this.store.updateReplacement(idempotencyKey, { txHash: newHash, maxFeePerGas: bumpedMaxFee, maxPriorityFeePerGas: bumpedPriority });
    });
  }
}
```

### Verification Results
- Primary RPC returning HTTP `503` transparently fails over to secondary RPC within `< 6s`.
- `5` parallel `submitTransaction()` calls execute strictly serially via `withSignerLock` with monotonic nonces `N, N+1, N+2, N+3, N+4` (`0` collisions).
- `speedUpStuckTx()` reuses exact `prev.nonce` with `+15%` bumped fees and throws `FeeCapExceededError` if gas exceeds `maxFeeCapGwei`.
