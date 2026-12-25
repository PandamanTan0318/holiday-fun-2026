# Driving Home with Christmas

A packing puzzle at `/driving-home/`. Every street has one person who’s good at packing a car. On Larch Close it’s you, it’s
Christmas Eve, and there’s a queue.

## How it plays

- **Drag things into the boot.** They fall until they land on something. Tap one to choose it and see what it wants, and tap
  it again, or press R, to turn it. With the keyboard: Enter, the arrows, R, Enter, and Escape to put it back.
- **Things have opinions**, and they’re on road signs. A blue sign is something it needs and a red ring is something it
  can’t have: this way up, on the floor, nothing on top, at the window, out of sight, not next to a dog, and so on.
- **Shut the boot** once everything’s in. Anything that fits can go, but whoever was upset will be in the letter.
- **Two stars** for each: nobody upset, and nobody upset without a hand.
- **Give me a hand** puts one thing where it goes, and takes out whatever was in the way.
- **The stranger at the end of the road** has a different boot every day, the same for everybody.

## Where things are

| File | What’s in it |
| --- | --- |
| `src/things.ts` | Everything there is to pack: its shape, what it minds, and what the letter says if it minded |
| `src/boot.ts` | What fits, what falls, who’s upset, and a solver |
| `src/street.ts` | The nine jobs with an answer for each, and the daily stranger |
| `src/signs.ts` | How things and their rules are drawn, and how a complaint is worded |
| `src/car.ts` | The backs of the cars |
| `src/store.ts` | What’s kept in the browser |
| `src/main.ts` | Hands, screens and letters |

## Adding a thing or a boot

A thing needs an entry in `things.ts` and a drawing in `signs.ts`, 40 units to a square. That changes who the stranger is on
every day, including today. A boot needs a line in `JOBS` and an answer written as `thing x y turn`, which `packings` in
`boot.ts` will find for you. The tests pack every answer, check there’s more than one way to do it, and pack a year of strangers.
