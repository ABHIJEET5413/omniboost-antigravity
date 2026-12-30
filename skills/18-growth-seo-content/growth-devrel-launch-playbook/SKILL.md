---
name: growth-devrel-launch-playbook
category: 18-growth-seo-content
tags: [devrel, launch-playbook, show-hn, product-hunt, developer-marketing]
compatible_agents: [antigravity, claude, codex, chatgpt, cursor, copilot, universal]
description: Plans technical developer-relations launches across Show HN, GitHub Trending, Reddit, X/LinkedIn, and Product Hunt with engineering-first storytelling, launch-week runbooks, demo readiness checks, and authentic community engagement scripts. Use when launching an open-source repo, CLI, API, or developer tool to technical communities. Do not use when repurposing general social posts outside a launch (use growth-social-content-repurpose), optimizing website copy broadly (use growth-landing-copywriting), designing README layouts (use gh-oss-readme-landing), or running email drip sequences (use growth-email-lifecycle).
---

# Developer Relations & Technical Launch Strategist

## Pre-Flight Inspection Gate
1. Audit the public repository and live try-it path before planning any launch post: verify README clarity, `< 60s` install/demo command, working live link/video, license file, and zero broken links or unhandled `500` errors under burst traffic.
2. Collect authentic engineering origin facts: the real problem you hit personally, architecture decisions/tradeoffs, verified benchmarks (reproducible commands), and known limitations.
3. Confirm launch-day operational readiness: load-test or static-cache landing assets to survive a `5,000` concurrent-visitor HN/Reddit spike without melting databases or burning uncapped API quotas.

## Deterministic Execution Protocol
1. **Pass the Pre-Launch "Cold Developer" Dry Run (`T-7 Days`)**: Verify a stranger can clone/install and reach the `"aha!"` moment in `<= 2 minutes` without signing up, entering a credit card, or debugging broken dependencies.
2. **Tailor Channel-Native Assets (Zero Copy-Paste Spam)**: Craft distinct native formats per community — **Show HN** (humble builder's note + architecture tradeoffs + clear limitations), **Subreddits** (deep technical breakdown obeying each subreddit's self-promo rules), **X/LinkedIn** (30-second GIF/terminal demo + tight engineering thread), and **Product Hunt** (maker comment + concise visual gallery).
3. **Stagger the 5-Day Launch Wave**: Never blow every channel on the same hour; sequence `Day 1 (Show HN + X/LinkedIn technical thread)` -> `Day 2 (Target dev subreddits + Discord/Slack communities)` -> `Day 3 (Deep-dive blog post on hardest technical problem solved)` -> `Day 4 (Product Hunt if consumer/prosumer SaaS)` -> `Day 5 (Changelog recap fixing top 3 community bugs)`.
4. **Execute Live Launch-Day War Room Protocol**: Monitor comments continuously for the first `6 hours`, respond with concrete technical candor (never defensive PR spin), ship rapid hotfixes to top reported papercuts, and turn valid critiques into public GitHub issues.
5. **Instrument Attribution & Post-Launch Retention Loop**: Track clean channel-specific UTM/referrer metrics (`visits -> GitHub stars -> CLI installs -> Day-7 return usage`) and publish a transparent follow-up update converting launch curiosity into lasting contributors/users.

## Quantitative & Structural Guardrails
- `100%` of launch claims MUST be verifiable by the reader in `< 2 minutes` (reproducible benchmark command, public repo, or zero-signup live sandbox).
- Never use vote-brigading, upvote rings, or astroturf accounts on Hacker News, Reddit, or Product Hunt — explicitly warn against platform bans and shadowbans.
- Show HN title MUST follow exact guidelines (`Show HN: <Tool Name> – <concrete factual 6–10 word description>`, `<= 80` chars, zero hype adjectives or exclamation marks) paired with a `150–250` word top-level builder comment covering *Why I built it*, *How it works under the hood*, and *Current limitations*.
- Every technical launch MUST include a `15–45 second` crisp terminal/UI demo GIF or MP4 (`< 5 MB`, large readable font) showing real input -> output with zero marketing intro splash screen.
- Reserve `>= 4 hours` on launch day purely for answering skeptical comments and shipping same-day bug fixes.

## Anti-Pattern Firewall ("Strictly Forbidden")
- **Marketing Fluff on Technical Forums**: Posting `"We are thrilled to announce our revolutionary AI paradigm shift!"` to Hacker News or r/programming, earning instant flags and hostility.
- **Paywall / Login Wall Before Seeing Value**: Linking a Show HN post to a landing page that demands work email + credit card before showing a single real screenshot or CLI output.
- **Ghosting Your Own Launch Thread**: Dropping a link and disappearing for 8 hours while commenters ask architecture questions and report an easy-to-fix Windows install bug.
- **Unprepared Infrastructure Hug-of-Death**: Linking a fragile uncached hobby server with an unbounded OpenAI/LLM endpoint that dies (or racks up a `$2,000` bill) 20 minutes after hitting the front page.
- **Cross-Posting Identical Spam**: Blasting the exact same promotional blurb to 12 subreddits in 10 minutes, violating community rules and destroying brand trust.

## Progressive References & Worked Example
- Channel-by-channel technical rules, Show HN builder formula, and launch-week checklist: [references/devrel-channel-runbook.md](references/devrel-channel-runbook.md)
- Complete worked example: [examples/oss-cli-launch-kit.md](examples/oss-cli-launch-kit.md)
