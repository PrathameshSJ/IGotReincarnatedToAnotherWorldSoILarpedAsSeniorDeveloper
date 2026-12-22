# Devpost: copy and paste

## Project name (60 max)
IGotReincarnatedToAnotherWorldSoILarpedAsSeniorDeveloper

## Elevator pitch (200 max)
You died in bed, phone on face, and woke up inside a goat who is a senior developer. Fix everyone's bugs with the AI on your phone, act like him, and do not get cooked. No coding needed.

## Thumbnail
press/thumbnail.jpg

## About the project (paste everything between the lines)
---
## Inspiration
I recently started a winter internship, and there is a senior dev there who runs around so much, fixing everybody's things, that he feels out of this world. As if *that time he got reincarnated into another world, so he LARPed as a senior developer and helped all his mates*. That sentence became the title, and the title became the game.

## What it does
You fall asleep watching one more video, drop your phone on your face, and wake up inside **Gopal**, an old goat and senior developer. In this office, possessed workers get cooked. With onions. So you LARP.

- **Walk the office** and find coworkers who are stuck. Look at their screen, ask **ChampakGPT** on your phone what is wrong, and pass the advice on.
- **Act like Gopal.** He loves Bhola the janitor, cannot stand Badshah the CTO, and drinks tea with three sugars. Strange talk raises suspicion. At 100 it is soup.
- **Play from other views.** The office is seen from above, darts and emergency meetings are first person, and the chai run is over the shoulder.
- **Earn score and skill points**, grow a skill tree, and use items such as a pocket samosa or a "free cake" email.
- **Build your own office** in the browser.

It plays with WASD and a mouse, or two thumbs on a phone. There are no timers, and no coding knowledge is needed.

## The twist
The AI is your cover story, not your hero. ChampakGPT is sometimes only 58% sure and wrong, and passing on a bad guess makes people suspicious of *you*. You have to notice, doubt it, and ask again. The other half of the puzzle is social: being right in the wrong voice still gets you cooked.

## AI mode
The game asks for your own AI key when you press Play (Gemini, Claude, OpenRouter, or your own server), or lets you play without one.
- **With a key**, typed conversations are live. Fourteen coworkers each have a personality, a health quirk and a history with you. They remember what you told them days later and gossip about it. ChampakGPT remembers the whole chat too.
- **Without a key**, everything still works on hand-checked written lines.

The key stays in the page's memory, is never saved, and goes only to the provider you chose.

## How we made and checked the puzzles
There are 23 puzzles: 18 broken programs and 5 possession checks. Each one is a tiny, real-looking bug that makes sense in plain words, such as a misspelt name or a renamed file. Some need a clue from the coworker, some hide a second bug, and some end with a rubber duck or a printer that needs a whack.

We first tried letting an AI write puzzles live. Some of its fixes did not fix the error, so we cut that and kept fixed, written puzzles. Then a bot played every one of the 23 from start to finish, and checked every errand spot in the office to make sure the right item could be picked up.

## Challenges we ran into
- **The AI could be slow or busy**, so a spare model starts if the first one stalls, and every AI line has a written fallback.
- **Characters forgot or denied what you told them.** We changed how memory is handed to them and tested it until they recalled it.
- **Ghost taps on phones** pressed buttons that had only just appeared.
- **Making it feel drawn by a person.** The alerts are drawn in code, stroke by stroke, and redrawn 12 times a second so the lines wobble like animation.

## Accomplishments that we're proud of
A whole office with washrooms, a canteen, departments, a janitor and an intern of eleven years, in a download of well under 1 MB. No image files and no 3D model files: everything is made in code.

## What we learned
An AI character is only as good as what it knows and what it is told not to do. And a helper that is sometimes wrong is a much better game than one that is always right.

## What's next
More days, more perspectives, and an office builder that lets you share offices with friends. Also, somebody should really dry that floor.

*Built with a lot of help from Claude Code, which wrote most of the code from our direction.*
---

## Built with (tags)
javascript, three.js, webgl, html5, css3, web-audio-api, canvas, node.js, gemini-api, claude, openrouter, claude-code, itch.io, github-pages

## Try it out links
1. https://prathameshsj.github.io/IGotReincarnatedToAnotherWorldSoILarpedAsSeniorDeveloper/
2. https://github.com/PrathameshSJ/IGotReincarnatedToAnotherWorldSoILarpedAsSeniorDeveloper
3. your itch.io page

## Image gallery (15, already 3:2 and under 5 MB)
press/screenshots/01 to 15, in order

## Video demo link
Upload media/devpost-video-90s-small.mp4 (8 MB, 720p, 88 seconds) or media/devpost-video-90s.mp4 (18 MB, 1080p) to YouTube as **Public**, then paste its link

## Additional info
- GitHub repo: https://github.com/PrathameshSJ/IGotReincarnatedToAnotherWorldSoILarpedAsSeniorDeveloper
- Live URL: https://prathameshsj.github.io/IGotReincarnatedToAnotherWorldSoILarpedAsSeniorDeveloper/
