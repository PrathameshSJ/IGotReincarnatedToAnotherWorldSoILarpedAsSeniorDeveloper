# Senior Moment

A fast, cosy office panic game. Everyone let AI do the thinking and forgot how things work. You are the last old goat who remembers.

Run to whoever is panicking, scan them with Chip (your AI), then do the fix: fetch a thing, whack the printer, reboot the server, or answer a question. No coding knowledge needed.

## Run
`node server.mjs`, then open http://127.0.0.1:5173. For a phone on the same wifi: `HOST=0.0.0.0 node server.mjs`.

## Controls
- Desktop: WASD, click or E to act, Q for Chip, 1-3 to answer.
- Phone: left thumb runs, right thumb acts.

## AI
Optional. Without a key the hand-written script is used. With one, the model writes tickets ahead of time, holds conversations, and turns typed orders into Chip's job queue.
- Claude, Gemini and OpenRouter keys are detected by prefix. Keys stay in memory only and go straight to the provider.
- The dev server also offers any Ollama model it finds. This does not exist in the itch build.

## Office builder
Title screen, "Build office". On the dev server Save writes `data/office.json`, which ships with the game. Elsewhere it saves to that browser.

## Ship
`./build.sh` makes `dist/senior-moment-itch.zip`. On itch: HTML project, "played in the browser", tick mobile friendly and the fullscreen button.

## Files
`main.js` loop, input, tickets, Chip / `world.js` scene, camera, grid / `models.js` all models / `ai.js` providers / `script.js` written lines and days / `builder.js` / `ui.js` / `audio.js`

Three.js is MIT, Zen Maru Gothic is OFL. Built with help from Claude.
