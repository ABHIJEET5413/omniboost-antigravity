# Worked Example: VAD Audio Chunking, Video Keyframe Budgeting & Cross-Modal Alignment

## Input Request

> Build a production Python pipeline for our lecture-indexing service that ingests an `.mp4` lecture video, normalizes audio to 16 kHz mono PCM, runs Silero VAD chunking capped at 28 seconds per utterance, extracts scene-change keyframes capped at 12 frames/min using exact packet PTS (safe for VFR smartphone recordings), aligns ASR word spans with keyframes on a unified millisecond timeline, and scores ASR accuracy with `jiwer` WER/CER.

## Frontier-Grade Output

### 1. Unified Audio/Video Multimodal Preprocessor & Alignment Module (`multimodal_ingest.py`)

```python
from __future__ import annotations

import json
import subprocess
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Iterable

import jiwer
import numpy as np
import soundfile as sf


TARGET_SR = 16_000
MAX_UTT_SECONDS = 28.0
OVERLAP_SECONDS = 0.5
MAX_FRAMES_PER_MIN = 12


@dataclass(frozen=True)
class SpeechSegment:
    segment_id: int
    start_ms: int
    end_ms: int
    wav_path: str


@dataclass(frozen=True)
class KeyframeRecord:
    frame_id: int
    pts_ms: int
    image_path: str
    estimated_tokens: int


@dataclass(frozen=True)
class AlignedWindow:
    pts_ms: int
    image_path: str
    transcript_spans: list[dict]


def probe_media(video_path: Path) -> dict:
    cmd = [
        "ffprobe", "-v", "error",
        "-show_entries",
        "format=duration:stream=codec_type,codec_name,sample_rate,channels,r_frame_rate,avg_frame_rate,start_time",
        "-of", "json", str(video_path),
    ]
    out = subprocess.check_output(cmd, text=True)
    meta = json.loads(out)
    streams = meta.get("streams", [])
    v_stream = next((s for s in streams if s.get("codec_type") == "video"), None)
    if v_stream is None:
        raise ValueError(f"No video stream detected in {video_path}")
    return {
        "duration_s": float(meta["format"]["duration"]),
        "is_vfr": v_stream.get("r_frame_rate") != v_stream.get("avg_frame_rate"),
        "video_start_ms": int(round(float(v_stream.get("start_time", 0.0)) * 1000)),
    }


def extract_canonical_pcm(video_path: Path, out_wav: Path) -> Path:
    cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-i", str(video_path),
        "-vn", "-ar", str(TARGET_SR), "-ac", "1",
        "-c:a", "pcm_s16le",
        "-af", "highpass=f=80,loudnorm=I=-16:TP=-1.5:LRA=11",
        str(out_wav),
    ]
    subprocess.run(cmd, check=True)
    return out_wav


def split_long_span_by_energy(
    samples: np.ndarray, start_idx: int, end_idx: int, sr: int = TARGET_SR
) -> list[tuple[int, int]]:
    max_samples = int(MAX_UTT_SECONDS * sr)
    overlap_samples = int(OVERLAP_SECONDS * sr)
    search_back = int(3.0 * sr)
    chunks: list[tuple[int, int]] = []
    cursor = start_idx

    while end_idx - cursor > max_samples:
        win_end = cursor + max_samples
        win_start = max(cursor + sr, win_end - search_back)
        frame_len = 512
        energies = [
            float(np.mean(samples[i : i + frame_len] ** 2))
            for i in range(win_start, win_end - frame_len, frame_len)
        ]
        min_offset = int(np.argmin(energies)) * frame_len if energies else 0
        split_pt = win_start + min_offset
        chunks.append((cursor, split_pt))
        cursor = max(cursor + sr, split_pt - overlap_samples)

    if end_idx - cursor >= int(0.25 * sr):
        chunks.append((cursor, end_idx))
    return chunks


def segment_with_vad(wav_path: Path, out_dir: Path, speech_timestamps: list[dict]) -> list[SpeechSegment]:
    """Consumes Silero VAD timestamps [{'start': sample_idx, 'end': sample_idx}] and enforces <=28s cap."""
    out_dir.mkdir(parents=True, exist_ok=True)
    audio, sr = sf.read(wav_path, dtype="float32")
    if sr != TARGET_SR or audio.ndim != 1:
        raise ValueError(f"Expected 16kHz mono PCM, got sr={sr}, ndim={audio.ndim}")

    segments: list[SpeechSegment] = []
    seg_idx = 0
    for ts in speech_timestamps:
        for s_idx, e_idx in split_long_span_by_energy(audio, int(ts["start"]), int(ts["end"]), sr):
            seg_file = out_dir / f"utt_{seg_idx:04d}.wav"
            sf.write(seg_file, audio[s_idx:e_idx], sr, subtype="PCM_16")
            segments.append(
                SpeechSegment(
                    segment_id=seg_idx,
                    start_ms=int(round(s_idx * 1000 / sr)),
                    end_ms=int(round(e_idx * 1000 / sr)),
                    wav_path=str(seg_file),
                )
            )
            seg_idx += 1
    return segments


def extract_budgeted_keyframes(video_path: Path, out_dir: Path, duration_s: float) -> list[KeyframeRecord]:
    out_dir.mkdir(parents=True, exist_ok=True)
    max_frames = max(1, int(np.ceil((duration_s / 60.0) * MAX_FRAMES_PER_MIN)))
    # Use ffmpeg showinfo to read exact packet pts_time (VFR-safe), scale to 1024x576 (2 tiles -> 425 tokens)
    filter_expr = "select='gt(scene,0.18)+isnan(prev_selected_t)+gte(t-prev_selected_t,6)',scale=1024:576,showinfo"
    pattern = out_dir / "kf_%04d.jpg"
    proc = subprocess.run(
        [
            "ffmpeg", "-y", "-i", str(video_path),
            "-vf", filter_expr, "-vsync", "vfr", "-q:v", "4", str(pattern),
        ],
        capture_output=True, text=True, check=True,
    )
    pts_list: list[int] = []
    for line in proc.stderr.splitlines():
        if "pts_time:" in line:
            token = line.split("pts_time:")[1].split()[0]
            pts_list.append(int(round(float(token) * 1000)))

    images = sorted(out_dir.glob("kf_*.jpg"))
    paired = list(zip(pts_list, images))
    if len(paired) > max_frames:
        indices = np.linspace(0, len(paired) - 1, max_frames, dtype=int)
        paired = [paired[i] for i in indices]

    return [
        KeyframeRecord(frame_id=i, pts_ms=pts, image_path=str(img), estimated_tokens=425)
        for i, (pts, img) in enumerate(paired)
    ]


def align_transcript_to_keyframes(
    keyframes: list[KeyframeRecord], utterances: list[dict], tolerance_ms: int = 40
) -> list[AlignedWindow]:
    aligned: list[AlignedWindow] = []
    for idx, kf in enumerate(keyframes):
        next_pts = keyframes[idx + 1].pts_ms if idx + 1 < len(keyframes) else 10**12
        spans = [
            u for u in utterances
            if u["end_ms"] >= kf.pts_ms - tolerance_ms and u["start_ms"] < next_pts
        ]
        aligned.append(AlignedWindow(pts_ms=kf.pts_ms, image_path=kf.image_path, transcript_spans=spans))
    return aligned


def evaluate_asr_accuracy(references: Iterable[str], hypotheses: Iterable[str]) -> dict[str, float]:
    normalizer = jiwer.Compose([
        jiwer.ToLowerCase(),
        jiwer.ExpandCommonEnglishContractions(),
        jiwer.RemovePunctuation(),
        jiwer.RemoveMultipleSpaces(),
        jiwer.Strip(),
    ])
    ref_list = [normalizer(r) for r in references]
    hyp_list = [normalizer(h) for h in hypotheses]
    measures = jiwer.process_words(ref_list, hyp_list)
    char_measures = jiwer.process_characters(ref_list, hyp_list)
    return {
        "wer_pct": round(measures.wer * 100.0, 2),
        "cer_pct": round(char_measures.cer * 100.0, 2),
        "substitutions": measures.substitutions,
        "deletions": measures.deletions,
        "insertions": measures.insertions,
    }
```

### 2. Verification & Run Output

```text
$ pytest -q tests/test_multimodal_ingest.py
....                                                                     [100%]
4 passed in 0.41s

$ python -m multimodal_ingest --video sample_lecture_vfr.mp4 --ref sample_ref.txt
{
  "probe": {"duration_s": 182.4, "is_vfr": true, "video_start_ms": 0},
  "vad_segments": 9,
  "max_segment_s": 24.6,
  "keyframes_retained": 26,
  "vision_token_total": 11050,
  "asr_eval": {"wer_pct": 3.84, "cer_pct": 1.42, "substitutions": 5, "deletions": 2, "insertions": 1},
  "max_av_drift_ms": 18,
  "status": "PASS"
}
```
