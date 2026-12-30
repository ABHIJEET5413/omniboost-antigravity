# VRAM Accounting, Precision Flags & QLoRA Configuration Matrix

## 1. Component-Level GPU Memory Estimator

For a decoder transformer with parameter count $P$ (billions), trainable adapter count $P_a$ (billions), hidden size $H$, layer count $L$, attention heads $A$, micro-batch size $B$, and sequence length $S$:

| Memory Component | Full BF16 AdamW | LoRA (BF16 Base, AdamW) | QLoRA (NF4 Double-Quant, Paged 8-bit AdamW) |
| --- | --- | --- | --- |
| Static Base Weights | $2.0 \times P$ GB | $2.0 \times P$ GB | $0.55 \times P$ GB (`0.5` B/param + double-quant scales) |
| FP32 Master Weights | $4.0 \times P$ GB | $4.0 \times P_a$ GB (adapters only) | $4.0 \times P_a$ GB (adapters only) |
| Gradients | $2.0 \times P$ GB | $2.0 \times P_a$ GB | $2.0 \times P_a$ GB |
| Optimizer Moments ($m, v$) | $8.0 \times P$ GB | $8.0 \times P_a$ GB | $2.0 \times P_a$ GB (8-bit quantized states, host-paged) |
| Activations (No Checkpointing) | $\approx \frac{B \cdot S \cdot L \cdot H \cdot 34}{10^9}$ GB | Same linear projection input cache | Same linear projection input cache |
| Activations (Gradient Checkpointing + FA2) | $\approx \frac{B \cdot S \cdot L \cdot H \cdot 2.5}{10^9}$ GB | $\approx \frac{B \cdot S \cdot L \cdot H \cdot 2.5}{10^9}$ GB | $\approx \frac{B \cdot S \cdot L \cdot H \cdot 2.5}{10^9}$ GB |
| CUDA Context & Fragmentation Buffer | $1.2\text{--}2.0$ GB + `15%` margin | $1.2\text{--}1.8$ GB + `15%` margin | $1.0\text{--}1.5$ GB + `15%` margin |

### Reference Capacity Targets (`S = 2048`, `r = 16`, Gradient Checkpointing + FlashAttention-2)

| Model Size | GPU VRAM Tier | Recommended Strategy | Micro-Batch $B$ | Expected Peak Allocated |
| --- | --- | --- | --- | --- |
| 1B–3B | 12 GB (RTX 3060/4070) | LoRA BF16 (`paged_adamw_8bit`) | 2–4 | 7.5–9.8 GB |
| 7B–8B | 16 GB (T4 / RTX 4080 / L4) | QLoRA NF4 (`bf16` on L4/4080, `fp16` on T4) | 1–2 | 10.2–13.4 GB |
| 7B–8B | 24 GB (RTX 3090/4090 / A10G) | LoRA BF16 or QLoRA NF4 (`S = 4096`) | 2–4 | 18.5–21.0 GB |
| 14B–32B | 48 GB (L40S / A6000) | QLoRA NF4 (`r = 32`, `use_rslora=True`) | 1–2 | 26.0–38.0 GB |
| 70B | 2x80 GB (A100/H100) | FSDP + QLoRA NF4 (`bnb_4bit_quant_storage=torch.bfloat16`) | 1 | 52.0–64.0 GB/GPU |

## 2. GPU Compute Capability & Precision Matrix

| GPU Family | Compute Capability | Native `bf16` | `GradScaler` Needed | Attention Backend | Allocator Setting |
| --- | --- | --- | --- | --- | --- |
| Turing (`T4`, `RTX 2080`) | `7.5` | No | **Yes** (`fp16`) | `sdpa` (mem-efficient) | `expandable_segments:True` |
| Ampere (`A10G`, `A100`, `RTX 3090`) | `8.0` / `8.6` | **Yes** | No | `flash_attention_2` | `expandable_segments:True` |
| Ada (`L4`, `L40S`, `RTX 4090`) | `8.9` | **Yes** | No | `flash_attention_2` | `expandable_segments:True` |
| Hopper (`H100`, `H200`) | `9.0` | **Yes** | No | `flash_attention_2` / FA3 | `expandable_segments:True` |

## 3. LoRA Hyperparameter & Target Module Decision Table

| Adaptation Regime | Rank `r` | `lora_alpha` | `use_rslora` | `lora_dropout` | Target Modules | Learning Rate |
| --- | --- | --- | --- | --- | --- | --- |
| Formatting / JSON Schema Alignment | `8` | `16` | `False` | `0.05` | `q,k,v,o,gate,up,down` | `1e-4` – `2e-4` |
| Domain Instruction SFT (5k–50k rows) | `16` | `32` | `False` | `0.05` | `q,k,v,o,gate,up,down` | `1e-4` – `2e-4` |
| Complex Reasoning / Code Synthesis | `32`–`64` | `64`–`128` | `True` | `0.05` | All linear + `embed_tokens` if new tokens added | `5e-5` – `1e-4` |
| Continued Domain Pretraining (CPT) | `64`–`128` | `128` | `True` | `0.0` | All linear + `modules_to_save=["embed_tokens","lm_head"]` | `2e-5` – `5e-5` |

> Note: When `use_rslora=True`, scaling becomes $\frac{\alpha}{\sqrt{r}}$ instead of $\frac{\alpha}{r}$, preventing gradient collapse at high ranks (`r >= 32`).

## 4. Prompt-Masking & Special Token Failure Checklist

1. **Right-Padding vs. Left-Padding**:
   - Training MUST use `tokenizer.padding_side = "right"` so positional offsets stay aligned with standard causal masks.
   - Batched generation/eval MUST switch to `tokenizer.padding_side = "left"`.
2. **EOS Survival Verification**:
   - After constructing `labels`, assert `labels[i, eos_pos] == tokenizer.eos_token_id` while `labels[i, eos_pos + 1:] == -100`.
   - If you overwrite all `input_ids == pad_token_id` with `-100` when `pad_token_id == eos_token_id`, the model NEVER receives gradient signal to emit EOS!
3. **Truncation Guard**:
   - If a prompt alone exceeds `max_seq_len - 16`, every label becomes `-100` and `F.cross_entropy` returns `NaN`. Drop or pre-filter such records during dataset preprocessing and log the filtered count.

## 5. Runtime Failure Triage Table

| Observed Failure | Root Cause Signature | Immediate Deterministic Remediation |
| --- | --- | --- |
| `CUDA out of memory` on step 2 (not step 1) | Optimizer states lazily allocated after first `step()` | Switch to `paged_adamw_8bit`, cut `micro_batch` by `2x`, double `grad_accum` |
| `loss = nan` on step 1 | All-`-100` label row or `fp16` overflow in attention | Assert `(labels != -100).sum(dim=1).min() >= 1`; verify `GradScaler` or switch to `bf16` |
| `loss` stalls flat after warmup | Wrong target modules or `lr` too low (`1e-6` for LoRA) | Print `model.print_trainable_parameters()`; raise LoRA LR to `1e-4` |
| Model repeats tokens forever at inference | EOS token masked out as `-100` during SFT | Preserve final assistant EOS in `labels`; verify with 5 greedy decodes |
| Degraded accuracy after `merge_and_unload()` | Merging LoRA deltas directly into 4-bit quantized weights | Reload base model in `torch.bfloat16`, load PEFT adapter, then `merge_and_unload()` |
