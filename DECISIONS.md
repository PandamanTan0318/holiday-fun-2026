# Decisions

- **One button, push your luck.** It is learnable in one press and works the
  same on keyboard, mouse and touch. The same press banks points and dodges, so
  a single input still creates a real choice.
- **Quadratic burst points.** With linear points, mashing would be as good as
  waiting and there would be no tension.
- **No game engine.** The game needs circles, a slope and some particles. Canvas
  2D covers that with nothing to download and nothing to learn.
- **Screens in the DOM, not on the canvas.** Text stays sharp, accessible and
  easy to style.
- **TypeScript 6.0, not 7.** typescript-eslint 8 supports TypeScript below 6.1
  only. Upgrade when it supports 7.
- **Fixed simulation step.** Results do not depend on the display's refresh
  rate, which also makes tests and seeded replays reliable.
- **`src/main.ts` belongs to core.** `CONTRIBUTING.md` does not assign it, and
  one owner avoids conflicts over the wiring.
- **The skeleton went straight to `main`.** The repository was empty, and Andrew
  chose this over a bootstrap pull request.
- **Unit tests may sit beside the code.** Each lane can then test its own files
  without editing another lane's folder. `tests/` holds cross-lane, simulation
  and browser tests.
- **The smoke test plays the built game.** It checks what players get, and it
  presses the button repeatedly so that a title screen will not break it.
- **Coverage is gated for core only.** Core is pure logic. Drawing is better
  checked in a real browser.
- **Big snowballs crush small rocks.** If every hazard had to be jumped, holding
  on would only ever mean waiting for the next one. Now a rock asks "am I big
  enough yet?", and crushing it raises the combo. In simulation, a patient
  player scores about twice as much as one who jumps everything.
- **Everything that screens need is in `GameState`.** Best score, pause and run
  totals live there, so render and ui need only the state and the events.
- **Every hazard can be cleared by construction.** The generator spaces them by
  the longest possible flight, instead of testing slopes and rejecting bad ones.
- **Medals stand in for winning.** An endless run has no finish, and fixed goals
  give new players something to reach before their own best score matters.
- **Nothing is drawn in front of the panda** except snowfall and the crash
  flash. Big bursts used to hide it at the best moment of a run.
- **Rock danger is shown by shape as well as colour.** Cracks against a dark
  outline still read for colour-blind players.
- **Effects keep no canvas and take their random numbers from outside.** That
  makes the juice testable without a browser.
- **All sound is synthesised.** No files to load or license.
- **Goals sit on top of the rules, not in them.** `step` knows nothing of goals;
  the session checks each result against them. Rules can then be tested without
  goals getting in the way, and goals can change without touching the rules.
- **Golden bamboo speeds up growth and nothing else.** It could have crushed any
  rock, but then "is it smaller than my snow?" would stop being the whole rule.
- **The home page is two snow globes.** Each shows its page with that page's own
  drawing code, so the menu cannot drift from what it opens.
- **The home page reads scores from browser storage itself.** It needs one
  number and one carol, which is less than loading the game to ask it.
- **Things in the fireside room are real buttons laid over the canvas.** Keys,
  screen readers, focus and hit testing then come from the browser.
- **The fireside has one room and a camera, not a phone layout.** A narrow screen
  looks around by dragging, and drifts by itself when left alone.
- **Finds light bulbs on the mantel.** The room counts them itself, so nothing
  that looks like a game has to sit on top of a screensaver.
- **Paper Snow cuts real outlines, not pixels.** Pieces that come loose can then
  fall, a cut that would leave the snowflake in pieces can be refused, and it
  prints sharply. That needs polygon clipping, which is easy to get subtly
  wrong, so it uses `polygon-clipping`.
- **A paper snowflake is saved as its cuts.** The same short text undoes, reopens,
  hangs in the window and travels in a link, with no server.
- **Paper Snow shows no preview of the snowflake.** Not knowing until it unfolds is
  the point of a paper snowflake. It can be folded back up and cut further.
- **Every night at the Grand Humbug is generated, then checked.** The generator
  tries every group of guests against what was said and keeps only cases with one
  answer, so none are guesswork. The night's number is the seed, so everyone gets
  the same cases and nothing but the number needs saving.
- **A wrong accusation is answered with the statement that breaks it.** That
  teaches the puzzle better than a hint, and gives away nothing about who did it.
- **Hats at the Grand Humbug are never the colour of a guest.** What guests wear is
  evidence, so it has to be seen at a glance.
- **The Tinsel Line is in 3D, with three.js.** Riding a train you built is the point
  of the page, and that needs a camera that can go anywhere. Only that page loads it.
- **Points on the Tinsel Line change behind each train.** The train then visits the
  whole layout without anyone having to work the points, and they can still be
  thrown by hand.
- **Track is laid by drawing.** Curves, points and crossings follow from which
  squares are joined, so there are no pieces to choose or turn.
- **A train remembers the squares it is on.** Wagons follow the way the engine took,
  also after the points have changed or the train has turned back.
- **The Tinsel Line draws a plainer picture without a graphics card.** Half the
  sharpness and no shadows is about six times quicker there, and keeps it playable.
- **Please Stop Sending Birds saves only which replies were sent.** The day, the
  house, the letters' postscripts and the endings on offer all follow from that
  list, so going back to an earlier day is just a shorter list.
- **Every present in Please Stop Sending Birds is really drawn.** All 364 of them,
  and the cows, are in the house by the twelfth day. The joke is the number, so it
  has to be seen. Each figure is painted once and then copied, which keeps it quick.
- **Going back a day loses nothing until another letter is sent.** Readers looking
  for other endings can look around first.
- **Shoebox Winter has rules for things, not for finds.** Heat, wet and contact do the
  work, so whatever somebody builds behaves, and the 24 finds are only names for what
  can happen anyway. Its first box has a cold fire and a tree without a star, so that
  the first two things to do are plain to see.
- **Nobody in the shoebox can come to harm.** Folk that touch fire hop off covered in
  soot, and ice keeps them until it melts. It is a toy, and people will try.
- **Coal burns for ever, and wood does not.** A fire that lasts is needed for most
  experiments, and water puts it out.
- **Everybody lost at the market is the only one who fits.** What was said at the
  booth is written by hand, with the traits it mentions beside it. The crowd is
  generated round them, and anybody who would answer to one of the descriptions is
  sent back. Half of those who nearly do are there on purpose.
- **Nobody lost is ever out of sight.** Spots behind stalls, trees and the carousel's
  roof are ruled out, and whoever stands in front of one is moved on.
- **A wrong guess at the market costs nothing.** Everybody has something to say, and
  poking people is half the fun.
- **An evening is only its number.** The crowd follows from it, so only who has been
  found needs saving.
- **Every knot in Knot Before Christmas is laid flat before it is tangled.** The
  clips are scattered, wired without crossings and only then thrown into a ring,
  so no box can be impossible, and the cat always has somewhere to bat a clip.
- **A clip lying on a wire counts as tangled.** Otherwise wires could be hidden
  along one another and pass for untangled.
- **The browser tests run in a subfolder.** GitHub Pages serves the site from
  `/holiday-fun-2026/`, so a link that only works from the root fails a test.
- **The panda game's home button hides during a run.** The whole screen is the game's
  one button, so a hurried tap could otherwise throw a good run away. A run is short,
  and the button is there as soon as it ends.
- **The plays at the shadow theatre wait for the puppeteer.** A line ends when what it
  asks for has happened on the stage, however long that takes and whatever else goes on
  meanwhile. Only the goose is impatient.
- **Roses are for what nobody asked for.** Following the script gets the play finished,
  and the seven liberties are the reason to do it again. The review names one that was
  missing, so there is no list to tick off.
- **Puppets are paths, pinned together.** Each part swings on its own spring, so one
  drag makes a whole performance, and no movement had to be drawn.
- **Nothing on the golf course is left to chance.** It moves in fixed steps and every
  bird keeps to its rounds, so a putt can be learned, the partridge can show a hole in
  one, and the tests can prove that there is one on every hole.
- **The golf course turns on its side for upright screens.** The holes are laid out once,
  and only the picture turns, so phones get the same course at nearly the full width.
- **Everybody finishes a hole before the next player starts it.** Balls never meet, and
  cows are where the first player found them.
- **The player always goes first at an Elephant in the Room party.** It is the worst
  go, because there is nothing to take yet, and so it earns the last one, which is
  the best. Every party then builds up to a choice the player makes.
- **Guests’ faces never lie, and nothing about them has to be remembered.** Picking a
  present shows what everybody thinks of it, so the game is about what they will do
  next, not about taking notes.
- **A party is saved as a seed and the player’s own moves.** Guests always answer the
  same way, so playing those moves again brings back the same room, and a save that
  could not have happened is thrown away.
- **Nobody in Not Even a Mouse moves until the mouse does, and everything they see is
  lit.** Getting caught is then never bad luck, and any step can be taken back, so the
  game is a puzzle and not a test of nerves.
- **The rooms were found by searching, and picked by hand.** A generator tried a million
  or so layouts and kept those where every creature gets in the way, and the best were
  furnished and named. The tests solve every room, so each can be done and says rightly
  how few steps it takes.
- **Hints come from the same solver.** It looks from where the mouse stands now, so it can
  also say when there is no way on, and it runs beside the page because big rooms take
  a second.
- **An order in Some Assembly Required is a list of wishes, not a shape to copy.** Each wish
  looks at what the toy does through a whole turn, so any cams that do it will do, and
  nobody is told that a toy which plainly works is wrong.
- **A cam has twelve notches and five depths.** The notches are the hours on the handle's
  dial, so "the cat comes up at six" is something you can point at, and a whole toy fits in a
  short link.
- **The drawn machinery is what moves the toy.** Every roller sits on its cam's rim, and
  rockers and side rollers do what they look as if they do, so the harder orders can be
  worked out by watching.
- **Fright helps and then spoils everything in More of Gravy Than of Grave.** It is added to
  every Warm, and one bit too much makes them faint and wastes it. That one rule makes the
  order of cards matter from the first turn.
- **What a card says is worked out from what it does.** In a visit it counts the Fright, the
  hand and the effects before it, so the number on the card is the number you get, and a
  test plays every card to check.
- **A robot haunter set the numbers.** It plays whole nights without looking far ahead, and
  wins about three in four ordinary ones. The tests check that each spirit can still win
  and can still lose.
- **Ls are never made or lost on a page of The First No L.** What comes out of one word has
  to go into another, so every page is a small economy, and every move can be taken back.
- **Locks in The First No L work both ways.** If a thing can only change once something else
  has, that something cannot change back first. The story then never contradicts itself, and
  no page has a dead end. The tests walk every state of every page to check.
- **Outfits come with ranks and change nothing else.** They give the goals a reward that
  shows, without making the slope easier for those who need it least. They are chosen between
  runs, where a press on the wardrobe cannot burst a snowball.
- **A box by link does not take the place of the visitor's own.** Theirs is kept
  apart, whatever is opened after it, until it is brought back.
- **Upgrades to a finished page leave its seeds, saves and links alone.** People have boxes,
  parties and snowflakes stored in their browsers and in messages to friends.
- **A gap is as wide as half the letters beside it.** On a phone the gaps themselves are too
  thin to tap, and a wrong guess costs nothing.
- **Nobody is beaten in The Aunts Go Marching.** Towers make a fuss, and an aunt with enough
  of it goes home happy. It is a tower defence game with every rule in place and nobody hurt.
- **No aunt can be kept for ever.** Cats leave her be for a moment afterwards, she has three
  waltzes in her, and one go in each chair. Otherwise the best plan is one where nothing happens.
- **An evening is only saved while the house is empty.** Going back means going back to before
  the last knock, which is also what "Try that wave again" does.
- **A robot sets the numbers for the aunts too.** It has to hold every house with a mixture of
  things, and must not be able to hold the later ones with mince pies alone.
- **A flipper aims by a rule, not by the blow.** Worked out properly, a millisecond's difference
  could change a shot in Ding Dong Merrily on High Score by 20 degrees. Where the ball is along
  the flipper decides where it goes, smoothly, and a near miss at one of the four ways in is
  helped a little.
- **The tower is kept between games.** Seven jobs in one game of pinball is a lot to ask, so
  floors stay put right. The score starts again and the climb does not.
- **Nothing is lost by putting somebody through as they asked.** In Do You Hear What I Hear? a
  caller you haven't helped rings again, and an evening has room for 33 calls when 12 would do.
  So listening in is never a waste, and the clock only punishes not listening at all.
- **The film is in black and white until somebody is happy.** It shows who still needs a call
  without a meter, and makes the moment it comes right the brightest thing on the page.
- **The ring is a promise.** In You Better Watch Out a parcel let go while the ring is gold is
  given the speed that takes it down that chimney, even one on a moving train. Judging the drop
  is the game, and being let down by a rounding error is not.
- **Nothing ends a lesson but finishing it.** Bumps cost a mark and a remark, never the sleigh.
  Only the test can be failed, by sunrise or by more than fifteen minors.
- **The reindeer won't fly into a hill by themselves.** They climb over ground that is coming up
  unless they are being steered down, so a beginner can look at the view.
- **The dog can jump walls and the sheep can't.** In While Shepherds Washed Their Socks the hard
  part is where to stand, so nothing gets in the way of standing there.
- **A sheep in the fold stays in the fold.** Only the wolf lets them out again. Sheep notice gates
  that are more or less the way they were running, and rams notice fences, so that nobody is let
  down by a hoof's width.
- **The field turns on its side for phones.** The sheep only ever know about one field, 1200 by
  800, and it is drawn with x and y swapped when the screen is taller than it is wide.
- **No jumper needs a guess.** Every pattern in God Rest Ye Itchy Gentlemen can be worked out one
  line at a time, and the tests check it, holes and all. A pattern somebody makes up has to pass the
  same check before it gets a link, and Nan pins the squares that could go either way.
- **Nan says why.** Her hints come from the same solver, and name one line and the reason it gives
  something away. She only does it for you if you ask again.
- **Mistakes aren't pointed out unless you ask.** The first jumper is the exception.
- **Nobody can get stuck in Yonder Peasant, Who Is He?.** Nothing useful can be dropped, spent early
  or lost, and nobody dies. The tests make a muddle at random 150 times and then follow the minstrel's
  hints to the end from there, which also checks that the hints are true.
- **Everything typed can also be pressed.** Lit-up words offer lines to type, and a test finishes the
  story with those alone. The lines go through the same parser as typing.
- **The parser owns up.** It says which word it doesn't know, and says so when it has guessed at a slip.
- **Pictures are made of shapes, not files.** They are drawn in a few colours and dots, a shape at a
  time, and drawn again when something in the room changes.
- **Hark! The Herald Angels Swing keeps time by the page's clock, not the sound card's.** Presses are
  stamped with it, so sounds are moved to fit: each is handed over early by however long the browser
  says it takes to be heard. Speakers that don't own up are what Tune up is for.
- **You're always the one in yellow, and there's only one button.** Seven different jobs can then
  follow each other without a word of explanation, which is what the last number is.
- **Everything heard can also be seen.** Ships reach a flag, notes are ribbons, and a line of what's
  coming shows in rehearsals, when asked for, and whenever the sound is off.
- **A rehearsal is over when you've got it.** The first go is played for you, and two clean goes in a row
  put you on. It can always be skipped.
- **Going back after a pause never lands between a cue and its answer.** The band picks up from the
  start of a bar where nothing is half asked.
- **I Wished It Could Be Christmas Every Day only moves its clock when you do.** Everything takes ten minutes,
  except talking, which is free so that nobody’s afraid to. A day is a list of sixty things you did, and all the
  rest is worked out from it, so any day can be lived again up to any moment.
- **Going back is never a chore.** The puzzle is knowing what happens and fitting it into one day, not doing it all
  over again, so the slider does the part you’ve already worked out.
- **You see what you remember.** Rooms you aren’t in are dark, with outlines of whoever you’ve seen there at that time
  on another day. They can be wrong if you’ve changed something, as memories can.
- **The photograph is the score.** It shows every mistake, so nothing has to be counted, and Mrs Pym is in the
  window of every one of them from the start. She isn’t mentioned until the rest is right.
- **Snow on Snow on Snow has an end.** Counting games usually go on until you’re sick of them. This one takes about
  an hour, a robot plays all of it in the tests to keep it that way, and then you find out where you are.
- **Depth is a picture of the number, not a sum.** Every landmark goes under at a chosen total, and the depth is drawn
  smoothly between them, so the pace of the view can be set without touching what anything costs.
- **Everything is drawn at its real height.** The view only ever backs away, so whatever’s been buried is still down
  there, getting smaller. The world is round, too, which is why it turns into a snowball.
- **Holding the sky is as good as tapping it.** Nobody should need a sore finger.
- **A carrot counts even after it’s spent.** So there’s never a reason not to spend one.
- **Wreck the Halls uses a physics library**, planck, which is Box2D in TypeScript. Piles of glasses that stand still until
  they’re hit are hard to get right, and it’s been got right already.
- **Nine pounces, because the song has nine.** She sings one each time, so the tune says how many are left.
- **You can pull back from anywhere**, not only from the cat. She’s small on a phone, and a finger would cover her.
- **She can go again as soon as she’s on her feet**, while things are still falling. Waiting for a room to settle is dull.
- **Legs of tables only stand on the floor.** She goes past them, and a tablecloth notices when she does.
- **Every hall has three paws’ worth in nine pounces.** A robot found the pounces, and the tests play them.
- **The lords leap off whatever they come to the end of.** The song says so, and it makes a gap something to aim over
  rather than only something to fall into.
- **You can always take back five seconds.** A sitting is a list of who was given what and when, so going back is only
  playing it again and stopping sooner. Losing a lord is a reason to try something, not to start over.
- **Everything waits while your finger is on the dish.** Ten lords on a phone are too small and too quick otherwise.
- **An honour that would be wasted is refused**, or kept, like Black Rod’s rod, for something it can do.
- **Every dish can be cleared with all ten.** The orders are in the tests, which play them.
- **The New Year’s pages are outside, under the house.** They’re a week later, so they get a sky of their own, and it
  can’t be mistaken for another shelf. The top of the page has a way straight there, because the shelves are long.
- **You’re a hand, so every job is done with one.** One pointer that moves and presses does for all of them, and the
  arrow keys and Space move the same hand, so each job is written once.
- **Every job has a guide**, a line that says what somebody good at it would do next. Practice uses it to show how it’s
  done, and the tests use it to prove that every job can be done at every party at a person’s speed.
- **Missing a second doesn’t stop the clock.** Midnight comes whether you’re ready or not, and the list of what went
  wrong is half the fun.
- **They Grow Up So Fast never dies. It flies.** If nobody looks after a year, a fortnight of it goes missing, because that’s what years do.
- **Nothing happens while you’re choosing or playing**, and it waits when the page is hidden or shut. A year takes about
  eight minutes, and it should be your eight minutes.
- **The sixteen kinds of year come from how it was treated, not from luck.** Bots in the tests bring up a year each way.
- **The menus are on the paper, not on the little screen**, so they can be read, and the toy’s three buttons pick from them.
- **In New Year’s Resolution you choose which square to clear up.** A picture that sharpens by itself is only waiting.
- **The wrong answers are the right colours.** Each picture has three made up to match it from a distance.
- **Reloading gets you nothing.** The squares you’ve split and what you’ve said are kept, and the answers are the same each time.
- **Not knowing somebody’s name is never the end of the party.** They tell you again, a bit hurt, and they hum instead of singing.
- **Everybody can be told apart by their description alone**, so the faces work for somebody who can’t see them. A test checks it, and
  the twins and the sisters are never shown from the one side that hides what’s different.
- **The song is sung by whoever you could name**, so the score is something you hear.
- **The village’s words had to make the real choruses mean something.** The refrains came first, and the grammar (say it once for
  each, drag it out for big) is whatever makes them come out as sentences.
- **Everything you say gets a true answer.** If no rule fits, they tell you what there is and how many, so being wrong still
  teaches you a word.
- **The notebook only goes in ink a page at a time**, but it does say how many are right. Guessing works, slowly.
- **The people are cut from coloured paper as SVG**, and the same pieces draw on a canvas for the globe.
- **A lump of tin is made from its two shadows**, not modelled. It starts as every cube that both shadows allow, and
  loses whatever neither would miss. So any two shapes can share a lump, and the tests can prove that the shadows are right.
- **A shadow back to front counts, and one leaning a little counts.** Whoever’s turning it can see that it’s a duck.
- **Mummo turns it for you if you ask.** Everybody should be able to read their whole year, so the hints never run out.
- **Refusing a resolution means saying why.** Granted or refused would be a coin toss. Picking the regulation it breaks makes
  every form something to work out, and the pink slip always says what the answer was.
- **A wrong stamp never ends the day at the Ministry.** What everybody does with it a year later depends on what was stamped,
  and some of the mistakes turn out better than the right answers.
- **The tea only cools while you’re deciding**, so nobody has to choose between reading a joke and keeping up.
- **The last form breaks a regulation and can’t be refused for long.** It’s still five to midnight until it’s granted.
- **A leaf turns when three touch it, and that’s as far as it goes.** Letting it spread was tried on paper first, and one leaf
  could bring down a wall. Two along a straight edge is safe, so what gets turned is whatever was sticking out.
- **The ivy goes first, with one leaf.** Two evenly matched computers win about as often as each other that way on most walls.
- **A wall can be left as a list of moves.** Playing them again gives the same wall, mistletoe included, which is also how
  taking a leaf back works.
- **The ivy isn’t a tree.** The carol’s last line is about trees, so winning the case can’t win the crown, and the ending asks
  what to do about it.
- **The shed’s worth knocking down.** It offers more approval after every plan, and spoils the plots round it if it’s kept, so
  keeping it costs something. Nothing says that it matters.
- **Every ending at the City Council is a good one.** If the shed’s gone, it happens wherever people liked least, and somebody
  there makes room.
- **A plan that falls short is only that plan again.** The earlier ones stay approved, and the last building can be taken back.
- **What a building’s worth is shown before it’s built.** On a touch screen the first tap shows it and the second one builds.
- **The helpline always knows what to do next.** The puzzle’s in the manual and the machine, and nobody should be stuck on
  Christmas Eve. After a call-out it’s mentioned that you rang, and that’s all it costs.
- **The printer only ever complains about one thing at a time**, and not until somebody presses Go. A blank sheet isn’t an error
  as far as it’s concerned.
- **Nothing breaks.** Every part can be pushed, pulled and put back wrong, and it’ll all still come right.
- **Everybody In never says no.** You can press with somebody unhappy or blinking, and the album says so underneath. Bad
  family photographs are the good ones, and any picture can be taken again.
- **What people want is one plain rule each, said the way they’d say it.** The tests solve every picture, so there’s always a
  way to please everybody, and never so many that it happens by accident.
- **Eyes are shut on a timetable with gaps in it**, so there’s always a moment to press, and it gets longer after two misses.
- **Bethlehem’s sea comes up over one map of hills.** Every hour is the same ground with the water higher, so the islands are
  hilltops you’ve already met, and the jetties find the shore by themselves.
- **You can stop the tide and draw while it’s stopped.** It’s a game about seeing what’s about to happen, not about quick hands.
- **Ships with nothing to follow keep themselves off the rocks.** Only each other is your problem.
- **A test pilot brings in every hour**, so each one can be done, and a careless one that ignores the others can’t do the late ones.
- **A firework at Stand Well Back bursts on the half beat after you press, not when you press.** Nobody has to be good at
  rhythm for the show to sound as if they were.
- **Somebody else’s show can be watched and lit over, but nothing’s kept until you ask to keep it.** Tapping along is what
  anybody would do with it, and that mustn’t cost them their own.
- **A foot in Best Foot Forward goes where it’s dragged, and it’s the other leg that’s hard work.** Walking games that give you
  a key for every joint are funny once. This way the first step works, and the trouble comes from being in a hurry.
- **Every street in Best Foot Forward is walked by a robot in the tests.** Somebody has to have got to the door with
  everything on the tray before anybody else is asked to.
- **Folding is worked out in whole numbers.** Every square’s cut into four quarters, and a fold is a mirror along the squares or
  across their corners, so a cloth can’t drift and the rules can say exactly what shows.
- **You pick up every layer, or just the flap.** A flap brings whatever’s joined to it or lying on it, so cloth never tears or
  passes through itself.
- **Tickets ask for what shows, not for a set of folds.** Any way of getting there counts. Every “can be done in” was
  searched for, and the tests check that nothing shorter works for all but the longest.
- **The mangle plays one line of the carol for each ticket**, at whatever speed you turn it. You only hear it all at the end.
- **Every deal in We Three Kings can be done.** It’s shuffled until a search finds a way through, and the same search is what Gran
  uses when she’s asked. Taking cards back costs nothing but the star, because losing to a shuffle isn’t any fun.
- **Things that aren’t cards are never face down.** Nobody can hide a biscuit. It also means you can plan around the ones you’ve
  got to remember.
- **What everybody’s got left is on show in Going, Going, Gold.** The last lot goes to whoever can still pay for it, so what other
  people spend matters as much as what you do. Hiding it would leave that to luck.
- **People who know what a thing’s worth stop short of it.** That’s what makes watching them pay, and the tests check that it
  beats sitting on your hands until the last lot.
- **The mosaic is a picture 128 pixels wide.** Each pixel’s a tile, and only the ones that changed get redrawn, fourteen times a
  second. It’s cheap, and any more often stops looking like tiles.
- **Every mince field can be crossed without guessing.** A field’s only used if the shepherd can get across it from the gate,
  and the shepherd only knows what’s on the screen. So a hint’s never a secret, and a bang’s never bad luck.
- **A mince pie going off doesn’t end anything.** Losing a whole field to one slip is the worst part of minesweeper. It’s
  counted instead, and a field without a bang gets its own words.
- **A crossword’s clues are things people say, with a gap.** You don’t have to know any general knowledge or how cryptic clues
  work, and whoever said it is part of the clue.
- **The crossword grids are laid out from a seed with whole-number dice and no random sorting.** Browsers don’t all sort the
  same way when the comparison’s random, and everybody’s rings have to say the same thing.
- **Anything that fits can be driven off in Driving Home with Christmas, whoever’s upset.** The letter about what became of the
  trifle is half the fun, and nobody gets stuck. Doing it properly is for the stars.
- **Things in the boot fall straight down and never tip over.** Balancing would be more like life, and would turn a puzzle you
  can think about into one you have to try.
- **Every tune in O Come, All Ye Fishful is shown as well as sung.** The puzzle is what each fish wants done with it, not having
  a good ear or a good memory, so it can be played with the sound off.
- **The fish’s harmony isn’t written down.** Each part takes the nearest note of the chord under the one above it, so there’s one
  tune and a list of chords to get right instead of four parts.
- **Time in We Won’t Go Until We Get Some goes by drops, not seconds.** A bar’s sung for each one, so nobody’s rushed, and the
  end of a verse can be seen coming.
- **Two alike in the bowl lean towards each other.** Real physics leaves two cheeses an inch apart for the rest of the evening,
  and a robot playing Christmas Eve lost more often than not until they did.
- **In Baby, It’s Coal Outside, the bell always brings her up, from anywhere.** Walking back is the dull half of a digging game. What’s left is the good half:
  how long to stay down with the tea going.
- **What’s found is always kept**, even when the coal isn’t. Losing a joke you’ve read once isn’t a penalty, it’s a chore.
- **Nothing’s locked in the pit.** A teaspoon gets through 300-million-year-old rock, very slowly, so there’s no way to be stuck without money.
- **A pit that can’t be finished is never dealt.** Each one’s flooded from the shaft, and laid again if anything’s cut off.
- **The dark is uncut lino.** The lamp’s what does the carving, so the light, the fog of war and the style are one thing.
- **Nobody marks the drawings in O Come, Let Us Draw Him.** A page that judged them would put off exactly the people it’s for.
  The witnesses go by colour, shape and how much crayon there is, and whatever they say, they’re pleased.
- **Its film is black and white, and only the drawings are in colour.** Anything anybody draws then looks like the star of it.
