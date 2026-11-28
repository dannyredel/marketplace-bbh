# Stitch export v1 (2026-11-28)

Source: `stitch_art_commission_marketplace_platform.zip` (36 MB, in Dylan's Google Drive "Almedia Project"). The ZIP is not committed; screenshots are compressed to WebP here.

| Screen | Folder |
|---|---|
| Home | `atelier_curated_art_commission_marketplace/` |
| Category: Paintings | `browse_paintings/` |
| Artist directory | `artists_atelier_artist_directory/` |
| Piece detail | `silent_dawn_over_sognefjord_atelier/` |
| Create a brief | `create_a_brief_atelier/` |
| Messages | `messages_atelier/` |
| Sign up | `sign_up_atelier/` |
| Log in | `log_in_atelier/` |
| Artist dashboard | `artist_dashboard_atelier/` |

Each folder: `code.html` (Stitch HTML + Tailwind, reference only, not production code) and `preview.webp` (screenshot).

- `DESIGN-mecenas_editorial_curatorial.md`: **current design system** (olive/taupe palette, Newsreader + Manrope). Build from this one.
- `DESIGN-atelier_curatorial.md`: earlier design system (orange accents). Superseded.
- `images/`: three background/interior photos generated in Stitch.

## Known issues to fix in the build
- Screens still use the old orange accent (buttons, labels, background tint `#fff8f6`, `#ffb59f`, `#ffdbd1`…). Use the palette from the Mecenas DESIGN file.
- Leftover brand name "Atelier" in places; brand is **Mecenas**.
- Copy mentions **escrow / payments secured** (home, sign-up, brief, piece detail…). The challenge rules forbid holding money this weekend: reword (e.g. "Payment is agreed directly between you and the artist").
- No "Artist portfolio" screen in this export (directory and piece detail exist).
