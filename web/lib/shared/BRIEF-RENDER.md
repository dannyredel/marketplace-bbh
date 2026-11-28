# Brief render API (contract for the frontend)

Turns a buyer's idea (and their own images) into a **reference image** with Gemini (Nano Banana / Flash Image), or refines the last one. The image is a reference for the artist, never the final piece. Buyers may reference other artists' styles ("in the style of …").

## `POST /api/brief/upload` (JSON)

The buyer adds one of their own images (subject photo, a style they like, colours, the room…). Call once per image.

| Field | Required | Notes |
|---|---|---|
| `image` | yes | `data:image/jpeg|png|webp;base64,...`, max 4 MB (the page resizes to 1600 px first) |
| `website` | no | honeypot |

- `201 { ok: true, path, url }`: saved under `uploads/<anon_id>/` in the private `briefs` bucket; `url` is signed for 1 hour.
- `400 photo_invalid` · `429 rate_limited` (40 uploads per visitor per 24 h) · `500 server`

Logs a `brief_upload` event. The page keeps up to **6** images per brief.

## `POST /api/brief/render` (JSON)

New image:

| Field | Required | Notes |
|---|---|---|
| `description` | yes | the idea, 10 to 1500 chars |
| `medium`, `mood`, `colours`, `format` | no | short words, folded into the prompt |
| `imagePaths` | no | up to 6 `path`s from `/api/brief/upload` (same visitor only), sent to Gemini as references |
| `imageNotes` | no | what to take from the images, max 500 chars, e.g. "my dog from photo 1, colours of photo 2" |
| `website` | no | honeypot |

Refine the previous image:

| Field | Required | Notes |
|---|---|---|
| `previousPath` | yes | `path` from an earlier response (only the same visitor's renders) |
| `refine` | yes | what to change, max 500 chars, e.g. "warmer light, remove the frame" |

**Responses**
- `201 { ok: true, path, url }`: `path` is the storage path in the private `briefs` bucket (save it as `briefs.generated_image_path`); `url` is a signed link valid for 1 hour.
- `400 invalid_input` · `400 photo_invalid` (bad or foreign `imagePaths`)
- `422 blocked` (Gemini safety filter) · `429 rate_limited` (20 renders per visitor per 24 h)
- `502 no_image | upstream` · `504 timeout` · `503 not_configured` (no `GEMINI_API_KEY`) · `500 server`

Each call logs a `brief_render` event (mode new/refine, number of images, ok/error).

## Handing over to the brief form
The page keeps `sessionStorage["mecenas_brief_image"] = { path, uploads, imageNotes, description }`: `path` → `briefs.generated_image_path`, `uploads` → the buyer's reference images (the schema has one `reference_image_path`; store the first there, or add an array column for all of them).

## Env
`GEMINI_API_KEY` (required), `GEMINI_IMAGE_MODEL` (optional, default `gemini-3.1-flash-image-preview`; use the newest Flash Image id in AI Studio).
