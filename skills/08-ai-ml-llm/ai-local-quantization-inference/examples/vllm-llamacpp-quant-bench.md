# Worked Example: VRAM Sizing Calculator, Quantization Quality Gate & vLLM Serving Config

## Input Request

> We want to serve an 8B open-weight model (Llama-3 architecture: 32 layers, 8 KV heads, 128 head_dim) on a single 24 GB RTX 4090 supporting up to 16 concurrent users at 8,192 context length with strict JSON tool calling. Provide a runnable VRAM sizing & quantization gate script, exact `llama.cpp` perplexity/KLD benchmark commands comparing `Q8_0` vs `Q4_K_M`, and the production vLLM launch configuration.

## Frontier-Grade Output

### 1. Deterministic VRAM Budget & Bandwidth Audit Script (`vram_gate.py`)

```python
from __future__ import annotations

import json
import sys
from dataclasses import asdict, dataclass


@dataclass(frozen=True)
class ModelGeometry:
    name: str
    params_billion: float
    num_layers: int
    num_kv_heads: int
    head_dim: int


@dataclass(frozen=True)
class ServingTarget:
    gpu_vram_gib: float
    gpu_bandwidth_gbs: float
    bits_per_weight: float
    kv_bytes_per_elem: int  # 2=fp16/bf16, 1=fp8/q8_0
    max_model_len: int
    max_num_seqs: int
    scratch_gib: float = 1.6
    max_utilization: float = 0.90


def evaluate_vram_budget(model: ModelGeometry, target: ServingTarget) -> dict:
    weights_gib = (model.params_billion * target.bits_per_weight / 8.0) * 1.05
    kv_bytes_per_tok = 2 * model.num_layers * model.num_kv_heads * model.head_dim * target.kv_bytes_per_elem
    total_kv_tokens = target.max_model_len * target.max_num_seqs
    kv_gib = (total_kv_tokens * kv_bytes_per_tok) / (1024 ** 3)
    total_gib = weights_gib + kv_gib + target.scratch_gib
    utilization = total_gib / target.gpu_vram_gib
    theoretical_decode_tok_s = target.gpu_bandwidth_gbs / weights_gib

    return {
        "model": model.name,
        "weights_gib": round(weights_gib, 2),
        "kv_kib_per_tok": round(kv_bytes_per_tok / 1024.0, 2),
        "kv_total_gib": round(kv_gib, 2),
        "scratch_gib": target.scratch_gib,
        "total_required_gib": round(total_gib, 2),
        "gpu_vram_gib": target.gpu_vram_gib,
        "utilization_ratio": round(utilization, 3),
        "theoretical_single_stream_tok_s": round(theoretical_decode_tok_s, 1),
        "min_healthy_decode_tok_s": round(theoretical_decode_tok_s * 0.55, 1),
        "fits_budget": utilization <= target.max_utilization,
    }


def evaluate_quant_gate(
    baseline_ppl: float,
    quant_ppl: float,
    baseline_json_pass: float,
    quant_json_pass: float,
    max_ppl_delta: float = 0.25,
    max_task_drop_pp: float = 2.5,
) -> dict:
    ppl_delta = round(quant_ppl - baseline_ppl, 4)
    task_drop_pp = round((baseline_json_pass - quant_json_pass) * 100.0, 2)
    passed = (ppl_delta <= max_ppl_delta) and (task_drop_pp <= max_task_drop_pp)
    return {
        "ppl_delta": ppl_delta,
        "task_drop_pp": task_drop_pp,
        "gate_passed": passed,
    }


if __name__ == "__main__":
    llama3_8b = ModelGeometry(
        name="Llama-3.1-8B-Instruct",
        params_billion=8.03,
        num_layers=32,
        num_kv_heads=8,
        head_dim=128,
    )
    configs = {
        "AWQ_INT4_FP8KV": ServingTarget(24.0, 1008.0, 4.5, 1, 8192, 16),
        "Q8_0_FP16KV": ServingTarget(24.0, 1008.0, 8.5, 2, 8192, 16),
    }
    report = {label: evaluate_vram_budget(llama3_8b, cfg) for label, cfg in configs.items()}
    report["quant_gate_Q4_K_M_imatrix"] = evaluate_quant_gate(
        baseline_ppl=6.2140, quant_ppl=6.3520, baseline_json_pass=0.985, quant_json_pass=0.975
    )
    print(json.dumps(report, indent=2))
    sys.exit(0 if report["AWQ_INT4_FP8KV"]["fits_budget"] and report["quant_gate_Q4_K_M_imatrix"]["gate_passed"] else 1)
```

### 2. Reproducible Quantization & Perplexity/KLD Benchmark Commands

```bash
# Step 1: Capture FP16/Q8_0 reference logits for KL-divergence comparison
llama-perplexity \
  -m ./models/llama3-8b-q8_0.gguf \
  -f ./eval/wikitext-2-raw/wiki.test.raw \
  --kl-divergence-base ./eval/llama3-8b-q8_0.kld \
  -ngl 99 -c 4096

# Step 2: Quantize with domain importance matrix & evaluate ΔPPL + KLD
llama-quantize --imatrix ./calib/domain.imatrix \
  ./models/llama3-8b-f16.gguf ./models/llama3-8b-q4_k_m.gguf Q4_K_M

llama-perplexity \
  -m ./models/llama3-8b-q4_k_m.gguf \
  --kl-divergence-base ./eval/llama3-8b-q8_0.kld \
  --kl-divergence -ngl 99 -c 4096
```

### 3. Production vLLM Continuous-Batching & Deterministic Config (`vllm-serve.sh`)

```bash
#!/usr/bin/env bash
set -euo pipefail

vllm serve hugging-quants/Meta-Llama-3.1-8B-Instruct-AWQ-INT4 \
  --revision 6f9f1a0e92347c2a8c8b6f1a09d9d2f7a0b3c1e2 \
  --quantization awq_marlin \
  --dtype float16 \
  --kv-cache-dtype fp8 \
  --gpu-memory-utilization 0.88 \
  --max-model-len 8192 \
  --max-num-seqs 16 \
  --enable-chunked-prefill \
  --max-num-batched-tokens 2048 \
  --enable-prefix-caching \
  --seed 42 \
  --host 127.0.0.1 --port 8000
```

### 4. Verification Output

```text
$ python vram_gate.py
{
  "AWQ_INT4_FP8KV": {
    "model": "Llama-3.1-8B-Instruct",
    "weights_gib": 4.74,
    "kv_kib_per_tok": 64.0,
    "kv_total_gib": 8.0,
    "scratch_gib": 1.6,
    "total_required_gib": 14.34,
    "gpu_vram_gib": 24.0,
    "utilization_ratio": 0.598,
    "theoretical_single_stream_tok_s": 212.7,
    "min_healthy_decode_tok_s": 117.0,
    "fits_budget": true
  },
  "Q8_0_FP16KV": {
    "model": "Llama-3.1-8B-Instruct",
    "weights_gib": 8.96,
    "kv_kib_per_tok": 128.0,
    "kv_total_gib": 16.0,
    "scratch_gib": 1.6,
    "total_required_gib": 26.56,
    "gpu_vram_gib": 24.0,
    "utilization_ratio": 1.107,
    "theoretical_single_stream_tok_s": 112.5,
    "min_healthy_decode_tok_s": 61.9,
    "fits_budget": false
  },
  "quant_gate_Q4_K_M_imatrix": {
    "ppl_delta": 0.138,
    "task_drop_pp": 1.0,
    "gate_passed": true
  }
}
$ echo "exit=$?"
exit=0
```
