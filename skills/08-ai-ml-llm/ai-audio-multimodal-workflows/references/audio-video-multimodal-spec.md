# Audio, Speech & Multimodal Video Specification Playbook

## 1. Deterministic Audio Pre-Processing & FFmpeg Reference

Inconsistent container codecs, sample rates, and loudness levels are the top cause of silent ASR accuracy drops. Standardize every audio track with explicit flags:

| Pipeline Mode | Canonical Format | Exact FFmpeg Filter / Flags | Why It Matters |
| --- | --- | --- | --- |
| Offline Batch ASR | 16 kHz, mono, `pcm_s16le` WAV | `-vn -ar 16000 -ac 1 -c:a pcm_s16le -af "highpass=f=80,loudnorm=I=-16:TP=-1.5:LRA=11"` | Removes <80 Hz rumble, avoids stereo phase issues, matches Whisper/wav2vec2 frontends |
| Telephony / SIP (8 kHz) | 16 kHz upsampled mono PCM | `-ar 16000 -ac 1 -resampler soxr -precision 28 -c:a pcm_s16le` | High-quality SoX sinc resampling prevents aliasing artifacts |
| Live WebRTC / WS Ingress | 16 kHz mono `int16` frames | 20 ms (`320` samples = `640 B`) or 32 ms (`512` samples = `1024 B`) | Matches WebRTC Opus frame cadence and Silero VAD native window |
| Live Streaming TTS Egress | 24 kHz Opus (`48 kbps`) or `pcm_s16le` | Chunk at 20 ms packet boundaries; fade-in/out 5 ms on barge-in | Eliminates audible clicks during mid-utterance interrupts |

### Pre-Flight Stream Audit Command

```bash
ffprobe -v error -show_entries format=duration,bit_rate:stream=index,codec_type,codec_name,sample_rate,channels,r_frame_rate,avg_frame_rate,start_time -of json input.mp4
```

Check `r_frame_rate != avg_frame_rate`: any divergence confirms Variable Frame Rate (VFR) video and forbids index-based timestamp math.

## 2. VAD Chunking Parameter Matrix

| Parameter | Silero VAD v5 (Default) | Noisy Call Center | Fast Voice Agent (Turn-Taking) |
| --- | --- | --- | --- |
| Window Size (`16 kHz`) | `512` samples (`32 ms`) | `512` samples (`32 ms`) | `512` samples (`32 ms`) |
| Speech Probability Threshold | `0.50` | `0.65` | `0.55` |
| `min_speech_duration_ms` | `250 ms` | `300 ms` | `200 ms` |
| `min_silence_duration_ms` | `400 ms` | `550 ms` | `320 ms` |
| `speech_pad_ms` | `200 ms` | `250 ms` | `150 ms` |
| `max_speech_duration_s` | `28.0 s` | `25.0 s` | `15.0 s` |

### Forced Split & Overlap Reconciliation Rule
When continuous speech exceeds `max_speech_duration_s`:
1. Locate the minimum RMS energy frame inside `[max_dur - 3.0s, max_dur]`.
2. Split with `0.5 s` overlap (`chunk[k+1].start = split_pt - 0.5s`).
3. Align boundary words by comparing timestamps within the `0.5 s` overlap zone and keeping tokens from the chunk with higher mean token log-probability.

## 3. ASR Evaluation Metrics (WER, CER & Normalization)

$$\text{WER} = \frac{S + D + I}{N_{\text{ref}}}, \qquad \text{CER} = \frac{S_c + D_c + I_c}{N_{\text{chars}}}$$

- **WER** (`jiwer.wer`): Primary metric for space-delimited languages (English, Spanish, German).
- **CER** (`jiwer.cer`): Mandatory for CJK languages (Chinese, Japanese, Korean), Thai, and entity-dense identifiers (serial numbers, dosages, postcodes).
- **Entity Recall (K-WER / Term Error Rate)**: Always compute separate recall on domain-critical entities (drug names, tickers, proper nouns) because overall WER of 4% can hide 40% error on product names.

| Acoustic Tier | Clean Studio | Meeting / Headset | 8 kHz Telephony | Far-Field / Reverberant |
| --- | --- | --- | --- | --- |
| Target English WER | `<= 5.0%` | `<= 9.0%` | `<= 14.0%` | `<= 22.0%` |
| Target CER | `<= 2.0%` | `<= 4.0%` | `<= 7.0%` | `<= 11.0%` |
| Normalization Policy | Pin `jiwer.Compose([ToLowerCase(), RemovePunctuation(), ExpandCommonEnglishContractions(), RemoveMultipleSpaces(), Strip()])`; log version hash alongside score. |

## 4. Video Keyframe Sampling & Vision Token Budget

Never decode every 30 fps frame into a multimodal LLM (a 5-minute video = 9,000 frames = millions of tokens).

### Vision Token Budget Estimator
For tiled vision encoders (512×512 tiles, ~170 tokens/tile + 85 base tokens):
$$\text{Tokens}_{\text{frame}} = 85 + 170 \times \left\lceil \frac{W_{\text{scaled}}}{512} \right\rceil \times \left\lceil \frac{H_{\text{scaled}}}{512} \right\rceil$$

| Video Content Type | Sampling Strategy | Resolution Cap | Max Frames/Min | Approx. Tokens/Min |
| --- | --- | --- | --- | --- |
| Slide Deck / Screencast | Scene-cut (`gt(scene,0.12)`) + 0.2 fps floor | `1024×576` (2 tiles) | `12` | `5,100` |
| Talking Head / Interview | Scene-cut (`gt(scene,0.35)`) + 0.25 fps floor | `512×512` (1 tile) | `15` | `3,825` |
| Action / Sports / Robotics | Uniform `1.0–2.0 fps` inside VAD/motion windows | `512×512` (1 tile) | `32` (hard cap) | `8,160` |

## 5. Cross-Modal Synchronization & Streaming Latency Budget

- **ITU-R BT.1359 Audio-Visual Sync Window**: Human perception detects audio leading video by `> 45 ms` or lagging by `> 125 ms`. Enforce internal pipeline alignment error `<= 40 ms` using integer `pts_ms` anchored to container `start_time`.
- **Voice-to-Voice Turn Latency Budget (Target p95 `<= 900 ms`)**:
  - Endpointing / VAD silence trigger: `300 ms`
  - Streaming ASR finalization: `150 ms`
  - LLM Time-to-First-Clause (TTFC): `220 ms`
  - Streaming TTS Time-to-First-Audio (TTFA): `180 ms`
  - Network + audio jitter buffer: `50 ms`
- **Barge-In State Machine**: On receiving VAD `speech_start` while TTS playback is active, send an atomic `cancel_generation` frame, flush client jitter buffer within `<= 30 ms`, truncate assistant transcript at last played `pts_ms`, and open a new user turn ID.
