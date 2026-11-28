# Stitch export v1 (2026-11-28)

Source: `stitch_art_commission_marketplace_platform.zip` (36 MB, in Dylan's Google Drive "Almedia Project"). The ZIP is not committed; screenshots are compressed to WebP here.

| Screen | Folder |
|---|---|
| Home | `mecenas_curated_art_commission_marketplace/` |
| Category: Paintings | `browse_paintings/` |
| Artist directory | `artists_mecenas_artist_directory/` |
| Piece detail | `silent_dawn_over_sognefjord_mecenas/` |
| Create a brief | `create_a_brief_mecenas/` |
| Messages | `messages_mecenas/` |
| Sign up | `sign_up_mecenas/` |
| Log in | `log_in_mecenas/` |
| Artist dashboard | `artist_dashboard_mecenas/` |

Each folder: `code.html` (Stitch HTML + Tailwind, reference only, not production code) and `preview.webp` (screenshot).

- `DESIGN-mecenas_editorial_curatorial.md`: **current design system** (olive/taupe palette, Newsreader + Manrope). Build from this one.
- `DESIGN-mecenas_curatorial.md`: earlier design system (orange accents). Superseded.
- `images/`: three background/interior photos generated in Stitch.

## Known issues to fix in the build
- ~~Orange accents~~ **Fixed:** all 9 screens recoloured to the Mecenas palette (theme tokens + leftover literals; Plus Jakarta Sans → Manrope); previews re-rendered. Only warm tones left are inside artwork photos, the taupe tag tint `#F1EADF` and the error red `#B3261E` (delete/errors only).
- ~~Leftover "Atelier" name~~ **Fixed:** every "Atelier" replaced with "Mecenas" (text, studio names, folder and file names).
- ~~Escrow / "payments secured" copy~~ **Fixed:** reworded everywhere to direct payment between buyer and artist ("Mecenas never holds your money"), per the challenge rules.
- ~~No artist portfolio screen~~ **Built in the app:** `web/app/m/[slug]/page.tsx` (profile, portfolio, information sheet, "Ask about this artist", request form) in the same style.
- ~~"ATELIER" lettering in the Illustration category image~~ **Fixed:** swapped for the botanical relief print.

## Mecenas palette (theme tokens used in every screen)
| Role | Hex | Used for |
|---|---|---|
| Primary (olive) | `#4A5D3E` (hover `#3A4A30`) | buttons, links, active nav, chips, stars |
| Secondary (taupe) | `#8C7B65`, tints `#F1EADF` `#D9CFC1` | tags, "Featured" |
| Tertiary (forest) | `#232B20` | headings, body text, inverted buttons |
| Neutral | page `#F4F4F2`, cards `#FFFFFF` / `#EDEDEA`, borders `#D6D6D1`, muted text `#6B6F66` | backgrounds, borders |
| Error | `#B3261E` | delete and errors only |

Fonts: Newsreader (headlines), Manrope (body, labels).
