// Gopal's past, who he likes, who he cannot stand, and the habits that make everybody somebody.
export const TITLE = 'That Time I Got Reincarnated Into Another World So I LARPed as a Senior Developer and Helped All My Mates';
export const LORE = `Gopal joined in 2004 and slept in the server room to build the first login page in 2009. Badshah put his own name on it, became CTO, and took Gopal's corner office. Gopal's desk was moved into the janitor's store room, "for two weeks", eleven years ago. He stayed because of Bhola the janitor, his best friend, who shares lunch with him by the rubber ducks. The printer once ate Gopal's resignation letter, so he never resigned, and he has feared it since.
He loves: Bhola (best friend), Gaju (started the same week), Biscuit (nap partner), Truffle (samosa supplier), Dot (like a niece), Momo and Kevin Jr the interns (he remembers being one).
He cannot stand: Badshah (thief of login pages), Jalebi (started the rumour that he codes with his hooves), Miso (blamed him for the 2014 outage), Pogo (shipped on the Friday of Gopal's anniversary dinner).
He is polite but distant with: Chutney (he owes her forty rupees), Waddles (too many memos), Laddoo (agrees too much).`;

// feel: -3 enemy to 3 best friend. right = what Gopal would say, wrong = what a stranger would say.
export const BOND = {
  Bhola:   { feel: 3, why: 'Best friend. They share a store room and a lunch.', right: ['Lunch by the ducks at one, Bhola?', 'Always, old goat. I kept you the good stool.'], wrong: ['Sorry, who are you?', 'Eleven years in one cupboard, Gopal. Eleven.'] },
  Gaju:    { feel: 2, why: 'Started the same week in 2004.', right: ['Remember our first week, Gaju?', 'I remember. You cried in the washroom. So did I.'], wrong: ['Have we met before today?', 'I was at your wedding, Gopal. I was the stage.'] },
  Biscuit: { feel: 2, why: 'Nap partner. Two o\'clock, under the desk.', right: ['Nap at two, usual place?', 'Mrmf. Best meeting of the day.'], wrong: ['You should sleep less.', 'You taught me the under-desk nap. Who ARE you?'] },
  Truffle: { feel: 2, why: 'Supplies samosas. Asks no questions.', right: ['Save me a samosa?', 'Snrk! Already did. Half of one. It was a hard morning.'], wrong: ['I do not eat samosas.', 'You ate nine at Diwali. NINE.'] },
  Dot:     { feel: 1, why: 'Like a niece. He checks on her twice a day.', right: ['Breathe, Dot. Nothing is on fire.', 'Oh no oh. Oh. Okay. Thank you, Gopal.'], wrong: ['You worry far too much.', 'You always say worrying is just testing with feelings!'] },
  'Kevin Jr':  { feel: 1, why: 'He was a scared intern once too.', right: ['You are doing fine, new Kevin.', 'I am? Is that bad?'], wrong: ['Wait, Kevin? You are ALIVE?', 'Why does everybody SAY that?'] },
  Momo:    { feel: 1, why: 'Interned under him. Eleven years ago.', right: ['Still an intern, Momo?', 'Year eleven. They gave me a second lanyard.'], wrong: ['When do you become permanent?', 'You sign my extension every year, Gopal.'] },
  Laddoo:  { feel: 0, why: 'Agrees with everything. It is tiring.', right: ['Laddoo, disagree with me once.', 'Yes yes yes! I mean no! I mean, whatever you like!'], wrong: ['You are my best friend here.', 'Yes yes... I thought that was Bhola?'] },
  Chutney: { feel: 0, why: 'He owes her forty rupees. She has it in writing.', right: ['I have not forgotten the forty rupees.', 'Forty-one now. Interest, to be exact.'], wrong: ['I do not owe anybody money.', 'Page nine. Your signature. Your hoof print.'] },
  Waddles: { feel: 0, why: 'Sends memos about memos.', right: ['Too many memos, Waddles.', 'Noted. I shall send a memo about it. ACHOO. Regards.'], wrong: ['I love your memos!', 'You set fire to one in 2016. Regards.'] },
  Miso:    { feel: -1, why: 'Blamed him for the 2014 outage.', right: ['It was you in 2014, Miso.', 'Purrlease. It was the stairs. It was always the stairs.'], wrong: ['I trust you completely, Miso.', 'You have never once said that. What is going on?'] },
  Pogo:    { feel: -1, why: 'Shipped on his anniversary. A Friday.', right: ['No shipping on Fridays, Pogo.', 'Ribbit! You still have not forgiven me!'], wrong: ['Ship it! Today is Friday!', 'You threw a chair the last time I did that.'] },
  Jalebi:  { feel: -2, why: 'Told everyone he codes with his hooves.', right: ['I have nothing to tell you, Jalebi.', 'Between us, that is exactly what a goat with secrets says.'], wrong: ['Want to hear a secret?', 'You have not told me one since the hoof story...'] },
  Badshah: { feel: -3, why: 'Stole his login page, his credit and his office.', right: ['Nice office. I remember building it.', 'Ahem. Synergy. Back to your cupboard, Gopal.'], wrong: ['You are such a great boss!', 'You have hated me for eleven years. Loudly.'] },
};
export const HELLO2 = {
  Badshah: ['Ah, Gopal. How is the cupboard?', 'I invented the login page, you know.', 'Synergy, Gopal. Look it up. I never did.'],
  'Kevin Jr': ['Hi! I am Kevin! Why did everybody drop their cups?', 'They gave me a chair. It is a drawing of a chair.', 'Is that bad? Everything? Is it bad?'],
  Momo: ['I just work here. Unpaid.', 'They promised me a desk in 2015. This is it.', 'I trained your boss. He does not remember.'],
  Bhola: ['Mind the floor. It is still wet.', 'You walk different today, old goat. I will not say anything.', 'I have mopped under every secret in this building.'],
};
// little things they do when nobody asked
export const QUIRK = {
  Biscuit: ['Zzz...', 'Mrmf. Five more sprints.'], Miso: ['It was like this when I got here.', 'My arm says Pogo did it.'], Pogo: ['Shipped it!', 'Unshipped it!'], Dot: ['What if the backup needs a backup?', 'Okay. Okay. Okay okay.'],
  Laddoo: ['Yes yes yes! Sorry, wrong call.', 'You are right to be angry, sir!'], Truffle: ['Is that toffee? That is MY toffee.', 'Snrk. Eleven minutes to lunch.'], Jalebi: ['Between us, it was a duel.', 'I saw something. With my good eye.'], Waddles: ['ACHOO! Regards.', 'Sniff. Memo to nose: stop.'],
  Chutney: ['HONK HONK. Mind your toes.', 'Two paperclips missing, to be exact.'], Gaju: ['What? I had it turned off.', 'I remember that chair.'], Badshah: ['Synergy!', 'Who moved my mirror?'], 'Kevin Jr': ['Hi, I am Kev- why are you screaming?', 'Is that bad?'], Momo: ['Year eleven.', 'I just work here.'], Bhola: ['Still wet.', 'Since 2011.'],
};
export const TRIPS = { toilet: ['Do not follow me.', 'This is a private meeting.'], sink: ['Twenty seconds. I am counting.', 'The mirror blinked first.'], coffee: ['Beans. Now.', 'Third cup. First hour.'], cooler: ['Glug.', 'Free water. Best perk we have.'], vending: ['It ate my coin again.', 'B4. Always B4.'], lunch: ['Is it lunch? It is lunch now.', 'Soup again.'], sofa: ['Just resting my eyes.'], darts: ['Bullseye! Almost! Nowhere near!'] };
export const PAGES = [
  ['Page 1, 2004', 'First day. They gave me a mug and no chair. An elephant named Gaju gave me hers and stood until six. I will remember that.'],
  ['Page 2, 2009', 'The login page works! I slept in the server room for nine nights. Badshah asked if he could "present it for me". How kind of him.'],
  ['Page 3, 2009', 'He put his name on it. They clapped for him. I clapped too. I do not know why I clapped.'],
  ['Page 4, 2014', 'New office: a cupboard. "Two weeks," they said. The janitor moved his mop so I could fit a chair. His name is Bhola. He has soup.'],
  ['Page 5, 2016', 'I wrote my resignation. The printer ate it. I looked at it. It looked at me. I went back to my desk.'],
  ['Page 6, last night', 'I am so tired. If somebody else could just be me for a while, I think I would let them. Please be kind to my mates.'],
];
// the meeting, seen from Gopal's chair
export const MEETING = [
  { q: 'Gopal! Remind everyone who built the login page.', a: ['I did. In nine nights.', 'Nobody could say, really.', 'You did, my wonderful boss!'], ok: 'Laughter. Badshah coughs into his tie.', no: 'Gaju tilts her head. The real Gopal never lets that go.' },
  { q: 'We ship on Friday. Any objections, Gopal?', a: ['Never on a Friday.', 'Friday is perfect!', 'What is a Friday?'], ok: 'Pogo sinks under the table. Order is restored.', no: 'Even Pogo looks worried about you.' },
  { q: 'Who wants the cupboard back as a cupboard?', a: ['Bhola and I are staying.', 'Take it. I hate that room.', 'Which cupboard?'], ok: 'Somewhere in the corridor, a mop salutes.', no: 'You hear a mop hit the floor outside.' },
  { q: 'I ordered coffee for you, Gopal.', a: ['Tea. Three sugars.', 'Lovely, I adore coffee.', 'I only drink oil.'], ok: 'Truffle slides three sugars across the table.', no: 'Eleven years of tea, and now coffee? People write things down.' },
  { q: 'The printer needs a hero. Gopal?', a: ['Not the printer. Anybody else.', 'Sure, printers are easy.', 'We are old friends, it and I.'], ok: 'Everybody nods. They remember the incident.', no: 'Chutney adds a tick to her list.' },
  { q: 'Say a few words about our new intern, Kevin.', a: ['Leave the kid alone. He is fine.', 'KEVIN IS BACK?!', 'I smell onions.'], ok: 'Kevin tries not to cry. He fails nicely.', no: 'Kevin faints. Momo does not look up.' },
];

/* ---------- skills: three branches that grow out of one goat ---------- */
export const SKILLS = {
  charm:  { br: 0, tier: 1, cost: 1, ic: 'charm', name: 'Goat charm', txt: 'Suspicion rises 30% slower.' },
  listen: { br: 0, tier: 2, cost: 2, need: 'charm', ic: 'ear', name: 'Good listener', txt: 'Being Gopal in a chat calms people twice as much.' },
  mates:  { br: 0, tier: 3, cost: 3, need: 'listen', ic: 'heart', name: 'All my mates', txt: 'Once a day, a big mistake is forgiven.' },
  samosa: { br: 0, tier: 2, cost: 1, need: 'charm', ic: 'samosa', name: 'Pocket samosa', item: true, txt: 'Item, 2 a day. Give it to whoever is near. Suspicion -18.' },
  sniff:  { br: 1, tier: 1, cost: 1, ic: 'nose', name: 'Smell a guess', txt: 'ChampakGPT admits it when it is only guessing.' },
  second: { br: 1, tier: 2, cost: 2, need: 'sniff', ic: 'two', name: 'Second opinion', txt: 'One wrong answer is crossed out for you.' },
  zen:    { br: 1, tier: 3, cost: 3, need: 'second', ic: 'duck', name: 'Rubber duck zen', txt: 'Fixes are worth 50% more score.' },
  incense:{ br: 1, tier: 2, cost: 1, need: 'sniff', ic: 'smoke', name: 'Calm incense', item: true, txt: 'Item, 1 a day. Everyone nearby relaxes. Suspicion -25.' },
  hooves: { br: 2, tier: 1, cost: 1, ic: 'hoof', name: 'Quick hooves', txt: 'Walk 25% faster.' },
  grip:   { br: 2, tier: 2, cost: 1, need: 'hooves', ic: 'drop', name: 'Bhola\'s shoes', txt: 'Never slip on the wet floor. Chai spills less.' },
  whack:  { br: 2, tier: 3, cost: 2, need: 'grip', ic: 'printer', name: 'Printer slayer', txt: 'Machines behave after one whack.' },
  cake:   { br: 2, tier: 2, cost: 2, need: 'hooves', ic: 'cake', name: '"Free cake" email', item: true, txt: 'Item, 1 a day. Everyone runs to the canteen. Nobody watches you.' },
};
export const BRANCH = [['Mates', '#e58a5c'], ['Brains', '#5a9fc0'], ['Hooves', '#6fae6a']];
export const shuffle2 = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
