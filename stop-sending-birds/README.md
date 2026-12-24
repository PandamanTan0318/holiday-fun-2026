# Please Stop Sending Birds

A comic story in letters. Your true love has sent you a partridge in a pear tree,
and it’s cumulative. Every morning more of the song turns up and moves in. Every
day you write back, and what you write decides which of eight endings you get.

## Open it

`npm start` serves it at <http://localhost:5173/stop-sending-birds/>, and it is the
seventh globe on the home page.

- **Pick a reply** each day. Your true love answers it the next morning, and some
  replies leave something behind in the house.
- **The numbers** at the bottom go back to any day that has been. Nothing is lost
  until you send a different letter.
- **Click or tap** anybody in the house.
- **See the endings** lists what you have found, with a hint for each of the rest.
- **Sound** is also on M.

Where you are in the story and the endings you have found are kept in the browser.

## How it is made

The house is a canvas, the rest is HTML and CSS, and sound is Web Audio. No images
or recordings, and nothing to install beyond the site’s own tools.

| File | What it does |
| ---- | ------------ |
| `src/days.ts` | The twelve days: the mornings, the letters and the replies |
| `src/story.ts` | The endings, and which of them your replies have earned |
| `src/gifts.ts` | The gifts, and how they add up |
| `src/store.ts` | What is saved |
| `src/crowd.ts` | Who lives where in the house, and who is there at each ending |
| `src/sprites.ts` | Drawing everybody |
| `src/house.ts` | Drawing the house, the street and what the replies leave behind |
| `src/scene.ts` | Moving everybody and putting the picture together |
| `src/quips.ts` | What you notice when you click somebody |
| `src/audio.ts` | Honking, and the concert |
| `src/main.ts` | The letters and the page |

A reply has a mood (`heart`, `cross`, `trade` or `snoop`) and may leave marks.
Endings look only at those, so a new reply needs no other code. The unit tests go
through all 177,147 ways to answer and check that each leads to at least two
endings, and that every ending can be reached.

Unit tests are in `tests/stop-sending-birds/` and run with `npm test`. The browser
tests run against the built page:

```sh
npm run build && npx playwright test --project 'stop-sending-birds-*'
```

The fonts are Chango, Livvic and Merienda, under the licences in `fonts/OFL.txt`.
