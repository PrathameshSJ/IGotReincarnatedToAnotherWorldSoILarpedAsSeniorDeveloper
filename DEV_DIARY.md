# Dev diary
## 2026-12-22
- Jam build, submission due 18:00. Three.js over Godot: 0.5 MB zip and quick to load on phones.
- Fixed-angle perspective camera at about 47 degrees that only slides, following Peek & Pilfer's diorama view.
- Rule: the timer never waits on a model. Tickets are generated ahead, and every AI call has a written fallback.
- Keys are never stored, because itch games can share one origin and so share localStorage.
- Gemini flash models returned 503 under load, so the client fails over between lite models.
- Later idea from the brief: switch the story to someone with a local LLM on their phone sent back in time, faking being a senior dev.
