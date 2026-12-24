export type Mood = 'delighted' | 'happy' | 'waiting' | 'cross';

type Pen = CanvasRenderingContext2D;

interface Person {
  readonly skin: string;
  readonly coat: string;
  readonly trim: string;
  readonly hair: string;
  /** How tall, next to a grown-up. */
  readonly size?: number;
  /** Things behind the head, then things in front of it. Drawn with the middle of the face at 0, 0, and 46 from there to the chin. */
  readonly behind?: (pen: Pen) => void;
  readonly over?: (pen: Pen) => void;
  readonly body?: (pen: Pen) => void;
  readonly panda?: boolean;
  /** What they say when there is nothing wrong with it. */
  readonly delight: string;
  /** What they say as they walk out. */
  readonly huff: string;
}

const TAU = Math.PI * 2;
function disc(pen: Pen, colour: string, x: number, y: number, rx: number, ry = rx): void {
  pen.fillStyle = colour;
  pen.beginPath();
  pen.ellipse(x, y, rx, ry, 0, 0, TAU);
  pen.fill();
}
function shape(pen: Pen, colour: string, path: string): void {
  pen.fillStyle = colour;
  pen.fill(new Path2D(path));
}
function line(pen: Pen, colour: string, width: number, path: string): void {
  pen.strokeStyle = colour;
  pen.lineWidth = width;
  pen.lineCap = pen.lineJoin = 'round';
  pen.stroke(new Path2D(path));
}

const PEOPLE: Record<string, Person> = {
  'Mrs Pebble': {
    skin: '#f3c9a5', coat: '#7a4fa0', trim: '#e9d8f5', hair: '#c9c6d2',
    behind: (pen) => { disc(pen, '#b5b1c2', 0, -58, 24); disc(pen, '#c9c6d2', 0, -12, 53, 50); },
    over: (pen) => {
      shape(pen, '#c9c6d2', 'M-48-8C-50-62 50-62 48-8 30-40-20-42-48-8Z');
      line(pen, '#4a2616', 3.5, 'M-32-2a13 13 0 1 0 26 0a13 13 0 1 0-26 0M6-2a13 13 0 1 0 26 0a13 13 0 1 0-26 0M-6-3q6-4 12 0');
    },
    body: (pen) => { for (let i = -3; i <= 3; i++) disc(pen, '#fff7ec', i * 9, 62 - i * i * 1.2 + 6, 5); },
    delight: 'I shan’t share it. I’ve only got the one mouth, but still.', huff: 'I’ve seen glaciers ice faster.',
  },
  'Captain Frost': {
    skin: '#eab48c', coat: '#23405f', trim: '#e9bf6a', hair: '#f5f2ea',
    behind: (pen) => disc(pen, '#f5f2ea', 0, 18, 50, 46),
    over: (pen) => {
      shape(pen, '#f5f2ea', 'M-48 0C-46 66-20 74 0 74 20 74 46 66 48 0 38 18 24 18 0 18-24 18-38 18-48 0Z');
      shape(pen, '#fdfbf5', 'M-50-24Q-60-66 0-68 60-66 50-24Z');
      shape(pen, '#23405f', 'M-50-32H50V-18H-50Z');
      shape(pen, '#141f2e', 'M-46-20Q0 0 46-20L40-12Q0 4-40-12Z');
      disc(pen, '#e9bf6a', 0, -34, 9);
    },
    body: (pen) => { for (const y of [78, 100]) for (const x of [-16, 16]) disc(pen, '#e9bf6a', x, y, 5); },
    delight: 'Shipshape. She’ll sail straight down the hatch.', huff: 'The tide won’t wait, and nor will I.',
  },
  'Little Ada': {
    skin: '#9a6240', coat: '#f2b632', trim: '#d8423f', hair: '#2b1a14', size: 0.8,
    behind: (pen) => { for (const x of [-46, 46]) { disc(pen, '#2b1a14', x, -34, 26); disc(pen, '#d8423f', x * 0.8, -24, 8); } disc(pen, '#2b1a14', 0, -10, 50); },
    over: (pen) => shape(pen, '#2b1a14', 'M-46-6C-48-58 48-58 46-6 34-34 6-38 0-46-6-38-34-34-46-6Z'),
    body: (pen) => shape(pen, '#d8423f', 'M-40 46Q0 66 40 46L42 62Q0 84-42 62ZM14 66l18-4 6 44-20 2Z'),
    delight: 'It’s as big as my FACE.', huff: 'I’m telling.',
  },
  'Mr Holly': {
    skin: '#f0c19b', coat: '#7d6a45', trim: '#3f6a4c', hair: '#6b3d22',
    behind: (pen) => disc(pen, '#6b3d22', 0, -4, 50, 42),
    over: (pen) => {
      shape(pen, '#2f6b4a', 'M-40-26C-44-82 44-82 40-26Z');
      shape(pen, '#24543a', 'M-62-24Q0-40 62-24 58-14 0-22-58-14-62-24Z');
      shape(pen, '#4f9c63', 'M10-40q10-18 24-10-2 14-24 10M8-42q-14-12-22 0 8 10 22 0');
      disc(pen, '#d8423f', 9, -41, 5);
      shape(pen, '#6b3d22', 'M0 16C-10 8-34 12-38 26-24 34-8 30 0 24 8 30 24 34 38 26 34 12 10 8 0 16Z');
    },
    body: (pen) => shape(pen, '#d8423f', 'M0 60l-20-10v22ZM0 60l20-10v22Z'),
    delight: 'Capital! I’d tip my hat, but it’s attached.', huff: 'I shall write to the newspaper. Slowly.',
  },
  'Granny Bramble': {
    skin: '#f5d3b8', coat: '#a83a56', trim: '#f7c8d4', hair: '#fbf8f2',
    behind: (pen) => shape(pen, '#e8738f', 'M0-62C-66-62-66 20-34 52H34C66 20 66-62 0-62Z'),
    over: (pen) => {
      for (const [x, y] of [[-30, -28], [-14, -36], [4, -37], [22, -32], [35, -22]] as const) disc(pen, '#fbf8f2', x, y, 11);
      shape(pen, '#f093a9', 'M-20 50Q0 40 20 50L30 74 0 58-30 74Z');
      for (const [x, y] of [[-40, 4], [42, 10], [-24, -52], [22, -53]] as const) disc(pen, '#fff', x, y, 4);
    },
    delight: 'Just like I used to burn.', huff: 'In my day we ate the tray.',
  },
  'Ivy the elf': {
    skin: '#f6cfa8', coat: '#3f9d5c', trim: '#f4d35e', hair: '#d9682f', size: 0.88,
    behind: (pen) => { shape(pen, '#f6cfa8', 'M-40-4L-78-22-42 20ZM40-4L78-22 42 20Z'); shape(pen, '#d9682f', 'M-48-20C-60 30-52 60-40 66L-26 30H26L40 66C52 60 60 30 48-20Z'); },
    over: (pen) => {
      shape(pen, '#d9682f', 'M-46-6C-46-46 46-46 46-6 30-30-10-34-46-6Z');
      shape(pen, '#2f7d49', 'M-48-24C-34-80 6-108 50-92 34-78 44-50 48-24Z');
      shape(pen, '#f4d35e', 'M-52-32Q0-48 52-32V-16Q0-32-52-16Z');
      disc(pen, '#f4d35e', 52, -92, 10);
    },
    delight: 'Don’t tell the workshop. We’re meant to be on sprouts.', huff: 'I have four hundred trains to paint.',
  },
  'The panda': {
    skin: '#fdfaf2', coat: '#2a2a33', trim: '#d8423f', hair: '#2a2a33', panda: true,
    behind: (pen) => { for (const x of [-40, 40]) disc(pen, '#2a2a33', x, -40, 21); },
    body: (pen) => shape(pen, '#d8423f', 'M-46 44Q0 66 46 44L48 62Q0 86-48 62ZM-32 66l-18-2-8 42 22 4Z'),
    delight: 'rolls it once, for luck, and eats it whole.', huff: 'leaves in a snowball.',
  },
  'A man in red': {
    skin: '#f3bd97', coat: '#c9293a', trim: '#fdfaf2', hair: '#fdfaf2', size: 1.12,
    behind: (pen) => disc(pen, '#fdfaf2', 0, 22, 54, 50),
    over: (pen) => {
      shape(pen, '#fdfaf2', 'M-50-4C-52 74-20 90 0 90 20 90 52 74 50-4 40 14 24 16 0 16-24 16-40 14-50-4Z');
      shape(pen, '#c9293a', 'M-46-26C-34-86 20-96 62-40L70-8 54-14 46-26Z');
      shape(pen, '#fdfaf2', 'M-52-36Q0-52 52-36V-16Q0-32-52-16Z');
      disc(pen, '#fdfaf2', 68, -2, 13);
    },
    delight: 'Ho. That’s one ho. You’ll get the rest tonight.', huff: 'I do have other places to be.',
  },
};

const personOf = (name: string): Person => PEOPLE[name] ?? PEOPLE['Mrs Pebble']!;
/** What somebody says about their cookie. The panda does not talk, so it is told what the panda does. */
export function says(name: string, about: 'delight' | 'huff'): string {
  const person = personOf(name);
  return person.panda ? `${name} ${person[about]}` : `“${person[about]}”`;
}

/** Somebody at the counter, seen from the chest up, with the counter at 0. They are about 200 tall. */
export function drawPerson(pen: Pen, name: string, mood: Mood, time: number): void {
  const person = personOf(name);
  const breath = Math.sin(time * 2 + name.length) * 1.5;
  const hop = mood === 'delighted' ? Math.abs(Math.sin(time * 9)) * 12 : 0;
  pen.save();
  pen.scale(person.size ?? 1, person.size ?? 1);
  pen.translate(0, -110 - hop + breath);
  if (mood === 'cross') pen.rotate(Math.sin(time * 16) * 0.012);

  shape(pen, person.coat, 'M-34 44C-70 52-82 84-84 150H84C82 84 70 52 34 44Z');
  shape(pen, 'rgb(0 0 0 / 13%)', 'M34 44C70 52 82 84 84 150H50C54 100 48 70 20 56Z');
  person.behind?.(pen);
  shape(pen, person.trim, 'M-32 42Q0 66 32 42L36 56Q0 80-36 56Z');
  person.body?.(pen);

  if (!person.panda) for (const x of [-44, 44]) disc(pen, person.skin, x, 4, 10, 12);
  disc(pen, person.skin, 0, 0, person.panda ? 52 : 45, person.panda ? 47 : 48);
  if (person.panda) for (const way of [-1, 1]) {
    pen.save();
    pen.rotate(way * -0.5);
    disc(pen, '#2a2a33', way * 21, 4, 14, 18);
    pen.restore();
  }
  for (const x of [-27, 27]) disc(pen, mood === 'cross' ? 'rgb(205 50 40 / 45%)' : 'rgb(230 90 90 / 32%)', x, 16, 9, 7);

  const ink = '#33180f';
  const eye = person.panda ? '#fdfaf2' : ink;
  const blink = (time + name.length * 0.7) % 3.7 < 0.12;
  for (const x of [-18, 18]) {
    if (mood === 'delighted') line(pen, eye, 4, `M${x - 8} 1Q${x}-9 ${x + 8} 1`);
    else if (blink) line(pen, eye, 4, `M${x - 6}-1H${x + 6}`);
    else disc(pen, eye, x, -2, 5, 6.5);
  }
  if (mood === 'cross' && !person.panda) line(pen, ink, 4.5, 'M-28-18L-10-11M28-18L10-11');
  if (person.panda) disc(pen, ink, 0, 13, 8, 5.5);
  else shape(pen, 'rgb(150 70 40 / 45%)', 'M-6 11Q0 18 6 11 4 5 0 5-4 5-6 11Z');
  person.over?.(pen);
  // Over any beard, so that everybody's mood can be read.
  const y = person.over && (name === 'Captain Frost' || name === 'A man in red') ? 32 : name === 'Mr Holly' ? 35 : 25;
  if (mood === 'delighted') shape(pen, '#7c2230', `M-15 ${y - 3}H15Q13 ${y + 15} 0 ${y + 15}-13 ${y + 15}-15 ${y - 3}Z`);
  else line(pen, ink, 4, { happy: `M-12 ${y}Q0 ${y + 11} 12 ${y}`, waiting: `M-9 ${y + 3}H9`, cross: `M-12 ${y + 8}Q0 ${y - 4} 12 ${y + 8}` }[mood]);
  pen.restore();
}
