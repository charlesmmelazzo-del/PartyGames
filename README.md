# Party Games

An all-night team party game you play on your phones, with an optional shared TV screen.

- The first person opens the site, enters their name and taps **Host a new game**. They get a **code word** (like `MANGO`) and a QR code.
- **The host plays too**, on a team like everyone else, unless they untick "I'm playing too". Their phone shows the game, with a slim **⚙️ Host menu** button at the top. The menu holds all the host controls: code and QR, points, game picker, current-game controls, team shop prices, teams and wrap-up. **← Back to the game** returns in one tap. The menu button shows a red dot when something needs the host, such as confirming a dare.
- Everyone else opens the site, enters the code and their name, and is **placed on a team automatically**. Teams stay even, and people can join at any point in the night.
- Each phone is **locked to its team** for the rest of the game. Reloading the page or losing signal puts the player back on the same team. The lock is cleared only when the host taps **End game for everyone** or removes that player.
- **Scores add up all night.** The host can add or remove points by hand at any time.
- **Game plan.** When setting up, the host picks either:
  - **Rotate games** (the default): tick which games are in the rotation and how often it switches (every 30, 45, 60 or 90 minutes). The first game starts straight away. Every screen shows what's next and when, and a "Next up in 1 min" heads-up appears before each switch. The clock restarts whenever the game changes, however it changed.
  - **One game**: that game runs all night, and the team shop doesn't offer game switches.

  The **Game plan** card in the Host menu changes any of this mid-party: add or drop games, change the interval, pause the rotation, skip to the next game now, or settle on the current game for the rest of the night.
- **Cash out** keeps the game from turning into a blowout. When a team leads by 10 or more (the host can change the number), anyone on that team can cash out by **typing a dare** for the other team. The dared team **votes on their phones** to accept or reject it. Accepting needs a majority of the team members who are online, and a tie counts as a rejection. A rejected dare is thrown out and the leaders can write another. If time runs out (60s), the votes cast decide. If nobody votes, the host decides, and the host can accept or reject on the team's behalf at any time. Once an accepted dare is done and the host confirms it, the leading team's lead is saved as **banked points** and the scores go back to a tie. The scoreboard shows each team's cash-out count and banked total.
- **Team shop.** Every phone shows what a team can spend its lead on, what each item costs, and why an item is locked. As well as cash out, a team leading by at least the price (default **15 points**) can **buy a game switch**. The points come off its score, and the team picks the next game (from tonight's rotation) or a random one. Buying is locked for the first 10 minutes of each game, so in practice a team that's well ahead can afford it about once an hour. The host can change the price and the lock time.
- **Host switching.** Next to the current game, the host has **🎲 Random game** and **Switch…** buttons for when the crowd is bored. Host switches are free. Purchases and game switches flash as an announcement on every phone and the TV.
- **TV mode** (`Show a game on a TV`) shows the scoreboard, the join code and the current game, so people away from the TV can keep playing on their phones.

Games are kept in memory only. When the host ends a game, or the server restarts, it's gone.

## Games

### Cards Against Humanity (teams or every player for themselves)

Comes with **205 decks** (every official deck plus published third-party decks from the community master spreadsheet): **6,271 prompt cards and 22,223 answer cards**.

1. A **picker** is chosen each round. The role alternates between teams, and within a team it goes to whoever has gone longest without picking.
2. Everyone sees the prompt on their phone, and the picker reads it out loud. Every other player plays 1–3 cards (as many as the prompt asks for) from a hand of 10. When the timer runs out (default 60s), a random card is played for anyone who hasn't played.
3. The picker steps through the answers **one at a time, on every screen at once**, reading each out loud and tapping Next. The answers are anonymous.
4. The picker chooses a winner while everyone who played votes for their favourite (voting for your own card is allowed). The picker's choice stays hidden until the end.
5. The winning card's team gets **1 point**, plus a **1-point bonus** if the picker's choice was also the crowd's top vote. Then the next round starts automatically after 25 seconds, or sooner when the picker taps Next round.

The host can change the timer (Off/45/60/90s), skip a prompt, stop waiting and reveal, or pick for a picker who has wandered off. They can also choose which cards are in play:

- **Rating: 21+** (default; 194 adult decks, 5,631 prompts, 19,950 answers) or **Family friendly** (11 decks, 640 prompts, 2,273 answers). The family decks are those sold as family games, confirmed by reading their cards: CAH Family Edition, Kids Against Maturity, Not Parent Approved (and 2 expansions), Kids Create Absurdity, Cards Against Profanity, and The Catholic Card Game (4 decks). As a safety net, family mode also drops any card mentioning sex, nudity, drinking, drugs, swearing and similar. Decks with innocent names but adult cards (KinderPerfect, Babies vs. Parents, Knitters Against Swatches) stay 21+. Family mode is PG, about the level of CAH's own Family Edition: expect gross-out jokes, not innocence.
- **Decks: All published** or **Official CAH only.** Family + Official is just CAH Family Edition.

Changing either setting mid-game swaps out cards in players' hands that no longer qualify.

**Scoring: Teams or Every player for themselves.** Choose it at setup (pick **One game → Cards Against Humanity**) or any time in the card game settings. Playing every player for themselves:

- The picker rotates through everyone: whoever has gone longest without picking, whatever their team.
- The win point and crowd bonus go to the player who played the winning card.
- The TV shows a player leaderboard instead of the team scores. Each phone shows that player's points and place, and the team shop and teammates list are hidden.
- Team scores are left exactly as they were. Player points are remembered for the night, so switching away and back picks up where it left off.

The card game settings (timer, rating, decks, scoring) also carry over when the game switches away and comes back. Fan-made and custom cards from the spreadsheet are deliberately not included.

The cards come from the published decks only: official CAH, commercial third-party games, and Kickstarter and print-on-demand decks. The spreadsheet's other sheets (changelogs, index, editor notes, fan-made and custom card lists, blank templates) aren't imported. The import also drops picture-only cards like `[banana condom]`, "hand this card to another player" action cards and empty prompts, and a test checks that no spreadsheet leftovers (`#REF!`, headers, version notes) ever get in.

Card data is from [JSON Against Humanity](https://github.com/crhallberg/json-against-humanity), which is generated from the same spreadsheet. To refresh it, run `node scripts/import-cards.js` (instructions are at the top of the file). Cards Against Humanity is licensed CC BY-NC-SA 2.0.

### Taboo

1. A **clue-giver** is chosen each turn. The role alternates between teams, and within a team it goes to whoever has gone longest without giving clues. A team needs 2 people online, the giver and at least one guesser. The giver taps **Start the clock** when their team is ready.
2. The giver sees a word plus **5 forbidden words**, and gets their teammates to say the word before time runs out (default 60s).
   - **✓ Got it:** +1 point for the team.
   - **Pass:** skips to the next card and costs no points, but the team **owes one**. Their next correct card pays it off instead of scoring. Unpaid passes disappear at the end of the turn, so you can never lose points.
3. **The other team sees the same card** on their phones, with a **BUZZ** button. A buzz means the giver said something forbidden: the card is skipped with no points, and "🚨 BUZZ! Ben caught a forbidden word" flashes on every screen.
4. The **guessing teammates never see the word**, and neither does the TV. They only see the timer, the turn score and the last finished card.
5. When time is up, every screen shows a recap of each card and how it went, then the other team's turn is set up.

The host can set the turn length (45/60/90/120s), choose **21+ / Family friendly** (family mode leaves out the bar and grown-up cards) and **All cards / Your deck only**, start a turn for the giver, choose a different giver, or end a turn early. A host who isn't playing sees the card as referee. Cards already seen are remembered for the whole night, so switching games and coming back won't repeat them.

**Cards:** 567 in total.
- **Your deck** (300 cards in 12 categories, 4 forbidden words each) lives in `server/data/taboo-cards-yours.csv`, exactly as exported from your spreadsheet. To update it, edit it in any spreadsheet app and save it as CSV with the same columns (`Card, Guess word, Forbidden 1…4, Category`). You can add more "Forbidden" columns, or a `Rating` column where `21+` keeps a card out of family mode. Your cards take priority: if a word is in your deck, the built-in version is dropped.
- **The built-in deck** (267 more cards, 5 forbidden words each, including Drinks & the Bar) lives in `server/data/taboo-cards.txt`, one card per line: `Word | five, forbidden, words, go, here`. Add `| 21+` to keep a card out of family mode.

The host can play with **All** cards or **Your deck only**. The tests check every card has 4–5 forbidden words and no duplicate words.

### Trivia Board

A Jeopardy-style board: **Bible, History, Pop Music, Reality TV and Sports**, each with 5 squares worth **1 to 5 points** (harder questions are worth more). All questions are 4-option multiple choice.

1. Each turn a player is chosen, alternating between teams. They pick a square from the board on their phone.
2. **Everyone else answers too**, on their own phones. The player on the board sees a **live, anonymous count** of how many people picked each answer, but not who. Their teammates can help; the other team can try to lead them astray. Crowd members can change their pick until the player locks in. The crowd never sees the split, and neither does the TV.
3. The player taps an answer, then **Lock in**. A right answer scores the square's points for their team. A wrong answer, or running out of time (default 30s), scores nothing.
4. The reveal shows the right answer, the crowd's split, and **which team's crowd picked what**, so everyone finds out who was trying to fool whom. Then the other team's turn starts.

When the board is used up, a fresh one is dealt with new questions. Questions asked during the night aren't repeated. The host can set the answer time (20/30/45/60s), pick a square for an absent player, let someone else pick, reveal early, or deal a fresh board.

**Questions:** 1,067 in total, 200+ per category with 40+ at every difficulty, so a group can play several full boards across different nights without repeats. Each category has its own file in `server/data/trivia/` (files load in name order, which sets the board's column order), one question per line: `difficulty | question | *right answer | wrong | wrong | wrong`. To add a category, add a new file with a `## Category` line. The tests require 200+ questions per category, 40+ per difficulty, exactly 4 different answers and no duplicate questions. Pop Music and Reality TV were written for this project and cover up to 2025. Some Bible, History and Sports questions are adapted from [OpenTriviaQA](https://github.com/uberspot/OpenTriviaQA) (CC BY-SA 4.0).

### Catchphrase

Based on Hasbro's Catch Phrase rules.

1. A **random player** starts each round. They tap **Start the round** and get a word only they can see.
2. They get **their own team** to say it: no saying the word or part of it, no "rhymes with", no first letters, no acting it out. **Skip** gives a new word, but the clock keeps running.
3. When their team gets it, they tap **We got it!** and a fresh word jumps to a player on the **other team**. Players take turns, so everyone gets it.
4. A **hidden, random timer** runs the whole time (default 45–75s). Nobody sees it, but every screen **pulses in the holder's team color, faster and faster**, and the holder's phone **ticks faster and faster**.
5. When the **buzzer** goes off, every phone buzzes and vibrates. **The team holding the word loses the round, and the other team scores 1 point.** Everyone sees the words that were passed and who got stuck, then a new round lines up.

Each team needs 2 people online. The host can set the hidden timer (30–50s / 45–75s / 60–100s), start a round for someone, pass the word to a teammate if the holder wanders off, or buzz early. Browsers only play sound after a tap on the page, so a phone that just reloaded shows "Tap anywhere to turn on the ticking sound".

**Words:** 2,362 words and phrases in 11 categories (everyday words at three difficulties, animals, food & drink, places, famous people, around the house, sayings, characters, movies), from [game-words](https://github.com/nick-aschenbach/game-words) (MIT license). They live in `server/data/catchphrase-words.txt`, one per line under `## Category` headings. Add your own anywhere. `scripts/import-catchphrase.js` rebuilds the file from the source.

### Pictionary

1. A **drawer** is chosen each turn. The role alternates between teams, and within a team it goes to whoever has drawn least recently. They see their word (and can swap it before starting), then tap **Start drawing**.
2. They draw on their phone with a **Marker** and an **Eraser**. **Every screen sees the drawing live**, including the TV.
3. The drawer's **teammates type guesses**. Guesses don't need to be exact: capitals, "the", plurals, punctuation and small typos are all accepted. Wrong guesses show up for everyone. **The faster the right guess, the more points**: 5 early, down to 1 near the end (default 75 seconds).
4. If time runs out, **the other team gets 20 seconds to steal** for 2 points by typing the word.
5. After a right guess or the steal, everyone sees the answer, and **the next turn goes to the other team**.

Each team needs 2 people online. The host can set the drawing time (45–120s), start for the drawer, pick someone else, or end the drawing or steal early. Pen strokes stream directly between phones (not through the full game update), and a phone or TV that reloads mid-drawing catches up on the strokes so far.

**Words:** 995 drawable words in 6 categories (easy, medium, tricky, hard, characters, movies) in `server/data/pictionary-words.txt`, from [game-words](https://github.com/nick-aschenbach/game-words) (MIT license), built by the same import script as Catchphrase.

### Buzzer Round

The host asks a question out loud and opens the buzzers. The first phone to buzz answers for its team. The host marks the answer right or wrong, and a wrong answer locks that team out until the next question.

## Everyone Vs. Mike

Its own section of the site, with its own look. Pick **Everyone Vs. Mike** on the front page.

- **The TV is the host.** Open the site on the TV (or a laptop plugged into it) and tap **Start a game on this screen**. It shows the board, a code word and a QR code. The ⚙️ in the corner has the controls: who is Mike, board length, skip ahead, play a specific game, remove a player, end the game.
- **Everyone joins on their phone** with a name. One person taps **I'm Mike** and gets Mike (big, strong, mustache), with baby Frankie in a crown on his shoulder and River, who never stops jumping, at his side. Everyone else picks boy or girl and one of six characters, each a different kind of weak and smelly: the Nerd, the Slob, the Noodle, the Sleepyhead, the Elder and the Gremlin. All the art is drawn in code in `public/games/evm.js` (one style: thick outlines, two-tone shading, big eyes).
- **Animated TV scenes.** On the big screen, Shark Attack, Jump Rope, T. Rex Chase and Egg Scramble run on the [Phaser](https://phaser.io) game engine (MIT): sprites, particles, camera shake and sound. Scenery, effects and sounds are from [Kenney](https://www.kenney.nl)'s CC0 packs in `public/assets/kenney`; the characters are this game's own drawings turned into sprites. The code is `public/games/evm-stage.js`. Phones, and any TV where the engine fails to load, use the plain scenes.
- **The race.** Each round is a quick game on every phone at once, always Mike against the crowd. The winner rolls a die and moves along the board. The crowd moves as one piece. Between rounds the TV switches to the board, a long winding candy road where every square is face down until someone lands on it. The square picks the next game, or does something: 🚀 Shortcut (+3), 🍌 Banana Peel (−2), 🕳️ Trapdoor (−4), ⚡ Zap (other side −3), 🔀 Switcheroo (trade places), 🎲 Roll Again, ☠️ Danger Zone (crowd only: lose the next game and one of them is benched for 2 games). First to the finish wins.
- **Nobody waits long.** The TV explains each game for 8 seconds, games last 12–35 seconds and end early once everyone is in, the dice roll themselves after 8 seconds, and a tie goes to whoever is behind, so somebody moves every round.
- **Fair for any crowd size.** Skill games compare Mike with the crowd's average or middle score. The crowd's die goes to whoever did best that round.

The 25 games: Trivia Showdown, Mind Reader, Read the Room, Hide & Seek, Booby Trap, Rock Paper Scissors, Closest Guess, Count 'Em, Tug of War, Quick Draw, Simon Says, Word Scramble, and:

- **Word Hunt.** A 4x4 letter grid. Tap touching letters to spell words; longer words score more. Mike's score against the crowd's average. Words are checked against an open dictionary ([an-array-of-english-words](https://github.com/words/an-array-of-english-words), MIT).
- **Draw It.** One of the crowd draws (never Mike). Everyone types guesses. If the crowd gets it first they keep it; if Mike gets it first, he steals it.
- **Fool Mike.** The crowd writes fake answers to a tough trivia question. Mike picks from the truth and up to three lies. Fool him and the crowd wins.
- **Never Have I Ever.** The crowd answers honestly. Mike guesses how many of them have. Right and he wins (one off still counts with 6 or more in the crowd).
- **Top Answers.** A survey question with ranked answers (from the [ProtoQA](https://github.com/iesl/protoqa-data) dataset, CC BY 4.0, in `server/data/evm-surveys.json`). Type one answer; popular answers score more. Mike's points against the crowd's average.
- **Survey Says.** The crowd is the survey. Mike wins by matching their most popular answer.
- **Hangman.** The same secret word on every phone, 6 misses allowed. Mike's misses against the crowd's average.
- **Word of the Day.** Guess a five-letter word in 6 tries with green and yellow hints. Mike's guesses against the crowd's average.
- **Jump Rope.** The rope swings faster and faster; tap JUMP as it reaches your feet. One miss and you're out. Mike has to outlast the middle of the crowd.
- **Shark Attack.** Mike is the shark, the crowd are swimmers with a head start. Swim by tapping LEFT, RIGHT, LEFT, RIGHT. Mike wins only if he eats every swimmer before time runs out.
- **T. Rex Chase.** Mike is a T. rex chasing the crowd's jeep through 10 math problems. First right answer moves; win 7 of 10 and he catches them.
- **Egg Scramble.** A bird drops lettered eggs. First to unscramble the word nets them: the crowd if any of them is first, Mike if he is. 5 words, most eggs wins.
- **Categories.** One letter, five categories. Mike's answers only count if nobody in the crowd wrote the same thing. He needs 3 originals against a small crowd, 2 against four or more.

Rules are in `server/games/evm.js`; the questions, prompts and words are in `server/data/evm.js` (trivia and Fool Mike use the Trivia Board's questions, Draw It uses Pictionary's words). Team scores aren't used.

## Run locally

```bash
npm install
npm start          # http://localhost:3000
npm test           # unit + multiplayer socket tests
npm run e2e        # plays a whole night in a real browser with virtual phones
```

`npm run e2e` starts a local server and drives a host, several phones and a TV through every game, the team locks, the cash-out dare vote and buying a game switch, checking what each screen can and can't see. Options:

```bash
PHONES=6 HOST_PLAYS=0 npm run e2e                      # host only runs the game (plays by default)
PHONES=8 LATE_JOIN=1 RELOADS=1 npm run e2e             # someone joins late, screens reload mid-game
BASE_URL=https://partygames-production.up.railway.app npm run e2e   # test the live site
E2E_SHOTS=shots npm run e2e                            # on failure, save a screenshot of every screen
E2E_VIDEO=video E2E_VIDEO_WHO=Host,Ana,TV E2E_SLOWMO=100 npm run e2e   # record those screens as video
```

Every run also prints any dropped connections or error pop-ups each screen saw.

It needs Chromium. Set `CHROMIUM_PATH` if Playwright's browser isn't at `/opt/pw-browsers/chromium`.

To try it with several players on one computer, open extra windows in private/incognito mode. Each one acts as a separate phone.

## Deploy on Railway

1. In Railway: **New Project → Deploy from GitHub repo →** choose this repo (and the branch you want).
2. Railway detects Node and runs `npm start`. The app reads `PORT` from Railway automatically, so you don't need any environment variables.
3. Under **Settings → Networking**, click **Generate Domain** to get your public URL.

Keep it to **one instance** (Railway's default), since games live in that server's memory.

Every push to the deployed branch restarts the server, which ends any game in progress, so don't push during a party.

## Adding a mini-game

Each mini-game is two files:

- `server/games/<id>.js`: the rules (state, player actions, host actions, and what each screen sees). See the notes at the top of `server/games/index.js`, and `buzzer.js` as an example. Register it in the `GAMES` list.
- `public/games/<id>.js`: the `player`, `host` and `tv` screens. Load it with a `<script>` tag in `public/index.html`.
