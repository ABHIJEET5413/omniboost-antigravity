---
name: ai-audio-multimodal-workflows
category: 08-ai-ml-llm
tags: [audio-asr, tts-streaming, multimodal-video, vad-chunking, wer-eval]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: >
  Enforces deterministic audio/video multimodal engineering covering 16 kHz mono
  PCM normalization, VAD utterance segmentation, WER/CER accuracy evaluation,
  keyframe token budgeting, A/V timestamp alignment, and low-latency streaming.
  Use when building speech-to-text ASR, real-time TTS synthesis, Silero/WebRTC
  VAD audio chunking, jiwer WER/CER scoring, video keyframe sampling budgets, or
  cross-modal timestamp synchronization. Do not use when running static image
  object detection or segmentation (use ml-computer-vision-pipelines), quantizing
  local weights or sizing KV caches (use ai-local-quantization-inference), tuning
  text API fallback routing (use ai-llm-cost-latency-routing), chunking text
  documents for vector stores (use ai-rag-chunking-retrieval), or hardening
  prompts against injection attacks (use ai-guardrails-injection-defense).
---

# Audio, Speech & Multimodal Video Pipelines

Eliminate silent acoustic corruption, truncated utterances, runaway vision token bills, and audio-visual timeline drift across ASR, streaming TTS, and video-language services.

## Pre-Flight Inspection Gate

Before writing media ingestion, transcription, or video-frame extraction code:

1. **Probe Container & Stream Metadata**: Run `ffprobe -v error -show_streams -show_format -of json <media>` to inspect codec, sample rate, channel layout, variable frame rate (VFR vs CFR), bit depth, and stream start-time offsets (`start_pts`).
2. **Verify Native Runtime Dependencies**: Confirm `ffmpeg`, `silero-vad`/`webrtcvad`, `jiwer`, `soundfile`, and target GPU/CPU audio backends exist at pinned versions; inspect hardware real-time factor (RTF) budget before selecting model size.
3. **Establish Acoustic & Latency SLOs**: Lock target acoustic domain (studio, telephony 8 kHz, far-field noisy), maximum WER/CER ceiling, video vision-token ceiling per minute, and streaming Time-to-First-Audio (TTFA) or partial-transcript budget.

## Deterministic Execution Protocol

Execute these stages sequentially (see [references/audio-video-multimodal-spec.md](references/audio-video-multimodal-spec.md)):

1. **Canonical Audio Normalization**:
   - Transcode every inbound stream to `16 kHz` single-channel signed 16-bit PCM WAV (`pcm_s16le`) with explicit EBU R128 loudness normalization (`-16 LUFS`, `-1.5 dBTP`) for offline batch ingestion, or streaming frame-aligned `int16` chunks (`20 ms` = 320 samples / `32 ms` = 512 samples) for real-time sockets.
   - Preserve original media wall-clock epoch and stream `start_pts` offset in a sidecar manifest so derived timestamps map back cleanly.
2. **VAD-Guided Utterance Segmentation**:
   - Run neural VAD (Silero VAD v5 at `threshold=0.5`, `min_silence_duration_ms=400`, `speech_pad_ms=200`) prior to ASR to eliminate non-speech hallucination loops.
   - Cap every speech chunk strictly at `<= 28.0 s` (leaving headroom under 30 s mel-window encoders); split marathon monologues at lowest-energy pauses with `0.5 s` boundary overlap and deduplicate stitched words via monotonic timestamps.
3. **Budgeted Video Frame Extraction**:
   - Convert VFR inputs or read exact frame PTS rather than multiplying frame index by nominal FPS.
   - Combine scene-change detection (`select='gt(scene,0.30)'`) with a uniform fallback floor (e.g., `0.5–1.0 fps`) and a strict cap of `<= 32` keyframes per minute resized to encoder-native tile multiples to bound vision tokens deterministically.
4. **Cross-Modal Timestamp Anchoring & Diarization**:
   - Anchor ASR word timestamps (forced CTC alignment via wav2vec2/WhisperX), speaker turns, and visual frame PTS onto a single integer-millisecond timeline (`pts_ms: int`).
   - Validate monotonic ordering (`start_ms <= end_ms`) and flag A/V desynchronization exceeding `+/- 40 ms`.
5. **Low-Latency Streaming ASR & TTS Orchestration**:
   - Buffer streaming TTS input at clause/sentence boundaries (`.`, `?`, `!`, `;`, min 6 words) and stream `20 ms` PCM/Opus frames over WebSocket/WebRTC with immediate cancellation hooks for user barge-in.
   - Emit explicit `partial` vs `final` ASR transcripts with stability flags so downstream UIs never replay committed text.
6. **Standardized WER / CER & Latency Verification**:
   - Score ASR outputs with `jiwer` using a versioned normalization profile (explicitly choosing normalized prose vs verbatim alphanumeric/medical mode) segmented by acoustic bucket and speaker accent.

## Quantitative & Structural Guardrails

- **Canonical Acoustic Format**: 100% of ASR inputs normalized to `16,000 Hz`, mono, `pcm_s16le` (or `float32` scaled `[-1.0, 1.0]`) before feature extraction; zero silent stereo phase-cancellation drops.
- **Chunk Duration Ceiling**: Every VAD speech segment strictly within `0.25 s <= duration <= 28.0 s`; silence segments `> 1.5 s` stripped before Whisper-class decoding.
- **Accuracy & Speed Floors**: Clean English ASR `WER <= 5.0%` (`CER <= 2.0%`), telephony `WER <= 14.0%`, noisy far-field `WER <= 22.0%`; streaming pipeline Real-Time Factor `RTF < 0.35`, TTS `TTFA <= 350 ms` p95.
- **Video Vision-Token Cap**: Maximum `32` frames/minute and `<= 25,000` vision tokens per video request unless explicitly overridden by a dedicated batch budget.
- **Timeline Sync Precision**: Cross-modal `pts_ms` monotonic across 100% of aligned spans; audio-video offset drift bounded to `<= 40 ms`.

## Anti-Pattern Firewall ("Strictly Forbidden")

- **Strictly Forbidden**: Passing raw 44.1 kHz stereo MP3/WebM bytes directly into 16 kHz ASR encoders without explicit resampling and channel downmixing.
- **Strictly Forbidden**: Slicing audio blindly every 30 seconds mid-word without VAD boundaries or overlap reconciliation, causing clipped syllables and repeated hallucinations.
- **Strictly Forbidden**: Computing video frame timestamps via `frame_index / nominal_fps` on smartphone VFR recordings instead of reading exact packet PTS.
- **Strictly Forbidden**: Waiting for an entire multi-paragraph LLM reply to finish before initiating TTS synthesis in interactive voice agents.
- **Strictly Forbidden**: Reporting WER without recording the exact text normalizer (casing, punctuation, contractions, numeral expansion) and per-condition slice breakdown.

## Progressive References & Worked Example

- Acoustic normalization, VAD tuning, WER/CER math, video token formulas & streaming budgets: [references/audio-video-multimodal-spec.md](references/audio-video-multimodal-spec.md)
- Complete VAD + Whisper + scene-keyframe alignment & jiwer evaluation walkthrough: [examples/streaming-vad-asr-video-align.md](examples/streaming-vad-asr-video-align.md)
