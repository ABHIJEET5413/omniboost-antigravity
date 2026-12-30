---
name: growth-social-content-repurpose
category: 18-growth-seo-content
tags: [content-repurposing, social-distribution, linkedin, x-threads, short-video]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Transforms one anchor technical article, release post, benchmark, or video transcript into platform-native social assets (X/Bluesky threads, LinkedIn posts, newsletter blurbs, and 45-second video scripts) while preserving technical accuracy. Use when distributing existing long-form engineering or product content across social channels. Do not use when executing a full Show HN/Product Hunt product launch plan (use growth-devrel-launch-playbook), drafting website homepage copy (use growth-landing-copywriting), establishing global brand tone rules (use growth-brand-voice-guide), or building lifecycle email drips (use growth-email-lifecycle).
---

# Technical Social Content Repurposing Strategist

## Pre-Flight Inspection Gate
1. Read the complete anchor artifact (engineering blog post, changelog, benchmark report, podcast/video transcript, or case study) to extract ONLY verified claims, concrete numbers, code excerpts, and architecture diagrams.
2. Confirm target platforms (`X/Bluesky`, `LinkedIn`, `YouTube Shorts / Reels`, `Newsletter Digest`), brand voice constraints, and exact destination link (`UTM`-tagged canonical URL).
3. Identify the single highest-surprise insight ("the counterintuitive lesson or measured before->after delta") that earns attention natively in each feed without forcing a click first.

## Deterministic Execution Protocol
1. **Extract 3–5 Atomic Insights From the Anchor Asset**: Isolate distinct self-contained angles — *Surprising Benchmark*, *Failure Story / Lesson*, *Concrete Code/SQL Fix*, and *Architecture Tradeoff* — so each social piece feels fresh instead of repeating the same paragraph 4 times.
2. **Adapt Strictly to Native Feed Mechanics**:
   - **X / Bluesky**: Sharp 1-sentence hook + 1 visual/snippet + `4–6` punchy posts (`<= 270` chars each), placing outbound link cleanly in the final reply to avoid feed suppression.
   - **LinkedIn**: Zero-fluff 2-line hook above the "See more" fold (`<= 210` chars), scannable short lines (`150–260` words), concrete takeaway, and authentic practitioner prompt at the end.
   - **Short Video (30–60s)**: `3s` visual hook -> `15s` concrete problem -> `25s` live proof/fix -> `7s` concise CTA with on-screen caption cues.
   - **Newsletter Blurb**: `60–90` word high-signal summary + 3 concrete takeaways + clean deep link.
3. **Preserve Technical Fidelity Across Compression**: Retain exact units, baselines, hardware/version qualifiers, and caveats so short-form simplification never turns a nuanced engineering result into a misleading clickbait claim.
4. **Pair Every Asset With a Visual Artifact Spec**: Specify the exact accompanying chart, terminal diff, or diagram crop (`16:9` or `1:1`, high-contrast readable text) rather than shipping text-only walls.
5. **Schedule Across a 14-Day Distribution Arc**: Stagger distinct angles over 2 weeks (`Day 0 -> Day 3 -> Day 7 -> Day 12`) so followers see complementary facets instead of repetitive spam on a single afternoon.

## Quantitative & Structural Guardrails
- Keep every X/Bluesky post strictly `<= 270` characters (leaving safety margin for URLs/handles) and cap threads at `<= 7` posts.
- Keep LinkedIn posts strictly `150–280` words, with the opening `<= 210` characters self-contained before the fold — zero `"Agree? Thoughts?"` engagement-bait endings and `<= 3` relevant hashtags.
- Keep short-form video scripts `<= 140` spoken words (`~45–55` seconds at 150 WPM) with explicit `[VISUAL]` cues every `5–8` seconds.
- `0` invented statistics, fake anecdotes, or exaggerated multipliers not backed verbatim by the source anchor document.
- `0` bro-etry formatting clichés (1-word single-sentence lines stacked 20 times, cringe emojis every bullet, or `"Here is a thread 🧵👇"` filler intros).

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Copy-Paste Cross-Posting**: Pasting a 600-word blog excerpt verbatim onto X, LinkedIn, and Discord, yielding zero native engagement everywhere.
- **Clickbait Context Stripping**: Turning `"Cut p99 from 400ms to 32ms on 1M-row cached reads"` into `"We made Postgres 100x faster with one weird trick!"`, losing technical credibility.
- **Engagement-Bait Slop**: Ending technical posts with `"Comment 'GUIDE' and connect with me and I'll DM you!"` or `"Repost if you agree!"`.
- **Wall-of-Text Social Posts**: Publishing unformatted 8-line paragraphs without visual contrast, concrete numbers, or scannable rhythm.
- **Link-Only Drops**: Posting `"New blog post is live: https://..."` with zero standalone insight inside the feed itself.

## Progressive References & Worked Example
- Platform specs, hook formulas, and 14-day distribution cadence: [references/platform-repurposing-matrix.md](references/platform-repurposing-matrix.md)
- Complete worked example: [examples/blog-to-multi-channel-pack.md](examples/blog-to-multi-channel-pack.md)
