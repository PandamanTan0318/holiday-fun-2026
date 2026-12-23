# The Grand Humbug

Every night, somebody at this hotel eats the pudding. The guests lean out of their
windows and each says one thing. Thieves always lie, and everyone else tells the
truth. Work out who did it.

## Open it

`npm start` serves it at <http://localhost:5173/grand-humbug/>, and it is the fifth
globe on the home page.

- **Click or tap a guest** to suspect them, again to rule them out, and once more
  to take the mark off. A right click, or X, rules out at once.
- **Point at a guest** to outline who they are talking about.
- **Accuse** when you have as many suspects as there are thieves. If you are
  wrong, the porter says which statement does not fit.
- **Ask the porter** for somebody who cannot have done it.
- The **keys** open any night. Solving one at the first go without help earns a star.
- **Sound** is also on M.

Later nights add a second and third thief, a guest who is asleep and says nothing,
and one who drank the eggnog and is wrong without being a thief. After the twelfth
there is always another. What you have solved is kept in the browser.

## How it is made

The page is HTML, CSS and inline SVG, and sound is Web Audio. No images or
recordings, and nothing to install beyond the site's own tools.

| File | What it does |
| ---- | ------------ |
| `src/clues.ts` | Everything a guest can say, and when it is true |
| `src/cases.ts` | The nights, inventing a case with one answer, and why a guess is wrong |
| `src/kinds.ts` | The twelve guests, their voices and their excuses |
| `src/guests.ts` | Drawing the guests, what they wear, and the porter |
| `src/treats.ts` | What was eaten each night |
| `src/store.ts` | What is saved, and which night comes next |
| `src/audio.ts` | Mumbling, the desk bell and the music |
| `src/main.ts` | The hotel, the desk and the rack of keys |

A case comes from its night's number, so it is the same for everyone. Changing
`clues.ts`, `cases.ts` or the order of `kinds.ts` changes the cases.

Unit tests are in `tests/grand-humbug/` and run with `npm test`. The browser tests
run against the built page:

```sh
npm run build && npx playwright test --project 'grand-humbug-*'
```

The fonts are Life Savers and Overlock, under the licences in `fonts/OFL.txt`.
