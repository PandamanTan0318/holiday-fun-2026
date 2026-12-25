# O Come, Let Us Draw Him

It’s Christmas Eve, and somebody’s been in every house in Little Dithering. Everybody’s seen him and nobody agrees. You’re
the police sketch artist.

## Play

Six witnesses tell you what they saw, a line at a time. Draw it in crayon, and it’s cut out and put in the film: his face
on the posters, his hand down a chimney, all of him along a rooftop. The film’s in black and white, and only what you’ve
drawn is in colour. Nothing’s marked. Then there’s an identity parade, an interview, and one last page.

- Ten crayons, three ways to hold them, and a rubber. Ctrl+Z undoes.
- From the keyboard, the arrow keys move the crayon over the sheet (faster with Shift), and Space puts it down and picks it
  up.
- If you’d rather not draw, Constable Nibs will.
- What’s on the desk is kept, and so are the last six cases. Each front page can be saved as a picture.

## How it works

| File | What it does |
| ---- | ------------ |
| `src/strokes.ts` | What a drawing is: a list of strokes, and how it’s packed up small |
| `src/crayon.ts` | Wax on paper |
| `src/look.ts` | What anybody would notice about a drawing, and where to cut round it |
| `src/cutouts.ts` | Drawings cut out of the sheet, three times each so that they’re never still |
| `src/puppet.ts` | Him, made of whatever’s been drawn, and the team that pulls him |
| `src/statements.ts` | Everything anybody says |
| `src/film.ts`, `src/scenes.ts`, `src/screen.ts` | The film: its lights, its eleven scenes and its scratches |
| `src/portraits.ts` | The witnesses |
| `src/nibs.ts` | Constable Nibs’s drawings, and an old one |
| `src/sheet.ts` | The sheet on the desk |
| `src/gazette.ts` | The front page |
| `src/store.ts` | Cases, open and closed |
| `src/sound.ts` | A very small band in a very late bar |
| `src/main.ts` | How the story goes |

Fonts: League Gothic and Molle, under the SIL Open Font License, and Special Elite, under the Apache License (see `fonts/`).
