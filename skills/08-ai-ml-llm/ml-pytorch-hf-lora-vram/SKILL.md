---
name: ml-pytorch-hf-lora-vram
category: 08-ai-ml-llm
tags: [pytorch, huggingface, qlora, vram-budget, fine-tuning]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Budgets GPU VRAM and hardens PyTorch, Hugging Face PEFT, and 4-bit NF4
  QLoRA/LoRA fine-tuning loops against OOM crashes, precision underflow, and
  gradient explosion. Use when sizing GPU memory for LLM or transformer
  fine-tuning, configuring NF4 bitsandbytes quantization with PEFT LoRA target
  modules, implementing BF16/FP16 AMP GradScaler loops, masking SFT prompt
  labels with -100, or tuning gradient checkpointing and accumulation steps. Do
  not use when auditing tabular train/val/test leakage or stratified splits
  (use ml-anti-leakage-training), running local GGUF/AWQ/GPTQ serving
  quantization (use ai-local-quantization-inference), training object detection
  or segmentation backbones (use ml-computer-vision-pipelines), curating
  synthetic SFT corpora (use ai-synthetic-dataset-curation), or tracking model
  registry drift in production (use ml-mlops-registry-drift).
---

# PyTorch, Hugging Face & LoRA/QLoRA VRAM Engineering

Eliminate CUDA out-of-memory crashes, FP16 underflow NaNs, silent pad-token loss corruption, and runaway adapter divergence when fine-tuning transformer architectures on constrained GPUs.

## Pre-Flight Inspection Gate

Inspect the training node and dataset before writing trainer or optimizer code:

1. **Probe GPU Architecture & Memory Headroom**: Check `torch.cuda.get_device_capability()` (`>= (8, 0)` unlocks native `bfloat16` and FlashAttention-2; `< (8, 0)` requires `float16` + `GradScaler` and SDPA math/mem-efficient kernels), total VRAM (`torch.cuda.mem_get_info()`), PCIe/NVLink interconnect, and `bitsandbytes`/`peft`/`accelerate` library versions.
2. **Audit Token Length Percentiles**: Tokenize a 1,000-sample slice with the exact chat template to measure `p50`, `p95`, `p99`, and `max` sequence lengths; never guess `max_seq_len` because activation memory scales quadratically with uncompressed attention or linearly with FlashAttention.
3. **Compute Analytical VRAM Ceiling**: Sum base weights, quantized double-quant overhead, trainable LoRA parameters, optimizer moments, activation checkpoints, and `15%` CUDA allocator fragmentation reserve before allocating tensors.

## Deterministic Execution Protocol

Execute in strict sequence (refer to [references/vram-accounting-and-qlora-matrix.md](references/vram-accounting-and-qlora-matrix.md)):

1. **Configure Precision & Quantization Explicitly**:
   - For QLoRA, pass `BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_quant_type="nf4", bnb_4bit_use_double_quant=True, bnb_4bit_compute_dtype=torch.bfloat16)` and call `prepare_model_for_kbit_training(model, use_gradient_checkpointing=True)` before attaching adapters.
   - Set `model.config.use_cache = False` whenever gradient checkpointing is active (`gradient_checkpointing_kwargs={"use_reentrant": False}`).
2. **Attach High-Coverage PEFT Adapter Modules**:
   - Inspect linear layer suffixes via `model.named_modules()` and target all attention plus MLP projections (`q_proj`, `k_proj`, `v_proj`, `o_proj`, `gate_proj`, `up_proj`, `down_proj`) rather than `q_proj`/`v_proj` alone.
   - Set `lora_alpha = 2 * r` (or `r` with `use_rslora=True` for `r >= 32`), keep `bias="none"`, and log exact trainable parameter ratio (`trainable_params / total_params`).
3. **Enforce `-100` Prompt Masking & Pad Hygiene**:
   - Assign an explicit pad token distinct from EOS when resizing or using an existing `<|finetune_right_pad_id|>` token; if reusing EOS as pad, mask trailing pad tokens strictly via `attention_mask` while preserving the single terminating EOS token in `labels`.
   - Set every system, user, and assistant-header token position in `labels` to `-100` so cross-entropy loss backpropagates exclusively across target assistant completion tokens.
4. **Lock Effective Batch Size & Optimizer Math**:
   - Scale gradients by `1 / grad_accum_steps` inside custom loops, call `optimizer.zero_grad(set_to_none=True)`, and use `paged_adamw_8bit` for QLoRA to offload optimizer spikes to host RAM without crashing CUDA allocation.
   - Apply cosine decay with `3%–5%` linear warmup; unscale before clipping (`scaler.unscale_(optimizer)`) and clip `torch.nn.utils.clip_grad_norm_(trainable_params, max_norm=1.0)`.
5. **Install NaN/Inf Circuit Breaker & Peak VRAM Telemetry**:
   - Verify `torch.isfinite(loss)` and `torch.isfinite(grad_norm)` at every optimizer step; on trip, dump batch IDs, step index, learning rate, and layer gradient norms to `crash_diagnostics.json` and exit non-zero (`sys.exit(2)`).
   - Call `torch.cuda.reset_peak_memory_stats()` at step 1 and assert `torch.cuda.max_memory_allocated() < 0.90 * total_vram` over a 20-step dry run before launching multi-epoch jobs.
6. **Verify Adapter Merge & Checkpoint Integrity**:
   - Save adapter weights, tokenizer, `training_args.json`, and optimizer/scheduler state atomically; if merging QLoRA adapters for downstream serving, dequantize base weights to `bf16`/`fp16` before `merge_and_unload()` rather than merging directly into 4-bit weights.

## Quantitative & Structural Guardrails

- **Peak Memory Headroom**: Dry-run peak allocated VRAM must remain `<= 88%` of device capacity (`PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True` enabled to curb fragmentation).
- **Masked Label Coverage**: At least `100%` of prompt tokens masked as `-100`, `>= 1` unmasked completion token per sequence, and zero batches with all-`-100` labels (which emit `NaN` cross-entropy loss).
- **Gradient Stability Ceiling**: `max_grad_norm <= 1.0`; halt immediately if `> 3` consecutive steps skip `GradScaler` updates or exhibit `grad_norm > 10.0` post-warmup.
- **Effective Batch Consistency**: Keep `micro_batch * grad_accum * world_size` constant across single-GPU and multi-GPU runs; target `16–64` sequences (or `32k–131k` tokens) per optimizer step for SFT.
- **Adapter Footprint Budget**: Trainable LoRA parameter share stays within `0.5%–3.5%` for `r in {8, 16, 32, 64}` unless embedding/lm_head adaptation is explicitly justified by new special tokens.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Enabling `torch.float16` mixed precision without `torch.amp.GradScaler`, or attaching `GradScaler` unnecessarily to `bfloat16`.
- **Strictly Forbidden**: Leaving `model.config.use_cache = True` alongside gradient checkpointing, silently disabling memory savings and triggering warnings or OOMs.
- **Strictly Forbidden**: Setting `pad_token = eos_token` and masking every occurrence of `eos_token_id` in `labels`, causing fine-tuned models to ramble infinitely without emitting stop tokens.
- **Strictly Forbidden**: Computing SFT loss on unmasked user prompts or passing all-`-100` truncated samples into `CrossEntropyLoss`.
- **Strictly Forbidden**: Calling `merge_and_unload()` directly on a 4-bit quantized base model instead of reloading the `bf16`/`fp16` base weights first.

## Progressive References & Worked Example

- VRAM formulas, QLoRA vs. LoRA vs. FSDP decision matrix, and dtype flags: [references/vram-accounting-and-qlora-matrix.md](references/vram-accounting-and-qlora-matrix.md)
- End-to-end runnable QLoRA SFT loop with `-100` masking, AMP, and NaN breaker: [examples/qlora-sft-trainer-walkthrough.md](examples/qlora-sft-trainer-walkthrough.md)
