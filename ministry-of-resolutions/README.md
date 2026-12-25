# The Ministry of Resolutions

Nobody may improve themselves next year without a stamp, and you’re the temporary clerk at Window 4. People hand in their
resolutions, and you check them against the regulations and stamp them granted or refused.

## How it plays

- There are five days, 27 to 31 December, and each brings new regulations and more papers to check. The first day is only
  the form. Then come the identity card, the drawer with last year’s resolutions, and the stamp duty.
- To refuse a form, pick the regulation it breaks first. A mistake brings a pink slip that says what was wrong.
- The person counts, too: some of them are breaking their resolution as they stand there.
- The tea cools while you’re deciding. Press it to have some.
- After the last day there’s your own form, and then what came of everybody a year later. That depends on what you stamped.
- Overtime is an endless queue, made up as it goes along: three minutes, or three pink slips.
- Keys: `G` grants, `1` to `9` pick a regulation, `R` refuses, and `Enter` calls the next one.

## Where things are

| File | What’s in it |
| --- | --- |
| `src/rules.ts` | The regulations, what’s on the papers, and what counts as right |
| `src/people.ts` | Everybody who queues, what they say and what came of them, and Miss Tring’s memos |
| `src/overtime.ts` | Makes up people, with nothing wrong or exactly one thing |
| `src/look.ts` | Draws everybody, from a list of features |
| `src/store.ts` | What’s kept in the browser |
| `src/sound.ts` | Stamps, paper, and mumbling |
| `src/main.ts` | The window, the desk and the buttons |

To add somebody, add an `applicant` to a day in `people.ts`. Only write what isn’t in order: the rest is filled in. The
tests check that nobody breaks more than one regulation.

The year is always the coming one, and from July onwards that’s next year’s. A resolution of your own is kept only in the
browser. From 26 December of its year, the front page asks how it went.
