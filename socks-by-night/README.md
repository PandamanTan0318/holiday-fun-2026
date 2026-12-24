# While Shepherds Washed Their Socks

A sheepdog game at `/socks-by-night/`, in the margins of a medieval manuscript. The shepherds are
doing their washing, the angel can't get a word in, and you're the dog.

## How it plays

The dog follows the mouse or your finger, or goes by arrow keys or WASD. Get behind the sheep and
they go the other way. Click, press Space or press **Bark** to bark, which wakes sleepers, scares
wolves and scatters flocks. Get everybody into the fold.

- **Twelve pages**, each with something new: a bridge, ice, a sheep that does the opposite, a ram,
  two flocks that got mixed up, a wolf, and Mak, who has a new baby with a long nose.
- **An odd sock** is lost on every one. Found socks go on the shepherds' line.
- **The washing water** goes cold. Being quick is only for showing off, and nothing can be lost.
- **A blank page** fills itself in differently every time.
- Sheep are counted as they are in the hills: yan, tan, tethera. Each one home is the next note of
  Winchester Old, and at the end they sing all of it.

Coll, Gib, Daw and Mak are from the Second Shepherds' Play, written in Wakefield in the 1400s,
where Mak also hides a stolen sheep in a cradle.

## How it works

| File | What it does |
| ---- | ------------ |
| `src/flock.ts` | The sheep, the dog, the ram and the wolf, sixty times a second, with nothing drawn |
| `src/pages.ts` | The twelve fields and what is said over them, and `blank`, which makes more |
| `src/count.ts` | Yan, tan, tethera, and page numbers |
| `src/tune.ts`, `audio.ts` | Winchester Old, and bleating it |
| `src/beasts.ts` | Sheep, the dog and socks |
| `src/field.ts` | The field: snow, walls, water, footprints, the dark and the glory |
| `src/figures.ts`, `vines.ts` | The shepherds, the angel and the margins |
| `src/store.ts` | What has been done, and which socks are found |
| `src/main.ts` | The page |

A robot sheepdog (`tests/socks-by-night/collie.ts`) has to finish every page in the tests, once
carefully and once late and never quite where it meant to be.

The fonts are Pirata One and Almendra, under the SIL Open Font License (`fonts/`).
