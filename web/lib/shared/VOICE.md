# Voice input API (Gradium speech-to-text)

Buyers can speak instead of typing. The browser records, converts to **WAV (24 kHz, mono, 16-bit)** and sends it here; the text comes back into the input so the buyer can check and edit it before sending. Component: `web/components/voice/voice-button.tsx` (`<VoiceButton where="…" onText={…} />`).

## `POST /api/voice/transcribe?lang=<en|de|fr|es|pt|any>&where=<brief|refine|chat…>`

- **Body:** raw audio bytes. `Content-Type: audio/wav` (also accepts `audio/ogg` / `audio/opus`).
- **Limits:** max 4 MB (about 80 s; the button stops at 80 s), 60 voice notes per visitor per 24 h.
- `lang` defaults to `any`; the button sends the browser language if Gradium supports it.

**Responses**
- `200 { ok: true, text }`
- `400 invalid_audio` · `413 too_long` · `422 empty` (nothing heard) · `429 rate_limited`
- `502 upstream` · `504 timeout` · `503 not_configured` (no `GRADIUM_API_KEY`)

Logs a `voice_transcribe` event (bytes, language, where, ok/error). Audio is not stored.

## Why WAV in the browser
Gradium's one-shot endpoint takes WAV, raw PCM or Ogg/Opus. Chrome records WebM and Safari MP4, so the button decodes the recording and re-encodes it as WAV before upload. Gradium docs: https://docs.gradium.ai/api-reference/endpoint/stt-post.md

## Env
`GRADIUM_API_KEY` (Vercel + `web/.env.local`).
