# Demo mode: example artists without mixing them with real ones (for Dylan)

_Sun 2026-11-29 · from Daniel · status: **planned, not built**. We do it after the experimentation work; this is so you can plan your part._

**Why:** with only a couple of live artists, the site looks empty in the pitch video and to judges. We don't want fake artists mixed in with real ones (that misleads buyers and real artists), so the site gets two separate "worlds".

**How it works**
- **Real mode (default):** only real artists (`makers.is_example = false`) on every page: home, browse, search, artist directory, profiles, brief suggestions.
- **Demo mode:** only example artists (`is_example = true`). Every card and profile shows an **"Example"** badge, and a slim banner says "You're viewing demo data · Back to the real site".
- **Switch:** a link with `?demo=1`, or a button (footer and admin), sets a cookie `bbh_demo=1`; the banner button clears it. Per viewer: one person's demo mode changes nothing for anyone else.
- **Requests to example artists never send email.** The server stores them and simulates the artist's reply, so we can film the whole flow.

**Who does what**
| | Daniel | Dylan |
|---|---|---|
| Data | Seed ~12 synthetic example artists + pieces (no real names; images we have rights to) | Review how they look |
| Server | One helper, e.g. `makerScope()` → `{ isExample: boolean }` from the cookie, used by every maker query he owns (suggestions, requests, profile API) | Use the same helper in the page queries you own (home, browse, directory, `/m/[slug]`) |
| UI | | Toggle (link/button), "Example" badge on cards + profile, demo banner |
| Numbers | Already excluded: `is_example` rows never count | |

**Not in scope:** mixing both kinds on one page, or example artists receiving anything real.

**For Dylan's Claude, when processing:** this is a plan, not a request to build now. File it under `docs/plan/` (it matches build-plan §12b) and add Dylan's tasks to `docs/tasks/TASKS.md` with status `todo`, owner Dylan: toggle + cookie, Example badge, demo banner, use `makerScope()` in his page queries (after Daniel ships the helper).
