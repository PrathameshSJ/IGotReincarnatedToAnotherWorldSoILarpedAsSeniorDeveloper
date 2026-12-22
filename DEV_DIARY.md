# Dev diary
## 2026-12-22
- Jam build, submission due 18:00. Three.js over Godot: 0.5 MB zip and quick to load on phones.
- Fixed-angle perspective camera at about 47 degrees that only slides, following Peek & Pilfer's diorama view.
- Rule: the timer never waits on a model. Tickets are generated ahead, and every AI call has a written fallback.
- Keys are never stored, because itch games can share one origin and so share localStorage.
- Gemini flash models returned 503 under load, so the client fails over between lite models.
- Later idea from the brief: switch the story to someone with a local LLM on their phone sent back in time, faking being a senior dev.

## 2026-12-22, second pass
- Speed theme dropped on request. Pressure now comes from suspicion only.
- Gemini 3.1 flash-lite is the default: it returned no 503s in testing. The local qwen3.5:9b ran at 2.9 tokens/s, about 20s a reply, too slow for conversation.
- Preset lines always use written answers so they are instant and correct. Only typed text goes to the model.
- Tried AI-written coding problems and cut them: samples had fixes that did not fix the error. All 23 problems are hand-written.
- Recording the walkthrough with a bot found a real bug: the duck bucket beside Jalebi's desk could not be picked up. The wanted errand item now always outranks the desk.

## 2026-12-22, third pass (0.3.0)
- Office layout is data (`data/office.json`, 28 x 19) with named rooms. Walls join by looking at their neighbours, and still furniture is merged into one mesh. The old layout is kept in `tools/office-v0.2-backup.json`.
- Storage keys changed to `larp-office-1` and `larp-save-1` so old browser saves do not hide the new office.
- Ink art is canvas code redrawn 12 times a second, so there are no image files in the game.
- The chai run spilled everything for keyboard players at first. Spill rate went from 1.5 to 0.6.
- Commits use the GitHub private address. The repo is public.
