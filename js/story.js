// Everything written by hand: problems, small talk, gossip, facts about Gopal. The game is complete with only this file.

export const STATION = {
  coffee: { todo: 'Bring a coffee', carry: true }, manual: { todo: 'Bring the old manual', carry: true }, cable: { todo: 'Bring a cable', carry: true }, duck: { todo: 'Bring a rubber duck', carry: true },
  server: { todo: 'Reboot the server' }, printer: { todo: 'Whack the printer' },
};

// The body you woke up in. ChampakGPT knows these; coworkers do too.
export const GOPAL = ['drinks tea with three sugars, never coffee', 'built the first login page in 2009 and still brags about it', 'supports the Goa Goats cricket team', 'calls every bug "a little guest"', 'is afraid of the office printer', 'eats lunch alone by the ducks', 'hums old film songs when code works'];

/* d: 1 easy, 2 medium (you need a clue from the worker), 3 hard (ChampakGPT guesses wrong first, or there is a second bug).
   bad = index of the broken line, fix = what it becomes, tell = right advice, wrong = bad advice */
export const PROBLEMS = [
  { d: 1, file: 'greet.js', code: ['const name = "Laddoo";', '', 'function greet() {', '  console.log("Hello " + nmae);', '}', '', 'greet();'], bad: 3, err: 'ReferenceError: nmae is not defined', say: 'It says it does not know who "nmae" is. I do not know either. Is he new here?',
    ai: 'A spelling slip. Line 4 says "nmae" but the box is called "name". Fix the spelling.', fix: '  console.log("Hello " + name);', tell: 'Line 4 has a typo. Write "name", not "nmae".', wrong: ['Hire someone called Nmae.', 'Delete the whole file and nap.'], thanks: 'It said hello! To me! Personally!' },
  { d: 1, file: 'cart.js', code: ['const cookies = "5";', 'const extra = 3;', '', 'const total = cookies + extra;', 'console.log("Total: " + total);'], bad: 0, err: 'Total: 53    (expected 8)', say: 'Five cookies plus three cookies is fifty-three cookies. I am thrilled, but accounts is not.',
    ai: 'The "5" has quotes, so the computer thinks it is a word and glues 3 onto it. Remove the quotes on line 1.', fix: 'const cookies = 5;', tell: 'Take the quotes off the 5 so it counts as a number.', wrong: ['Eat 45 cookies to balance it.', 'Put quotes around the 3 as well.'], thanks: 'Eight. A sad number, but a true one.' },
  { d: 1, file: 'lights.py', code: ['is_dark = True', '', 'if is_dark', '    turn_on("lamp")', 'else:', '    turn_off("lamp")'], bad: 2, err: "SyntaxError: expected ':' (line 3)", say: 'The lamp program refuses to start. It says it was "expecting" something. A parcel?',
    ai: 'Line 3 is missing its colon. In Python, every "if" line ends with one.', fix: 'if is_dark:', tell: 'Put a colon at the end of line 3.', wrong: ['Buy a brighter lamp.', 'Remove the word "if".'], thanks: 'Two tiny dots! All that for two tiny dots!' },
  { d: 1, file: 'menu.html', code: ['<h1>Canteen menu</h1>', '<p>Today: <b>samosa</p>', '<p>Tomorrow: soup</p>', '<p>Friday: more soup</p>'], bad: 1, err: 'Warning: <b> was never closed', say: 'The whole menu is SHOUTING. Everything after samosa is bold. The soup looks angry.',
    ai: 'The bold tag was opened on line 2 but never closed. Add </b> after samosa.', fix: '<p>Today: <b>samosa</b></p>', tell: 'Close the bold tag right after "samosa".', wrong: ['Whisper at the screen.', 'Make the soup bold too, to be fair.'], thanks: 'The soup is calm again.' },
  { d: 1, file: 'snacks.js', code: ['const snacks = ["chai", "bun", "mango"];', '', '// show the last snack', 'const last = snacks[3];', 'console.log(last);'], bad: 3, err: 'undefined    (expected "mango")', say: 'I have three snacks and I asked for number three. It gave me "undefined". Is that a flavour?',
    ai: 'Computers count from 0. The third snack is number 2. Change the 3 to a 2.', fix: 'const last = snacks[2];', tell: 'Counting starts at zero, so ask for snack number 2.', wrong: ['Buy a fourth snack.', 'Undefined is a flavour. Try it.'], thanks: 'Mango! I was so close to eating undefined.' },
  { d: 1, file: 'webcam.js', code: ['const cam = findCamera();', '', 'cam.start();', 'showOnScreen(cam);'], bad: 0, err: 'Error: no camera found. Is it plugged in?', say: 'I have a big meeting and my face will not come out of the computer.', errand: 'cable',
    ai: 'The code is fine. Nothing is plugged in. It needs a cable from the cabinet.', fix: 'const cam = findCamera(); // plugged in!', tell: 'Your code is fine. The camera needs a cable. I will get one.', wrong: ['Draw your face on paper.', 'Rewrite it in another language.'], ask: 'A cable! Of course. Could you bring me one, Gopal?', thanks: 'There I am! Do I always look like that?' },
  { d: 1, file: 'essay.js', code: ['// morning work', 'const plan = "finish the repo', 'zzzzzzzzzzzzzzzzzzzzzzzzz', 'zzzzzz', 'const done = false;'], bad: 2, err: 'SyntaxError: unexpected zzzzzzzzzzzz', say: 'I wrote all this last night. I do not remember any of it. Is it good?', errand: 'coffee',
    ai: 'They fell asleep on the Z key. No bug, just a tired worker. Bring a coffee.', fix: '', tell: 'You fell asleep on the keyboard. Clear it. I will bring coffee.', wrong: ['Yes, it is brilliant. Ship it.', 'Add more Z for speed.'], ask: 'Coffee would be lovely. My eyes are doing separate things.', thanks: 'I can feel my ears again. Thank you.' },
  { d: 1, file: 'status.js', code: ['const site = connect("office-server");', '', 'if (!site.alive) {', '  show(":(");', '}'], bad: 0, err: 'Timeout: office-server is not answering', say: 'Our website is one sad face. I tried smiling back. Nothing.', errand: 'server',
    ai: 'The server is stuck. Turn it off and on again in the back room.', fix: 'const site = connect("office-server"); // ok', tell: 'The server froze. I will go and reboot it.', wrong: ['Send the server flowers.', 'Change the face to a happy one.'], ask: 'You will go in there? Alone? Brave.', thanks: 'It is a happy face again! It winked at me!' },
  { d: 2, file: 'report.py', code: ['import csv', '', 'file = open("report.csv")', 'rows = csv.reader(file)', 'print(len(list(rows)), "rows")'], bad: 2, err: 'FileNotFoundError: report.csv', say: 'It cannot find my report. It is right there! I can see it with my own eyes!',
    clueQ: 'Did you rename the file?', clue: 'Oh. Yes. I called it final_report.csv, so it would feel finished.', ai: 'There it is. The file is now "final_report.csv" but line 3 still asks for the old name.', fix: 'file = open("final_report.csv")', tell: 'Use the new name, "final_report.csv", on line 3.', wrong: ['Print it and hold it up to the screen.', 'Rename the computer.'], thanks: 'It found it! It was finished all along!' },
  { d: 2, file: 'alarm.js', code: ['function ring() {', '  play("bell.mp3");', '}', '', 'setTimeout(ring, 5);'], bad: 4, err: 'bell.mp3 played after 0.005 seconds', say: 'My tea alarm goes off before I even let go of the button. My tea is just hot water with fear in it.',
    clueQ: 'How long should it wait?', clue: 'Five minutes. A proper tea takes five minutes.', ai: 'That number is in thousandths of a second. Five minutes is 300000.', fix: 'setTimeout(ring, 300000);', tell: 'It counts in thousandths of a second. Five minutes is 300000.', wrong: ['Press the button slower.', 'Change the 5 to a 6.'], thanks: 'Listen to that silence. That is five whole minutes of silence.' },
  { d: 2, file: 'login.js', code: ['async function login(user) {', '  const url = "http://localhost:3000";', '  const res = await fetch(url + "/login");', '  return res.json();', '}'], bad: 1, err: 'Failed to fetch (on every computer except one)', say: 'Login works! For me. Nobody else in the entire world can log in, but I can, so it works?',
    clueQ: 'Which computer does it work on?', clue: 'Only this one. The one I built it on. It loves me best.', ai: '"localhost" means "this very computer". Everyone else needs the real address of the site.', fix: '  const url = "https://api.office.com";', tell: '"localhost" is only your own computer. Use the real site address.', wrong: ['Give everybody your computer.', 'Tell people to log in louder.'], thanks: 'Forty people logged in. I feel less special, but proud.' },
  { d: 2, file: 'birthday.py', code: ['from mail import send', '', 'letter = "Happy birthday, Dot!"', '', 'for person in everyone:', '    send(person, letter)'], bad: 4, err: '412 messages sent', say: 'I wished Dot a happy birthday. Now 412 strangers have thanked me.',
    clueQ: 'Who was it meant for?', clue: 'Only Dot. It was supposed to be private and sweet.', ai: 'The loop goes through "everyone". Make it go through only Dot.', fix: 'for person in [dot]:', tell: 'Line 5 loops over everyone. Give it only Dot.', wrong: ['Plan 412 birthday parties.', 'Change the letter to "Happy birthday, all!"'], thanks: 'One letter. One Dot. Lovely.' },
  { d: 2, file: 'database.py', code: ['import os, db', '', 'secret = os.environ.get("DB_PASSWORD")', 'conn = db.connect("office", secret)', 'print("Connected!")'], bad: 2, err: 'AccessDenied: password is empty', say: 'The database will not let me in. We used to be so close.', errand: 'manual',
    clueQ: 'What did you change last?', clue: 'I tidied up. I threw away a file called ".env" because it looked lonely.', ai: 'That .env file held the password. Gopal wrote the old one in the paper manual. Fetch it.', fix: 'secret = os.environ.get("DB_PASSWORD")  # back!', tell: 'You binned the file with the password. It is in the old manual. I will fetch it.', wrong: ['The password is "password". Trust me.', 'Knock politely, then try again.'], ask: 'You wrote it on PAPER? You really are the old Gopal.', thanks: 'We are close again. The database and I.' },
  { d: 2, file: 'invoice.js', code: ['const pages = 1;', '', 'printer.load("invoice.pdf");', 'printer.print(pages);'], bad: 3, err: 'Printer: JAM. JAM. JAM. JAM.', say: 'I asked for one page. It is making the noise.', errand: 'printer',
    clueQ: 'What does the noise sound like?', clue: 'Like a drawer full of spoons being sad.', ai: 'Classic paper jam. The code is innocent. Give the printer a good whack.', fix: 'printer.print(pages); // unjammed', tell: 'The paper is jammed. I will go and give it a whack.', wrong: ['Print 400 more to push it through.', 'Offer it a spoon.'], ask: 'But Gopal, you are terrified of that printer!', thanks: 'You faced the printer. For me. I will tell my children.' },
  { d: 3, file: 'cookies.js', code: ['let cookies = 10;', 'const eat = "yum";', '', 'while (cookies > 0) {', '  // remember to count!', '  eat();', '}', 'console.log("All gone");'], bad: 4, err: 'Page unresponsive. Running for 3 hours...', say: 'It has been eating the same cookie since nine this morning. My fan is screaming.',
    bluff: 'You need a faster computer. More memory will finish the cookies.', bluffTell: 'You need a much faster computer.', ai: 'You are right, I guessed. The number of cookies never goes down, so it never stops. Line 5 should take one away.', fix: '  cookies = cookies - 1;', tell: 'It never counts down. Take away one cookie each time.', wrong: ['Bake more cookies.', 'Blow on the fan.'],
    then: { bad: 1, err: 'TypeError: eat is not a function', say: 'It stopped spinning! Now it says "eat is not a function". Eating is my main function!', ai: '"eat" is just the word "yum". It needs to be an action. Fix line 2.', fix: 'const eat = () => chew();', tell: 'On line 2, "eat" is only a word. Make it an action.', wrong: ['Rename it to "drink".', 'Skip lunch.'] }, thanks: 'All gone! In a tenth of a second! I need to slow down.' },
  { d: 3, file: 'weather.js', code: ['function showWeather() {', '  const sky = getWeather();', '  console.log("Today: " + sky);', '}', '', 'showWeather();'], bad: 1, err: 'Today: [object Promise]', say: 'The forecast says "object Promise". What is it promising? Rain?',
    bluff: 'The weather service is broken. Wait until tomorrow.', bluffTell: 'The weather is broken. Try tomorrow.', ai: 'Sorry, I made that up. The weather takes a moment to arrive and the code does not wait. Add "await" on line 2.', fix: '  const sky = await getWeather();', tell: 'It is not waiting for the answer. Add "await" on line 2.', wrong: ['Look out of the window instead.', 'Promise it something back.'],
    then: { bad: 0, err: 'SyntaxError: await is only valid in async functions', say: 'New words! It says "await" is only valid in "async" something. Did I join a club?', ai: 'Only an "async" function is allowed to wait. Add the word at the start of line 1.', fix: 'async function showWeather() {', tell: 'Put "async" at the very start of line 1.', wrong: ['Remove the function.', 'Pay the club fee.'] }, thanks: 'Today: sunny! It kept its promise!' },
  { d: 3, file: 'cleanup.sql', code: ['-- tidy up the customer list', 'DELETE FROM customers;', '', 'SELECT COUNT(*) FROM customers;', '-- nothing below this line'], bad: 1, err: 'Deleted 18,204 rows. customers: 0', say: 'I removed one customer and now it is very quiet. Is it meant to be this quiet?',
    clueQ: 'Which customer did you want to remove?', clue: 'Only Kevin. He asked to leave. The others seemed happy.', bluff: 'Press Undo. Databases always have Undo.', bluffTell: 'Just press Undo.', ai: 'Forget Undo, that was wrong. Line 2 deletes everybody. It has to say WHERE the name is Kevin.', fix: "DELETE FROM customers WHERE name = 'Kevin';", tell: 'Line 2 deletes everyone. Say WHERE name is Kevin.', wrong: ['Tell the boss we are exclusive now.', 'Rename everybody to Kevin.'],
    then: { bad: 4, err: 'customers: still 0 rows', say: 'That is safer. But the other 18,203 are still gone. Should I write them a card?', ai: 'There is a backup from Monday. Restore it on the last line.', fix: "RESTORE customers FROM 'monday_backup';", tell: 'Bring them back from the Monday backup.', wrong: ['Type them all in again.', 'Blame Kevin.'] }, errand: 'server', ask: 'They are coming back! It says the server needs a restart to finish.', thanks: '18,203 happy customers. And Kevin is free.' },
  { d: 3, file: 'party.js', code: ['const guests = ["Dot", "Pogo", "Miso"];', 'const backup = guests;', '', 'guests.pop();', 'console.log(backup);'], bad: 1, err: '["Dot", "Pogo"]    (Miso is missing from the backup)', say: 'I made a backup of my guest list. When I cross out Miso, the backup crosses him out too. Is it haunted?', errand: 'duck',
    bluff: 'Yes, it might be haunted. Report the file to HR.', bluffTell: 'It is haunted. Report it.', ai: 'Not haunted, my mistake. "backup" is only a second name for the same list. Make a real copy with [...guests].', fix: 'const backup = [...guests];', tell: 'Both names point to one list. Make a real copy with [...guests].', wrong: ['Stop inviting Miso.', 'Burn some incense near it.'], ask: 'I think I get it. I want to explain it to somebody small. Could you bring me a duck?', thanks: 'The duck understood. So now I do too.' },
];

// HR spot checks: no code, just "are you really Gopal?"
export const CHECKS = [
  ['How does Gopal take his tea?', 'Three sugars', ['No sugar', 'He drinks coffee'], 'Gopal drinks tea. Three sugars. Every day since 2009.'],
  ['What was Gopal\'s first project here?', 'The login page', ['The coffee machine', 'I do not recall, fellow human'], 'He built the first login page, in 2009. He brags about it.'],
  ['Which cricket team does Gopal support?', 'The Goa Goats', ['What is cricket?', 'The Mumbai Mice'], 'The Goa Goats. He owns the scarf.'],
  ['What does Gopal call a bug?', 'A little guest', ['A bug', 'Lunch'], 'He calls every bug "a little guest". Nobody knows why.'],
  ['What is Gopal afraid of?', 'The printer', ['Nothing, I am immortal', 'Spoons'], 'The printer. There was an incident.'],
].map(([q, tell, wrong, ai]) => ({ d: 1, check: true, file: 'possession_check.form', code: ['POSSESSION CHECK        Form 13-B', '-----------------------------------', 'Dear colleague, ask Gopal this:', '', '  ' + q, '', 'Answer: ______________', 'If wrong, ring the big bell.'], bad: 6, err: 'Awaiting answer. The big bell is ready.', say: `HR makes us do these. Sorry, Gopal. ${q}`, ai, fix: 'Answer: ' + tell, tell, wrong, thanks: 'Phew. I really did not want to ring that bell.' }));

const last = {};
export const pick = (arr, k = '') => { let i; do i = (Math.random() * arr.length) | 0; while (arr.length > 1 && i === last[k]); last[k] = i; return arr[i]; };
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Every day can throw anything. Later days only lean harder.
export function rollDifficulty(day) {
  const hard = Math.min(0.35, 0.1 + 0.04 * (day - 1)), mid = Math.min(0.45, 0.28 + 0.04 * (day - 1)), r = Math.random();
  return r < hard ? 3 : r < hard + mid ? 2 : 1;
}
const used = [];
export function writtenProblem(d) {
  const all = PROBLEMS.filter(p => p.d === d), fresh = all.filter(p => !used.includes(p)), p = pick(fresh.length ? fresh : all, 'p' + d);
  used.push(p); if (used.length > 11) used.shift(); return p;
}

export const HELLO = {
  Biscuit: ['Mrmf. Gopal. I closed my eyes for one meeting and it is Thursday.', 'I dreamed the code worked. Then I woke up here.', 'You used to nap with me at two. You have changed.'],
  Miso: ['It was like that when I got here. Write that down.', 'You look different, Gopal. New horns?', 'Purrlease tell me this is not about my code.'],
  Pogo: ['Ribbit! I shipped it! No idea what it was!', 'Gopal! Is it Friday? It feels like a shipping day!', 'I can jump over the server. Want to see? You always say no.'],
  Dot: ['Oh no oh no, you are not here because of ME, are you?', 'I backed up my backups. Is that enough backups?', 'You are so calm today, Gopal. It is making me nervous.'],
  Truffle: ['Snrk! Is a cookie a computer thing or a snack thing?', 'I saved you half a samosa. Then I ate it.', 'Lunch by the ducks again, Gopal?'],
  Waddles: ['Memo: good day, Gopal. Regards, Waddles.', 'Per my last email, I have forgotten my last email.', 'I have filed your birthday under G. For goat. Regards.'],
  Laddoo: ['Gopal! Yes yes yes! You came to my desk!', 'I agree with whatever you are about to say!', 'Did you watch the Goa Goats last night? Yes yes?'],
  Jalebi: ['Between us, somebody here is not who they say they are.', 'Kevin from accounts was humming the wrong song. That is how they knew.', 'You did not hear it from me, but the printer listens.'],
  Chutney: ['You have blinked eleven times, to be exact.', 'Kevin still owes us forty rupees. We cooked him anyway.', 'You are nine steps late today, Gopal.'],
  Gaju: ['I remember your first day, Gopal. You brought a login page.', 'I remember Kevin. He asked what year it was.', 'An elephant never forgets a face. Or what is behind it.'],
};
// [what you say, how they answer, how suspicious it sounds]
export const SMALLTALK = [
  ['Just checking on my favourite team.', 'You always say that. It always works.', -2], ['Tea, three sugars, then code.', 'Ha! That is our Gopal.', -4], ['Any little guests in your code?', 'Little guests! Only you call bugs that.', -4], ['The Goa Goats will win this year.', 'You say that every year. Never change.', -4],
  ['How is life outside of work?', 'Quiet. Thank you for asking. You do not usually ask.', 0], ['What do you think of the new AI?', 'It is polite. It is also wrong a lot. Like family.', 0], ['Did you know Kevin well?', 'As well as you can know somebody who was somebody else.', 2],
  ['What year is it again?', 'That is... exactly what Kevin asked.', 14], ['These hooves are so strange!', 'You have had them for fifty years, Gopal.', 14], ['Greetings, fellow animal.', 'Why did you say it like that?', 11], ['Which one are you?', 'We shared a desk for six years.', 12],
];
export const recall = (who, m) => {
  const o = [];
  if (m.said.length) o.push(`You told me "${m.said[m.said.length - 1]}". I have been thinking about that.`);
  if (m.fixed.length) o.push(`My ${m.fixed[m.fixed.length - 1]} still works, by the way. You are a good goat.`);
  if (m.gossip.length) o.push(m.gossip[m.gossip.length - 1]);
  return o.length && Math.random() < 0.7 ? pick(o, 'r' + who) : null;
};

// Coworkers talking among themselves. A and B can be anyone.
export const GOSSIP = [
  ['soup', 'Did you try the soup?', 'I tried it. It tried me back.', 'So, no soup.'], ['the old days', 'Did people really type code by hand?', 'With their own paws. All day.', 'No wonder they looked so tired.'],
  ['the new Kevin', 'The new intern is called Kevin.', 'We cannot cook two Kevins.', 'There is a form for it.'], ['the wet floor', 'Is the floor still wet?', 'Since 2011.', 'What does Bhola know that we do not?'], ['the cupboard', 'Gopal still works in a cupboard?', 'Two weeks, they told him.', 'That was eleven years ago.'], ['Badshah', 'Did Badshah really build the login page?', 'He built the slide about it.', 'It was a nice slide.'], ['colds', 'Waddles sneezed on the server.', 'Is that why it has a virus?', 'Regards.'],
  ['Kevin', 'I still think about Kevin.', 'He was not Kevin, though.', 'He made a very good stew.'], ['signs of possession', 'How do you spot a possessed one?', 'They forget how to do their job.', 'But we ALL forgot how to do our jobs.'],
  ['Gopal', 'Does Gopal seem different to you?', 'He walks like the floor is new.', 'Maybe it is his knee.'], ['the printer', 'The printer looked at me again.', 'Do not look back. That is how it starts.'],
  ['meetings', 'What was that meeting about?', 'I thought you were running it.', 'Then who was running it?'], ['the weekend', 'Any plans for the weekend?', 'I plan to lie on the floor.', 'Can I join?', 'Bring your own floor.'],
  ['the big bell', 'Have they polished the big bell?', 'Every Monday, since Kevin.', 'It is very shiny. I hate it.'], ['passwords', 'My password expired.', 'I am sorry for your loss.'], ['bugs', 'Is it a bug if nobody sees it?', 'Then it is a secret.', 'I have so many secrets.'],
  ['the AI', 'I asked the AI if it was tired.', 'What did it say?', 'It said "great question".'], ['lunch', 'Is it lunch yet?', 'It is ten in the morning.', 'That is not a no.'], ['the ducks', 'Who feeds the rubber ducks?', 'Gopal does. He eats with them.', 'He is a good goat.'],
];
export const DAYS = [
  ['Day 1', 'Your first day as Gopal. Fix what he would fix. Talk how he would talk.'], ['Day 2', 'You woke up with hooves again. Gaju waved at you for slightly too long.'], ['Day 3', 'Somebody oiled the big pot overnight.'],
  ['Day 4', 'You caught yourself humming one of Gopal\'s songs. You do not know any of his songs.'], ['Day 5', 'Chutney is keeping a list. You are on it. So is everybody, to be exact.'], ['Another day', 'Still a goat. Still not cooked.'],
];
