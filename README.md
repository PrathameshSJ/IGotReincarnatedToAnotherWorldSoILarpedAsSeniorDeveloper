![That Time I Got Reincarnated Into Another World So I LARPed as a Senior Developer and Helped All My Mates](press/thumbnail.jpg)

# That Time I Got Reincarnated Into Another World So I LARPed as a Senior Developer and Helped All My Mates

**Play it: https://prathameshsj.github.io/IGotReincarnatedToAnotherWorldSoILarpedAsSeniorDeveloper/**

You fell asleep with your phone on your face and woke up inside Gopal, an old goat and senior developer. In this office possessed workers get cooked, so you have to pass as him. Look at coworkers' screens, ask ChampakGPT on your phone, pass the advice on, and talk like Gopal would. No timers, no coding knowledge needed.

| | |
|---|---|
| ![](press/screenshots/02-engineering.jpg) | ![](press/screenshots/06-emergency-meeting.jpg) |
| ![](press/screenshots/04-fix-a-bug.jpg) | ![](press/screenshots/14-chai-run.jpg) |

## Run it yourself
Needs Node.js. No install step.
```
git clone https://github.com/PrathameshSJ/IGotReincarnatedToAnotherWorldSoILarpedAsSeniorDeveloper
cd IGotReincarnatedToAnotherWorldSoILarpedAsSeniorDeveloper
node server.mjs
```
Open http://127.0.0.1:5173. For a phone on the same wifi: `HOST=0.0.0.0 node server.mjs`. `GEMINI_API_KEY=... node server.mjs` lets this computer play with that key without showing it to the browser.

## Controls
- Computer: WASD walks, E or click acts, Q phone, T skills, 1 to 3 items, Esc steps back.
- Phone: joystick on the left, buttons on the right.

## How it works
- Problems roll easy, medium or hard at random. Later days only shift the odds.
- Easy: ask ChampakGPT, pass it on. Medium: get a clue from the coworker first. Hard: ChampakGPT guesses wrong, or a second bug appears.
- Wrong advice and strange talk raise suspicion. At 100 you get cooked.
- Coworkers remember what you told them, across days. So does ChampakGPT.
- Fixes and missions give score and skill points for the skill tree. Darts and meetings are first person, the chai run is over the shoulder.

## AI
Press Play and the game asks for an AI server and key: Gemini, Claude, OpenRouter, or your own OpenAI-compatible server such as Ollama. You can also play without AI, on written lines. Keys stay in memory only and go straight to the provider. If a Gemini model is slow or busy, a spare one starts and the first answer wins.

## Office builder
Title screen, "Build office". On the dev server Save writes `data/office.json`, which ships with the game. Elsewhere it saves to that browser.

## Ship
`./build.sh` makes `dist/senior-moment-itch.zip`. On itch: HTML project, "played in the browser", mobile friendly, fullscreen button. Store texts and pictures are in `press/`.

## Files
`main.js` loop, days, coworkers / `desk.js` screen, phone, chat / `missions.js` darts, meeting, chai / `skills.js` tree and people / `lore.js` Gopal's past / `story.js` puzzles / `ink.js` drawn alerts / `poster.js` title page / `ai.js` / `cutscene.js` / `world.js` / `models.js` / `builder.js` / `ui.js` / `audio.js`

`tools/walkthrough.mjs` is a bot that plays and records the game. `tools/shots.mjs` takes the store pictures.

Three.js is MIT. Zen Maru Gothic and Noto Sans JP are OFL. Built with help from Claude Code.
