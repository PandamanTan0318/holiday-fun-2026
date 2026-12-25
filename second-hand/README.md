# The Second Hand

It’s ten seconds to midnight on New Year’s Eve and nothing’s ready. The little hand can’t be hurried and the big
hand’s asleep, so it’s up to you: the second hand, a white glove. Each second of the countdown is a quick little job,
and the last is always midnight itself.

## Play

Move the mouse or a finger, or use the arrow keys, to move the hand. Click, tap or press Space to press. Escape or P
stops the clock. The order comes up before each job, and stays on the ribbon under the dial. The lamps round the rim
are the time.

- Six New Year’s Eves, 1926 to 2027, each quicker than the last. Do enough of the ten and the new year gets in.
- **Practise** has every job you’ve met, and will show you how it’s done.
- **Longer seconds** makes everything slower.
- **After hours**, once you’ve seen in 2027, goes on until the third slip.

## How it works

| File | What it does |
| ---- | ------------ |
| `src/hand.ts` | Pointer, finger or keys in, one hand out. The dial reaches 100 units each way from its middle |
| `src/task.ts` | What a job is: an order, a time, and a `Play` with `step`, `guide` and `draw` |
| `src/tasks/` | The jobs themselves, listed in `index.ts` |
| `src/run.ts` | A countdown: which jobs, how fast, and what became of them. No drawing, so the tests can play it |
| `src/parties.ts` | The six New Year’s Eves: their years, speeds and colours |
| `src/stage.ts` | The tower, the clock, the crowd and the sky |
| `src/ink.ts` | How everything’s drawn: one dark line and flat colours, the glove and its poses, faces |
| `src/sound.ts` | Auld Lang Syne, a bar for each second, and the noises |

## Add a job

Write a `Task` in one of the files in `src/tasks/` and add it to `TASKS`. Its `guide` says what a good player would do
next. The tests follow it at every party with a hand no quicker than a person’s, so a job that can’t be done in time
fails. Set `careful` when one tap settles it, so that a tap left over from the last job doesn’t count, and `patience`
when lasting until the end is how it’s done.
