# Quantization, KV-Cache VRAM Math & Serving Playbook

## 1. Exact VRAM & KV-Cache Sizing Equations

Never estimate VRAM from parameter count alone. Compute all three components:

$$\text{VRAM}_{\text{weights}} \approx \frac{P \times \text{bpw}}{8} \times 1.05 \text{ (GiB)}$$

$$\text{KV}_{\text{bytes/token}} = 2 \times L \times H_{\text{kv}} \times d_{\text{head}} \times b_{\text{kv}}$$

$$\text{VRAM}_{\text{total}} = \text{VRAM}_{\text{weights}} + \left(\frac{N_{\text{conc}} \times C_{\text{ctx}} \times \text{KV}_{\text{bytes/token}}}{1024^3}\right) + \text{VRAM}_{\text{scratch}}$$

Where $P$ = parameters in billions, $L$ = layers, $H_{\text{kv}}$ = KV heads (GQA), $d_{\text{head}}$ = head dimension, $b_{\text{kv}}$ = bytes per KV element (`2` for FP16/BF16, `1` for FP8/Q8_0), $N_{\text{conc}}$ = concurrent active sequences, $C_{\text{ctx}}$ = active context length, and $\text{VRAM}_{\text{scratch}} \approx 1.2\text{–}2.0\text{ GiB}$.

### Worked Reference Footprint Table (Llama-3.1-8B-Instruct: $L=32, H_{\text{kv}}=8, d_{\text{head}}=128$)
- FP16 KV per token: $2 \times 32 \times 8 \times 128 \times 2 = 131{,}072\text{ B} = 128\text{ KiB/tok}$ (`1.00 GiB` per 8,192-token sequence).
- FP8 / Q8_0 KV per token: `64 KiB/tok` (`0.50 GiB` per 8,192-token sequence).

| Quant Format | Effective bpw | Weights (GiB) | KV Cache (16 seq × 8k, FP8) | Scratch (GiB) | Total VRAM | Fits 16 GB? | Fits 24 GB? |
| --- | --- | --- | --- | --- | --- | --- | --- |
| BF16 (Baseline) | `16.0` | `16.0` | `8.0` | `1.5` | `25.5 GiB` | No | No |
| GGUF `Q8_0` | `8.5` | `8.5` | `8.0` | `1.5` | `18.0 GiB` | No | Yes |
| GGUF `Q5_K_M` | `5.7` | `5.7` | `8.0` | `1.5` | `15.2 GiB` | Tight (95%) | Yes |
| GGUF `Q4_K_M` | `4.85` | `4.9` | `8.0` | `1.5` | `14.4 GiB` | Yes (90%) | Yes |
| AWQ / GPTQ-Marlin 4-bit | `4.5` | `4.6` | `8.0` | `1.5` | `14.1 GiB` | Yes (88%) | Yes |

## 2. Quantization Scheme Comparison & Calibration Rules

| Scheme | Runtime Target | Calibration Required | Typical WikiText-2 ΔPPL (8B) | Recommended Workload |
| --- | --- | --- | --- | --- |
| `Q8_0` (GGUF) | llama.cpp / Ollama | None | `+0.004` | Lossless reference baseline on local rigs |
| `Q6_K` / `Q5_K_M` | llama.cpp / Ollama | Optional imatrix | `+0.02 – +0.06` | Code synthesis, strict JSON, agent planning |
| `Q4_K_M` | llama.cpp / Ollama | Strongly advised (`--imatrix`) | `+0.08 – +0.18` | Default general local assistant floor |
| `IQ4_XS` | llama.cpp | Mandatory `--imatrix` | `+0.10 – +0.20` | Tight VRAM when imatrix built on domain text |
| `AWQ` (W4A16) | vLLM / TensorRT-LLM | 128–512 domain samples | `+0.09 – +0.16` | Multi-user production vLLM with high batching |
| `GPTQ-Marlin` (W4A16) | vLLM (Ampere+) | 128–512 domain samples | `+0.10 – +0.18` | Peak batched decode throughput on sm_80+ GPUs |
| `FP8` (W8A8) | vLLM (Ada/Hopper) | Dynamic or static scales | `+0.01 – +0.04` | High-SLO serving on L40S / RTX 4090 / H100 |
| `EXL2` (4.0–6.0 bpw) | ExLlamaV2 / TabbyAPI | Calibration dataset | `+0.05 – +0.15` | Fractional VRAM packing on consumer GPUs |

### Importance Matrix (imatrix) Calibration Command
Never quantize to `<= 4.5 bpw` on specialized code/JSON tasks without generating an importance matrix from representative prompts:
```bash
llama-imatrix -m model-f16.gguf -f calibration_domain_512k.txt -o model.imatrix --chunks 128 -ngl 99
llama-quantize --imatrix model.imatrix model-f16.gguf model-q4_k_m.gguf Q4_K_M
```

## 3. Continuous Batching & Engine Tuning Checklist

### vLLM Production Flags (24 GB Ada/Ampere GPU, 8B AWQ)
- `--quantization awq_marlin`: Selects fused Marlin W4A16 GEMM kernel (2–3× faster than naive AWQ at batch > 4).
- `--gpu-memory-utilization 0.88`: Reserves 12% safety headroom for CUDA graphs and fragmentation.
- `--max-model-len 8192`: Prevents pre-allocating excessive KV slots for unused 128k windows.
- `--kv-cache-dtype fp8`: Halves KV-cache VRAM on Ada/Hopper GPUs (`sm_89+`) with negligible accuracy impact.
- `--enable-chunked-prefill --max-num-batched-tokens 2048`: Stops long prompts from stalling active decode streams (keeps P95 ITL `< 40 ms`).
- `--enable-prefix-caching`: Reuses KV blocks for shared system instructions and few-shot templates across requests.

### `llama-server` Flags (Single-Node Parallel Slots)
- `-ngl 99`: Forces 100% GPU offload (fail loudly if VRAM insufficient instead of silent CPU crawl).
- `-fa` (FlashAttention) + `-ctk q8_0 -ctv q8_0`: Enables quantized KV cache with `< 0.02` PPL penalty.
- `-np 4 -c 32768`: Allocates 4 parallel slots of `8,192` tokens each (`-c` is total context divided across `-np` slots!).

## 4. Deterministic Decoding & Hardware Parity Notes

- **Greedy Determinism**: Fix `temperature: 0.0`, `top_p: 1.0`, `top_k: -1`, `seed: 42`, and disable `min_p` / `presence_penalty` / `frequency_penalty`.
- **Batch-Invariance Caveat**: Under continuous batching, FP16/BF16 GEMM reduction ordering varies slightly between batch size 1 and batch size 16, occasionally flipping near-tie top-2 logits. For strict reproducibility tests, run single-stream (`concurrency=1`) or record top-5 logprob margins (`logprob_1 - logprob_2`).
- **Bandwidth Efficiency Audit**: Compute `efficiency = measured_decode_tok_s / (gpu_bw_gb_s / model_weights_gb)`. Values `< 0.55` indicate misconfigured GPU layers, missing FlashAttention, or PCIe bottleneck.
