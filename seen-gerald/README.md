# Has Anybody Seen Gerald?

A Christmas market with nearly eight hundred people in it, and somebody’s always
lost. Whoever has lost them says what to look for at the booth, and you find them in
the crowd. Once everyone’s back, only Gerald is missing. He’s a sausage dog, and he runs.

## Open it

`npm start` serves it at <http://localhost:5173/seen-gerald/>, and it is the ninth
globe on the home page.

- **Drag** to look around, and **scroll or pinch** to zoom.
- **Click or tap** anybody. If they’re who you’re after, they go back to the booth. If
  not, they’ll have something to say.
- **Any idea where?** on a ticket tells you which part of the market, and then shows you.
- **From the keyboard**, the arrow keys look around, plus and minus zoom, and Space asks
  whoever is in the middle, who is also described to screen readers. Sound is on M.
- **Five glass pickles** hang somewhere in the market each evening.

There are four Sundays before Christmas: an ordinary one, a costume competition, a
power cut and a coach party of Santas. After those the evenings go on for ever. Where
you are is kept in the browser.

## How it is made

The market is a canvas, the rest is HTML and CSS, and sound is Web Audio. No images or
recordings, and nothing to install beyond the site’s own tools.

| File | What it does |
| ---- | ------------ |
| `src/looks.ts` | What people can look like, and whether somebody fits a description |
| `src/lost.ts` | The four Sundays and the 32 people who get lost, in their own words |
| `src/evenings.ts` | The evenings after those |
| `src/places.ts` | The market: what stands where, and where there is room to stand |
| `src/market.ts` | One evening: the crowd, who is found, and Gerald |
| `src/quips.ts` | What everybody else says |
| `src/store.ts` | What is saved |
| `src/ink.ts`, `src/people.ts`, `src/props.ts`, `src/wreath.ts` | Drawing it all |
| `src/view.ts` | Putting the picture together, with the light |
| `src/camera.ts` | Looking around |
| `src/audio.ts` | The barrel organ, and every other sound |
| `src/main.ts` | The page |

To lose somebody new, add them to `lost.ts` with the traits that their plea mentions.
The crowd is generated from the evening’s number, and nobody else in it will fit. The
unit tests check that, and that everyone can be seen, for two dozen evenings.

Everybody is painted once for each size and then copied, which is what makes a crowd
like this quick enough to draw.

Unit tests are in `tests/seen-gerald/` and run with `npm test`. The browser tests run
against the built page:

```sh
npm run build && npx playwright test --project 'seen-gerald-*'
```

The fonts are Ranchers and Andika, under the licence in `fonts/OFL.txt`.
