# Artist information sheet + "Ask about this artist"

## Information sheet
- Questions: `web/lib/shared/commission-info.ts` (`SHEET`: pricing and sizes, how you work, style and materials, delivery and care, anything else). Add or reword questions there; ids are the jsonb keys.
- Stored in `makers.commission_info` (jsonb): `{ "<question id>": "answer", …, "faq": [{ "q", "a" }] }`. Public: shown on `/m/<slug>`.
- Artists edit it in the dashboard (`web/components/dashboard/info-sheet-form.tsx` → `saveCommissionInfo`), at their own pace; a completeness bar nudges them.

## `POST /api/makers/:id/ask` (JSON)
| Field | Required | Notes |
|---|---|---|
| `question` | yes | 3 to 500 chars |
| `history` | no | earlier turns `[{ role: "buyer" \| "assistant", text }]`, last 8 kept |
| `website` | no | honeypot |

- `200 { ok: true, answer, answered, forwarded }`. Gemini (`GEMINI_TEXT_MODEL`, default `gemini-flash-latest`) answers **only from the artist's profile, sheet, FAQ and pieces**; it never invents prices or dates, never shares contact details, never arranges payment.
- If the facts don't answer it: `answered: false, forwarded: true` and a row in `maker_questions` (once per visitor per question per day).
- `400 invalid_input` · `404 maker_unavailable` · `429 rate_limited` (40 per visitor per day) · `502` · `503 not_configured`
- Logs `artist_question` (answered, forwarded, turn).

## Questions inbox
Open `maker_questions` show on the artist dashboard. **Answer** → saved, status `answered`, and appended to `commission_info.faq`, so the assistant answers it for everyone next time. **Dismiss** → status `dismissed`.
