import type { Pen } from './mosaic';

const [INK, GOLD, RED, BLUE, GREEN, CREAM, BROWN, TERRA, GREY, PINK, NIGHT] = ['#33231c', '#f2bd35', '#b3352b', '#2f6c9e', '#4a7d4e', '#f7eed7', '#7c4b28', '#cf7a45', '#9aa3a5', '#e2a08f', '#1e3a63'];
/** Each thing in the sale, in a box 32 by 32, back to front. */
export const THINGS: Readonly<Record<string, readonly (readonly [fill: string, path: string])[]>> = {
  dinner: [[INK, 'M2 26h28v4H2z'], [BLUE, 'M4 20a12 7 0 1 0 24 0a12 7 0 1 0-24 0'], [CREAM, 'M7 19a9 4 0 1 0 18 0a9 4 0 1 0-18 0'], [BLUE, 'M5 12a11 5 0 1 0 22 0a11 5 0 1 0-22 0'], [CREAM, 'M8 11a8 3 0 1 0 16 0a8 3 0 1 0-16 0'], [RED, 'M13 3h6l2 7H11z']],
  jug: [[INK, 'M21 9h8v13h-8v-3h5v-7h-5z'], [TERRA, 'M8 4h14l-2 6q6 6 4 14-2 6-9 6t-9-6q-2-8 4-14z'], [CREAM, 'M7 17h16v3H7z'], [INK, 'M8 3h14v3H8z']],
  pig: [[PINK, 'M5 16a12 9 0 1 0 24 0a12 9 0 1 0-24 0'], [PINK, 'M8 22h5v7H8zM20 22h5v7h-5z'], ['#c97f70', 'M1 13h7v8H1z'], [INK, 'M2 15h2v3H2zM5 15h2v3H5zM10 11h3v3h-3z'], ['#c97f70', 'M12 3h6v6h-6zM28 11l4-5v10z']],
  gravy: [[CREAM, 'M2 11q7 2 12 0h12q-1 12-12 13Q4 23 2 11z'], [BLUE, 'M4 14h21v2H5z'], [INK, 'M25 9h6v9h-6v-3h3v-3h-3z'], [CREAM, 'M9 23h10v5H9z'], [BROWN, 'M7 9h17v3H7z']],
  uncle: [[GOLD, 'M3 1h26v30H3z'], [GREEN, 'M6 4h20v24H6z'], [INK, 'M8 28q1-9 8-9t8 9z'], ['#e4b48c', 'M11 8h10v9q-2 5-5 5t-5-5z'], [GREY, 'M10 6h12v4H10zM9 9h3v7H9zM20 9h3v7h-3z'], [INK, 'M12 12h3v2h-3zM17 12h3v2h-3z'], [GREY, 'M12 17h8v3h-8z']],
  landscape: [[GOLD, 'M0 4h32v25H0z'], ['#9cc9da', 'M3 7h26v19H3z'], [BLUE, 'M3 24L12 10l7 10 4-6 6 9v3H3z'], [CREAM, 'M12 10l4 6H9z'], [GREEN, 'M3 23h26v3H3z']],
  bust: [[GREY, 'M10 24h12v7H10z'], [CREAM, 'M6 25q0-6 7-7V9q0-6 5-7 6 1 6 8 0 7-5 9 7 1 7 6z'], [GREY, 'M13 3h11v4H13zM15 12h3v2h-3zM20 12h3v2h-3z'], [INK, 'M18 14h2v2h-2zM17 18h5v1h-5z']],
  harp: [[GOLD, 'M4 2h5v28H4z'], [GOLD, 'M4 2q10 8 20 0l4 4q-11 11-22 3zM6 26l20-21 3 3L9 30z'], [INK, 'M11 10h1v13h-1zM15 11h1v8h-1zM19 10h1v6h-1zM22 8h1v5h-1z']],
  ladder: [[BROWN, 'M8 1h4v30H8zM20 1h4v30h-4z'], [TERRA, 'M11 5h10v3H11zM11 12h10v3H11zM11 19h10v3H11zM11 26h10v3H11z']],
  wheel: [[BROWN, 'M2 16a14 14 0 1 0 28 0a14 14 0 1 0-28 0M6 16a10 10 0 1 1 20 0a10 10 0 1 1-20 0'], [TERRA, 'M14 5h4v22h-4zM5 14h22v4H5z'], [INK, 'M12 12h8v8h-8z']],
  bell: [[BROWN, 'M12 1h8v5h-8z'], [GOLD, 'M9 5h14q3 4 3 14l4 6H2l4-6Q6 9 9 5z'], [INK, 'M13 25h6v5h-6zM19 8h2l-3 6h3l-4 9h-2l2-7h-3z']],
  hinges: [[BROWN, 'M2 12h28v18H2z'], [TERRA, 'M4 15h24v2H4zM4 21h24v2H4z'], [GREY, 'M5 3h8v10H5zM15 5h9v8h-9zM23 2h5v11h-5z'], [INK, 'M8 5h2v2H8zM18 7h2v2h-2z']],
  goat: [[CREAM, 'M8 13h16q5 3 4 9l-4 1H10zM10 21h4v10h-4zM21 21h4v10h-4z'], [CREAM, 'M3 6h9v12H6z'], [INK, 'M4 9h2v2H4zM9 9h2v2H9zM5 15h3v2H5z'], [GREY, 'M4 1h2v6H4zM9 1h2v6H9zM6 18h3v5H6z'], [INK, 'M10 29h4v2h-4zM21 29h4v2h-4z']],
  doves: [[CREAM, 'M2 10h7v5q8 1 8 8l-3 3H7q-5-6-5-16z'], [CREAM, 'M30 7h-7v5q-7 1-7 8l4 3h6q5-6 4-16z'], [INK, 'M4 11h2v2H4zM26 8h2v2h-2z'], [GOLD, 'M0 12h3v2H0zM29 9h3v2h-3z'], [BROWN, 'M0 26h32v3H0z']],
  goose: [[CREAM, 'M10 2h7v13h8q6 1 5 7-2 6-10 6h-5Q8 26 9 15z'], [GOLD, 'M4 5h7v3H4zM14 27h3v5h-3zM21 27h3v5h-3z'], [INK, 'M11 4h2v2h-2z'], [GREY, 'M17 18h10v3l-5 3h-5z']],
  bees: [[GOLD, 'M12 2h8v5h-8zM8 7h16v6H8zM5 13h22v7H5zM4 20h24v8H4z'], [BROWN, 'M8 12h16v1H8zM5 19h22v1H5zM4 28h24v3H4z'], [INK, 'M13 21h6v7h-6zM1 6h4v2H1zM27 9h4v2h-4zM26 2h3v2h-3z']],
  coat: [[RED, 'M9 4h14v26H9z'], [BLUE, 'M23 5l8 14-5 3-4-8z'], [GOLD, 'M9 10h14v3H9z'], [GREEN, 'M9 16h14v3H9z'], [BLUE, 'M9 22h14v3H9z'], [CREAM, 'M13 3h6l-3 6z'], [INK, 'M15 9h2v21h-2z']],
  fruit: [[TERRA, 'M1 22h30v5H1z'], [GOLD, 'M7 13h18v10H7z'], [RED, 'M7 19h18v3H7zM9 5h7v7H9z'], [GREEN, 'M14 2h5v4h-5zM20 11h5v3h-5z'], ['#6b3f86', 'M17 6h7v7h-7z'], [GOLD, 'M4 8h6v5H4z']],
  slipper: [['#bfe3ea', 'M2 21q8 0 13-7l10-9 5 3-1 21h-3V17q-5 9-12 10H3z'], [CREAM, 'M16 15l9-8 2 2-9 9z'], [BLUE, 'M2 25h13v2H3z']],
  cloak: [[NIGHT, 'M12 3h8l9 27H3z'], [BLUE, 'M12 3h3l-3 27H8zM20 3l5 27h-4L17 3z'], [GOLD, 'M12 5h8v3h-8z'], [CREAM, 'M12 16h3v3h-3zM18 16h3v3h-3z']],
  lamp: [[GOLD, 'M2 12l9 3h12q4 0 7-5v5q-2 7-9 8H12Q6 21 2 12z'], [GOLD, 'M14 9h6v6h-6zM12 23h9v4h-9z'], [RED, 'M16 6h2v3h-2z'], [CREAM, 'M1 2h3v3H1zM4 5h3v3H4zM1 8h3v3H1z']],
  box: [[BROWN, 'M3 9h26v21H3z'], [TERRA, 'M1 5h30v6H1z'], [CREAM, 'M7 15h18v10H7z'], [RED, 'M9 17h4v2H9zM14 17h4v2h-4zM19 17h4v2h-4zM10 21h12v2H10z']],
  carpet: [[RED, 'M2 14q7-6 14 0t14 0v9q-7 6-14 0t-14 0z'], [GOLD, 'M5 15q6-4 11 1t11 1v4q-6 4-11-1T5 19z'], [BLUE, 'M9 16h4v3H9zM19 18h4v3h-4z'], [CREAM, 'M0 14h2v9H0zM30 14h2v9h-2z']],
  wishes: [[GOLD, 'M16 1l3 8h8l-6 6 3 9-8-5-8 5 3-9-6-6h8z'], [GREY, 'M1 21l2 4h4l-3 3 1 4-4-2zM31 21l-2 4h-4l3 3-1 4 4-2z']],
  camel: [[TERRA, 'M8 14q3-9 7-1 3-8 7 0 5 1 5 8l-1 3H9z'], [TERRA, 'M10 21h3v11h-3zM22 21h3v11h-3zM15 22h2v9h-2zM3 5h4v13l5 1v4H7Q3 21 3 16z'], [TERRA, 'M0 3h8v5H0z'], [INK, 'M3 4h2v2H3z'], [RED, 'M12 11h7v6h-7z']],
  star: [[CREAM, 'M16 0l3 12 13 4-13 4-3 12-3-12L0 16l13-4z'], [GOLD, 'M16 5l2 9 9 2-9 2-2 9-2-9-9-2 9-2z'], [CREAM, 'M14 14h4v4h-4z']],
  gold: [['#d99b1e', 'M3 27l4-14 9-6 10 5 4 15z'], ['#ffe08a', 'M7 13l9-6 2 9-9 4z'], [GOLD, 'M18 16l8-4 4 15H18z'], [CREAM, 'M12 10h3v3h-3z']],
  incense: [[GOLD, 'M8 18h16l-3 8H11zM12 26h8v5h-8z'], [BROWN, 'M9 16h14v3H9z'], [CREAM, 'M14 11h3v5h-3zM17 6h3v6h-3zM13 1h4v6h-4z'], [GREY, 'M19 1h3v3h-3z']],
  myrrh: [[BLUE, 'M9 11h14q6 8 1 18H8Q3 19 9 11z'], [GOLD, 'M10 7h12v5H10zM6 18h20v3H6z'], [RED, 'M12 3h8v4h-8z'], [CREAM, 'M10 23h3v3h-3z']],
  stable: [[BROWN, 'M5 13h22v18H5z'], [TERRA, 'M16 1L0 14h32z'], [INK, 'M10 17h12v14H10z'], [GOLD, 'M10 27h12v4H10z'], [CREAM, 'M15 6h3v4h-3z']],
  anything: [[CREAM, 'M8 6q8-6 16 0 6 11 7 24H1Q2 17 8 6z'], [GREY, 'M9 10l2 18H9zM21 9l3 19h-3zM15 7h2v20h-2z']],
};
export function drawThing(pen: Pen, id: string, x: number, y: number, size: number): void {
  pen.save();
  pen.translate(x, y);
  pen.scale(size / 32, size / 32);
  for (const [fill, path] of THINGS[id] ?? []) {
    pen.fillStyle = fill;
    pen.fill(new Path2D(path), 'evenodd');
  }
  pen.restore();
}
