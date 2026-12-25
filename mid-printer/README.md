# In the Bleak Mid-Printer

A machine to mend, at `/mid-printer/`. It’s Christmas Eve, the carol sheets have to be done by six, and all you’ve got to do is
press Go.

## How it plays

- **Press Go.** If the printer can’t print, its little screen says why, in lines from the carol.
- **Open things.** There are doors for the inks, the rollers and the fan, a tray at the bottom, a tray at the top, a switch on
  the side and a menu on the front.
- **Read the manual.** It’s beside the printer on a wide screen, and behind a button on a narrow one. What it says is true, but
  you’ll have to look at the printer to know which bit applies.
- **Ring the helpline** if you’re stuck. It always says what to do next.

There are eight sheets to print. After that there are call-outs: other people’s printers, with two to six things wrong with
them at once.

Everything works with a mouse, a finger or a keyboard. Escape shuts whatever’s open, and `M` is the sound.

<details><summary>What it wants</summary>

The last message is LOAD LETTER, and it doesn’t mean the size of paper. Write to it.

</details>

## How it’s made

| File | What’s in it |
| ---- | ------------ |
| `src/machine.ts` | the printer: everything that can be wrong with it and everything you can do to it, with no drawing |
| `src/words.ts` | the jobs, the screen, the manual, the helpline and the letters |
| `src/art.ts` | the printer inside and out, as SVG that can be pressed |
| `src/store.ts` | what’s kept. Your letter never leaves the browser |
| `src/sound.ts` | a beeper, some rollers, and the carol a line at a time |

To add something that can go wrong, add it to `Machine`, `trouble`, `screen` and `helpline`, and to `WRONGS` for call-outs. The
tests mend hundreds of printers by doing only what the helpline says.

“In the Bleak Midwinter” is by Christina Rossetti, 1872, and the tune is Gustav Holst’s, 1906. The type is Libre Franklin and
VT323, both under the Open Font License, and Schoolbell, under the Apache License.
