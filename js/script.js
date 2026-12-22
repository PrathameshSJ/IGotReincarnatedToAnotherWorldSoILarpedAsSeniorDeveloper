// Hand-written lines: used with no key, and whenever the model is slow.
export const KINDS = {
  coffee:   { need: 'coffee', station: 'coffee', todo: 'Bring coffee', brief: 'the worker is just exhausted, bring them a coffee' },
  manual:   { need: 'manual', station: 'manual', todo: 'Bring the old manual', brief: 'nobody remembers the basics, bring the dusty paper manual' },
  cable:    { need: 'cable', station: 'cable', todo: 'Bring a cable', brief: 'something is unplugged or chewed, bring a new cable' },
  duck:     { need: 'duck', station: 'duck', todo: 'Bring a rubber duck', brief: 'they need to explain the problem out loud, bring a rubber duck' },
  server:   { at: 'server', station: 'server', todo: 'Reboot the server', brief: 'the server is stuck, go turn it off and on again' },
  printer:  { at: 'printer', station: 'printer', todo: 'Whack the printer', brief: 'the printer is jammed, go give it a whack' },
  question: { station: null, todo: 'Answer them', brief: 'they want a simple question about the old days answered' },
};
const B = {
  coffee: [
    ['I have been reading this one word for an hour. The word is "the".', 'Battery low. Theirs, not mine. Coffee!', 'I can see sounds! Thank you!'],
    ['My code runs fine. I am the one who crashed.', 'Human error. Well, animal error. Bring coffee.', 'Rebooted! Me, I mean!'],
    ['I typed my password into the microwave again.', 'Sleep levels critical. Apply one coffee.', 'Oh. That is why it beeped.'],
    ['Is it Monday? It feels like three Mondays.', 'No bug found. Just needs a coffee.', 'Only one Monday left in me now!'],
    ['I put the meeting inside another meeting. We are still in it.', 'They need coffee more than code.', 'Meeting adjourned!']],
  manual: [
    ['The AI says "as discussed". WHO discussed it? WHEN?', 'This was written down once. Fetch the manual.', 'It was on page two. PAGE TWO!'],
    ['What is a folder? Everyone nods, so I nodded too.', 'Forgotten basics. The old manual covers it.', 'So it is a box! For files!'],
    ['It says "file not found". Have we tried being nicer to it?', 'The answer is on paper. Bring the manual.', 'Paper! It never needs updating!'],
    ['Somebody asked me to "scroll up". Up WHERE?', 'Lost knowledge. Bring the dusty manual.', 'There was more page up there!'],
    ['I pressed Save and nothing hugged me.', 'Let the manual explain Save.', 'Saved! Emotionally, too!']],
  cable: [
    ['The internet fell out of the wall.', 'Loose plug. It needs a fresh cable.', 'The internet is back IN the wall!'],
    ['My screen went black. Is it night in there?', 'Unplugged. Bring a new cable.', 'Good morning, screen!'],
    ['I got hungry. The blue spaghetti was not spaghetti.', 'They ate the cable. Bring another.', 'I will only eat lunch at lunch!'],
    ['My mouse stopped moving. Should we call a vet?', 'It is just a bad cable. Swap it.', 'It lives! Good mouse!'],
    ['Wireless means I can cut the wires, right?', 'It does not. Bring a cable.', 'Scissors are back in the drawer.']],
  duck: [
    ['It works when you look at it and breaks when you leave!', 'They need someone to talk to. Bring a duck.', 'I explained it to the duck and saw it!'],
    ['I fixed the bug and now there are nine bugs.', 'Classic. Prescribe one rubber duck.', 'The duck found eight of them!'],
    ['The button does the thing BEFORE I press it.', 'Say it out loud. To a duck.', 'Duck says I was holding it down.'],
    ['I agree with my code, but it does not agree with me.', 'Needs a good listener. Bring a duck.', 'We talked it out. Bless this duck.'],
    ['My to-do list wrote its own to-do list.', 'Too many thoughts. Duck required.', 'One thing at a time, says duck.']],
  server: [
    ['The website is a sad face now. Just the one sad face.', 'The server is stuck. Turn it off and on!', 'It is a happy face again!'],
    ['All our customers are named "undefined" today.', 'Confused server. Give it a reboot.', 'Welcome back, Gerald!'],
    ['The page has been loading since breakfast.', 'Server fell asleep. Go reboot it.', 'It loaded! It was a lunch menu!'],
    ['The big box is humming a song I do not like.', 'Overheated. Off and on again!', 'Now it hums jazz!'],
    ['The app told me "no". Just "no".', 'Grumpy server. Reboot it.', 'Now it says "fine". Progress!']],
  printer: [
    ['I printed one page. It has printed four hundred. HELP.', 'Jammed on repeat. Give it a whack.', 'It stopped! The forest thanks you!'],
    ['The printer wants yellow ink to print in black.', 'It is lying. Whack the printer.', 'It confessed!'],
    ['It says PC LOAD LETTER. I wrote it a letter. Nothing!', 'Ancient printer curse. Whack it.', 'The curse is lifted!'],
    ['The printer is making the noise. You KNOW the noise.', 'I know the noise. Whack it.', 'Silence. Beautiful silence.'],
    ['My report came out as one long black rectangle.', 'Jammed. A firm whack will do.', 'Words! Actual words!']],
};
const Q = [
  ['What did people do before AI wrote the code?', ['They typed it themselves', 'They asked a wizard', 'Code grew on trees'], 'With their own PAWS? Wow!'],
  ['The site wants my "password". What do I say to it?', ['Your secret word', 'Hello, please', 'Its own name'], 'I shall tell nobody. Except you!'],
  ['How do I undo a mistake?', ['Press Undo', 'Move to a new town', 'Blame the printer'], 'I have so many mornings to undo!'],
  ['What is a "bug"?', ['A mistake in the code', 'A tiny coworker', 'A type of lunch'], 'So I can stop feeding it?'],
  ['Why should we make backups?', ['So nothing gets lost', 'To park the computer', 'Computers like company'], 'Two of everything. Like socks!'],
  ['What is a "test" for?', ['Checking that it works', 'Making us cry', 'Seeing who is tallest'], 'I passed! I think!'],
  ['Someone wrote a "comment" in the code. Is it rude?', ['No, it is a helpful note', 'Yes, call the boss', 'It is a love letter'], 'It says "good luck". How kind!'],
  ['How do you wake up a frozen computer?', ['Turn it off and on', 'A warm blanket', 'Sing to it'], 'Works on me, too!'],
  ['An email says I won a boat. Do I click it?', ['Do not click it', 'Click it twice', 'Ask for two boats'], 'Goodbye, boat.'],
  ['What is "the cloud"?', ["Someone else's computer", 'Rain, but digital', "The boss's hat"], 'That is less magical, but thanks!'],
];
const last = {};
const pick = (arr, k) => { let i; do i = (Math.random() * arr.length) | 0; while (arr.length > 1 && i === last[k]); last[k] = i; return arr[i]; };
export function scriptedTicket(kind) {
  if (kind === 'question') {
    const [problem, opts, thanks] = pick(Q, kind), options = opts.map((t, i) => ({ t, ok: i === 0 })).sort(() => Math.random() - 0.5);
    return { kind, problem, diagnosis: 'Easy one. Go with the marked answer.', thanks, options };
  }
  const [problem, diagnosis, thanks] = pick(B[kind], kind); return { kind, problem, diagnosis, thanks };
}
const HELLO = {
  Biscuit: ['Mrmf. I closed my eyes for one meeting and it is Thursday.', 'You remember keyboards with cords? Tell me while I nap.', 'I dreamed the code compiled. It was beautiful.'],
  Miso: ['I would have fixed it myself, but purrlease, my nails.', 'It was like that when I got here. Write that down.', 'You typed whole programs? By choice?'],
  Pogo: ['Ribbit! I shipped it! No idea what it was!', 'Is it Friday? It feels like a shipping day!', 'I can jump over the server. Want to see?'],
  Dot: ['Oh no oh no, you are not here because of ME, are you?', 'I backed up my backups. Is that enough backups?', 'You are so calm. How are you so calm?'],
  Truffle: ['Snrk! Is a cookie a computer thing or a snack thing?', 'I named all my files "lunch". No regrets.', 'You smell like old manuals. I like it.'],
  Waddles: ['Memo: good day. Regards, Waddles.', 'Per my last email, I have forgotten my last email.', 'I have scheduled this chat for four seconds. Regards.'],
};
const ASK = ['How are you?', 'What are you working on?', 'Back in my day...', 'Any plans for lunch?', 'Keep it up!', 'Did you break it?'];
export const scriptedReply = who => ({ say: pick(HELLO[who], who), replies: [...ASK].sort(() => Math.random() - 0.5).slice(0, 3) });
export function scriptedOrder(text, open) {
  const t = text.toLowerCase(), hit = open.filter(o => t.includes(o.who.toLowerCase()) || t.includes(o.kind) || (KINDS[o.kind].need && t.includes(KINDS[o.kind].need)));
  const jobs = (hit.length ? hit : [...open].sort((a, b) => a.left - b.left)).slice(0, hit.length ? 2 : 1).map(o => o.who);
  return { say: pick(['Beep! On it!', 'Wheels, do your thing!', 'Consider it mostly done!', 'Zooming!'], 'chip'), jobs };
}
export const DAYS = [
  ['Monday', 'Everyone let AI do the thinking. Now nobody remembers how anything works. Except you.'],
  ['Tuesday', 'Word got around that you know what a cable is. Expect visitors.'],
  ['Wednesday', 'The boss has renamed your job to "Ask The Goat".'],
  ['Thursday', 'Somebody asked the AI to fix the AI. Stay close to the server.'],
  ['Friday', 'Pogo shipped something. Pogo will not say what.'],
  ['Overtime', 'The weekend was cancelled by a bug. You know what to do.'],
];
