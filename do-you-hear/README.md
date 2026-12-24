# Do You Hear What I Hear?

A village telephone exchange at `/do-you-hear/`. It's Christmas Eve 1957, Nether Muffling is
snowed in, and you are the operator.

## How it plays

Press a lamp to answer it. The caller says who they want. Press any socket to put them through,
to that person or to somebody better, and listen in.

- **Ten things to put right.** Somebody has lost a pig and somebody else has a very quiet guest.
  What you overhear goes in the notebook, which also gives hints.
- **33 calls**, ten minutes each. Twelve would do it. Callers you haven't helped ring again.
- **Midnight.** Everybody you have helped sings Silent Night down the line, in four parts.

## How it works

| File | What it does |
| ---- | ------------ |
| `src/people.ts` | The sockets, what can be put right, what has to come first, the hints |
| `src/script.ts` | Every conversation and what callers ask for, in a small script of its own |
| `src/night.ts` | Whose lamp is lit, and what happens when two people are connected |
| `src/rooms.ts` | Everybody at home, drawn in SVG |
| `src/carol.ts`, `audio.ts` | Silent Night in four parts, and voices that aren't quite words |
| `src/cords.ts` | Cords that hang and swing |
| `src/store.ts` | The evening so far, and the most voices there have been |
| `src/main.ts` | The page |

In the script, `ted:( Mossop's.` is Ted, sad. The faces are `:` `:)` `:(` `:o` `:<`, and a line
that starts with `*` is something happening. The first conversation whose `when` is true is the
one you hear, so a talk needs a `when` if it would stop making sense later. The tests check that
everyone gets a proper conversation when they are put through to whoever they asked for, however
the evening has gone.

The fonts are Grand Hotel and Cabin, under the SIL Open Font License (`fonts/`).
