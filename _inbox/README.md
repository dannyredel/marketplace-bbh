# _inbox

Drop anything here: raw ideas, plans, voice-note transcripts, screenshots, user feedback, task lists. No format required. One file per drop is easiest (e.g. `2026-11-28-pricing-idea.md`).

Then ask Claude to "process the inbox". Claude will:

1. Read each new file in `_inbox/` (not `processed/`).
2. Sort the content into the right place:
   - **Ideas / market options / brainstorms** → `docs/ideas/`
   - **Strategy, pitch, business model, go-to-market** → `docs/plan/`
   - **Concrete to-dos** → `docs/tasks/TASKS.md` (with owner + status)
   - **User feedback & learnings** → `docs/plan/learnings.md` (needed for judging)
   - **Channel / signup / match numbers** → tracking table in `README.md`
   - **Code-related specs** → next to the code they affect
3. Move the original to its destination (or into `_inbox/processed/` if it was only instructions), and log it in `_inbox/processed/LOG.md`, so nothing is lost.
4. Summarise what changed and where.
