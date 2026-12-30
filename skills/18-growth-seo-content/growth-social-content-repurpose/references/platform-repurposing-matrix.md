# Multi-Platform Technical Content Repurposing Matrix

## 1. Platform Format & Feed Mechanics Constraints
| Platform | Optimal Length | Above-the-Fold Hook Limit | Link Placement Rule | Visual Spec |
| --- | --- | --- | --- | --- |
| **X / Bluesky Thread** | `4–7` posts (`<= 270` chars each) | Post 1 must stand alone (`<= 240` chars) | Put full article URL in final post (keeps Post 1 native) | `16:9` high-contrast code/diagram PNG or 20s MP4 |
| **LinkedIn Post** | `150–280` words | First `2` lines (`<= 210` chars) before `"See more"` | Clean link in body bottom or first comment (no link preview bloat) | `1:1` or `4:5` architecture card / carousel PDF (`<= 6` slides) |
| **Short Video (YT/Reels)** | `35–55` seconds (`90–140` words) | First `3` seconds: exact outcome/bug visible on screen | Pinned comment / bio link | `9:16` vertical, large crisp code font (`>= 24pt` equivalent) |
| **Newsletter Blurb** | `60–90` words + 3 bullets | Single factual problem/result headline | Inline descriptive anchor text (not `"click here"`) | Optional crisp single diagram or metric callout |
| **Dev Community / Slack** | `3–5` lines conversational | Lead with the exact lesson learned + question | Direct canonical URL in context | None needed unless showing concrete benchmark |

## 2. Four Proven Technical Hook Angles (Zero Clickbait)
Rotate across these 4 distinct angles from one anchor post so a 2-week arc never feels repetitive:
1. **The Incident / Scar Tissue Hook**: `"A single ALTER TABLE took checkout offline for 38 minutes even though it passed staging in 4ms. Here is the exact lock rule that bit us:"`
2. **The Measured Before -> After Hook**: `"Adding 12 lines of single-flight coalescing cut our peak Postgres connections from 400 (saturated) to 14 during cache expiry."`
3. **The Myth-Busting / Tradeoff Hook**: `"Everyone says 'just add an index' — until CREATE INDEX without CONCURRENTLY locks writes across a 50M-row table."`
4. **The Compact Recipe / Cheat Sheet Hook**: `"4 SQL checks we run before any production schema migration (save this before your next deploy):"`

## 3. 14-Day Staggered Repurposing Schedule
- **Day 0**: Publish anchor blog/doc + post **Angle 1 (Incident/Outcome)** native X thread + LinkedIn summary.
- **Day 3**: Post **Angle 2 (Concrete Code Diff / Visual Diagram)** as a standalone single-image post on LinkedIn & X.
- **Day 7**: Publish **45-second vertical video walkthrough** showing the bug + fix live in terminal.
- **Day 10**: Include crisp **75-word digest blurb** in weekly newsletter / changelog email.
- **Day 14**: Share **Angle 3 (Tradeoff / Limitation Nuance)** summarizing top insightful replies gathered from Day 0–7 comments.

## 4. Technical Accuracy Preservation Check
Before finalizing any compressed social post:
- [ ] Every percentage, millisecond, or dollar number matches the anchor source verbatim.
- [ ] Hardware, dataset size, or version constraints remain visible (never strip `"on 50M rows"` into universal dogma).
- [ ] Zero cringe engagement bait (`"Comment YES!"`, `"Repost if you're a real dev!"`, `"Agree??"`).
- [ ] Zero character-limit overflows (`<= 270` chars per X post verified).
- [ ] UTM parameters stay uniform and clean (`?utm_source=linkedin&utm_medium=social&utm_campaign=pg-locks`).

## 5. Channel-Specific Repurposing Pitfalls & Diagnostics
| Platform | Common Failure Pattern | Immediate Editorial Correction |
| --- | --- | --- |
| **X / Bluesky** | Dropping bare link in Post 1 causes algorithmic reach collapse | Lead Post 1 with standalone insight + crisp image/chart; place URL cleanly in final reply |
| **LinkedIn** | Generic corporate opener (`"I'm excited to share..."`) wastes top 2 lines | Open directly with quantified engineering surprise or scar-tissue lesson inside first 180 chars |
| **Short Video** | 8-second logo animation intro drives 65% viewer drop before content starts | Start Frame 0 on the broken graph, live error, or terminal diff with readable captions |
| **Newsletter** | Copy-pasting opening 200 words of blog post with no summary payoff | Condense into 3 crisp bulleted takeaways so skimmers gain value even before clicking |
| **Dev Forums** | Stripping hardware/dataset bounds to sound impressive | Keep exact scope (`50M rows`, `Node 22`, `16 GB RAM`) visible to earn peer respect |
