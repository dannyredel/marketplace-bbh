# Brief render API (contract for the frontend)

Turns a buyer's idea into a **reference image** with Gemini (Nano Banana / Flash Image), or refines the last one. The image is a reference for the artist, never the final piece.

## `POST /api/brief/render` (JSON)

New image:

| Field | Required | Notes |
|---|---|---|
| `description` | yes | the idea, 10 to 1500 chars |
| `medium`, `mood`, `colours`, `format` | no | short words, folded into the prompt |
| `photo` | no | buyer's own photo as a `data:image/jpeg|png|webp;base64,...` URL, max 4 MB (resize in the browser first) |
| `website` | no | honeypot |

Refine the previous image:

| Field | Required | Notes |
|---|---|---|
| `previousPath` | yes | `path` from an earlier response (only the same visitor's renders) |
| `refine` | yes | what to change, max 500 chars, e.g. "warmer light, remove the frame" |

**Responses**
- `201 { ok: true, path, url }`: `path` is the storage path in the private `briefs` bucket (save it as `briefs.generated_image_path`); `url` is a signed link valid for 1 hour.
- `400 invalid_input` · `400 style_reference` (asked for "in the style of" an artist) · `400 photo_invalid`
- `422 blocked` (Gemini safety filter) · `429 rate_limited` (20 renders per visitor per 24 h)
- `502 no_image | upstream` · `504 timeout` · `503 not_configured` (no `GEMINI_API_KEY`) · `500 server`

Each call logs a `brief_render` event (mode new/refine, with photo or not, ok/error).

## Env
`GEMINI_API_KEY` (required), `GEMINI_IMAGE_MODEL` (optional, default `gemini-3.1-flash-image-preview`; use the newest Flash Image id in AI Studio).
