# Jobless Royale: design notes

## Card design rules
1. **One signature mechanic per card, always visible.** Every power produces something you can see on the battlefield: a shove, a stun, a team-colour change, a leap, a spawn, a pull, a revive. Invisible stat tweaks were cut (percentage audits, damage marks, stacking weaken, blind, random damage, elixir trickle).
2. **The mechanic is the real job, pushed to an absurd extreme.** A bailiff escorts people out, so it shoves troops aside. A solicitor signs clients, so it converts enemies. A sniper has the longest range. A paramedic revives. A hacker shuts systems down.
3. **Every deck has the same skeleton.** Win condition (attacks towers), Champion, swarm, ranged or anti-air, a control or splash card, and spells. That gives each arena real counter-play: swarms beat single-target troops, splash beats swarms, and air units beat ground-only decks.
4. **A shared vocabulary across jobs.** Charge, leap, spawner, death spawn, splash, chain, pierce, roll, stun, pull, shield, heal aura, rage aura, conversion and invisibility recur in every theme, so players learn the rules once and then enjoy the job-specific twist.
5. **Champions give the player an active decision.** One per arena. Once on the field, a golden ability button appears. It costs 1–2 elixir and recharges, and the AI uses it too.

| Arena | Champion | Tap ability |
|---|---|---|
| Supreme Court | The Hanging Judge | Death Sentence: executes the strongest enemy troop in range |
| Wall Street | Hedge Fund Manager | Hostile Takeover: the strongest enemy fights for you for 7s |
| Moon Base | Rocket Scientist | Saturn V: a giant rocket lands on the nearest enemy tower |
| FBI HQ | Hacker | System Override: all enemy towers and buildings go offline |
| Bio Lab 9 | Mutant Assistant | Rampage: instantly giant, heals, attacks faster |
| General Hospital | Paramedic | CLEAR!: stun pulse and revives your last two fallen troops |
| Hell's Kitchen | Head Chef Furioso | IT'S RAW!: blasts and stuns everything nearby |
| Fire Station 51 | Fire Chief | Water Cannon: washes enemies far back |
| Construction Site | Crane Operator | Wrecking Spin: 360° knockback smash |
| Rock Arena | Rockstar | Guitar Smash: 380-damage shockwave |
| Dog Park | Cavalier King Charles | Puppy Eyes: nearby enemies fight for you for 5s |
| Grand Stadium | Star Striker | Fireball Kick: a flaming football rolls down the lane like a log and slams the tower |
| Grand Gallery | The Grand Master | Masterpiece: nearby enemies are painted into a still life and turn to stone for 3s |
| Hollywood Backlot | The Director | CUT!: nearby enemies are rewound 3.5 tiles and stunned |
| Viral House | Mega Influencer | GO VIRAL!: five Followers appear instantly |
| Wild Zoo | Head Zookeeper | Tranquilizer: the 3 strongest enemies in range fall asleep for 3s |
| The Palace | The Supreme Leader | Cult of Personality: nearby enemies salute and fight for him for 4.5s |
| The Pub | Beer Belly Barry | Belly Bounce: the strongest enemy nearby is launched to the back of the arena |

Every arena also has a second Champion that unlocks at 🏆 1300 (Lord Chancellor, The CEO, Flight Director, FBI Director, Subject Zero, Chief of Medicine, Nonna, Hotshot Captain, Site Foreman, Pop Diva, Golden Retriever, Head Coach, Pop Artist, Movie Star, Podcast Bro, Big Cat Trainer).

## Counters and balance
The game is built around a counter web, like Clash Royale. Every arena contains:
- tanks and tower-chasers
- swarms, which beat heavy single-target hitters
- splash, which beats swarms
- flyers, which beat ground-only melee; anti-air beats flyers
- ramping-damage "melters" (beams that grow up to 4-6x on one target), which beat tanks
- stuns, which **reset** melters, charges and wind-ups (`src/sim.js`: any stun or freeze resets ramp, charge and attack timer)
- heavy single-target hitters, which beat tanks and chargers
- buildings that shoot, spawn, pump or control, and pull tower-chasers
- spells sized for swarms (small) and support clumps (big)

Players are never told what counters what. Cards show plain facts (damage/s, hit speed, single target or splash, ramping, stuns, armour, dodge, thorns) and the deck builder shows the average elixir. The AI on Normal and Hard defends with cards measured to answer each threat (`src/data_counters.js`), so players learn the web by playing.

Mechanics added for variety:
- chain lightning (`onHit.chain`)
- thorns, dodge, pack bonus (`onHit.pack`), bounty (elixir per kill)
- tower repair and enemy-slow auras
- jackpot pumps
- projectile ramping
- spawners that start straight away

**Tools:**
- `tools/duel.js` plays every attacker-vs-defender pairing in each arena with the real engine, headless: the attacker walks at your tower and your defender drops in as it reaches the bridge.
- `tools/duelreport.js` reports, per card, its average elixir trade on attack and defence, its answers, and what it beats.
- `tools/tune.js` nudges HP and damage multipliers (`src/data_tune.js`, generated, 0.5-1.5x). Each card is judged within its own arena, on what it is for (attack or defence), and a real threat with fewer than 3 answers is always nerfed.
- `tools/winrates.js` plays full AI-vs-AI matches with random sensible decks. `tools/wrtune.js` gently corrects cards far from 50%.
- `tools/balance.sh` runs the duel/tune loop.
- Hand-made changes (new roles, building jobs, swarm traits, mechanical fixes) live in `src/data_balance.js`.

Results from the November 2026 pass:

| Measure | Before | After |
|---|---|---|
| Real threats with fewer than 3 answers in their arena | 94 | 7 |
| Card win-rate spread in 6,300 AI matches | 6.8% | 5.2% |
| Cards outside 35-65% win rate | 24 | 3 |

## Pace, spells and tower troops (owner's rules, November 2026)
- **Elixir:** 1 every 2.2s at 1x (`ELIXIR_SECS` in `src/sim.js`). Clash Royale uses 2.8s; this keeps battles moving.
- **Spells follow Clash Royale's cost-to-power curve,** scaled to this game's 1500-HP towers. `src/data_user.js` enforces it on every spell, including future news arenas:
  - 2 elixir: about 200 damage, or a 1s stun.
  - 3 elixir: about 340 damage, or a 1.8s stun.
  - 4 elixir: about 520 damage (Fireball tier).
  - 6 elixir: about 1,150-1,230 in a small area (Rocket tier). Five arenas have one: IPO Rocket, Asteroid Strike, Drone Strike, Hollywood Explosion, Backdraft.
  - Barrages, clouds, pulls and rage durations follow the same tiers. Cheaper stuns are shorter.
- **Tower troops** have an arena-specific shot: `towerFx` per theme, for example poison darts in Bio Lab, splash bricks on the Construction Site, sedative pills in the hospital, burning rockets on Bonfire Night. The FIGHT banner names it. **Tower shots never stun** (owner's rule): the engine ignores a `stun` in `towerFx`.
- **The owner's explicit card changes** live in `src/data_user.js`. It loads after the generated tuning, so the auto-tuner never overrides them.
- **Card backs:** hold any card in the deck builder and it flips like a flashcard, showing elixir, damage, health (radius for spells), a one-line summary and the Champion ability.

## Arenas, decks and the Trophy Road
- **16 arenas.** The original 11 professions plus Sports Stars, Artists, Actors, Influencers and a Zoo.
- **Every arena has 20–23 characters and 4 spells.** The deck is 6 characters + 2 spells with at most one Champion. Each arena remembers its own deck, and Mix & Match builds a 6 + 2 deck from every unlocked card in the game.
- **Trophy Road.** Every card from the first three rounds of design is available from the start (15–18 characters + 4 spells per arena). On top of that, each arena has 5 brand-new characters that unlock at 🏆 100 (rare), 300 (rare), 600 (epic), 1000 (epic) and 1600 (Legendary), 80 in total. A win is worth 25 + 5 per crown and a loss costs 15. The end screen announces new unlocks.
- **AI decks.** Rookie plays the starter deck. Knight builds a random deck from cards up to 300 trophies ahead of you. Champion uses the whole pool.

### The Pub (player request)
Requested by the player: Beer Belly Barry (England shirt, Champion, Belly Bounce), The Drunk (spilled pints leave beer puddles that make ground troops slip over), the Karaoke Machine (a building that makes nearby enemies sing instead of fighting), Pub Quiz (a stun spell), the Rolling Keg (the arena's Log) and Buzz Ball Attack (neon cans lobbed from the King Tower that splash colour and make enemies drunk: they stagger, slow down and miss a third of their attacks). Also: Bouncer, Pub Landlord (last orders sends enemies home), Darts Champ (180s), Pool Shark, Barflies, Kebab Van, Glass Collector, Bar Brawler, Stag Do, Hen Party, Pub Dog, Fruit Machine, Happy Hour, and unlocks The Regular, Sunday Roast Chef, Folk Fiddler, Brewery Dray and the Legendary Pub Ghost.

### The Palace (player request)
Dictators and despots, loosely based on history but only on their vanity and famous anecdotes: no real modern leaders, symbols or atrocities. The Supreme Leader (Champion, Cult of Personality), the Little Emperor (hand in coat, grows with every kill), Dictator for Life (crossed the Rubicon, so he swims the river), Consul Horse (Caligula's horse), the Fiddling Emperor (fire aura while he plays), the Sun King (heal aura), Generalissimo (awards himself medals and grows), Propaganda Minister (leaflets confuse), Secret Police, Palace Guard, Giant Golden Statue (everyone bows to it), Rubber-Stamp Parliament, Royal Food Taster, Military Parade, Parade Tank, Yes Men; spells Rigged Election, Mandatory Rally, Five-Year Plan, Birthday Fireworks; unlocks Court Jester, State TV Anchor, Palace Balcony, Golden Limousine and the Legendary Eternal Leader.

### Spells from the King Tower
Spells that are thrown or fired (pans, tomatoes, fireballs, footballs, basketballs, paint, water bombs, banana peels, lawsuits, the drone and buzz balls) are launched from the caster's King Tower: the king winds up and throws, and the spell arcs across the arena. Spells that come from the sky (asteroids, lightning, giant gavels, cages) still drop from above. Mark a spell with `launch:true` to opt in.

### Mechanics added with the expansion
Bouncing shots, red cards that send a troop back to its own king tower, swimmers that ignore the bridges, fear (runs home), shrink, stone and ice freezes, invisible-box traps, lassos and yanks, rewind, cloning, splitting slimes, mystery-box random spawns, elixir refunds on death, regeneration, lifesteal, taunting troops, cement trails, a child star that grows up mid-battle, and flaming kick-rolls.

## November 12 changes (owner's list)
- **Bonfire Night retired.** `src/data_user.js` removes it from `THEMES` and hides its cards. The Hot Dog Seller (range 6, hit speed 1.7) moved to Hell's Kitchen.
- **Card changes:**
  - Squirrel spell costs 2.
  - Referee: 1000 HP, red card every 10s.
  - Slam Dunk: -25% damage.
  - Great Dane: 4000 HP.
  - Space Dog: 900 HP.
  - Foul Ball: radius 3.
  - Security Camera: hit speed 1.5.
  - Drone Strike: radius 2.5.
  - Legal Eagle: hit speed 1.5.
  - Tower Crane: hit speed 2.
  - Rolling Pin: 275 damage.
  - Dachshund: range 2.5.
  - Pub Quiz: 140 damage.
  - Black Cat: hit speed 1.
  - Parade Tank: 3400 HP, 150 damage per second.
  - Billionaire Blimp: hit speed 2.1.
- **Whale Investor rework:** 7 Broke Bucks, hit speed 2. On death it steals 1 Broke Buck from the opponent (`death.steal`).
- **Sumo Champion's Belly Deflect** also bounces a damage, stun or freeze spell back at the caster's King Tower (`o.spell` in `areaDamage`). The AI taps it when an enemy spell is about to land on the Sumo.
- **Mini Doughnuts** no longer drag their prisoner around: a trapping doughnut is skipped by collision pushes.
- **AI tournaments** (`src/aitour.js`): you against 7 AI opponents in a knockout (quarter-final, semi-final, final). The AI plays at Knight, then Knight with extra elixir, then Champion. It uses the menu's arena, mode and your deck, and there are no trophies.
- **A different soundtrack per arena:** `MUSIC_STYLES` in `src/ui.js` sets each arena's chords, tempo, instruments, groove, bass, swing and arpeggio, and the melody is generated from the arena id. New news arenas get a style picked from their id.

## Performance and movement rules (November 2026)
- **No portrait builds during a battle.** Your deck's card portraits are built before the fight starts (`readyDeck`). The menu's portrait queue (arena kings, collection cards) waits until the battle is over. Each portrait is a full-detail model render, and building them mid-fight caused 0.1-2s freezes.
- **Battle models are lighter.** Primitives use about 60% of the segments (`GEO_LO`, portraits switch it off) and surface-net bodies use a coarser cell. Tiny parts get no outline. Meshes on the same joint whose materials differ only in colour are merged, with the colour moved into vertex colours (`mergeRigid`). The arena dropped from about 100 draw calls to about 50.
- **Cheaper shadows.** PCF at 1536, re-rendered every other frame. Phones with a 2x or sharper screen skip MSAA. Graphics switch to Smooth automatically if the average falls below about 40 fps over 90 frames.
- **Troops are drawn bigger than their hitbox** (`visScale`): +20% for everyone, +32% for tanks, tower-chasers and Champions, +10% for swarms of 4 or more. Gameplay sizes are unchanged.
- **Online smoothness on wifi.** Every snapshot carries the host's clock. The guest buffers snapshots and plays them back on its own clock, 0.1-0.35s behind the newest. The delay grows with the measured jitter, and playback speeds up or slows down slightly to hold it. Projectile speeds come from the host clock and the next buffered snapshot, and extrapolation stops after 0.25s without news. Test it with `?net=local&lag=60&jit=150&stall=0.08`, which simulates a patchy link in the two-tab test.
- **No jitter.**
  - A troop at a bridge mouth never steps back to line up with its lane.
  - On the bridge it walks straight to a target on the same half.
  - Collision pushes are summed, softened and capped per step.
  - Drawn positions are smoothed.
  - A troop that picks a side to go round a slow ally keeps that side for 0.6s.

## Career Ladder, Career Academy and tournaments (November 2026)
The owner's rule: **the main game must never feel like a lesson.** The learning sits in its own section (the Academy), and even there it is collected as a reward, never set as homework.
- **Career Ladder** (`src/career.js`). Every battle pays a Pay Packet: copies of cards from that arena (weighted towards your deck) plus 💰 Wages. Copies and Wages promote a card one rung: Intern, Trainee, Junior, Senior, Lead, Manager, Chief (levels 1-7, +8% health, damage, healing and shields per rung, `LV_STEP` in `src/sim.js`). Rarer cards need fewer copies. At match start each team's cards are cloned at their level (`cardFor`), so the engine and the balance tools are unchanged at level 1. The AI's level is half the trophy standard and half your deck's average, one rung down on Rookie and one up on Champion.
- **Play a Friend deck picker.** After joining, both players see their own deck for the host's arena (built only from cards they have unlocked) and edit it. The guest taps READY, and START appears for the host only then. The host can tick ⚖️ Equal card levels.
- **Tournament** (`src/tourney.js`). An organiser device (a teacher's laptop or the class screen) creates a code and shows the bracket. It plays no matches. Players join with the code; the organiser shuffles them into pairs (odd numbers get a bye) and winners go through until one champion is left. Each pairing plays an ordinary friend match in its own room. Coordination is small JSON messages over the MQTT relays, with the full state re-sent every 2s. Draws are decided on tower health. A player who disappears for 45s loses by walkover, a dropped connection with both players still present replays the match, and the organiser can tap a name to award a stuck match. Equal levels are on by default.
- **Career Academy** (`src/academy.js`, `src/data_academy.js`). There are four shifts per arena, each unlocking the next:
  - **First Day:** take a tower in 2:00.
  - **Hold the Line:** survive 1:30 against a boosted AI.
  - **Tight Budget:** 18 Broke Bucks for the whole shift against weakened towers.
  - **Boss Fight:** a giant 6,000 HP Champion.

  Each shift earns 1–3 stars. A first clear pays a big packet and opens one section of that arena's **Job File**, a collectible staff dossier: what the real job is, its skills, how people get into it in the UK, and a "did you know?". The Academy AI matches your deck's level, so shifts are skill puzzles.

## Play a Friend (online)
One phone creates a room (a code like `BAKO42`), the other joins with it. The room creator's phone runs the real battle as team 0; the friend's phone runs no simulation at all. It sends its card plays, Champion taps and emotes to the host, and draws a mirrored copy of the host's battle from snapshots sent about 12 times a second, so both players see their own towers at the bottom. One-shot effects (bursts, rings, callouts, sounds, feed lines, damage numbers) are recorded on the host while the simulation runs and replayed on the friend's phone. The host's arena and mode are used; each player brings their own deck. Friendly matches never change trophies. Transport is Trystero (vendored in `vendor/trystero.min.js`, bundled from npm with esbuild). Both phones join room `room-CODE` on two independent families of free public signalling servers at once: about 10 Nostr relays and 5 WebTorrent trackers. Whichever reaches the other phone first wins, and the friend's phone ignores the same host arriving over the second network (matched by session id). After the handshake the battle runs over a direct WebRTC data channel, with no server involved. The game first used the PeerJS public broker, a single server known for outages, which left friends stuck on "Connecting…". `src/net.js` holds all of it; `?net=local` swaps in a BroadcastChannel transport so two browser tabs can play each other in tests.

Joining has to survive real phones:
- **Invite links.** 📤 SEND INVITE shares `…/jobless-royale/?room=CODE`. Tapping it opens the game and joins straight away. Typing the code still works.
- **The host's phone sleeping.** The friend keeps looking for as long as they stay on the screen, and connects as soon as the host's app is back. Both screens show a live count of the online servers they reach, so a dead connection is never silent.
- **Friend drops in the lobby.** The room stays open for them to rejoin.
- **Different versions.** `build.py` stamps a `BUILD` id into the page and writes `version.txt`. On a mismatch, whichever phone is out of date reloads itself into the same room (`?room=CODE` for the friend, `?host=CODE` re-opens the room for the host). A session flag stops reload loops, and the service worker revalidates the page so a reload really fetches the new version.
- **Relays.** Trystero's STUN servers plus the PeerJS TURN relays. If the friend has no direct link after 7 seconds (typical when both phones are on mobile data and the free TURN relay is down), the game falls back to relaying every message through three public MQTT brokers at once (EMQX, HiveMQ, Mosquitto, over secure websockets). It uses a tiny built-in MQTT client and drops duplicate messages. A keepalive spots a friend who has gone; gaps caused by this phone freezing are ignored. `?mqtt=ws://…` points at a local broker for tests.
- **Inside the claude.ai page,** WebRTC is blocked, so the online screen links to the GitHub Pages app instead.
- `?nostrrelay=ws://…&torrentrelay=ws://…` points the game at local signalling servers for testing; giving only one tests that network alone.

## Game modes
Classic, Rush Hour (triple elixir), Sudden Death (first tower wins), Chaos (power orbs everywhere and a random arena event every 20s), and Mix & Match (a 6 + 2 deck from every card you have unlocked, one Champion maximum).

## Readability
- Health bars on every troop, with a crown on Champions.
- Status icons above troops: stun, freeze, stone, boxed, dancing, sleep, fear, shrink, slow, poison, charm, shield, rage, giant, tagged, taunting.
- Name tags when a troop lands.
- An event feed for big moments (executions, takeovers, power orbs, towers).
- Hold any card to read what it does.
- Team-tinted ink outlines.

## Rendering
Three.js r128. Procedural models built from smooth lathe and capsule shapes, merged per rigid part to keep draw calls down, with inverted-hull ink outlines. Real soft shadow maps, procedural stone, shingle and banner textures, and a shader-animated river per theme. The **Smooth** quality setting drops shadows and outlines, and the game switches to it automatically if a battle runs below 30 fps.

## Road to publishing
- **Art ceiling.** Everything is built from code-generated shapes, so there are no texture-painted, rigged character models. Matching Clash Royale's art means commissioned or licensed 3D models and animations, most likely in Unity or Godot. The card data and rules in `src/data.js` and `src/sim.js` port across directly.
- **App stores.** This HTML build can be wrapped with Capacitor or Cordova for iOS and Android as a first release.
- **Before launch.** Real-device performance testing, balance passes with real players, sound effects and music (the current sounds are synthesized placeholders), accounts and online multiplayer if wanted, and an IP check that no names or likenesses resemble real brands or people.

## Animation
- **Anticipation, strike, recovery.** Melee troops wind up *before* the hit lands (driven by the attack cooldown), then snap through a fast strike with a body twist, a forward lunge and an eased follow-through. Throwers draw back and hurl over the top, shooters recoil, slammers rise onto their toes and crash down.
- **Weight.** Stride length scales with speed, the hips sway and the torso counter-twists, and heavy troops kick up dust and shake the camera with each footstep. Champions land with a shockwave and a moment of slow motion.
- **Reactions.** Units recoil away from the blow with a squash, stunned troops wobble, scared ones flee with their arms up, flyers bank into turns and dive to attack, vehicles back up before ramming and lean through corners.
- **Deaths and destruction.** Defeated troops are flung away from the hit, tumble, bounce and poof. Towers explode into physical debris with slow motion and a camera punch. Big hits trigger a hit-stop, white impact flashes and floating damage numbers.

## Audio
Soft, rounded sound effects (thuds, whooshes, chimes) replace the old square-wave beeps. The built-in theme is generated live with Web Audio: a 16-bar loop of groove, an 8-bar call-and-answer hook, then a 4-bar breather with no lead, so it never nags. Each arena plays in its own key, the menu has a calmer version, and battle music speeds up for double elixir and overtime. **Sound** and **Music** toggles sit on the menu and the pause screen, and are remembered.

## The 13 tiers (owner's list, December 11 2026)
The game is now a trophy ladder of 13 arenas, defined in `src/data_tiers.js` (loaded after every other data file):
1 Supreme Court (0) · 2 Wall Street (200) · 3 Dog Park (450) · 4 FBI Headquarters (700) · 5 General Hospital (1000) · 6 Hell's Kitchen (1300) ·
7 Construction Site (1600) · 8 Grand Stadium (2000) · 9 Grand Gallery (2400) · 10 Food Hall (2800, new) · 11 Wild Zoo (3200) ·
12 The Palace Election (3600, The Palace and Election Night merged: dictating politicians) · 13 The Pub (4000).
- Every other arena is gone; cards not kept are `hidden`. Each arena's own cards are the owner's list plus extras that fit
  (Jungle Camp's fun cards and a few Ballpark cards spread across the arenas).
- Reaching an arena (your best-ever trophies, `peak`, passes its gate) unlocks its cards for **every** deck. `th.own` is an arena's own cards,
  `th.pool` is everything from Arena 1 up to it. Locked arenas show as grey tiles; the Trophy Road lists the arenas and their cards.
- ⭐ One legendary per arena (`chest:true`) only drops from Pay Packets once that arena is reached (about 7% of win packets; guaranteed after 30 packets without one).
- To change the ladder, edit `TIERS` in `src/data_tiers.js`: gate, own cards, starter deck (6 characters + 2 spells, open on arrival), legendary.

## Dog Park Defence (separate game mode, `src/td.js`)
An original tower-defence mode, unlocked by reaching the Dog Park. Critters (mouse, squirrel, rabbit, fox, raccoon, hedgehog, badger,
Giant Goose, Mega Goose) walk the path to the picnic in layers: each layer knocked off pays $1 and reveals the smaller critter inside.
Sneaky critters wear leaf costumes and need a dog that can spot them; hedgehogs ignore blunt hits, badgers ignore sharp ones.
Four dogs (Cavalier, Golden Retriever, Space Dog and the mode-exclusive Jackpoo), each with three upgrade paths of four tiers:
one path may go to tier 4 and one other to tier 2. 40 rounds then Freeplay; three maps, four difficulties; finishing pays Wages to the main game.

## December 13 changes (owner's list)
- Mix & Match is gone. **Draft** (`src/draft.js`, unlocks at Wall Street) replaces it: eight picks of two cards (1 Champion pair, 5 character pairs, 2 spell pairs);
  you keep one, the AI gets the other; both sides play at your usual level. Online and AI tournaments don't draft (they play Classic).
- Balance: Judge hit speed 1.6s, IPO Rocket radius 2.1, Raging Bull 1620 HP (nerfs); Court Usher hit speed 1.0s, Legal Eagle speed 1.6, Market Crash 254 damage (buffs).
- Dog Park Defence: added the Corgi (bark shockwave that shoves critters back; herding; corgi pups that charge up the path) and the Great Dane
  (leaps onto crowds and stomps; growl slows; Alpha/Pack Leader aura lets nearby dogs pop armoured critters). Dogs are now the real 3D models
  rendered as 16-direction sprites (idle, wag, bite, run) that turn to face targets, hop when they attack and bounce in when placed; critters scurry,
  flash when hit and burst into fur; geese flap; round banners, screen shake, upgrade sparkles. Harder: quicker critters, bigger rounds, fewer lives.
  Balance check: a bot that buys four dogs before upgrading clears Medium with about half its lives; on Hard it falls between rounds 23 and 40.

## Same phone: 2 players on one device (`src/duo.js`)
- The menu button **📱 SAME PHONE** opens a setup screen.
  - Blue plays their current deck for the selected arena.
  - Red's deck can be Random (from that arena's cards), Same as Blue, or the arena's Starter deck.
  - Both sides play at Blue's average card level.
  - The selected game mode is used; Draft plays as Classic here. No AI, no trophies, no pay packet. Rematch keeps the same decks.
- Layout:
  - Blue's hand panel is at the bottom as usual.
  - Red's panel is the same panel drawn rotated 180° at the top, in place of the top bar (`TOPH=PANH` when `G.local2`).
  - The pause button and clock sit at the left end of the river.
  - The camera looks more steeply down (74° instead of 54°) so both halves read fairly.
- Input (`ui.js`):
  - Each finger is tracked by `pointerId`. Blue's card pick and drag live on `G.sel`/`G.drag`, Red's on `G.p1`.
  - Red's touches are mirrored (`flipP`) before hit-testing the panel, the tap button and the hold-to-read card info.
  - A touch on the arena belongs to whoever has a card picked; if both or neither do, it goes by which half of the screen it is on.
  - Each player has their own ghost preview and red no-deploy zone (`GZ[team]`).
- Banners and the kill feed say Blue/Red instead of You/Enemy.

## December 27 changes (owner's list)
- Balance (`src/data_user.js`): Camera Op costs 2 and hits every 1.5s; Tell-All Hut 2000 HP; Security Camera 1000 HP; Sniper 320 HP;
  Greyhound costs 2 and dashes every 6s; Raging Bull 1500 HP; Loan Shark heals 70% of the damage it deals.
- IPO Rocket charges up: it costs 6, but if you have more Broke Bucks it spends them for a bigger rocket.
  6 → 1000 damage, 7 → 1230, 8 or more → spends 8 for 1500 (`sp.tiers`, handled in `playCard`).
- Raging Bull sits out Rage mode (`MODE_BANS` in `src/sim.js`). A deck with it gets a troop from the arena's starter cards instead, for that battle only.
- New card **Police Officer** (Supreme Court, 5 Broke Bucks, epic): 750 HP, 150 damage a hit, 1 hit a second, ground troops only.
  Every 3rd hit is a taser (double damage plus a 1s stun, `onHit.crit[3]`). When it dies its hat drops: 300 damage and a 1.5s stun to enemy troops within 5 tiles (`death.stunR`, changed Dec 29 from a 3-tile 0.5s stun with no damage).
- Draft reworked (`src/draft.js`). Every card in the game is in the draw, locked cards and chest legendaries included, and Draft is open from the start.
  You make 8 picks from three cards at a time: 4 for your own deck and 4 for your opponent's. Your deck is your 4 plus the 4 they picked for you.
  Online with a friend: pick Draft before creating a room. Both players draft at once; the host combines the picks, shows both decks and starts the battle at equal levels.

## December 26 balance (owner's list, `src/data_user.js`)
- Nerfs: Dachshund 730 HP; IPO Rocket radius 2; Corgi Squad hit speed 1.2s; Raging Bull charge hits for 1.5x (was 2x); Court Usher hit speed 1.1s; Crypto Bro 260 HP.
- Buffs: the SQUIRREL! decoy has triple health (1500); Crypto Bro's TO THE MOON coins do 12x damage (was 4x); Sniper range 7.5 tiles.

## December 13 changes, part 2: harder Dog Park Defence
- New map **The Allotments** (Expert): two entrances, two paths that meet at the picnic. Critters take turns between them; +250 start cash.
- New critter **Mole**: spends 2.2s of every 3.6s underground, where nothing can hit it except dug holes (traps). It shows as a moving molehill.
- Round modifiers in `TD_ROUNDS`: `~` sneaky (camo), `!` acorn helmet (each layer takes 2 hits), `+` regrow (grows back a layer after 3s unhit). Children inherit them.
- Geese HONK every 7s (Mega Goose 5s), stunning dogs within 90 for 1.6s.
- Powers: each dog type gets a power button once one of them reaches a tier-3 upgrade (keys 1–6, with a cooldown, only while a round runs):
  Royal Feast, Stampede, Treasure Dig, Tornado, Orbital Strike, Quake.
- Each dog counts its pops (shown in the upgrade panel).
- Four difficulties: Easy (150 lives), Medium (80), Hard (40), Chaos (1 life). Prices and critter speed rise with each.
  Winning gives a 🥉🥈🥇💎 medal per map, shown on the map buttons.
- Start cash $650; round bonus $120 + round.
- Balance check (bot that buys four to nine dogs, upgrades and uses powers): Easy clears The Dog Park without a leak.
  Medium is about a coin flip (one win with 57 lives, one loss at round 29). Hard and The Allotments on Medium stop it around round 20.

## November 29 changes
Sumo Champion hit speed 1.3s; Star Striker 820 HP; Energy Drink radius 4.5; Tennis Ace range 5; Linebacker hit speed 1.7s; Ice Bucket 60 damage; Slam Dunk 259 damage (all in `src/data_user.js`).

## News arenas
A new topical arena is added every week (see `UPDATING.md`).
- 2026-10-27 · **Election Night** (Politicians) · midterm election week: The Candidate (Stump Speech), Campaign Bus, Filibuster Senator, Spin Doctor, Lobbyist, Fact Checker, and the Legendary Incumbent.
- 2026-10-29 · **Ballpark** (Baseball Players) · World Series week: The Slugger (HOME RUN!), Groundskeeper's Mower, Umpire, The Closer, Hot Dog Vendor, Tarp Crew, T-Shirt Cannon, and the Legendary Hall of Famer.
- 2026-10-31 · **Fright Night** (Scare Actors & Ghost Hunters) · Halloween: The Head Scare Actor (JUMP SCARE!), Haunted Hayride, Vampire Actor, Jump-Scare Coffin, Fortune Teller, Bedsheet Ghosts, Rolling Pumpkin, and the Legendary Headless Horseman.
- 2026-11-07 · **Bonfire Night** (Fireworks Display Crew) · Bonfire Night displays back across the UK: The Display Master (ROMAN CANDLE), Fuse Lighter, Catherine Wheel, The Bonfire, Safety Officer, Drone Light Show, Toffee Apple Van, and the Legendary Grand Finale.
- 2026-11-14 · **Server Room** (IT Support) · the global email and chat outage: The Sysadmin (OFF AND ON AGAIN), Help Desk Interns, Penetration Tester, The Firewall, Swivel Chair Racer, The Office Printer, Reply All, Blue Screen, and the Legendary Network Wizard.
- 2026-11-21 · **Jungle Camp** (Jungle Reality TV Crew) · the jungle reality show is back: The Jungle Host (CRITTER TRIAL!), Camp Rats, Trial Chef, Vine-Swinging Stunt Double, Soap Star, The Tell-All Hut, Gunge Bucket, The Public Vote, and the Legendary Jungle Monarch.
- 2026-11-28 · **Black Friday** (Shop Workers) · Black Friday sales: The Store Manager (BUY ONE GET ONE FREE), Bargain Hunters, Trolley Dasher, Self-Checkout, Price Gun Clerk, Store Mascot, Runaway Trolleys, Shutters Down, and the Legendary Shopping Centre Santa.
- 2026-12-05 · **Sorting Office** (Postal Workers) · the Christmas parcel rush: The Head Postie (SIGN HERE!), Seasonal Posties, The Yappy Dog, "Sorry We Missed You", Post Box, Sorting Machine, Return to Sender, Parcel Avalanche, and the Legendary Golden Postie.
