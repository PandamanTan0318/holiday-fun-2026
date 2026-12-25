import { canvas, type Pen } from './crayon';
import { fit, put, type Cutout } from './cutouts';
import { GREYS, K, town } from './film';
import { drawMan, drawTeam, type Cast } from './puppet';

export const PAGE = { w: 1000, h: 1380 } as const;
const INK = '#1b1a1c';
const HEADLINES = ['HE’S OUT', 'NOT GUILTY, JUST BUSY', 'MAN SEEN EVERYWHERE'] as const;
export const headline = (telling: number): string => HEADLINES[telling % HEADLINES.length]!;
export const STORY = [
  'Police in Little Dithering have let a man go. “We had nothing on him,” said Sergeant Marjorie Holt, “only the coat.”',
  'He’d been wanted for entering four hundred and six houses without using the door, and for leaving things in all of them.',
  'It is understood that he looks exactly like his picture. The police artist wouldn’t comment, and had crayon on one ear.',
] as const;

/** Broken where it has to be. Gives back where the next line would go. */
function set(pen: Pen, text: string, x: number, y: number, wide: number, high: number): number {
  let line = '';
  for (const word of text.split(' ')) {
    const longer = line ? `${line} ${word}` : word;
    if (line && pen.measureText(longer).width > wide) {
      pen.fillText(line, x, y);
      y += high;
      line = word;
    } else line = longer;
  }
  pen.fillText(line, x, y);
  return y + high;
}

/** The front page, with everything you’ve drawn on it. */
export function gazette(cast: Cast, number: number, telling: number): HTMLCanvasElement {
  const [page, pen] = canvas(PAGE.w, PAGE.h);
  const { w } = PAGE;
  const poster = (size: number): string => `${size}px Poster, Impact, sans-serif`;
  const typed = (size: number): string => `${size}px Typed, "Courier New", monospace`;
  pen.fillStyle = '#ece6d6';
  pen.fillRect(0, 0, w, PAGE.h);
  pen.fillStyle = INK;
  pen.textBaseline = 'alphabetic';
  pen.textAlign = 'center';
  pen.font = 'italic 78px Molle, cursive';
  pen.fillText('The Dithering Gazette', w / 2, 96);
  pen.font = typed(19);
  for (const [text, x, align] of [['Christmas Day', 50, 'left'], [`Case number ${number}`, w / 2, 'center'], ['Price: one mince pie', w - 50, 'right']] as const) {
    pen.textAlign = align;
    pen.fillText(text, x, 143);
  }
  for (const y of [116, 156]) pen.fillRect(50, y, w - 100, 3);

  pen.textAlign = 'center';
  let size = 230;
  do pen.font = poster(--size);
  while (pen.measureText(headline(telling)).width > w - 100);
  const top = 156 + size * 0.86;
  pen.fillText(headline(telling), w / 2, top);

  // The picture. Everything in it’s black and white but him.
  const [pictureTop, pictureHigh] = [top + 26, 560 - Math.max(0, size - 150) * 0.5];
  pen.save();
  pen.beginPath();
  pen.rect(50, pictureTop, w - 100, pictureHigh);
  pen.clip();
  pen.translate(w / 2, pictureTop + pictureHigh * 0.55);
  town(pen, { l: -450, r: 450, t: -pictureHigh, b: pictureHigh }, GREYS, pictureHigh * 0.2);
  pen.save();
  pen.translate(-20, -pictureHigh * 0.16);
  drawTeam(pen, { ride: cast.ride, beast: cast.beast }, 190, 0.4, 2);
  pen.restore();
  pen.translate(-290, pictureHigh * 0.41);
  drawMan(pen, cast, pictureHigh * 0.86, { time: 0.8, wave: 1 });
  pen.restore();
  pen.strokeStyle = INK;
  pen.lineWidth = 3;
  pen.strokeRect(50, pictureTop, w - 100, pictureHigh);

  const under = pictureTop + pictureHigh + 40;
  pen.textAlign = 'left';
  pen.font = typed(22.5);
  let y = under;
  for (const part of STORY) y = set(pen, part, 50, y, 470, 28) + 9;

  // Small ads, down the side.
  pen.fillRect(546, under - 20, 2, PAGE.h - under - 24);
  const adverts: readonly [Cutout | undefined, string, string][] = [
    [cast.hand, 'LOCAL DOG PATTED', 'By this. Biscuit is said to be “beside himself”.'],
    [cast.beast, 'NEW BIRD', 'Seen by Miss W. Crewe. Eight of them. Possibly a goose.'],
    [cast.boot, 'FOUND', 'Footprints, on the roof. Will the owner please collect them?'],
  ];
  const each = (PAGE.h - under - 24) / adverts.length;
  adverts.forEach(([cut, title, text], i) => {
    const middle = under - 20 + each * (i + 0.5);
    if (cut) {
      pen.save();
      pen.translate(628, middle);
      put(pen, cut, 0, fit(cut, 128, each - 18), 0.5, 0.5);
      pen.restore();
    }
    pen.fillStyle = INK;
    pen.font = poster(33);
    pen.fillText(title, 706, middle - 26);
    pen.font = typed(17);
    set(pen, text, 706, middle + 2, 250, 21);
    if (i) pen.fillRect(566, middle - each / 2, w - 616, 1.5);
  });
  // Newsprint’s never quite flat.
  pen.fillStyle = `${K.black}0a`;
  pen.fillRect(w / 2 - 1, 0, 3, PAGE.h);
  pen.fillRect(0, PAGE.h / 2, w, 3);
  return page;
}
