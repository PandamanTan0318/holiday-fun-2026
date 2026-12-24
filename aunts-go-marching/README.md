# The Aunts Go Marching

Tower defence at `/aunts-go-marching/`, drawn in felt-tip on squared paper. It's Christmas, the
aunts are coming up the carpet, and every one of them wants a kiss. There is room for ten.

## How it plays

- Pick something from the tray and put it on a free square, by tapping, dragging or the
  keyboard. Aunts who have had enough fuss made of them go home happy and leave some money.
- Food, talk and comfy things suit different aunts. Prudence is on a diet, Edna hasn't got her
  hearing aid in and Winifred won't sit down. The note shows who is next. Tap them to read more.
- Everything can be improved twice. The second time, you choose between two ways.
- **Show them the baby** stops everybody for a moment, once in a while.
- Eight houses open one after another, with three rosettes each. Then there's the reunion.

Keys: arrows and Enter on the plan, 1 to 7 to pick something up, N to let the next lot in,
B for the baby, P to pause, Escape to put things back.

## How it works

| File | What it does |
| ---- | ------------ |
| `src/aunts.ts` | Everybody who comes: what they want, like and wear |
| `src/things.ts` | Everything to put in the way, at every level |
| `src/houses.ts` | The plans, who comes when, and the reunion's waves |
| `src/battle.ts` | The rules, in steps of a thirtieth of a second. No chance in it, no browser |
| `src/store.ts` | What is saved, and checking it when it comes back |
| `src/crayon.ts` | Felt-tips: colouring-in and wobbly outlines |
| `src/figures.ts`, `src/props.ts` | The drawings |
| `src/sprites.ts`, `src/board.ts` | Drawing each picture once, and the whole plan |
| `src/audio.ts` | The tune the ants use (1863), for kazoo and biscuit tin |
| `src/main.ts` | The page |

A robot in `tests/aunts-go-marching/robot.ts` plays every house to check that it can be held,
and that one trick is not enough.

The lettering is [Gochi Hand](fonts/GOCHI-HAND-OFL.txt) and [Mali](fonts/MALI-OFL.txt), both
under the SIL Open Font License.
