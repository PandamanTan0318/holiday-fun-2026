# We Won’t Go Until We Get Some

A dropping and merging game at `/until-we-get-some/`. There are carol singers on the step, and they’ve read the last verse.

## How it plays

- **Drop things in the bowl.** Point and let go, or use the arrows and the space bar. Two alike make the next thing up:
  currant, cherry, walnut, clementine, mince pie, cinnamon bun, Christmas cake, whole cheese, figgy pudding.
- **Everybody at the door wants something out of it.** When it’s there they light up. Tap them, or press their number.
- **They sing a bar for each thing you drop**, and at the end of the verse the whole bowl shakes. The more of them there are,
  and the louder they are, the more it shakes. Then somebody else turns up.
- **Some of them have ways about them.** Gareth’s trombone shoves everything sideways, Pip and Fern change their minds, and
  Nan and the vicar leave you a stir.
- **Whatever goes over the edge, the dog has.** Three and that’s the evening over.
- **Six nights, with three stars each**: one for getting rid of them, one for nothing on the floor, and one for being quick.
  After Christmas Eve there’s a night that goes on for as long as you can.

## Where things are

| File | What’s in it |
| --- | --- |
| `src/bowl.ts` | What there is to eat, and how it falls, rolls, sticks and merges |
| `src/night.ts` | Drops, verses, who’s on the step, and how a night ends |
| `src/singers.ts` | Everybody who comes to the door, the six nights, and the carol |
| `src/clay.ts` | Everything made out of plasticine |
| `src/sound.ts` | The singing and the squelching, all made in the browser |
| `src/store.ts` | What’s kept in the browser |
| `src/main.ts` | Hands, buttons and boards |

## Changing a night

A night is a line in `NIGHTS`: how many verses it can be done in, how many are there at the start, and who comes for what, as
`name:number`. The numbers are places in `FOODS`, from 0. The tests play every night with a robot that isn’t very bright, and
want it to win at least one go in four and to get the star for being quick.
