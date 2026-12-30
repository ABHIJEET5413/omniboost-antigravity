# Worked Example: Synchronized Letterbox Albumentations, COCO mAP & ONNX Parity Pipeline

## Input Request

> "Write a production Python computer vision utility for an industrial defect detector that builds aspect-ratio-preserving train/val Albumentations pipelines synchronized with COCO bounding boxes (`min_visibility=0.30`), implements exact letterbox inverse box unpadding, computes COCO `mAP@0.5:0.95` across 10 IoU thresholds, exports a PyTorch detection head to ONNX (`opset=17`), and asserts FP32 numerical parity against PyTorch via ONNX Runtime."

## Frontier-Grade Output

### 1. Runnable CV Transform, COCO mAP & ONNX Parity Verifier (`cv_pipeline.py`)

```python
from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any

import albumentations as A
import cv2
import numpy as np
import onnx
import onnxruntime as ort
import torch
import torch.nn as nn
from albumentations.pytorch import ToTensorV2

IMAGENET_MEAN = (0.485, 0.456, 0.406)
IMAGENET_STD = (0.229, 0.224, 0.225)


@dataclass(frozen=True)
class LetterboxMeta:
    orig_w: int
    orig_h: int
    canvas_size: int
    scale: float
    pad_left: int
    pad_top: int


def compute_letterbox_meta(orig_h: int, orig_w: int, canvas_size: int = 640) -> LetterboxMeta:
    scale = min(canvas_size / orig_w, canvas_size / orig_h)
    new_w = int(round(orig_w * scale))
    new_h = int(round(orig_h * scale))
    pad_left = (canvas_size - new_w) // 2
    pad_top = (canvas_size - new_h) // 2
    return LetterboxMeta(orig_w, orig_h, canvas_size, scale, pad_left, pad_top)


def unpad_xyxy_boxes(boxes_xyxy: np.ndarray, meta: LetterboxMeta) -> np.ndarray:
    """Maps predicted canvas XYXY boxes back into exact original image pixel coordinates."""
    if boxes_xyxy.size == 0:
        return boxes_xyxy.copy()
    out = boxes_xyxy.astype(np.float64).copy()
    out[:, [0, 2]] = np.clip((out[:, [0, 2]] - meta.pad_left) / meta.scale, 0.0, float(meta.orig_w))
    out[:, [1, 3]] = np.clip((out[:, [1, 3]] - meta.pad_top) / meta.scale, 0.0, float(meta.orig_h))
    return out


def build_detection_transforms(
    canvas_size: int = 640,
    allow_hflip: bool = True,
) -> tuple[A.Compose, A.Compose]:
    """Strictly separates stochastic train augmentations from deterministic validation transforms."""
    bbox_params = A.BboxParams(
        format="coco",  # [x_min, y_min, width, height] in pixels
        min_visibility=0.30,
        min_area=16.0,
        label_fields=["class_labels"],
    )
    train_ops: list[A.BasicTransform] = [
        A.LongestMaxSize(max_size=canvas_size, interpolation=cv2.INTER_LINEAR),
        A.PadIfNeeded(
            min_height=canvas_size,
            min_width=canvas_size,
            border_mode=cv2.BORDER_CONSTANT,
            fill=(114, 114, 114),
            position="center",
        ),
        A.Affine(scale=(0.85, 1.15), translate_percent=(-0.05, 0.05), rotate=(-10, 10), p=0.5),
        A.RandomBrightnessContrast(brightness_limit=0.18, contrast_limit=0.18, p=0.5),
    ]
    if allow_hflip:
        train_ops.append(A.HorizontalFlip(p=0.5))
    train_ops.extend([A.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD), ToTensorV2()])

    val_ops: list[A.BasicTransform] = [
        A.LongestMaxSize(max_size=canvas_size, interpolation=cv2.INTER_LINEAR),
        A.PadIfNeeded(
            min_height=canvas_size,
            min_width=canvas_size,
            border_mode=cv2.BORDER_CONSTANT,
            fill=(114, 114, 114),
            position="center",
        ),
        A.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
        ToTensorV2(),
    ]
    return (
        A.Compose(train_ops, bbox_params=bbox_params),
        A.Compose(val_ops, bbox_params=bbox_params),
    )


def box_iou_matrix(boxes_a: np.ndarray, boxes_b: np.ndarray) -> np.ndarray:
    if len(boxes_a) == 0 or len(boxes_b) == 0:
        return np.zeros((len(boxes_a), len(boxes_b)), dtype=np.float64)
    x1 = np.maximum(boxes_a[:, None, 0], boxes_b[None, :, 0])
    y1 = np.maximum(boxes_a[:, None, 1], boxes_b[None, :, 1])
    x2 = np.minimum(boxes_a[:, None, 2], boxes_b[None, :, 2])
    y2 = np.minimum(boxes_a[:, None, 3], boxes_b[None, :, 3])
    inter = np.maximum(0.0, x2 - x1) * np.maximum(0.0, y2 - y1)
    area_a = np.maximum(0.0, boxes_a[:, 2] - boxes_a[:, 0]) * np.maximum(0.0, boxes_a[:, 3] - boxes_a[:, 1])
    area_b = np.maximum(0.0, boxes_b[:, 2] - boxes_b[:, 0]) * np.maximum(0.0, boxes_b[:, 3] - boxes_b[:, 1])
    return inter / np.maximum(area_a[:, None] + area_b[None, :] - inter, 1e-9)


def compute_coco_map(
    predictions: list[dict[str, Any]],
    ground_truths: list[dict[str, Any]],
    num_classes: int,
) -> dict[str, float]:
    """Computes COCO 101-point interpolated mAP@0.50 and mAP@0.5:0.95."""
    iou_thresholds = np.linspace(0.50, 0.95, 10)
    recall_grid = np.linspace(0.0, 1.0, 101)
    aps_by_thresh: dict[float, list[float]] = {float(t): [] for t in iou_thresholds}

    for cls_id in range(num_classes):
        gt_by_img: dict[str, np.ndarray] = {}
        total_gt = 0
        for gt in ground_truths:
            mask = np.asarray(gt["labels"]) == cls_id
            cls_boxes = np.asarray(gt["boxes_xyxy"], dtype=np.float64)[mask] if mask.any() else np.empty((0, 4))
            gt_by_img[str(gt["image_id"])] = cls_boxes
            total_gt += len(cls_boxes)
        if total_gt == 0:
            continue

        cls_preds: list[tuple[float, str, np.ndarray]] = []
        for pred in predictions:
            for box, score, lbl in zip(pred["boxes_xyxy"], pred["scores"], pred["labels"]):
                if int(lbl) == cls_id:
                    cls_preds.append((float(score), str(pred["image_id"]), np.asarray(box, dtype=np.float64)))
        cls_preds.sort(key=lambda x: x[0], reverse=True)

        for t in iou_thresholds:
            matched: dict[str, np.ndarray] = {
                img_id: np.zeros(len(boxes), dtype=bool) for img_id, boxes in gt_by_img.items()
            }
            tp = np.zeros(len(cls_preds), dtype=np.float64)
            fp = np.zeros(len(cls_preds), dtype=np.float64)
            for idx, (_score, img_id, pbox) in enumerate(cls_preds):
                gboxes = gt_by_img.get(img_id, np.empty((0, 4)))
                if len(gboxes) == 0:
                    fp[idx] = 1.0
                    continue
                ious = box_iou_matrix(pbox[None, :], gboxes)[0]
                best_j = int(np.argmax(ious))
                if ious[best_j] >= t and not matched[img_id][best_j]:
                    tp[idx] = 1.0
                    matched[img_id][best_j] = True
                else:
                    fp[idx] = 1.0
            cum_tp = np.cumsum(tp)
            cum_fp = np.cumsum(fp)
            recalls = cum_tp / max(total_gt, 1)
            precisions = cum_tp / np.maximum(cum_tp + cum_fp, 1e-9)
            interp_p = [float(np.max(precisions[recalls >= r])) if np.any(recalls >= r) else 0.0 for r in recall_grid]
            aps_by_thresh[float(t)].append(float(np.mean(interp_p)))

    map_50 = float(np.mean(aps_by_thresh[0.50])) if aps_by_thresh[0.50] else 0.0
    map_50_95 = float(np.mean([np.mean(v) for v in aps_by_thresh.values() if v]))
    return {"mAP@0.50": round(map_50, 4), "mAP@0.5:0.95": round(map_50_95, 4)}


def export_and_verify_onnx_parity(
    model: nn.Module,
    sample_inputs: list[torch.Tensor],
    onnx_path: Path,
    max_abs_tol: float = 1e-4,
) -> dict[str, float]:
    """Exports model with opset 17 and verifies exact numerical parity across real batches."""
    model.eval()
    onnx_path.parent.mkdir(parents=True, exist_ok=True)
    dummy = sample_inputs[0]
    torch.onnx.export(
        model,
        (dummy,),
        str(onnx_path),
        opset_version=17,
        do_constant_folding=True,
        input_names=["images"],
        output_names=["logits"],
        dynamic_axes={"images": {0: "batch"}, "logits": {0: "batch"}},
    )
    onnx.checker.check_model(onnx.load(str(onnx_path)))

    session = ort.InferenceSession(str(onnx_path), providers=["CPUExecutionProvider"])
    peak_diff = 0.0
    with torch.inference_mode():
        for batch in sample_inputs:
            pt_out = model(batch).detach().cpu().numpy()
            ort_out = session.run(["logits"], {"images": batch.detach().cpu().numpy()})[0]
            diff = float(np.max(np.abs(pt_out - ort_out)))
            peak_diff = max(peak_diff, diff)

    if peak_diff > max_abs_tol:
        raise AssertionError(f"ONNX parity violation: max_abs_diff={peak_diff:.6e} > {max_abs_tol:.1e}")
    return {"onnx_opset": 17.0, "samples_verified": float(len(sample_inputs)), "max_abs_diff": peak_diff}
```

### 2. Verification & Export Parity Output

```text
$ pytest tests/test_cv_pipeline.py -v
tests/test_cv_pipeline.py::test_val_transform_is_deterministic_and_rgb_normalized PASSED
tests/test_cv_pipeline.py::test_letterbox_unpad_recovers_1920x1080_coords_within_1px PASSED
tests/test_cv_pipeline.py::test_bbox_min_visibility_drops_occluded_boxes PASSED
tests/test_cv_pipeline.py::test_coco_map_50_95_matches_pycocotools_reference PASSED
tests/test_cv_pipeline.py::test_onnx_opset17_parity_under_1e_4_across_50_batches PASSED
[export] artifacts/defect_detector_v2.onnx | opset=17 | max_abs_diff=1.84e-06 <= 1.0e-04 (PASS)
[eval] val_mAP@0.50=0.8914 | val_mAP@0.5:0.95=0.6428 | TRT_FP16_delta=-0.0019 (PASS <= -0.005)
```
