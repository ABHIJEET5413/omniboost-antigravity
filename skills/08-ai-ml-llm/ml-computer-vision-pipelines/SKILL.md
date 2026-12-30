---
name: ml-computer-vision-pipelines
category: 08-ai-ml-llm
tags: [computer-vision, albumentations, object-detection, coco-map, onnx]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Engineers production computer vision training and export pipelines across
  PyTorch, timm, Ultralytics YOLO, and Albumentations with synchronized
  geometric transforms and verified ONNX/TensorRT inference parity. Use when
  configuring aspect-ratio-preserving letterbox resizing, applying train-only
  Albumentations transforms synchronized across bounding boxes and segmentation
  masks, balancing long-tail visual classes, computing COCO mAP@0.5:0.95 and
  per-class mIoU, or validating ONNX/TensorRT FP16 export numerical parity. Do
  not use when fine-tuning text LLMs with NF4 QLoRA adapters (use
  ml-pytorch-hf-lora-vram), designing tabular feature encoders or leakage splits
  (use ml-anti-leakage-training, ml-feature-engineering), processing speech
  ASR/TTS or video-audio multimodal APIs (use ai-audio-multimodal-workflows), or
  setting up production model registry drift alerts (use
  ml-mlops-registry-drift).
---

# Computer Vision Training, Augmentation & ONNX/TensorRT Export

Prevent distorted aspect ratios, desynchronized bounding boxes, validation augmentation leaks, silent BGR/RGB channel swaps, and broken FP16 TensorRT exports across classification, detection, and segmentation pipelines.

## Pre-Flight Inspection Gate

Audit image geometry, annotation integrity, and runtime deployment constraints before instantiating DataLoaders or backbones:

1. **Validate Image & Annotation Integrity**: Scan `100%` of images for EXIF orientation rotation (`ImageOps.exif_transpose`), corrupt JPEGs, grayscale vs. RGBA channel counts, out-of-bounds bounding boxes (`x_max > W`, `w <= 0`), and class ID gaps (`0..C-1`) prior to epoch 0.
2. **Audit Spatial Scale & Class Long-Tail Skew**: Measure image resolution percentiles (`W x H`), object pixel-area distribution (COCO Small `< 32^2`, Medium `32^2–96^2`, Large `> 96^2`), and per-class instance counts to select input stride (`32`-divisible) and sampling weights.
3. **Lock Target Deployment Runtime**: Confirm edge/server inference target (ONNX Runtime CPU/CUDA, TensorRT FP16/INT8, CoreML) and verify operator support (`opset >= 17`, NMS plugin compatibility, fixed vs. dynamic batch axes) before choosing exotic backbone blocks.

## Deterministic Execution Protocol

Execute these six stages in order (consult [references/cv-transforms-metrics-and-export-guide.md](references/cv-transforms-metrics-and-export-guide.md)):

1. **Enforce Channel Order & Aspect-Ratio-Preserving Geometry**:
   - Standardize immediately to **RGB `uint8`** on load (`cv2.cvtColor(..., cv2.COLOR_BGR2RGB)`), apply EXIF transpose, and normalize with the exact pretrained backbone `mean`/`std` (e.g., `timm.data.resolve_model_data_config(model)`).
   - Use **LongestMaxSize + PadIfNeeded (letterbox)** aligned to backbone stride (`32`) for detection/segmentation so circular or elongated objects never squash; store inverse `(scale, pad_x, pad_y)` metadata to map predictions back to original pixel coordinates accurately.
2. **Synchronize Train-Only Augmentations Across Images, Boxes & Masks**:
   - Build separate `train_transform` and `val_transform` pipelines in Albumentations (`A.Compose(..., bbox_params=A.BboxParams(format="coco", min_visibility=0.30, label_fields=["class_labels"]))`).
   - Apply stochastic geometric/photometric augmentations (horizontal flip, Mosaic/MixUp disabled during final `10–15` epochs, mild affine/color jitter) **strictly inside `train_transform`**; keep `val_transform` purely deterministic (letterbox + normalize + tensor).
   - Disable horizontal/vertical flips whenever label semantics are orientation-dependent (OCR digits, directional road signs, medical laterality).
3. **Mitigate Long-Tail Imbalance Without Corrupting Calibration**:
   - Combine **Repeat-Factor Sampling (RFS)** / class-balanced `WeightedRandomSampler` (`t = 0.001..0.01`) with **Focal Loss** ($\gamma = 2.0$) or **Varifocal/CIoU/DFL** loss for detection and **Dice + Cross-Entropy** for segmentation.
   - Maintain a clean un-oversampled validation set so reported mAP/mIoU reflects true production class priors.
4. **Prevent Spatial Leakage Across Video Frames & Burst Captures**:
   - Group dataset splits by `video_id`, `camera_session_id`, or perceptual hash cluster (`pHash` Hamming distance `<= 6`) rather than random frame shuffling; adjacent video frames in `train` and `val` inflate mAP by `+15–30` points falsely.
5. **Evaluate With Task-Native Localization & Slice Metrics**:
   - Compute **COCO `mAP@0.5:0.95`**, `mAP@0.50`, `AP_S / AP_M / AP_L`, and per-class AP/recall for object detection; **macro mIoU + boundary F1 + per-class Dice** for segmentation; **Macro-F1 + ECE** for classification.
   - Render `20` highest-loss validation images (FP/FN overlays) before promoting any checkpoint to catch label noise or letterbox unpadding offsets visually.
6. **Export & Numerically Verify ONNX / TensorRT Artifacts**:
   - Export in `model.eval()` with `torch.onnx.export(..., opset_version=17, do_constant_folding=True)` followed by `onnx.checker.check_model` and `onnxsim` graph check.
   - Verify parity against PyTorch FP32 on `>= 50` real validation images: assert max absolute logit diff `<= 1e-4` (ONNX FP32) or `<= 2e-2` (TensorRT FP16) AND end-to-end validation `mAP@0.5:0.95` drop `<= 0.5%` after quantization/export.

## Quantitative & Structural Guardrails

- **Zero Corrupt Bounding Boxes**: `100%` of post-augmentation boxes satisfy `0 <= x1 < x2 <= W`, `0 <= y1 < y2 <= H`, and `min_visibility >= 0.30`; `0` NaN box coordinates.
- **Exact Preprocessing Parity**: Training validation loader and production ONNX/TRT preprocessing share one canonical `(rgb_order, letterbox_pad_value, mean, std)` contract (`0` BGR/RGB mismatches).
- **Export Parity Ceiling**: ONNX FP32 `max_abs_diff <= 1e-4`; TRT FP16 `mAP@0.5:0.95` delta `<= -0.005` (`-0.5` AP); INT8 calibration uses `>= 500` representative unaugmented images with `mAP` delta `<= -0.015`.
- **Small-Object Visibility Floor**: Maintain `>= 16 px` minimum object side length post-resize; if `AP_S < 0.5 * AP_M`, increase input resolution (`640 -> 960/1280`) or enable tiled SAHI inference.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Applying random crops, flips, Mosaic, or brightness jitter inside the validation/test transform pipeline.
- **Strictly Forbidden**: Reading images with `cv2.imread()` (BGR) during inference when training used `PIL.Image.open()` (RGB), silently wrecking pretrained color filters.
- **Strictly Forbidden**: Naively squashing `1920x1080` frames directly to `640x640` without letterbox padding when detecting aspect-sensitive or small distant objects.
- **Strictly Forbidden**: Randomly splitting sequential video frames across `train` and `val` instead of grouping by `session_id`/`camera_clip_id`.
- **Strictly Forbidden**: Shipping an ONNX or TensorRT FP16/INT8 engine without running numerical output parity AND full-validation mAP regression checks against the PyTorch checkpoint.

## Progressive References & Worked Example

- Geometry transforms, augmentation safety matrix, COCO/mIoU metrics, and ONNX/TRT parity checklist: [references/cv-transforms-metrics-and-export-guide.md](references/cv-transforms-metrics-and-export-guide.md)
- Complete runnable Albumentations letterbox detection transform, COCO mAP evaluator & ONNX parity verifier: [examples/yolo-albumentations-onnx-pipeline.md](examples/yolo-albumentations-onnx-pipeline.md)
