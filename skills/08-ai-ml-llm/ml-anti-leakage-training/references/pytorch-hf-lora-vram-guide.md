# PyTorch, Hugging Face, LoRA/QLoRA & VRAM Budget Guide

## 1. Quick VRAM Budget Estimator (Before Launching Training)

Prevent mid-epoch CUDA OOM crashes by estimating peak memory up front:

| Training Mode (Model Params `P` in Billions) | Approx. Weights + Optimizer + Gradients (Base) | Activation Mitigation Controls |
| --- | --- | --- |
| Full FP32 AdamW | `~16 * P` GB (4B weights + 4B grads + 8B Adam states) | Switch to AMP `bf16` + gradient checkpointing |
| Mixed Precision (`bf16`/`fp16` AdamW) | `~12–16 * P` GB (FP32 master weights + states) | Use 8-bit AdamW (`paged_adamw_8bit`) |
| **LoRA** (`bf16` base, `r=8..32` adapters) | `~2 * P` GB base + `< 0.5` GB trainable adapter states | Enable `gradient_checkpointing_enable()` + micro-batch `1..4` |
| **QLoRA** (4-bit NF4 base + `bf16` compute) | `~0.65 * P` GB base + adapter states + activations | Ideal for 7B–8B models on 12–16 GB consumer GPUs |

Always maintain effective batch size via:
`effective_batch_size = micro_batch_size * gradient_accumulation_steps * num_gpus`

## 2. PyTorch Training Loop Invariants

Every custom PyTorch loop MUST enforce all seven invariants:
1. **Zero-Grad Before Backward**: `optimizer.zero_grad(set_to_none=True)` cleanly clears gradients with lower memory overhead.
2. **Correct Loss Input Space**: Pass raw logits (NOT `sigmoid`/`softmax`) to `BCEWithLogitsLoss` and `CrossEntropyLoss` for numerical stability.
3. **Mixed Precision Safety**:
   - Prefer `torch.amp.autocast(device_type=device.type, dtype=torch.bfloat16)` on Ampere+ GPUs (no `GradScaler` needed for `bf16`).
   - When using `float16` on older GPUs, wrap backward/unscale/step with `torch.amp.GradScaler`.
4. **Gradient Clipping**: Always unscale (if using `GradScaler`) then call `torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)` before `optimizer.step()`.
5. **NaN / Inf Circuit Breaker**: Check `if not torch.isfinite(loss):` every step; dump batch index, learning rate, and tensor stats, then exit non-zero cleanly instead of burning GPU hours on `NaN` weights.
6. **Zero Tensor-Graph Leaks**: Always call `loss.detach().item()` before appending to metric accumulators.
7. **Strict Train/Eval Mode Switching**: Call `model.eval()` and `with torch.inference_mode():` for validation/test, then restore `model.train()` afterward (critical for BatchNorm and Dropout).

## 3. Hugging Face & LoRA / QLoRA Best Practices

- **Explicit Pad Token**: For decoder-only LLMs lacking a pad token, set `tokenizer.pad_token = tokenizer.eos_token` and mask prompt tokens with `-100` in `labels` so loss computes only on completion tokens when doing SFT.
- **LoRA Target Modules**: Target attention + MLP projections (`q_proj`, `k_proj`, `v_proj`, `o_proj`, `gate_proj`, `up_proj`, `down_proj`) with explicit `r`, `lora_alpha`, and `lora_dropout`.
- **Atomic Checkpointing & Resumability**:
  - Save checkpoints to a temporary path and rename atomically (`os.replace`) or via `save_pretrained` + separate `best_metrics.json`.
  - Keep `save_total_limit` bounded (e.g., best + latest) so checkpoints do not fill local disk.
  - Persist exact `config.json`, `tokenizer`, fitted sklearn preprocessor (`joblib`), random seed, and validation threshold alongside model weights.
