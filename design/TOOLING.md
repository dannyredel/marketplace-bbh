# Design tooling for the artist/maker marketplace

Date: 2026-11-28 · Source: claude.ai research thread · For: Claude Code to execute

## TL;DR

Yes, Gemini has the right tool: **Google Stitch** (stitch.withgoogle.com). It is a free Google Labs AI UI designer powered by Gemini. It generates multi-screen web UIs, exports HTML/Tailwind plus a `DESIGN.md` design system file, and has an **official MCP server that plugs straight into Claude Code**. Pair it with **Nano Banana** (Gemini image models) for artwork/hero imagery, and with an anti-slop design skill in Claude Code so the final build does not look vibecoded.

Recommended pipeline: **Moodboard → Stitch (design + DESIGN.md) → Nano Banana (imagery) → Claude Code with frontend-design / Impeccable skill (build) → polish pass.**

## 1. Gemini options

| Tool | What it gives us | Cost | Use it for |
|---|---|---|---|
| **Google Stitch** (stitch.withgoogle.com) | Prompt/sketch/screenshot → multi-screen UI on a canvas. Exports: HTML/CSS (Tailwind), ZIP (`code.html`, `DESIGN.md`, `screen.png`), Copy to Figma, Send to AI Studio, MCP server. Runs on Gemini Flash-class models. | Free (Labs). Google publishes no hard quota; one review cites ~400 design credits/day. | **Main design tool.** Explore 3 to 4 visual directions fast, pick one, export DESIGN.md. |
| **Nano Banana / Nano Banana Pro / 2.x** (Gemini image models, in Gemini app + AI Studio) | High-quality image gen and editing, good at text in images and consistent style. | Free in Gemini app/AI Studio with limits; API on credits. | Hero art, placeholder artwork for demo listings, textures, category illustrations, OG/social images. |
| **AI Studio "Build" mode** | Prompt → running React app with Gemini. Stitch can export into it. | Free in AI Studio. | Optional. Quick throwaway prototypes. Not our main build, since Claude Code owns the repo. |
| **Gemini (latest Pro/flagship) in chat** | Strong at frontend code and critiquing screenshots. | Flagship may be paid-only on API; check the free tier at ai.google.dev/gemini-api/docs/pricing. | Second opinion: "critique this screenshot like a senior designer." |

Note on model names: Google's lineup moves fast (late 2026 third-party guides mention Gemini 4.x and Nano Banana 2.1). Just pick the newest image model in the AI Studio model picker; don't hardcode names from this doc.

### Weaknesses of Stitch to plan around
- Output is a *reference implementation*: decent HTML/Tailwind, not production structure. Claude Code should rebuild it, not paste it.
- Screens can drift from each other; DESIGN.md is what keeps them consistent.
- No micro-interactions or motion; we add those in code.
- Default output can still look generic if the prompt is generic. Feed it references (see section 4).

## 2. Connecting Stitch to Claude Code

Two options (verify the exact commands against the official docs at stitch.withgoogle.com, they have changed during 2026):

**A. MCP server (best):** create an API key in Stitch settings, then:
```
claude mcp add stitch --transport http https://stitch.googleapis.com/mcp --header "X-Goog-Api-Key: <STITCH_API_KEY>" -s user
```
Claude Code can then list projects, pull screens' HTML and the DESIGN.md directly. Do not commit the key.

**B. Stitch agent skills** (official repo `github.com/google-labs-code/stitch-skills`: stitch-design, design-md, shadcn-ui, react:components, enhance-prompt, ...):
```
npx skills add google-labs-code/stitch-skills --global
```

**C. Zero-setup fallback:** export the ZIP from Stitch, drop it into `design/stitch/` in the repo, put `DESIGN.md` at the repo root and reference it from `CLAUDE.md`.

## 3. Alternatives (if Stitch disappoints, or to mix in)

**Make Claude Code itself design better (do this regardless):**
- **Anthropic `frontend-design` plugin/skill** (github.com/anthropics/claude-code, `plugins/frontend-design`). Free. Fights "distributional convergence": no Inter/Roboto, no purple-on-white gradients, commit to a distinct font and palette, orchestrated page-load motion, layered backgrounds.
- **Impeccable** (impeccable.style, by Paul Bakaus, Apache 2.0). Extends frontend-design with an anti-pattern library and ~20 commands: `/teach-impeccable` (one-time setup), `/critique`, `/polish`, `/typeset`, `/arrange`, `/bolder`, `/quieter`, `/animate`, `/audit`. Very useful for a final pass. Install: download the bundle and copy `dist/claude-code/.claude` into the project.

**AI UI generators (free tiers):**
| Tool | Free tier | Export | Verdict |
|---|---|---|---|
| **v0 (Vercel)** | ~$5 credits/month, ~7 msgs/day | React + Tailwind + shadcn | Best code quality for React/Next. Can look "shadcn-default" unless styled. |
| **Figma Make** | Starter: 500 credits/month | Figma + code | Good if a teammate already lives in Figma. |
| **Magic Patterns** | Limited generations | React/Tailwind + Figma | Best when you already have a design system (we will, via DESIGN.md). |
| **Framer AI** | Free site (Framer subdomain) | Hosted only, no code | Fast pretty landing page, but no real marketplace logic. Only for a waitlist page. |

**Component libraries that don't scream "AI template":**
- **shadcn/ui** as an unstyled base, then restyle heavily (custom fonts, radius, colors). Never ship defaults.
- **Aceternity UI / Magic UI**: free animated components (marquees, image reveals, masonry). Use 1 or 2 tastefully for the gallery, not everywhere.
- **Radix primitives** for accessible behaviour under a fully custom look.

**Free type and inspiration (biggest anti-slop lever):**
- Fonts: Fontshare (free, distinctive: Clash Display, Satoshi, General Sans, Gambetta), Google Fonts editorial serifs (Fraunces, Instrument Serif, DM Serif Display), Pangram Pangram free trials.
- References: Are.na, Savee, Godly.website, Siteinspire, Cosmos. Real-world tone references: Etsy is what to avoid; look at Are.na, Cargo, Kickstarter, independent gallery/zine sites, Berlin art-school shows.

## 4. Art direction (so it doesn't look vibecoded)

Decide this in 15 minutes before touching any tool, and paste it into every Stitch / Claude prompt:
- **Concept:** an editorial gallery / zine for Berlin makers, not a SaaS dashboard. Artwork is the hero; UI recedes.
- **Type:** one expressive display face (e.g. a serif or a grotesk with character) + one quiet text face. Big size contrast.
- **Color:** off-white paper (#F4F1EA-ish) or near-black, one bold accent (e.g. vermilion or cobalt). No purple gradients, no pure #fff/#000.
- **Layout:** asymmetric grid, masonry for work, generous whitespace, left-aligned text, few cards and no nested cards.
- **Imagery:** real photos of real makers' work wherever possible (ask the first artists for 3 to 5 images each). Nano Banana only for hero/atmosphere and seeded demo listings, clearly labeled as examples.
- **Motion:** one orchestrated page-load reveal + subtle hover on artwork. Nothing bouncy.

## 5. Recommended weekend workflow

**Saturday afternoon (≈2 h, one person on design):**
1. Moodboard: pull 6 to 10 references (sites above) into a folder `design/refs/`. Write the art direction above into `DESIGN-BRIEF.md`.
2. Stitch: generate the 4 key screens with the brief + 2 to 3 reference screenshots as image input:
   - Home / browse (masonry of works + maker filter + "commission a maker" CTA)
   - Maker profile (portfolio, what they make, price range, "request")
   - Request / commission form (the match action)
   - Maker onboarding (5-minute listing)
   Try 2 to 3 variants of the home screen, pick one, then generate the rest *from that one* so they stay consistent.
3. Export DESIGN.md + HTML (MCP or ZIP) into the repo.
4. Nano Banana: generate hero image + ~8 demo artwork/listing images in one consistent style; save to `public/img/`.

**Saturday evening (Claude Code):**
5. Install frontend-design (and optionally Impeccable). Tell Claude Code: "Rebuild these Stitch screens as real components in our stack, following DESIGN.md and DESIGN-BRIEF.md. Treat the Stitch HTML as visual reference, not as code to copy."
6. Wire the real flow (listing, browse, request, notification) so matches can happen.

**Sunday morning (polish, 1 to 2 h max, then stop and focus on matches):**
7. Screenshot each page, ask Gemini or Claude to critique it "as a senior editorial designer", or run Impeccable `/critique` then `/polish` and `/typeset`.
8. Mobile check (most artists will open the link on a phone from Instagram).
9. Replace demo images with real makers' work as they sign up.

Time cap: design must not eat the weekend. Matches with real people are what's judged.

## Sources
- Stitch: stitch.withgoogle.com; https://dev.classmethod.jp/en/articles/new-stitch-ai-design/ ; https://agentdock.ai/academy/what-is-google-stitch-the-ai-design-tool-that-has-figma-worried ; https://www.mindstudio.ai/blog/google-stitch-design-md-claude-code-consistent-ui ; https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-gemini-3/
- Gemini models: https://ai.google.dev/gemini-api/docs/models ; https://ai.google.dev/gemini-api/docs/pricing ; https://dev.to/yardphantom/new-google-ai-models-oct-nov-2026-guide-2ie2 ; https://blog.google/technology/ai/nano-banana-pro/
- Anti-slop: https://claude.com/blog/improving-frontend-design-through-skills ; https://dev.to/apilover/impeccable-the-claude-code-skill-for-unique-frontend-ui-4n37
- Tool comparisons: https://awesomeagents.ai/tools/best-ai-ui-design-tools-2026/ ; https://shadcnstudio.com/blog/best-ai-ui-generators
