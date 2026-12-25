# Roadmap

Ordered by value within each lane. Check an item off when it is merged with
tests. Rules and architecture are in `DESIGN.md`.

## Core gameplay (`src/core/`)

- [x] **Hazards and losing.** Seeded rocks and gaps on the slope. Hitting one
      ends the run and loses the unbanked snowball. A burst clears it, and a big
      enough snowball crushes a rock. Adds a
      `wrecked` phase, a `crash` event and a restart.
- [x] **Difficulty curve.** Speed and hazard density rise with distance, always
      leaving a gap that can be cleared.
- [x] **Bamboo combo.** Bamboo shoots to catch in the air raise a score
      multiplier, which resets if the panda lands without catching one.
- [x] **Local best score.** A small storage interface in core, backed by
      `localStorage`, that still works when storage is blocked.
- [x] **Medals and run stats.** Score goals and totals for the game-over screen.
- [x] **Pause.** A run freezes when the tab is hidden, until the next press.
- [x] **Close calls.** Extra points for bursting at the last moment.
- [x] **Golden bamboo.** A rare catch that makes the next snowballs grow fast.
- [x] **Goals.** Three at a time out of 21, kept between visits.
- [x] **Wardrobe.** An outfit for each rank, chosen between runs.
- [x] **Endless goals and ranks.** New goals after the first 21, and eight titles
      earned by finishing them.
- [x] **Zones.** Four kinds of slope that repeat, each with its own hazards.
- [x] **Furthest distance.** Saved, and announced when a run passes it.

## Art and juice (`src/render/`, `src/ui/`)

- [x] **Burst feedback.** Snow particles, a short screen shake and a floating
      points label, scaled by snowball size. Honours reduced motion.
- [x] **Title, game-over and pause screens.** Start and restart with the same
      one button. Game over shows score, best, medal and run totals.
- [x] **Panda animation.** Waves on the title, squashes on landing, dizzy face
      on a crash, happier face as the snowball grows.
- [x] **Readable slope.** Rocks that can be crushed look cracked and pale, ones
      that cannot are dark and outlined, and the snow meter marks the size needed.
- [x] **Sound.** Rolling rumble and effects made with Web Audio, plus a mute
      button that is remembered.
- [x] **Changing sky.** Dusk, night with an aurora, dawn and day as a run goes on.
- [x] **Music.** A quiet synthesised loop that gains layers with the combo.
- [x] **Milestone moments.** A banner when a run passes a medal or the best score.
- [x] **Tension.** A nearly full snowball trembles, cracks and glows, and a
      heartbeat quickens.
- [x] **Speed and crowd.** Wind streaks as the slope gets faster. Snowmen and
      cubs on the far hill, who cheer big bursts.
- [x] **Medal art, hint backing and phone vibration.**
- [x] **Show core's second round.** Golden bamboo, goals, close calls, zones
      and a flag at the furthest distance.
- [x] **Ranks, a closer camera on phones, and heavier snow among the crevasses.**
- [ ] **Installable game.** An app icon and manifest, so it can live on a phone's
      home screen.

## Other pages

- [x] **The Singing Street**, a street that plays carols (`holiday/`).
- [x] **Home page** with a snow globe for each page (`home/`).
- [x] **A Long Winter's Nap**, a fireside screensaver (`fireside/`).
- [x] **Paper Snow**, a table to cut paper snowflakes on (`paper-snow/`).
- [x] **The Grand Humbug**, twelve nights of deduction puzzles (`grand-humbug/`).
- [x] **The Tinsel Line**, a toy train set to build and ride (`tinsel-line/`).
- [x] **Please Stop Sending Birds**, a comic story in letters (`stop-sending-birds/`).
- [x] **Shoebox Winter**, a box where everything reacts to everything (`shoebox-winter/`).
- [x] **Has Anybody Seen Gerald?**, a crowded picture to find people in (`seen-gerald/`).
- [x] **Enter, Pursued by a Goose**, a shadow puppet theatre (`pursued-by-a-goose/`).
- [x] **A Partridge in a Par Three**, crazy golf in twelve holes (`par-three/`).
- [x] **The Elephant in the Room**, a present-swapping party (`elephant-in-the-room/`).
- [x] **Not Even a Mouse**, a tiptoe puzzle through a sleeping house (`not-even-a-mouse/`).
- [x] **Some Assembly Required**, a workbench for wind-up toys (`some-assembly-required/`).
- [x] **More of Gravy Than of Grave**, a card game about haunting misers (`more-of-gravy/`).
- [x] **The First No L**, a picture book of puzzles about one letter (`first-no-l/`).
- [x] **The Aunts Go Marching**, tower defence against being kissed (`aunts-go-marching/`).
- [x] **Ding Dong Merrily on High Score**, a pinball table (`merrily-on-high/`).
- [x] **Do You Hear What I Hear?**, a village telephone exchange (`do-you-hear/`).
- [x] **You Better Watch Out**, driving lessons in a flying sleigh (`watch-out/`).
- [x] **While Shepherds Washed Their Socks**, a sheepdog game in a manuscript (`socks-by-night/`).
- [x] **God Rest Ye Itchy Gentlemen**, picture puzzles in knitting (`itchy-gentlemen/`).
- [x] **Yonder Peasant, Who Is He?**, a text adventure (`yonder-peasant/`).
- [x] **Hark! The Herald Angels Swing**, a rhythm game (`herald-angels-swing/`).
- [x] **I Wished It Could Be Christmas Every Day**, a time loop (`every-day/`).
- [x] **Snow on Snow on Snow**, a counting game (`snow-on-snow/`).
- [x] **Wreck the Halls**, a demolition game (`wreck-the-halls/`).
- [x] **Ten Lords A-Leaping to Conclusions**, herding lords by honouring them (`lords-a-leaping/`).
- [x] **They Grow Up So Fast**, the first New Year’s page: a year to bring up (`grow-up-so-fast/`).
- [x] **New Year’s Resolution**, pictures to clear up and guess (`new-years-resolution/`).
- [x] **Should Auld Acquaintance Be Forgot**, a party of names to remember (`auld-acquaintance/`).
- [x] **Fa La La Lost in Translation**, a language to work out (`lost-in-translation/`).
- [x] **The Holly v. The Ivy**, a board game against the holly (`holly-v-ivy/`).
- [x] **Once in Royal David’s City Council**, a town to plan (`city-council/`).
- [x] **In the Bleak Mid-Printer**, a printer to mend (`mid-printer/`).
- [x] **The Mince Field**, minesweeper with animals who count differently (`mince-field/`).
- [x] **Cross Words**, crosswords made out of what everybody’s saying (`cross-words/`).
- [x] **The Second Hand**, ten quick jobs before midnight (`second-hand/`).
- [x] **Tin Omens**, tin to turn until its shadow is something (`tin-omens/`).
- [x] **Everybody In**, a family photograph every ten years (`everybody-in/`).
- [x] **I Saw Three Ships and a Near Miss**, lines to draw for ships (`three-ships/`).
- [x] **We Three Kings (The Fourth’s a Beermat)**, patience with a pack that’s got bits missing (`we-three-kings/`).
- [x] **Going, Going, Gold**, an auction where the faces give it away (`going-gold/`).
- [x] **Baby, It’s Coal Outside**, a digging game (`coal-outside/`).
- [x] **Away in a Mangle**, folding puzzles in a laundry (`in-a-mangle/`).
- [x] **Upgrades across the finished pages.** See the changelog.

## Tests and CI (`tests/`, `.github/workflows/`)

- [x] **CI workflow.** Run lint, typecheck, tests and build on every pull
      request and on `main`.
- [x] **Browser smoke test.** Playwright loads the built game, presses the
      button and checks that the score changes with no console errors.
- [x] **Simulation tests.** Seeded bots play thousands of steps to check that
      every hazard can be cleared and that patience outscores button mashing.
- [x] **Whole-game browser flows.** Title, run, crash, restart, pause, mute and
      saved best on a fake clock, plus text that stays on screen at small sizes.
- [x] **Bug found by tests:** the restart prompt ran off the sides of a 320 px
      wide screen in wide fonts. Fixed in `src/ui/style.css`, art's file.
