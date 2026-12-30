# Computer Vision Transforms, Detection Metrics & ONNX/TensorRT Parity Guide

## 1. Task-to-Backbone, Resolution & Loss Selection Matrix

| Vision Task | Default Strong Baseline | Stride-Aligned Resolution | Recommended Loss | Primary Eval Metrics |
| --- | --- | --- | --- | --- |
| Image Classification | `timm` `convnext_small` / `eva02_base` | `224x224` or `384x384` | Cross-Entropy + Label Smoothing `0.1` / Focal | Top-1, Macro-F1, PR-AUC, ECE |
| Real-Time Object Detection | `YOLOv8/YOLO11` (`s`/`m`) or `RT-DETR` | `640x640` (`1280` for small objects) | CIoU + DFL + BCE/VFL | COCO `mAP@0.5:0.95`, `AP_S/M/L`, Recall@IoU0.5 |
| Semantic Segmentation | `SegFormer-B2` / `U-Net++` (`timm` encoder) | `512x512` or `768x768` | `0.5 * CE + 0.5 * Dice` (ignore `255`) | Macro `mIoU`, Boundary F1, per-class Dice |
| Instance Segmentation | `Mask2Former` / `YOLO-seg` | `640x640` or `1024x1024` | Box + Mask BCE + Dice | Mask `mAP@0.5:0.95` & Box `mAP@0.5:0.95` |

## 2. Augmentation Synchronization & Domain Safety Table

| Augmentation | Mask Sync | BBox Sync | Safe for OCR / Directional? | Recommended Probability / Range |
| --- | --- | --- | --- | --- |
| `LongestMaxSize` + `PadIfNeeded` | Exact (`border_mode=0`, `mask_value=255`) | Exact (letterbox shifts) | **Yes** (Train & Val) | `p=1.0` (`pad_val=114` YOLO / `0` ImageNet) |
| `HorizontalFlip` | Exact | Exact (`x' = W - x`) | **No** (disable for text, left/right anatomy, turn signs) | `p=0.5` |
| `Affine` (scale/translate/rotate) | Nearest-neighbor (`INTER_NEAREST`) | Recompute tight enclosing box (`min_visibility=0.30`) | Small angle only (`±5 deg` for OCR) | `scale=(0.8, 1.2)`, `rotate=(-12, 12)`, `p=0.5` |
| `ColorJitter` / `RandomBrightnessContrast` | Image only | Image only | Caution for color-coded defects/traffic lights | `brightness=0.2, contrast=0.2`, `p=0.5` |
| `Mosaic` / `CopyPaste` (detection) | Exact | Exact | Yes for dense scenes; **disable final `10–15` epochs** | `p=0.8` early -> `p=0.0` close-out |
| `RandomResizedCrop` | Nearest-neighbor | **Dangerous** (clips small objects) | Avoid for detection unless `min_visibility >= 0.4` | Classification only (`scale=(0.7, 1.0)`) |

> **Mask Interpolation Rule**: Always interpolate segmentation masks with `cv2.INTER_NEAREST`—bilinear interpolation invents phantom intermediate class IDs (`class 1` + `class 3` -> spurious `class 2` halo along every border!).

## 3. Exact Letterbox Inverse Mapping Math

When resizing an image of shape $(H_0, W_0)$ into a square canvas $S \times S$:

$$r = \min\left(\frac{S}{W_0}, \frac{S}{H_0}\right), \quad W_{\text{new}} = \text{round}(W_0 \cdot r), \quad H_{\text{new}} = \text{round}(H_0 \cdot r)$$
$$\text{pad}_x = \left\lfloor \frac{S - W_{\text{new}}}{2} \right\rfloor, \quad \text{pad}_y = \left\lfloor \frac{S - H_{\text{new}}}{2} \right\rfloor$$

To map any predicted box $(x_1, y_1, x_2, y_2)$ back to original image pixels without sub-pixel drift:

$$x_i^{\text{orig}} = \text{clip}\left(\frac{x_i - \text{pad}_x}{r}, 0, W_0\right), \qquad y_i^{\text{orig}} = \text{clip}\left(\frac{y_i - \text{pad}_y}{r}, 0, H_0\right)$$

## 4. Class-Balanced Sampling Formula (Repeat-Factor Sampling)

For long-tail detection/segmentation datasets where class $c$ appears in fraction $f_c$ of images with frequency threshold $t = 0.005$:

$$r_c = \max\left(1.0, \sqrt{\frac{t}{f_c}}\right), \qquad r_i = \max_{c \in \text{classes}(i)} r_c$$

Each training image $i$ is sampled with weight proportional to $r_i$ (clamped at `r_i <= 10.0` to prevent extreme memorization of a single noisy rare image).

## 5. ONNX & TensorRT Export Verification Checklist

| Verification Step | Command / API | Acceptance Threshold |
| --- | --- | --- |
| Graph Validity | `onnx.checker.check_model(onnx_model)` | `0` schema or shape inference errors |
| Static/Dynamic Shapes | Test batch sizes `1`, `4`, `8` in ONNX Runtime | Output tensor shapes match PyTorch exactly |
| Numerical Parity (FP32) | `np.max(np.abs(pt_out - ort_out))` over `50` real images | `<= 1e-4` max abs diff, `<= 1e-3` rel diff |
| Numerical Parity (TRT FP16) | Compare TRT FP16 engine vs. PyTorch FP32 on full `val` | `mAP@0.5:0.95` drop `<= 0.5%`; `0` NaN boxes |
| INT8 PTQ Calibration | Entropy/MinMax calibrator on `>= 500` clean `val`-style images | `mAP@0.5:0.95` drop `<= 1.5%`; keep box head in FP16 if needed |
| Preprocessing Parity | Run production C++/Python OpenCV preprocessor vs. train `val_transform` | Pixel tensor `max_abs_diff <= 1e-5` (confirms zero RGB/BGR or pad drift) |

## 6. Small-Object Tiled Inference (SAHI) & Split Leakage Audit

| Failure Mode | Diagnostic Signal | Engineering Fix |
| --- | --- | --- |
| Small-object collapse (`AP_S < 0.25`) | Post-letterbox object width `< 14 px` on `4K` drone/inspection frames | Slice into `640x640` overlapping tiles (`overlap_ratio=0.20`), run batch inference, fuse via class-agnostic Weighted Boxes Fusion (WBF) or NMS (`IoU=0.55`) |
| Video/burst leakage | Train/val images share camera timestamp within `< 30 s` or pHash Hamming distance `<= 6` | Group splits strictly by `recording_session_id` / `site_id` before DataLoader instantiation |
| EXIF silent 90-deg rotation | Mobile JPEGs display upright in OS viewer but decode rotated in OpenCV/PIL | Call `PIL.ImageOps.exif_transpose(img)` or `cv2.IMREAD_COLOR` (OpenCV >= 4.x applies EXIF unless `IMREAD_IGNORE_ORIENTATION` is set) and re-validate box bounds |
| Anchor / stride mismatch | Input `W` or `H` not divisible by max FPN stride (`32`) | Pad canvas dimensions to `ceil(size / 32) * 32` consistently across training and ONNX export |

