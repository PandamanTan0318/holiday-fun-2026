# Once in Royal David’s City Council

A town planning game at `/city-council/`. Everybody’s coming to Bethlehem to be counted, and there’s nowhere to put them.
You’re the planning officer.

## How it plays

- **Choose one of three applications, then a plot.** It’s worth 1, and then whatever it makes of the eight plots round it. Every
  card says what it likes. The numbers over the neighbours are what each of them adds or takes off.
- **Five plans**, of 6 to 10 applications. Each one opens more land and needs more approval than the last. Fall short and you do
  that plan again.
- **One application a plan can be sent back**, and another one comes instead.
- **There’s a cattle shed in the middle.** Nobody wants to be next to it, and after each plan but the last you’re offered
  approval to have it down.

Everybody’s first city is the same one. After that they’re all new.

Click, tap or use the arrow keys and Enter. `1`, `2` and `3` choose an application, `U` takes the last building back, and `M` is
the sound. On a touch screen the first tap shows what it would be worth and the second builds.

<details><summary>What happens on the 24th</summary>

Every bed’s gone, and two more people come in on the Nazareth road with a donkey. If the shed’s still there, that’s where they go.
If it isn’t, it’s whichever building people liked least, and the carol’s changed to fit. There are nineteen places it could be.

</details>

## How it’s made

| File | What’s in it |
| ---- | ------------ |
| `src/buildings.ts` | the nineteen buildings: what they like, what next door says, and what happens if it’s them |
| `src/plan.ts` | the map, the plans and everything that can be decided, with no drawing in it |
| `src/words.ts` | the Chair, Enforcement, the night and the endings |
| `src/store.ts` | what’s kept. A city’s a number and a list of decisions, and going through them again gives the same city |
| `src/art.ts` | the model, all drawn, by day and by night |
| `src/sound.ts` | wood, a rubber stamp, bells, and the carol for a small brass band |

To add a building, add it to `BUILDINGS` and draw it in `DRAWN`. The tests check that it’s got both, and that a city can
still be finished by somebody sensible.

The type is Archivo, under the Open Font License. The carol’s tune is Henry Gauntlett’s, from 1849.
