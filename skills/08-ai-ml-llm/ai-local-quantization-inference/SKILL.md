---
name: ai-local-quantization-inference
category: 08-ai-ml-llm
tags: [quantization, gguf-llamacpp, vllm-serving, kv-cache, awq-gptq]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Governs local and self-hosted open-weight LLM quantization and serving across
  llama.cpp GGUF, vLLM, AWQ/GPTQ/EXL2, and Ollama with exact KV-cache VRAM math,
  perplexity degradation benchmarks, continuous batching tuning, and deterministic
  decoding. Use when quantizing open-weight checkpoints to GGUF, AWQ, GPTQ, or
  EXL2, sizing KV-cache VRAM budgets, tuning llama.cpp, vLLM, or Ollama continuous
  batching throughput, or benchmarking perplexity degradation. Do not use when
  fine-tuning LoRA or QLoRA adapters (use ml-pytorch-hf-lora-vram), routing cloud
  SaaS LLM APIs across providers (use ai-llm-cost-latency-routing), building audio
  ASR or video multimodal stacks (use ai-audio-multimodal-workflows), authoring
  LLM prompt rubrics (use ai-prompt-eval-harnesses), or tracking tabular model
  registry drift (use ml-mlops-registry-drift).
---

# Local Quantization & Open-Weight Inference Serving

Prevent GPU OOM crashes, silent quantization lobotomization, and throughput collapse when deploying self-hosted open-weight models on consumer GPUs, Apple Silicon unified memory, or multi-GPU vLLM nodes.

## Pre-Flight Inspection Gate

Before downloading weights, running `llama-quantize`, or booting a serving engine:

1. **Inventory Compute & Memory Bandwidth**: Record exact GPU model, total VRAM, memory bandwidth (`GB/s` — e.g., RTX 4090 `1,008 GB/s`, A100-80G `2,039 GB/s`, M3 Max `400 GB/s`), compute capability (Ampere sm_80+ for BF16/Marlin, Ada/Hopper sm_89+ for FP8 KV cache), and PCIe/NVLink interconnect.
2. **Extract Architecture Geometry from `config.json`**: Read `num_hidden_layers`, `num_key_value_heads`, `head_dim`, `vocab_size`, `max_position_embeddings`, and `torch_dtype` to calculate exact weight and KV-cache footprints prior to deployment.
3. **Define Target Serving Envelope**: Fix required context window (`max_model_len`), peak concurrent sequences, P95 Time-to-First-Token (`TTFT`), Inter-Token Latency (`ITL`), and maximum allowable perplexity/eval regression vs FP16 reference.

## Deterministic Execution Protocol

Execute these stages in order (consult [references/quantization-kv-vram-playbook.md](references/quantization-kv-vram-playbook.md)):

1. **Compute Total VRAM Budget Before Loading**:
   - Calculate `VRAM_total = Weight_GB + KV_Cache_GB + Runtime_Scratch_GB`.
   - Apply exact GQA KV-cache math: `KV_bytes_per_tok = 2 * n_layers * n_kv_heads * head_dim * dtype_bytes`. Reserve `1.0–2.0 GiB` for CUDA/Metal context + activation scratchpad and cap utilization at `<= 90%` (`--gpu-memory-utilization 0.88`).
2. **Select Quantization Format by Hardware & Concurrency**:
   - **Single-user / Apple Silicon / Hybrid CPU-GPU**: GGUF via `llama.cpp` or Ollama (`Q4_K_M` default floor, `Q5_K_M`/`Q6_K`/`Q8_0` for code/math/tool-calling; generate with importance matrix `--imatrix` on domain calibration text for `<= 4 bpw`).
   - **Multi-user GPU API Server**: vLLM with `AWQ` or `GPTQ-Marlin` (4-bit kernels fused for high-concurrency throughput) or native `FP8` (Ada/Hopper).
   - **High-Throughput Single/Dual Consumer GPU**: `EXL2` tuned to exact fractional bpw (e.g., `4.65 bpw`) matching remaining VRAM after locking KV cache.
3. **Benchmark Quality Degradation Against FP16 / Q8_0**:
   - Measure WikiText-2 perplexity (`llama-perplexity`) AND KL-divergence (`--kl-divergence`) alongside a 100+ item downstream task probe (JSON schema adherence, coding pass@1, tool-call validity).
   - Reject any quant exhibiting `ΔPPL > +0.25` (relative `> +3.5%`) or downstream pass-rate drop `> 2.5 percentage points` vs FP16/Q8_0.
4. **Tune Continuous Batching & Prefix Caching**:
   - In vLLM, enable `--enable-chunked-prefill` and `--enable-prefix-caching` for shared system prompts; bound `--max-model-len` to actual SLA needs rather than raw 128k defaults that starve KV blocks.
   - Measure throughput (`tok/s`), P95 `TTFT`, and P95 `ITL` across concurrency sweep (`1, 4, 16, 32` streams) using `vllm bench serve` or `llama-bench`.
5. **Lock Deterministic Decoding Profiles**:
   - Set `temperature=0.0`, `top_p=1.0`, `top_k=-1`, `repetition_penalty=1.0`, explicit integer `seed`, and `stop` sequences in a versioned serving manifest; document batch-size floating-point non-associativity bounds.

## Quantitative & Structural Guardrails

- **Hard VRAM Headroom**: Peak allocated VRAM strictly `<= 90%` of physical device VRAM at maximum declared `max_num_seqs * max_model_len` (zero silent PCIe/CPU offloading unless explicitly engineered).
- **Quantization Fidelity Ceiling**: WikiText-2 perplexity delta vs FP16 strictly `<= +0.15` for `Q5_K_M`/`Q6_K`/`Q8_0`, `<= +0.30` for `Q4_K_M`/`AWQ-4bit`; sub-3-bit quants (`Q2_K`, `IQ2_*`) banned for tool-calling or code generation.
- **Bandwidth-Bound Sanity Check**: Single-stream decode speed must achieve `>= 55%` of theoretical memory-bandwidth ceiling (`Bandwidth_GBs / Model_Size_GB`); lower ratios signal CPU offload, PCIe bottleneck, or missing FlashAttention/Marlin kernels.
- **Latency SLOs**: Interactive chat P95 `TTFT <= 800 ms`, P95 `ITL <= 40 ms` (`>= 25 tok/s` per stream) under target concurrency.
- **Immutable Serving Pin**: Every deployment pins exact GGUF/HF commit SHA256, engine build tag, KV cache dtype, and sampler parameters.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Deploying default `max_model_len=131072` on a 24 GB GPU without calculating KV-cache block exhaustion, crashing under 2 concurrent users.
- **Strictly Forbidden**: Using `Q2_K` or uncalibrated `Q3_K_S` quants for structured JSON, function calling, or multi-step reasoning tasks.
- **Strictly Forbidden**: Running Ollama or `llama-server` with silent partial CPU layer offload (`n_gpu_layers < total_layers`) in latency-sensitive APIs without measuring the 5–10× token/sec cliff.
- **Strictly Forbidden**: Assuming `temperature=0.0` guarantees bit-exact output across varying continuous batch sizes or different CUDA kernel builds without verifying deterministic flags.
- **Strictly Forbidden**: Judging a quantized model solely by "vibe prompts" instead of measuring `ΔPPL`, KL-divergence, and task accuracy deltas against FP16 or `Q8_0`.

## Progressive References & Worked Example

- KV-cache VRAM formulas, GGUF/AWQ/GPTQ/EXL2 quality matrix & vLLM tuning flags: [references/quantization-kv-vram-playbook.md](references/quantization-kv-vram-playbook.md)
- Complete VRAM budget calculator, `llama.cpp` quant benchmark & vLLM production launch manifest: [examples/vllm-llamacpp-quant-bench.md](examples/vllm-llamacpp-quant-bench.md)
