# Senior Moment

A slow, cosy game about pretending to be a senior developer.

You are a stranger who fell asleep and woke up inside Gopal, an old goat and senior developer. In this office possessed workers get cooked, so you have to pass as him. Look at coworkers' screens, ask ChampakGPT on your phone, pass the advice on, and talk like Gopal would. There are no timers. No coding knowledge needed.

## Run
`node server.mjs`, then open http://127.0.0.1:5173. For a phone on the same wifi: `HOST=0.0.0.0 node server.mjs`.
`GEMINI_API_KEY=... node server.mjs` lets this computer play with that key without showing it to the browser.

## Controls
- Desktop: WASD, click or E to act, Q for the phone, Esc to step back.
- Phone: joystick on the left, buttons on the right.

## How it works
- Problems roll easy, medium or hard at random every time. Later days only shift the odds.
- Easy: ask ChampakGPT, pass it on. Medium: get a clue from the coworker first. Hard: ChampakGPT guesses wrong or a second bug appears.
- Wrong advice and strange talk raise suspicion. At 100 you get cooked.
- Coworkers remember what you told them, across days, and gossip with each other.

## AI
Optional. Without a key every line is hand-written. With one, typed conversations, memory and gossip are live. Gemini, Claude and OpenRouter keys are detected by prefix, stay in memory only and go straight to the provider. If a Gemini model is slow or busy, a spare one starts and the first answer wins.

## Office builder
Title screen, "Build office". On the dev server Save writes `data/office.json`, which ships with the game. Elsewhere it saves to that browser.

## Ship
`./build.sh` makes `dist/senior-moment-itch.zip`. On itch: HTML project, "played in the browser", tick mobile friendly and the fullscreen button.

## Walkthrough videos
With the dev server running: `PUPPETEER=/path/to/puppeteer-core node tools/walkthrough.mjs days /tmp/walk` (also `ending` and `phone`). Needs Brave and ffmpeg. The bot chooses which problem appears so every scenario is shown. Everything else is real input.

## Files
`main.js` loop, days, coworkers / `desk.js` IDE, phone, chat / `story.js` all written content / `ai.js` providers and prompts / `cutscene.js` / `world.js` scene and grid / `models.js` / `builder.js` / `ui.js` / `audio.js`

Three.js is MIT, Zen Maru Gothic is OFL. Built with help from Claude.
