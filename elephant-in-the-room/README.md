# The Elephant in the Room

A present-swapping party, for one player and a room full of relatives. Everybody
brings a parcel. On your go you unwrap one, or take something nicer off somebody you
love. One of the parcels is an elephant.

## Open it

`npm start` serves it at <http://localhost:5173/elephant-in-the-room/>, and it is the
fourteenth globe on the home page.

- **Pick anything** to look at it. Pick an open present and everybody else looks too,
  and their faces show what they think of it.
- **On your go**, unwrap a parcel, or take a present from a guest, who then gets another
  go. You can shake one parcel each go for a hint, but everybody hears it.
- **When you get something**, rave about it and they will want it more, or be polite and
  they will want it less. Nana Joan and the panda are not fooled.
- **You go first**, so you also get the last go, and may swap with anybody whose present
  is not safe. A present is safe once it has been taken twice.
- **The elephant** walks over to whoever has the nearest food, clockwise, eats it, and
  stays. Whoever had her gets another go.
- **You win** if nobody goes home happier than you, and whatever you end up with goes on
  your shelf. There are 42 things to bring home.

Everything works from the keyboard. M is the sound, and Escape puts down what you picked.
The shelf, the parties and a party you slipped out of are kept in the browser.

## How it is made

The room is HTML, CSS and SVG, and sound is Web Audio. No images or recordings, and
nothing to install beyond the site’s own tools.

| File | What it does |
| ---- | ------------ |
| `src/party.ts` | The rules, and what the guests do |
| `src/parties.ts` | The six parties and their house rules, and the ones after that |
| `src/guests.ts` | The guests, and what they are like |
| `src/gifts.ts` | The presents |
| `src/talk.ts` | What everybody says |
| `src/figures.ts` | Draws the guests and their faces |
| `src/things.ts` | Draws the presents and the parcels |
| `src/room.ts` | Wallpaper, carpet and the rest |
| `src/audio.ts` | The organ in the corner, the paper and the trumpeting |
| `src/store.ts` | What is saved |
| `src/random.ts` | Chance that repeats itself |
| `src/main.ts` | The page |

A party is decided by its seed and the player’s moves. Changing a rule, a present or how
a guest thinks changes what an unfinished party turns into, which at worst loses it.

Unit tests are in `tests/elephant-in-the-room/` and run with `npm test`. The browser
tests run against the built page:

```sh
npm run build && npx playwright test --project 'elephant-in-the-room-*'
```

The fonts are Caprasimo and Figtree, under the licences in `fonts/`.
