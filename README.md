# The Detective: the integrated edition

## Offline Piper voices (newest)

Every game now speaks with **Piper**, a neural voice engine that runs inside the page, so speech works with no internet and no Microsoft or Google voices. Nothing in the games had to change: `js/piper.js` replaces the browser's speech calls. If Piper is missing or fails, the games fall back to the browser voices as before. Hausa, Yoruba and Igbo lines always use the browser.

**One-time setup (needs internet and Node 18+):**
1. In this folder run `node tools/get-piper.js` (4 voices, about 250 MB; `--all` adds two more, `--list` shows names).
2. Start the game with `node serve.js --open` (or double-click `Start-Detective.bat` on Windows). Piper cannot run from a double-clicked `index.html` because browsers block file loading from `file://`.
3. Open `http://localhost:8080/piper-test.html`. It should say "Piper status: ready". Press the Download button there to cache every voice for offline use.

**If you host the game online** (Vercel, GitHub Pages): upload the `piper/` folder with the rest. Each voice is saved in the browser the first time it is used, or all at once from `piper-test.html`; after that the installed app works offline.

Switches: add `?piper=off` to the address to use browser voices only, `?piper=on` to turn Piper back on, `?native=1` to list browser voices beside the Piper ones.


## The Balogun Case: law questions instead of drums (newest)

The tone-echo drum game is gone from the Balogun Case. At each of the four stalls the witness will talk only if you know the law:
1. **A Nigerian Constitution question** (Sections 35, 37, 36(5), 41). A right answer wins 2 hours, a wrong one costs 3, and the clue is yours either way.
2. **A United Nations question** (ICCPR Article 9, UDHR Articles 12, 11(1), 13(1)). Right wins 1 hour, wrong costs 2. Answer both correctly and the witness rewards you with 2 hours.

At the dawn hearing the magistrate now asks **four questions**, two from the Nigerian Constitution (Sections 1(3), 34, 36(6)(c), 36(11), 39, 42, 44, 46) and two from the UN (UDHR Articles 5, 7, 10, 17, 19, CAT Article 15, ICCPR Article 14(3)(g), the Basic Principles on the Role of Lawyers). They are drawn at random, so every game is different. The court has a **fourth objection** about a confession taken after beatings (Section 34, the Evidence Act and CAT Article 15). Every law you meet goes into the **law casebook** (key C), 24 laws in all.

## The Siege and the Night Watch are now ONE game

Night Watch is no longer a separate game (menu option 7 is gone). It is now the **night fight inside the Siege of Ilesanmi** (menu option 4).

**How it fits together.** By day you play the strategy: orders, scouting, the spy. At dusk you listen. When you give the order to begin the battle, the enemy's engines reach the wall (your oil, fire arrows, counter-mines, river boom and sallies work exactly as before, and an engine you destroyed does not appear). Then **you take the wall yourself** and shoot the attackers in real time. The attackers at each gate are built from the real plan: their type, their strength, and whether it is the main attack, a feint or a probe. The share of attackers you stop at each gate changes how that line holds (stop most of them and the line holds easily; let them through and it bends). Guns you mounted on the walls fire by themselves and help. If a line is still breaking, you still choose: commit the reserve, fall back, or hold.

**The shooting keys** (your own keys can be set in Battle orders, option 7)

| Key | Does |
|---|---|
| **Space** | Fire at the gate you are facing |
| **Left arrow** / **Right arrow** | Turn West, North, River (a tone and pan tell you where you face; the end of the wall gives a dull thud) |
| 1 2 3 | Face West, North, River directly |
| Z X C | Face and fire at West, North, River in one press |
| Up arrow / Down arrow or R | Fire / reload |
| H | Where are they? |
| P or Esc | Pause (the game also pauses if you leave the window) |
| T | Assisted mode (slower enemies) |

**Your weapon** (Battle orders, option 7): pistol (free), rifle, submachine gun, machine gun, sniper rifle, rocket launcher. Weapons are paid for once per game from your funds (or a free crate from a contract). Option 8 there switches the live fight off if you want the battle decided automatically. Option 9 switches the spoken gate callouts on or off.

**Also new:** messengers with a bell run at your gates. Never shoot the bell: a saved messenger lifts morale, a shot one lowers it. Three new contracts reward shooting (fifteen or thirty-five attackers, or saving a messenger). The aftermath and the ending report how well you shot.


## Midnight at Ajo Hall: a different thief every time (newest)

A new fourth case (menu option 6). The cash box of a savings club vanishes in a ninety-second blackout, and the thief is drawn at random from four suspects each run. The clues are generated to fit whoever it is, so the answer can never be memorised.

- **Deduction, not luck.** The thief had a motive, the means and the opportunity. Evidence that disproves any one of the three clears a suspect completely. Innocents may hide petty secrets, so a lie is not proof of guilt. The culprit lies about everything.
- **Chess-like tempo.** Twelve hours until dawn. Every search or question costs an hour. At hours 4 and 8 the thief burns a piece of proof, and at hour 6 a note arrives that may be a friend or a trap.
- **The case navigator (J).** It tells you who is still possible, which lead is worth most, how close you are to dawn, and warns you about the note. It never names the thief.
- **Story told in beats.** A narrated blackout opening, physical evidence found by sound, contradictions caught, burnt clues, a twist note, and a confession built from the culprit's own motive, means and opportunity.
- **Odds, not certainty.** Accusing the right person still goes to the committee: your proof, caught lies and the hours left set the odds. A failed hearing costs two hours; a second ends with the thief escaping.
- Tones only for sound, 7 to 8 endings, funds earned carry into the Siege armoury.

## Armoury, contracts and random endings

**Starting purse.** A new player starts with 5,000 funds, given once, enough for a machine gun, a war boat and more.

**Funds and contracts.** Each game offers three random contracts (press J to hear them). Complete them to earn funds or a free weapon crate, for example "Scout three times", "Reassure two witnesses" or "Collect ten clues". Funds are saved and carry between all three games, and every ending pays out.

**The Siege armoury and motor pool** (new order in the orders menu). Semi-automatic pistol and rifle, submachine gun, belt-fed machine gun, rocket launcher (RPG), sniper rifle, anti-air missile, plus an armoured car (+1 order a day), a power bike courier (relief arrives sooner), an armed war boat (guards the River Gate) and a fighter jet strike (cuts the enemy army and delays all their weapons). Machine guns counter ladders, RPGs counter rams and towers, boats counter boats. At nightfall each sector fires the guns it owns, panned left to right. All the gunfire, rocket, jet, engine and boat sounds are synthesized live.

**Random endings.** Every ending now has three random epilogue lines, and about one game in three ends on a twist: a betrayal by someone you trusted, a windfall, an air-cover arrival or a mercenary betrayal. There are 8 endings in Balogun, 7 in Echo and 6 in the Siege.

## Story and strategy rewrite

**One saga.** The Ajo Syndicate lends to traders, buys officials, steals the ledgers that prove its debts, and finally funds a warlord. Balogun exposes its fixer, Echo follows its money, the Siege faces what the money bought. The between-mission story changes with how you ended the previous game.

**Tones, not drums.** Every drum is now a pure sine tone: high, middle and low pads in Balogun, a rising tone ladder at the accusation, tone pulses in the suspense riser, and war-tones in the Siege.

**Play it like chess.** Three resources move with every choice: Trust, Leverage and Exposure.
- Balogun: after each stall you choose Press (fast, but Exposure rises), Reassure (costs an hour, builds Trust, and the one pressured witness, different each run, confides) or Bargain (buys Leverage). At Exposure 3 the thief silences a witness overnight. The trial is decided by odds built from your clues, certainty, Trust, Leverage, Exposure and hours left, never 100 percent. A failed first trial lets you adjourn, offer a plea bargain (needs Leverage) or press on; a second failure ends in bail, not justice.
- Echo: a correct accusation can still fail. The bench weighs proof, false leads cited, mistakes and nerve; each failed hearing makes new proof count more.
- Siege: the enemy remembers. It will not hit a sector it has seen you strengthen twice running, so you must rotate your strength.

**The intelligent pointer (J).** In every game, press J: it scores each open lead for value, distance and risk, names the phase (opening, middlegame, endgame) and the best next move, without naming the culprit or spy.

**Reasons to replay.** Each game tracks its endings (6 in Balogun, 5 in Echo, 4 in Siege), and every ending names one story thread you never pulled.

One package, one menu, three games, one campaign, built to be played by ear and to look as good as it sounds.

**Open `index.html` in Chrome or Edge, press Enter, and choose.** Use headphones.

| Key | Mission |
|---|---|
| 1 | The Balogun Case: walk the market, answer Nigerian Constitution and United Nations questions, defend Tunde in court |
| 2 | Echo Detective: The Missing Ledger: a listening mystery with tells, nerve, a radio, a map and police checkpoints |
| 3 | Both detective cases, back to back |
| 4 | Siege of Ilesanmi: a war strategy game with fog of war, a double agent and timed decisions |
| 5 | **The full campaign**: Balogun, then the Ledger, then the Siege, with story between the missions and a saved record of your results |


## Install it, and what is new (this update)

**Install as an app (phone and computer).** Host the folder on any HTTPS site (GitHub Pages, Netlify, Cloudflare Pages, your own server) and open it. Chrome, Edge and Android show an **Install the app** button on the menu (or the install icon in the address bar). On iPhone and iPad use Share, then Add to Home Screen. Once opened online one time, the whole game (all sounds included) is saved and plays offline. Long-press the app icon for shortcuts straight into each game. A service worker needs HTTPS or localhost, so opening index.html from a file works as before but cannot install. Bump `VERSION` in `sw.js` whenever you change a file.

**Anticipation sounds (`js/suspense.js`, now switched on in every game).** A heartbeat that quickens as danger rises, a ticking clock, a drum-roll before the verdict, a dread drone in the night assault. New cues: a held breath before each drum pattern and a bell when it is your turn, a thin whine when a nervous person slips (press P), footsteps and a creak when the tout or Madam Ify approaches, a sly out-of-tune sound when a swindler is about to bite, and a rising chime when you catch a lie. Phones buzz on big hits. Switch off with `Tense.enable(false)`.

**Animation (`js/polish.js`).** A living night (twinkling stars, drifting haze, fireflies), a lit Lagos skyline that slides as you walk in Balogun, dust at your feet, screens that settle in, buttons that pop in one by one, a ripple under every tap, and a menu with sweeping searchlights and a glinting title. All of it respects the Visual effects switch and reduce-motion.

**Hidden distractors (decoys).**
- Balogun: two decoy stalls (Mallam's radio, the charm seller) hum with the real ones. A real stall hums a clean round note and a decoy buzzes; fall for one and you lose an hour. Fixer Segun sells you a name (Musa) that fits only two clues. A planted brass ring can be told apart by tapping it and listening. Naming the suspect now has a held-breath drum roll.
- Echo: Sisi, a gossiping water seller, spreads a false story about Pa Musa (break it with the night-passenger clue, or catch her tell), and a dripping umbrella is a clue that proves nothing. Citing either in your final case counts against you.

**Interface and accessibility pass (`js/ui.js`, plus Balogun layout fixes).** Balogun's top bar is now tidy (title, then stats, then the Voice and Language buttons in an even row on phones) and its action buttons share equal-width, centred, equal-height cells, with one column when the labels are long sentences. On Echo and Siege the caption bar no longer hides the buttons beneath it, and a tap folds it away. Every button is at least 44px tall for touch. Headings that take focus show a neat underline instead of a stray box, and the keyboard focus ring is the same everywhere. A round accessibility button (bottom right) gives touch players Where am I, Goal, Recap, Audio compass, Evidence board, Help, High contrast and Text size, which were keyboard-only before. Text size cycles 100, 115, 130 and 150 percent and is remembered.

**Louder, and a sassy female narrator.** `js/loud.js` lifts every synthesised sound through one limiter, so nothing clips. The default is Loud. Change it from the round accessibility button (Volume: Normal, Loud, Louder, Max). The recorded effects now play at full level. Browser speech voices cannot be boosted by the page, so raise your device volume too. The narrator now prefers a female voice in all three games (press V in Balogun to try others), speaks a little brisker, and has sassy lines for right and wrong answers, fear whispers, and the win.

**The Velvet Room (Balogun).** Around the middle of the street a velvet doorway plays smoky jazz (walking bass, a soft chord and a breathy sax) that gets louder as you near it. It is not a clue. Femi invites the detective in: step inside and five hours vanish (the scene fades to black, the jazz swells, and later Inspector Danladi radios to ask why your car sat outside for five hours), flirt and walk on and one hour goes, or say not tonight and keep your hours and streak.

## How this edition was assembled

Three uploads were merged. `the_Detective_U` was the complete edition and `the_Detective_1` was the same package without the siege game, so nothing needed reconciling. `detective_accessibility_upgrade_pack` was a prototype whose page only showed placeholder alerts and whose own README said a full implementation needed the whole source tree. Its seven ideas are now real features inside all three games.

## Accessibility, the same in every game

| Key | What it does |
|---|---|
| **Q** | Audio compass. Pings play from where things are (left, centre, right), then it says what each one is |
| **W** | Where am I. A one-breath summary of the scene |
| **G** | Goal. What you are trying to do now, without spoilers |
| **Y** | Recap. What just happened, so you can pick up the thread |
| **E** | Evidence board. Everything you know in a dialog you can read line by line (clues with their sources, casebook, or the intelligence board) |
| **K** | High contrast. Black, white and yellow with thick outlines and a bright focus ring |
| **F** | Partner mode. A large-print panel for a sighted partner, timers 60 percent longer, and "talk it over" prompts at big decisions |
| **?** | Help, with switches for contrast, partner mode, idle reminders and visual effects |

Also: if you do nothing for a while, the game quietly restates your goal (switch off in Help). Settings are remembered and carry from the menu into each game. Works with the built-in voices or your own screen reader.

## Atmosphere

Danger shows as a red vignette that pulses faster and harder as it rises: Heat and the clock in Echo, running out of hours in Balogun, night and failing morale in the Siege. Add film grain, a quick dark cut between scenes, and cinematic bars for the accusation and the night assault. All of it switches off with Visual effects, with your system's reduce-motion setting, and in high contrast.

## Details by game


Open **index.html** (double-click it, any modern browser). Press Enter / tap once, and the intro music starts.

## Files
- `index.html`            Menu shell: plays the intro, hosts both cases, "Play both" campaign
- `games/balogun.html`    Case 1, The Balogun Case
- `games/echo.html`       Case 2, Echo Detective: The Missing Ledger
- `js/sfx.js`             NEW shared audio manager + the full-screen SLAP effect
- `js/traffic.js`         NEW traffic chase scene (used by both cases)
- `sounds/`               your 7 sounds (renamed without spaces)

## Where each sound plays
| Sound                    | When |
|--------------------------|------|
| Intro sound              | On the menu (every time you return) and on each case's title screen, until the case starts |
| Slap                     | The Chief (Chief Eze / Chief Bello) is accused |
| Sad tune                 | A wrong person is accused, or the case is lost / the culprit escapes |
| Clap                     | A right decision: correct answers, objections, confrontations, correct accusation, final win |
| Emotional damage         | A trick catches you out (Balogun: the tout's fake envelope; Echo: Madam Ngozi's trunk tip, the Chief mocking a failed confrontation; Traffic: missing the culprit's trick) |
| Cars on the highway      | Loops during the traffic chase |
| Why are you running      | The police catch up with the culprit |

## Controls
Menu: 1 / 2 / 3, M = sound on/off, Alt+M inside a case = back to menu.
Traffic chase: Left/Right (or A/D, or tap) change lane, Space counters the culprit's trick, S skips after one failed try.

## What changed in this update
- `js/people.js` (NEW): animated SVG people. They breathe, blink, walk, talk (mouth and hand gestures), wave, blush, get angry or sad, and slow-dance.
- Balogun: Ada walks with a real walking cycle; every stall keeper, the courtroom (Magistrate, Prosecutor, Inspector, Tunde) and the suspect line-up are animated. Bello runs when you name him.
- Love story, Balogun: Kelechi Nwosu, a radio reporter, meets you in the market (3 choices). The hearts you earn give bonus hours, he cheers you on in court, and the dawn epilogue changes with your hearts (distant nod / date / slow dance).
- Love story, Echo: Tobi, the jetty ticket clerk who hums a highlife tune you can hear by ear. Talk to him (2 romantic questions), he checks on you in Act 2, and the sunset epilogue changes with your hearts.
- Fixes: the text panel no longer hides the answer buttons; the duplicate title bars are gone when played from the menu; every "press Enter" moment now has a Continue button so mouse and touch players are never stuck.

## Accessibility: assisted mode (on by default, T switches it)
- Traffic chase: slower traffic, spoken "Go left / Go right" guidance, spoken progress ("Closing in"), 6 seconds to counter a trick, small penalties. S skips the chase at any time, including before it starts.
- Court objections: no timer in assisted mode. With it off you get ten seconds AFTER the question has been read. O or 1 objects, Space or 2 lets it pass.

## What changed in this version

**Decoys that reward critical thinking**
- Echo Detective, Act 2: Bola, an eager errand boy, claims Sani left his post at midnight. It is a planted lie. Break it by confronting him with the clue that contradicts it (Sani's midnight greeting, not the bell, which anyone could pull), or by catching his nervous tell. Citing his claim as proof costs points.
- The Balogun Case: Madam Ify rushes out with a tip against Chief Eze that fits three of your four clues. Believe it and you waste an hour; test it against your clues and you uncover why she lied.

**Livelier animation**
- People now have real joints (shoulders, elbows, hips, knees), breathe, blink at irregular gaps, glance around and shift their weight. No two people move in step.
- Speech uses uneven syllables, nods and beat gestures. Walks ease in and out instead of snapping on and off, and characters now walk into a scene instead of appearing.
- The slap now has a wind-up, an impact flash and a settling shake.

**Fixes**
- Returning to the menu with Alt+M now puts keyboard focus back on the menu, so 1, 2, 3 work immediately.
- A delayed "time is up" screen can no longer overwrite the accusation, the verdict or the chase.
- Shaking the screen no longer drags fixed elements with it.

## Lagos city layer (new)

**Radio (press B).** Lagos Radio 99.9 plays traffic and weather, news that reacts to what you have done, call-in shows and unconfirmed tips. Press B to tune in or hear the next bulletin; Shift and B turns it off. The traffic report is always true. Tips are labelled unconfirmed, and some are decoys, so check them against your evidence.

**Map and travel (Echo Detective).** The case board now shows a map of the district. Places take time to reach. Walk (slow, safe, cools Heat), danfo (cheap and quick, but police stop buses), okada (fastest, risky in rain) or ferry (the only way to the Far Shore). Roads change every trip: go-slows, rain and roadblocks. Without the radio you only get rough times; with it, exact ones.

**Heat (0 to 5).** Wrong accusations, bluffing and cracking people raise Heat. Time passing, walking, good answers and knowing your rights cool it. At 3 or more, checkpoints become likely. At 4 or more, people stall you and every question costs extra time. At 5, roadblocks are everywhere.

**Checkpoints.** An officer waves you down and makes a demand. Cite the correct Section of the Constitution to pass and cool Heat. A wrong answer costs time and raises Heat. "Settle am" (pay) is quick but costs reputation and gets reported on the radio.

In The Balogun Case, Heat and checkpoints happen on the street as you walk, and the radio works while walking. The map and travel belong to Echo Detective, where you move between districts.

## Game 3: Siege of Ilesanmi, reforged (press 4 in the menu)

A war strategy game you play entirely by ear (headphones: West Gate on your left, North Wall ahead, River Gate on your right). You command a walled citadel against a besieging army. Hold out, break the enemy's will, or gamble on a grand sortie. This game was rebuilt so that every night is a puzzle with real trade-offs, not a guess.

**The day.**
1. **Dawn.** News from the enemy camp (you hear their weapons being built a day before they arrive), sometimes a hard decision (refugees at the gate, a merchant, fever, an envoy), then reports from your three informants.
2. **Orders (4 a day).** Defences (redeploy, fortify, build works, seal a breach), Intelligence (scout, question, bait, arrest the spy), Offence (burn supplies, burn one enemy weapon, burn ladders, parley, the grand sortie), Supplies (forage, rally, rations) and riders to hurry the relief army.
3. **Dusk.** You listen. Every enemy weapon has its own sound, panned to its sector: ladders rattle, rams thud, the siege tower groans, sappers scratch underground, boats splash. The dark lies about one time in four.
4. **Battle orders (2 or 3 command points).** Answer what you heard, sector by sector: boiling oil, fire arrows, a sally, or bracing the wall.
5. **The assault.** When a line is breaking you choose within seconds: commit the reserve, fall back behind the inner wall, or hold.
6. **Dawn after.** You learn who was right, what the dark hid, and what your answers achieved.

**The enemy's weapons and your answers**

| Weapon | Where | Arrives | Answers |
|---|---|---|---|
| Ladders | anywhere | day 1 | oil (partly) |
| Battering ram | West or River gate | about day 3 | oil, or a sally |
| Sappers | West or North | about day 3 | counter-mine (permanent), or a sally |
| River boats | River Gate | about day 4 | river boom (permanent), fire arrows, or a sally |
| Siege tower | North Wall | about day 5 | fire arrows (free with an archer platform), or a sally |

Oil is scarce, timber is scarce, so you cannot answer everything every night. Permanent works (archer platform, counter-mine, river boom) are the long-term answer. A weapon you burn needs three days to rebuild, and raiding the siege park does the same.

**The spy.** One of Adaora, Baba Sule and Kolade is the enemy's spy, chosen at random every game (the deserter is the most likely, but not always). After day 3 the spy feeds you false reports and tells the enemy about your defences. Question your informants (guilty men slip more often), whisper a bait ("this sector is thinly held") and see where the main blow falls, and read the running assessment (press I). When you are sure, arrest him. Arrest an innocent man and morale falls and you lose his reports for good. Once unmasked you can turn him and feed the enemy false plans.

**Breaches.** A breach is no longer instant defeat. It is an open wound: the enemy holds a foothold, morale bleeds, and you must seal it (1 order, 2 timber). A second open breach, or a line that is completely overrun, loses the citadel.

**Ways to win.** Survive until the relief army arrives (day 9 to 11, and each rider who gets through brings it a day closer, up to two). Break the enemy: burn his supplies and hold hard until his morale or army collapses. Or, once he is shaken (morale 4 or less, from day 5), launch the grand sortie: a gamble whose odds are read to you.
**Ways to lose.** Two open breaches or a sector overrun, the garrison mutinies, or the food runs out.

**Renown.** You earn it for holds, correct answers, burned weapons, unmasking the spy and winning. It decides your rank (Survivor, Defender, Legend). Hints cost renown.

**Difficulty.** Recruit (fairer fight), Commander (bigger army, weapons arrive earlier), Warlord (a vast host, scarce supplies, weapons arrive early).

**Keys.** 1 to 9 and 0 choose. Enter continues or skips speech. S status. I intelligence, including who the spy may be. M hear the menu. H hint. R repeat. L listen to the night again. T longer decision time. Esc back. Alt+M main menu.

Played with a built-in voice or your own screen reader (choose on the title screen).

## Menu and button fixes (latest)

- The previous commit had rolled the games back to older files, so the new endings, funds and Midnight at Ajo Hall were missing. They are restored.
- The main menu no longer cuts off its first buttons on short screens, and every button now reads label first, then description. Buttons are grouped under headings: Detective cases, War strategy, Campaigns, Settings. Keys are unchanged (1 to 5), and **6** opens Midnight at Ajo Hall.
- Midnight at Ajo Hall: numbered choice buttons, Back separated from the choices, a Game controls group (navigator hint, repeat, main menu), and Play again / Main menu buttons at the end. J and Escape now work.
- Siege of Ilesanmi: positioning and battle-order screens are grouped under headings (ready-made plans, build your own, reset, confirm).
- Service worker is now `detective-v11`, so installed copies pick up the new files.

## Night Watch (new, real time)

Press **7** on the menu. Enemies march at the West, North and River gates, and you hear each one panned left, centre or right. A runner pitters fast, a raider thuds, an armoured brute clanks, a sapper hums and rises in pitch, and a messenger rings a bell (do not shoot it: a messenger who reaches the wall repairs it). Everything runs live, with no waiting for turns.

| Key | Action |
|---|---|
| Left / Right or A / D | Aim at the next gate |
| 1, 2, 3 | Aim at West, North, River |
| Space (or Up) | Fire at the aimed gate (hold for automatic weapons) |
| Z, X, C | Aim and fire at West, North, River in one press |
| R | Reload (firing on an empty magazine reloads for you) |
| H | Hear where the enemies are |
| P / T / Esc | Pause / assisted mode / main menu |

Weapons: pistol (free), rifle, submachine gun and machine gun, bought with your funds when a night begins. Gunshots, reloads, hits, misses (a ricochet), breaches and a heartbeat when the wall is nearly gone are all synthesised live. Assisted mode (default) slows enemies and adds spoken gate callouts, which can be switched off for sound only. Touch players get big labelled buttons for every action. Funds earned carry into the Siege armoury, and Night Watch has its own contracts.
