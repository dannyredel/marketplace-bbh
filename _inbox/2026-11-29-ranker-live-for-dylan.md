# Ranker is live: what changed for the frontend (for Dylan)

_Sun 2026-11-29 · from Daniel · deployed on `main` (merge 25908f9)_

**TL;DR:** artist suggestions for a brief now come from Gemini + a learning layer. The API response is **unchanged**, so no frontend change is needed. Two things behave differently.

1. **The order can differ between two identical calls.** `POST /api/briefs/suggest` returns the same shape (`makers: [{ id, alias, slug, district, priceRange, image, reason, verified }]`, up to 5). But the order, or the 5th artist, can change if you send the same brief twice. That is by design: a little randomness is how new artists get seen and how we measure the ranking later. Don't cache suggestions per brief text, and don't treat a reorder as a bug.
2. **About 15% of visitors are a holdout** (fixed per visitor by their anon id cookie): they get Gemini's order with no learning layer (arm `gemini_only`). Nothing to do in the UI.

Also good to know:
- Gemini now scores each plausible artist 0–100 and the ranker picks the slate, leaving out artists who are at their `monthly_capacity` this month. With few live artists, a brief may show only 1–2 suggestions. That is not a bug: Gemini leaves out artists who clearly don't fit.
- New events (no UI work): `results_shown` on every suggest call; `brief_sent` now carries `results_shown_id`, `ranker_arm` and `from_slate`.
- If we seed **example artists** (`is_example = true`), they must never appear in suggestions. Daniel will add that filter before any examples go in.

Contract: `web/lib/shared/BRIEFS.md`. Code: `web/lib/server/matching.ts`, `web/lib/server/ranker.ts` (Daniel's).

**For Dylan's Claude, when processing:** no code change is needed on Dylan's side. File this as an FYI in `docs/plan/learnings.md` (or wherever notes for the frontend go) and add no tasks for Dylan.
