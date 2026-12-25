/** What everybody’s resolved to do. Each is drawn on a square 64 across. */
export interface Picture {
  readonly id: string;
  readonly title: string;
  /** Whose it is. */
  readonly who: string;
  /** Things it could be, from a distance. */
  readonly fakes: readonly [string, string, string];
  /** How it went. */
  readonly went: string;
  readonly art: string;
}

const o = (x: number, y: number, r: number, fill: string): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const e = (x: number, y: number, rx: number, ry: number, fill: string, turn = 0): string => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${turn ? ` transform="rotate(${turn} ${x} ${y})"` : ''}/>`;
const b = (x: number, y: number, w: number, h: number, fill: string, round = 0): string => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${round ? ` rx="${round}"` : ''}/>`;
const p = (d: string, fill: string): string => `<path d="${d}" fill="${fill}"/>`;
const l = (d: string, stroke: string, wide: number): string => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${wide}" stroke-linecap="round" stroke-linejoin="round"/>`;
const all = (fill: string): string => b(0, 0, 64, 64, fill);
const many = (count: number, draw: (i: number) => string): string => Array.from({ length: count }, (_, i) => draw(i)).join('');

export const PICTURES: readonly Picture[] = [
  {
    id: 'fruit', title: 'Eat more fruit', who: 'Mr Abara', fakes: ['Play more snooker', 'Learn to juggle', 'Visit the planets'],
    went: 'Had an orange in March. Talked about it until June.',
    art: all('#7fb9b0') + b(0, 46, 64, 18, '#c98f5b') + l('M40 20Q56 22 57 38', '#f6d43c', 9) + o(20, 32, 11, '#f28a1e') + o(41, 33, 11, '#d8362b') + l('M41 23q1-5 5-7', '#5a3a1e', 2) + p('M42 19q7-6 11-1-5 5-11 1z', '#4e9a3d') + o(31, 27, 10, '#f79a2c') + o(28, 24, 2.5, '#ffc77b') + o(17, 29, 2.5, '#ffc77b') + o(37, 30, 2.5, '#f58579') + p('M7 38h50q-3 18-18 18H25Q10 56 7 38z', '#f5efe2') + p('M7 38h50l-1 5H8z', '#3e6fae'),
  },
  {
    id: 'juggle', title: 'Learn to juggle', who: 'Gita at number 11', fakes: ['Eat more fruit', 'Take up bowling', 'See the northern lights'],
    went: 'Can do three, if you count the one on the floor.',
    art: all('#35408f') + l('M12 46Q32-14 52 46', '#5361b8', 1.5) + o(15, 32, 7, '#f0452f') + o(32, 15, 7, '#ffc928') + o(49, 32, 7, '#38c172') + o(13, 30, 2, '#ff9c8d') + o(30, 13, 2, '#fff0b5') + o(47, 30, 2, '#a5f0c4') + l('M4 64 12 52', '#e7a77e', 8) + l('M60 64 52 52', '#e7a77e', 8) + p('M5 49q8 7 16 0l-4 9H8z', '#e7a77e') + p('M43 49q8 7 16 0l-3 9h-9z', '#e7a77e') + l('M1 64l4-6', '#e8e4f5', 9) + l('M63 64l-4-6', '#e8e4f5', 9),
  },
  {
    id: 'trombone', title: 'Learn the trombone', who: 'Mrs Pike', fakes: ['Fix the plumbing', 'Find some paperclips', 'Grow a longer moustache'],
    went: 'It’s going very well. The neighbours have resolved to move.',
    art: all('#8f2436') + l('M10 54 46 18', '#f3b631', 3.4) + l('M18 60 52 26', '#f3b631', 3.4) + l('M10 54q-4 8 8 6', '#f3b631', 3.4) + l('M46 18 26 12Q12 10 14 22l12 16', '#f3b631', 3.4) + p('M40 2q8 12 22 16-14 2-24 12l-6-8q10-8 8-20z', '#ffd35e') + e(51, 10, 4, 14, '#c98a14', -45) + l('M24 34l6 6M34 24l6 6', '#fff1b8', 2.4) + l('M52 26l5-1', '#e8e8ee', 4),
  },
  {
    id: 'early', title: 'Get up earlier', who: 'Olly', fakes: ['Take up boxing', 'Learn the drums', 'Eat more pies'],
    went: 'Got up at five, once. It was dark, and there was nobody there.',
    art: all('#f7cf8b') + b(0, 52, 64, 12, '#a45a3c') + l('M19 52l-5 5M45 52l5 5', '#2f6f7a', 5) + e(18, 15, 9, 7, '#e2b32e', -38) + e(46, 15, 9, 7, '#e2b32e', 38) + l('M32 14V7', '#2f6f7a', 4) + o(32, 35, 21, '#2f8f9b') + o(32, 35, 16, '#fffaf0') + l('M32 35V24M32 35l8 8', '#2a2a3a', 3) + many(12, (i) => o(32 + Math.sin(i * 0.5236) * 13, 35 - Math.cos(i * 0.5236) * 13, 1, '#2a2a3a')) + l('M5 24l5 3M4 33h5M59 24l-5 3M60 33h-5', '#e4574a', 2.4),
  },
  {
    id: 'run', title: 'Go for a run', who: 'Dev', fakes: ['Buy a sports car', 'Eat more salmon', 'Catch a parrot'],
    went: 'Ran for a bus. It wasn’t even the right bus.',
    art: all('#bfe3ef') + b(0, 44, 64, 20, '#d4553d') + b(0, 52, 64, 1.6, '#fbe9df') + b(0, 60, 64, 1.6, '#fbe9df') + p('M8 24q6 6 14-2l8 2q8 12 24 14 6 2 6 10H8q-4-14 0-24z', '#ff7a1a') + p('M8 24q6 6 14-2l4 1-4 12q-8 4-15 2z', '#2743a6') + p('M6 47h54q2 7-4 7H12q-7 0-6-7z', '#fffdf6') + b(8, 51, 50, 3, '#2743a6', 1.5) + l('M29 25l-5 7M34 30l-5 6M40 34l-5 6', '#fffdf6', 2.4) + p('M22 44q14-2 20-6l6 3q-10 4-26 3z', '#ffe14a') + l('M0 20h12M52 14h10M44 22h8', '#ffffff', 2.4),
  },
  {
    id: 'cat', title: 'Get a cat', who: 'The Lomaxes', fakes: ['Knit a jumper', 'Carve a pumpkin', 'Eat more cheese'],
    went: 'It’s come with some resolutions of its own.',
    art: all('#4c7a5b') + b(0, 48, 64, 16, '#35573f') + p('M14 8l12 9h12l12-9 3 22q0 22-21 22T11 30z', '#ee8f34') + p('M17 15l7 5-6 6zM47 15l-7 5 6 6z', '#f9c0b5') + l('M32 16v8M26 17l1 6M38 17l-1 6M12 34h7M13 40l6-1M52 34h-7M51 40l-6-1', '#b85c14', 2.6) + e(23, 32, 4.6, 5, '#fdf6d8') + e(41, 32, 4.6, 5, '#fdf6d8') + e(23, 32, 1.6, 4.4, '#1c2b1f') + e(41, 32, 1.6, 4.4, '#1c2b1f') + e(27.5, 42, 6, 4.4, '#fdeedd') + e(36.5, 42, 6, 4.4, '#fdeedd') + p('M29 37h6l-3 4z', '#d7505a') + l('M22 42 8 40M22 45 9 48M42 42l14-2M42 45l13 3', '#fff7e4', 1) + p('M20 64q-2-14 12-14t12 14z', '#ee8f34'),
  },
  {
    id: 'books', title: 'Read more books', who: 'Mr Finch', fakes: ['Paint the stairs', 'Collect old flags', 'Make a better sandwich'],
    went: 'Bought eleven. They look very well read from here.',
    art: all('#f1e3c6') + b(0, 57, 64, 7, '#7b4a2c') + b(8, 47, 48, 10, '#29507f', 1.5) + b(12, 49, 44, 6, '#fff8e7') + b(8, 47, 6, 10, '#1c3a60', 1.5) + b(12, 38, 44, 9, '#c8372d', 1.5) + b(12, 40, 40, 5, '#fff8e7') + b(50, 38, 6, 9, '#8f1f18', 1.5) + b(6, 28, 46, 10, '#3f8f5f', 1.5) + b(10, 30, 42, 6, '#fff8e7') + b(6, 28, 6, 10, '#276141', 1.5) + b(14, 20, 40, 8, '#e8a92c', 1.5) + b(14, 22, 36, 4, '#fff8e7') + b(48, 20, 6, 8, '#a87310', 1.5) + p('M12 20q8-9 20-4 12-5 20 4-10-4-20 0-10-4-20 0z', '#ffffff') + l('M12 20q10-4 20 0 10-4 20 0', '#7c5fa8', 2.4) + l('M32 16v4', '#c9bfa8', 1.4),
  },
  {
    id: 'swim', title: 'Swim in the sea', who: 'Hilde', fakes: ['Dye the curtains', 'Sail round the world', 'Do more washing-up'],
    went: 'Every day in January. Nobody’s been able to talk to Hilde about anything else since.',
    art: all('#a9d8e6') + o(52, 11, 6, '#fff3b3') + b(0, 24, 64, 40, '#2d86a8') + p('M0 26q8-5 16 0t16 0 16 0 16 0v6H0z', '#4aa7c4') + o(32, 29, 11, '#edb791') + p('M20 29q-1-15 12-15t12 15q-12-6-24 0z', '#e63e5c') + l('M21 24q11-5 22 0', '#ffffff', 2) + b(23, 28, 8, 5, '#1f2a44', 2.5) + b(33, 28, 8, 5, '#1f2a44', 2.5) + l('M31 30h2', '#1f2a44', 1.6) + e(32, 37, 3, 2.2, '#7a2430') + p('M0 42q8-6 16 0t16 0 16 0 16 0v22H0z', '#1f6f92') + p('M0 53q8-5 16 0t16 0 16 0 16 0v11H0z', '#175a7a') + l('M14 41q4-3 8 0M42 41q4-3 8 0M4 52q4-3 8 0', '#e4f6fb', 2),
  },
  {
    id: 'carrot', title: 'Grow my own vegetables', who: 'Mrs Okafor', fakes: ['Launch a rocket', 'Buy a traffic cone', 'Dig for treasure'],
    went: 'There’s one carrot. It’s got a name now, so nobody can eat it.',
    art: all('#9ed4ee') + b(0, 22, 64, 42, '#6b4326') + p('M0 22q8-4 16 0t16 0 16 0 16 0v5H0z', '#4c8c3a') + many(9, (i) => o((i * 23) % 62, 32 + ((i * 13) % 29), 1.6, '#8a5c38')) + l('M32 22Q20 14 16 5M32 22Q30 10 32 2M32 22Q44 14 48 5M32 22Q24 12 24 3M32 22q9-10 8-19', '#3fa34a', 3.4) + p('M22 24q10-6 20 0 2 16-10 37-12-21-10-37z', '#f47b20') + l('M24 31h7M40 36h-6M26 41h5M37 47h-4', '#c4560c', 1.8) + p('M25 25q-1 8 3 20-6-10-3-20z', '#ffb066'),
  },
  {
    id: 'phone', title: 'Look at my phone less', who: 'Tamsin', fakes: ['Change a light bulb', 'Learn to weld', 'Haunt somebody'],
    went: 'There’s an app for it. Tamsin checks it every few minutes.',
    art: all('#12132c') + o(32, 27, 26, '#1f2a55') + o(32, 27, 19, '#2e4483') + b(20, 6, 24, 42, '#0a0a14', 4) + b(22, 10, 20, 33, '#9fe3ff', 1) + b(24, 13, 12, 5, '#ffffff', 2) + b(28, 20, 12, 5, '#5dbb63', 2) + b(24, 27, 14, 5, '#ffffff', 2) + b(30, 34, 10, 5, '#5dbb63', 2) + o(41, 9, 4, '#ff3b4d') + p('M8 64q0-16 12-24l3 6q-3 6 0 8h18q3-4 1-12l3-3q9 12 9 25z', '#8c5a78') + l('M43 27l5 1M43 33l5 1M43 39l4 1', '#a86f90', 4.6) + l('M22 38l4-8', '#a86f90', 5.6),
  },
  {
    id: 'bread', title: 'Bake my own bread', who: 'Mr Tuck', fakes: ['Get a suntan', 'Stroke more tortoises', 'Move to the desert'],
    went: 'It’s holding the shed door open.',
    art: all('#e9d9bd') + b(0, 40, 64, 24, '#b9835a') + b(4, 44, 56, 12, '#8d5a36', 3) + p('M8 46Q4 20 32 19t24 27q0 3-4 3H12q-4 0-4-3z', '#c67a2f') + p('M11 40Q12 23 32 22t21 18Q46 27 32 27T11 40z', '#e29d4c') + l('M20 26q5 5 3 12M31 24q5 6 3 13M42 26q5 5 3 12', '#f8dfae', 3.4) + many(9, (i) => o(14 + i * 4.4, 32 + ((i * 7) % 9), 0.7, '#fff3d6')) + l('M8 58h38', '#dfe4ea', 3.6) + l('M47 58h11', '#40261a', 4.4) + l('M22 14q-3-4 0-7t0-6M34 13q-3-4 0-7t0-6', '#ffffff', 1.8),
  },
  {
    id: 'spider', title: 'Be braver about spiders', who: 'Big Ron', fakes: ['Get my hair cut', 'Practise my signature', 'Mend the window'],
    went: 'They’re on first-name terms. The spider’s called Ron as well.',
    art: all('#dfeaf0') + many(5, (i) => b(0, i * 14 - 1, 64, 1.4, '#bdd0da') + b(i * 14 + 3, 0, 1.4, 64, '#bdd0da')) + l('M32 0V24', '#8394a0', 1.2) + l('M27 30Q14 16 7 24M27 34Q12 28 5 40M27 38Q14 38 10 54M29 41Q22 46 22 60M37 30Q50 16 57 24M37 34Q52 28 59 40M37 38Q50 38 54 54M35 41Q42 46 42 60', '#2a2230', 2.6) + o(32, 40, 11, '#2a2230') + o(32, 28, 7.5, '#3a3044') + o(29, 27, 2.6, '#ffffff') + o(35, 27, 2.6, '#ffffff') + o(29.4, 27.6, 1.2, '#000000') + o(34.6, 27.6, 1.2, '#000000') + l('M29.5 32q2.5 2 5 0', '#ffffff', 1) + p('M32 34l3 5-3 6-3-6z', '#d8433c'),
  },
  {
    id: 'ironing', title: 'Keep on top of the ironing', who: 'Priti and Paul', fakes: ['Sail a small boat', 'Meet a shark', 'Be nicer to pigeons'],
    went: 'It’s the ironing that’s on top. They can hear it moving.',
    art: all('#f4c6c9') + p('M0 46 64 38V64H0z', '#4c7fbf') + l('M0 54l64-8M0 62l64-8M14 45l4 19M34 42l4 22M54 40l4 24', '#75a3da', 2) + p('M8 45Q12 24 36 22h16l4 21z', '#e9edf2') + p('M8 45l48-2v4L8 49z', '#8b98a8') + p('M20 34q5-6 15-6h11l2 9H19z', '#2d3b53') + l('M22 24q2-12 16-12h14l-2 12', '#2d3b53', 5) + o(30, 33, 2.4, '#ff5a3c') + l('M52 12q8-2 9-12', '#2d3b53', 2) + l('M6 40q-4-4 0-8t0-8M13 32q-4-4 0-8t0-8', '#ffffff', 2),
  },
  {
    id: 'kite', title: 'Fly a kite', who: 'Little Wen', fakes: ['Fold more napkins', 'Win at cards', 'Mend the stained glass'],
    went: 'It’s in the tree with last year’s.',
    art: all('#6cc0ee') + e(12, 14, 12, 5, '#ffffff') + e(20, 10, 9, 5, '#ffffff') + e(54, 40, 13, 5, '#ffffff') + p('M0 58q32-10 64 0v6H0z', '#64ae4b') + p('M38 4 24 22l14 24z', '#e8412f') + p('M38 4 54 22 38 46z', '#ffc62b') + p('M38 22H24l14 24z', '#7b3fa0') + p('M38 22h16L38 46z', '#2f9e63') + l('M38 4v42M24 22h30', '#4a2c1c', 1.2) + l('M38 46Q26 50 30 55T10 62', '#4a2c1c', 1) + p('M33 47l-5-3v6zM33 47l5-2-1 6zM27 53l-5-3v6zM27 53l5-2v6z', '#ff7fb0'),
  },
  {
    id: 'piano', title: 'Practise the piano', who: 'Mr Lindqvist', fakes: ['Save the zebras', 'Cross at the crossing', 'Learn to read barcodes'],
    went: 'Knows the first half of something. Nobody knows which something.',
    art: all('#1a1a22') + b(0, 12, 64, 3, '#a0222e') + many(7, (i) => b(i * 9.2 + 0.2, 15, 8.6, 43, '#fbf8ef', 1)) + [0, 1, 3, 4, 5].map((i) => b(i * 9.2 + 6.4, 15, 5.4, 27, '#17171d', 1) + b(i * 9.2 + 7.4, 16, 1.4, 22, '#44444f')).join('') + b(0, 58, 64, 6, '#0d0d12') + b(20, 3, 24, 5, '#c69a3f', 1) + p('M37 64q-3-12-1-18l3-1 1 9 2-12 3 0 0 11 3-10 3 1-1 11 3-7 2 1-3 15z', '#e2a27b'),
  },
  {
    id: 'cactus', title: 'Keep a plant alive', who: 'Student house, number 9', fakes: ['Stroke a hedgehog', 'Conduct an orchestra', 'Eat more pickles'],
    went: 'Everyone’s been watering it. It turns out it’s a candle.',
    art: all('#f6b89a') + b(0, 54, 64, 10, '#87506b') + l('M16 24v9q0 5 6 5h8M48 18v9q0 5-6 5h-8', '#3a8a58', 7.4) + b(24, 8, 16, 38, '#46a069', 8) + l('M28 14v28M32 12v30M36 14v28', '#2f7a4c', 1.4) + many(12, (i) => l(`M${27 + (i % 3) * 5} ${14 + Math.floor(i / 3) * 7}l-2-1m2 1l2-1`, '#f8f3cd', 0.9)) + o(32, 7, 4.4, '#ee3f7d') + o(32, 6, 1.6, '#ffd84a') + p('M18 42h28l-4 18H22z', '#d5652e') + b(16, 40, 32, 5, '#b84f1d', 1),
  },
  {
    id: 'water', title: 'Drink more water', who: 'Coach Bell', fakes: ['Clean the fish tank', 'Look out of the window', 'Get a taller hat'],
    went: 'Two litres a day. Hasn’t seen the end of a film since.',
    art: all('#f3efe6') + b(0, 52, 64, 12, '#d9cbb4') + e(34, 55, 17, 3, '#b8a88d') + p('M16 8h32l-4 47H20z', '#d5ecf5') + p('M17.4 22h29.2L44 54H20z', '#4fb3e0') + e(32, 22, 14.6, 3, '#9adcf4') + b(24, 26, 10, 9, '#c9eefb', 2) + b(33, 32, 9, 8, '#dbf5fd', 2) + l('M21 14l3 34', '#ffffff', 2.4) + e(32, 8, 16, 2.6, '#eef8fc') + o(47, 10, 7, '#ffd93b') + o(47, 10, 5, '#fff3ae') + l('M47 5v10M42 10h10', '#ffd93b', 1.2) + o(28, 44, 1.4, '#d8f3fd') + o(35, 48, 1.2, '#d8f3fd'),
  },
  {
    id: 'coffee', title: 'Drink less coffee', who: 'Nurse Adebayo', fakes: ['Dig a well', 'Meet an owl', 'Listen to more records'],
    went: 'Down to one a day. It’s a bucket.',
    art: all('#dfa36f') + many(6, (i) => b(0, i * 11 + 5, 64, 1, '#c78a56')) + o(30, 34, 26, '#f7f3ea') + o(30, 34, 22, '#e6dfd0') + l('M46 26q12-10 13 0t-9 8', '#ffffff', 5) + o(30, 34, 17, '#ffffff') + o(30, 34, 14, '#4a2615') + o(30, 34, 11.6, '#6b3a20') + p('M30 42q-10-7-7-12 3-4 7 0 4-4 7 0 3 5-7 12z', '#e8c79c') + e(56, 54, 4, 7, '#cfd4da', 28) + l('M54 47 46 58', '#cfd4da', 2),
  },
  {
    id: 'cheese', title: 'Eat less cheese', who: 'Mouse, behind the fridge', fakes: ['Fly to the moon', 'Buy a new sponge', 'Paint the house yellow'],
    went: 'Didn’t. Isn’t sorry.',
    art: all('#3f6f8f') + b(0, 48, 64, 16, '#a9693f') + p('M6 34 44 12q12 4 14 18v4z', '#ffe07a') + b(6, 34, 52, 19, '#f9bf30') + e(18, 43, 5, 4.4, '#d99a15') + e(34, 47, 4, 3.6, '#d99a15') + e(45, 40, 5.4, 4.6, '#d99a15') + e(28, 38, 2.4, 2, '#d99a15') + e(40, 24, 4.4, 2.6, '#e6b93f', -14) + e(28, 29, 2.6, 1.6, '#e6b93f', -14) + p('M58 44q-6 1-6 5t6 4z', '#a9693f') + e(56, 57, 5, 3.4, '#8a8590') + o(52.6, 54, 2, '#c5a0a6') + o(51.6, 57, 0.8, '#111111') + l('M61 57q4-1 3-6', '#c5a0a6', 1.2),
  },
  {
    id: 'moon', title: 'Go to bed before midnight', who: 'Everybody at number 3', fakes: ['Eat more bananas', 'Buy a scythe', 'Smile more'],
    went: 'It’s ten past one. This is only the draft.',
    art: all('#141a44') + many(14, (i) => o((i * 37 + 5) % 63, (i * 17 + 3) % 40, i % 3 ? 0.7 : 1.3, '#dfe6ff')) + p('M44 6a19 19 0 1 0 8 32 16 16 0 0 1-8-32z', '#ffe9a0') + p('M0 52q14-6 30-2t34-2v16H0z', '#2c3a7c') + b(6, 40, 5, 22, '#8a5a3a', 1) + e(20, 48, 10, 5, '#ffffff') + o(21, 44, 6, '#e8b08a') + l('M18 44h2.4M23 44h2.4', '#513224', 1) + p('M14 42q2-9 9-8t5 6l9-1-7 4z', '#d9455f') + p('M12 52q22-10 50 0v12H12z', '#e07a4d') + l('M26 49v15M40 48v16M54 50v14', '#f2b066', 2.4),
  },
  {
    id: 'umbrella', title: 'Stop losing umbrellas', who: 'Mr Grey', fakes: ['Find a big mushroom', 'Learn to parachute', 'Join a circus'],
    went: 'Hasn’t lost one all year. Hasn’t been able to find one, either.',
    art: all('#7d8ea3') + many(18, (i) => l(`M${(i * 19) % 66} ${(i * 29) % 60}l-2 6`, '#b9c8d8', 1.2)) + b(0, 56, 64, 8, '#56657a') + e(42, 60, 14, 2, '#93a5ba') + p('M4 32Q8 6 32 6t28 26q-5-5-9.4 0-4.6-5-9.3 0-4.6-5-9.3 0-4.6-5-9.3 0-4.6-5-9.3 0Q8 27 4 32z', '#d92b3a') + p('M22.7 32Q22 12 32 6q10 6 9.3 26-4.6-5-9.3 0-4.7-5-9.3 0z', '#f0555f') + l('M32 3v3', '#3a2b2b', 2.4) + l('M32 31v22q0 5-5 5t-5-5', '#3a2b2b', 2.8),
  },
  {
    id: 'socks', title: 'Wear matching socks', who: 'The twins', fakes: ['Hang up some bunting', 'Buy two parrots', 'Learn semaphore'],
    went: 'They do match. They each match one of the other one’s.',
    art: all('#cfeaf4') + p('M0 50q16-8 32-2t32-4v20H0z', '#79b957') + l('M0 10q32 8 64 0', '#7a6a5a', 1.6) + p('M12 12h14v24q0 4 5 6 6 3 2 8-3 3-9 1-12-3-12-12z', '#e2473f') + b(12, 18, 14, 4, '#fff4df') + b(12, 26, 14, 4, '#fff4df') + p('M12 36h14q0 4 5 6l-3 9q-15-3-16-15z', '#c2322b') + p('M40 12h14v24q0 4 5 6 6 3 2 8-3 3-9 1-12-3-12-12z', '#2c5fb3') + many(6, (i) => o(43 + (i % 2) * 7, 18 + Math.floor(i / 2) * 8, 2, '#ffd23e')) + p('M40 36h14q0 4 5 6l-3 9q-15-3-16-15z', '#ffd23e') + b(15, 8, 3, 8, '#c79a62', 1) + b(43, 8, 3, 8, '#c79a62', 1),
  },
  {
    id: 'dog', title: 'Walk the dog more', who: 'The dog, at number 14', fakes: ['Eat more sausages', 'Buy a longer sofa', 'Get my brogues mended'],
    went: 'Nobody else had written it down, so the dog did.',
    art: all('#b7dca0') + b(0, 46, 64, 18, '#6fae5c') + l('M9 34Q2 30 4 20', '#7b4322', 3.4) + b(8, 30, 42, 13, '#93512a', 6.5) + l('M13 41v10M20 41v10M40 41v10M46 41v10', '#7b4322', 5) + o(49, 25, 8.5, '#93512a') + e(57, 28, 6, 4, '#a9663a') + o(62, 26.6, 2, '#1c1310') + e(45, 28, 3.8, 8, '#6a3618', 12) + o(51.5, 23, 1.5, '#1c1310') + b(42, 32, 7, 3.4, '#e23d3d', 1.5) + l('M45 32Q34 4 14 0', '#e23d3d', 1.6) + l('M57 31l1 4', '#ef7d8c', 2.6),
  },
  {
    id: 'bike', title: 'Learn to ride a bike', who: 'Granny Bose', fakes: ['Buy new glasses', 'Start a clock shop', 'Do more sums'],
    went: 'Got as far as Belgium. Hasn’t learnt how to stop.',
    art: all('#ffe6a8') + b(0, 54, 64, 10, '#8b9aa8') + o(16, 42, 13, '#2a2a35') + o(16, 42, 10.5, '#fff3d0') + o(48, 42, 13, '#2a2a35') + o(48, 42, 10.5, '#fff3d0') + many(6, (i) => l(`M${16 - Math.cos(i * 0.5236) * 10} ${42 - Math.sin(i * 0.5236) * 10}L${16 + Math.cos(i * 0.5236) * 10} ${42 + Math.sin(i * 0.5236) * 10}M${48 - Math.cos(i * 0.5236) * 10} ${42 - Math.sin(i * 0.5236) * 10}L${48 + Math.cos(i * 0.5236) * 10} ${42 + Math.sin(i * 0.5236) * 10}`, '#a9a9b4', 0.6)) + l('M16 42 25 24h18L31 42zM25 24l6 18M43 24l5 18M43 24l-2-8h7', '#1b9aa5', 3) + l('M20 21h9', '#6d3b22', 4) + o(31, 42, 3, '#2a2a35') + b(46, 18, 13, 9, '#c98c4b', 1) + o(50, 17, 2.6, '#ef5b72') + o(55, 17, 2.6, '#ffffff'),
  },
  {
    id: 'raise', title: 'Ask for more money', who: 'Brenda in accounts', fakes: ['Post more letters', 'Learn to fence', 'Swallow a sword'],
    went: 'Said “more money, please”. They said “good idea”, and that was all.',
    art: all('#39414f') + p('M0 64V20L22 6h20l22 14v44z', '#2b323e') + p('M20 6h24l6 58H14z', '#fdfdfb') + p('M20 6l12 12-9 11-9-17zM44 6 32 18l9 11 9-17z', '#e4e8ec') + p('M27 17h10l-2 8h-6z', '#a81f2d') + p('M29 25h6l5 28-8 9-8-9z', '#cf2f3f') + l('M28 34l9-5M26 44l12-7M26 53l13-8', '#f4d9a0', 2.4) + p('M14 12 0 20v44h20zM50 12l14 8v44H44z', '#4a5568') + b(47, 34, 11, 3, '#dfe4ea') + p('M48 34l3-6 3 6z', '#6abf69') + e(32, 3, 10, 5, '#d99a72'),
  },
  {
    id: 'broccoli', title: 'Go vegetarian', who: 'Barry the butcher', fakes: ['Hug a tree', 'Grow a bigger hedge', 'Get a perm'],
    went: 'It’s hurting business, but the pigs send a card.',
    art: all('#f6e9ee') + e(32, 56, 28, 6, '#ffffff') + e(32, 55, 22, 4, '#dfe6ee') + p('M27 32h10l3 20q-8 5-16 0z', '#a9d06b') + l('M28 40 18 30M36 40l10-10', '#a9d06b', 6) + o(17, 24, 10, '#3f8c3b') + o(47, 24, 10, '#3f8c3b') + o(32, 17, 13, '#4da046') + o(24, 25, 8, '#4da046') + o(40, 25, 8, '#357a34') + many(16, (i) => o(12 + ((i * 11) % 41), 10 + ((i * 7) % 20), 1.8, '#76c063')) + l('M56 36v22M53 36v7q3 3 6 0v-7', '#aab4c0', 2),
  },
  {
    id: 'flamingo', title: 'Stand up straighter', who: 'Uncle Desh', fakes: ['Eat more prawns', 'Bend a coat hanger', 'Chew less gum'],
    went: 'Taller than the doors now. Keeps meeting them.',
    art: all('#7fd0c4') + b(0, 48, 64, 16, '#3f9fa8') + l('M29 40v22M35 40l6 8-6 8', '#d9577c', 2.4) + e(30, 34, 15, 10, '#ff86a6', -12) + p('M14 34q-8 2-10 8 10 2 18-4z', '#f2648b') + p('M22 32q10-6 20 2-10 8-20-2z', '#ffa9c0') + l('M42 32Q56 26 46 18T44 6', '#ff86a6', 5.4) + o(45, 7, 5, '#ff86a6') + p('M48 4q9 1 8 9-3 1-4-3l-5-1z', '#fff0e0') + p('M54 8q3 2 2 5-3 1-4-3z', '#20202a') + o(45.5, 6, 1.1, '#20202a') + l('M22 62h14M4 54h9M50 57h10', '#a8e4e2', 1.6),
  },
  {
    id: 'whale', title: 'See a whale', who: 'Captain Joyce, retired', fakes: ['Plant a palm tree', 'Vote more often', 'Mend a butterfly'],
    went: 'Saw one. It didn’t look round.',
    art: all('#f89b6c') + b(0, 0, 64, 14, '#e8697a') + b(0, 14, 64, 10, '#f3826f') + o(48, 34, 9, '#ffe08a') + b(0, 40, 64, 24, '#2a5d86') + b(38, 42, 20, 1.6, '#ffd08a') + b(42, 46, 14, 1.6, '#ffd08a') + p('M27 48q3-16-1-22Q12 28 5 14q13-2 22 7 9-9 22-7-7 14-20 12 0 10 6 22z', '#22344f') + p('M27 48q3-14 0-22l1-1q3 10 7 23z', '#3b5575') + p('M16 48q8-6 15-1 9-5 16 2-8 4-16 3-9 2-15-4z', '#dcf0f6') + l('M4 56h14M40 58h16', '#5b8fb5', 1.8) + o(22, 28, 1, '#ffffff') + o(38, 32, 1.2, '#ffffff'),
  },
  {
    id: 'chess', title: 'Get better at chess', who: 'Sasha, seven', fakes: ['Ride a horse', 'Tile the bathroom', 'Sculpt something'],
    went: 'Beat Grandad. Grandad’s resolution is now to get better at chess.',
    art: all('#c9a36f') + many(8, (i) => b((i % 4) * 16, Math.floor(i / 4) * 32, 16, 16, '#7a4a2c') + b((i % 4) * 16, Math.floor(i / 4) * 32 + 16, 16, 16, '#7a4a2c')).replace(/x="(\d+)" y="(\d+)"/g, (_, x: string, y: string) => `x="${(Number(x) * 2 + (Number(y) % 32 ? 16 : 0)) % 128}" y="${y}"`) + e(33, 56, 20, 5, '#4a2c18') + p('M16 50h32l3 7H13z', '#f7f1e2') + p('M20 50q0-12 9-20-6 3-11 6-6-1-6-6L25 14l1-8 7 6q15 4 14 22-1 8-3 16z', '#fffaf0') + p('M33 12q15 4 14 22-1 8-3 16h-6q6-22-5-38z', '#ddd3bd') + o(27, 19, 1.7, '#2a1a10') + l('M15 31l5-2', '#2a1a10', 1.2),
  },
  {
    id: 'mountain', title: 'Climb a mountain', who: 'Mr and Mr Hughes', fakes: ['Go camping', 'Fold a paper hat', 'Try the big ice cream'],
    went: 'Got to the café. There’s a very good picture of the mountain in there.',
    art: all('#5aa9e0') + o(12, 12, 6, '#fff0a0') + e(50, 16, 10, 4, '#ffffff') + p('M-4 60 18 26l12 16z', '#7c8ea6') + p('M10 62 36 10l30 52z', '#566884') + p('M36 10l30 52H42l-6-18 4-10z', '#3e4d68') + p('M36 10 25 32l5-3 4 5 4-6 4 5 5-2z', '#ffffff') + p('M18 26l-6 9 5-1 3 3 3-5z', '#ffffff') + b(0, 56, 64, 8, '#4a8f4f') + l('M36 10V2', '#5a3a28', 1.2) + p('M36 2l8 2.5-8 2.500z', '#e5383b') + p('M4 58l4-10 4 10zM12 60l3-9 4 9zM52 60l4-10 4 10z', '#2e6b3b'),
  },
  {
    id: 'snail', title: 'Slow down', who: 'Yusuf, always running', fakes: ['Eat more cinnamon buns', 'Untangle the hosepipe', 'Hypnotise somebody'],
    went: 'He’ll let you know.',
    art: all('#d8efb0') + b(0, 48, 64, 16, '#5b9a4a') + p('M4 52q2-6 12-6h30q2-14 6-18l6 1q2 6-1 14 0 9-8 9z', '#e8c08a') + l('M53 28l-3-8M57 29l3-8', '#e8c08a', 2) + o(50, 19.5, 1.8, '#332218') + o(60, 20.5, 1.8, '#332218') + o(26, 31, 18, '#a8542c') + o(26, 31, 14, '#d98240') + o(27, 32, 10.5, '#a8542c') + o(27.5, 32.5, 7.4, '#e9a45c') + o(28, 33, 4.4, '#a8542c') + o(28.4, 33, 2, '#f3c98a') + l('M54 36q2 1 3-1', '#7a4a2c', 1.2) + l('M6 53h50', '#f7e6c4', 1.6) + p('M4 14l3-5 3 5zM40 8l2-4 3 4z', '#8cc46a'),
  },
  {
    id: 'fish', title: 'Look after the goldfish', who: 'Class 2B', fakes: ['Get a crystal ball', 'Drink more squash', 'Go into space'],
    went: 'They’ve had four, and they’ve all been called Kevin. Kevin’s fine.',
    art: all('#f7a8b8') + b(0, 52, 64, 12, '#b05a7a') + o(32, 32, 25, '#cdeaf5') + p('M8.4 24h47.200A25 25 0 1 1 8.4 24z', '#57b7dd') + e(32, 24, 23.6, 3, '#a9e0f3') + p('M14 49q18-7 36 0-8 8-18 8t-18-8z', '#f1d28a') + l('M20 49q-4-7 0-12t-1-9M46 49q3-6 0-10', '#3c9a5c', 2.6) + e(34, 36, 10, 6.5, '#ff7d1c') + p('M25 36 14 28q1 8 0 15z', '#ff9c42') + p('M32 30q4-6 9-3l-3 4z', '#e8620a') + o(40, 34.5, 1.7, '#ffffff') + o(40.5, 34.5, 0.9, '#000000') + o(48, 29, 1.4, '#e8f8fd') + o(50, 26, 1, '#e8f8fd') + b(18, 6, 28, 3.6, '#e3f4fa', 1.8) + l('M14 22q-2 8 1 16', '#ffffff', 2),
  },
  {
    id: 'letter', title: 'Write to Grandma', who: 'Jonah', fakes: ['Make more ravioli', 'Fly a flag', 'Buy a smaller handbag'],
    went: 'Sent one in May. Has had nineteen back.',
    art: all('#5f8f8a') + many(5, (i) => l(`M0 ${i * 15 + 4}h64`, '#578580', 3)) + `<g transform="rotate(-7 32 33)">${b(6, 15, 52, 36, '#e9dcc4', 1) + b(5, 14, 52, 36, '#fffaf0', 1) + l('M5 14l26 21 26-21', '#d8c8a8', 1.8) + l('M5 50l19-20M57 50 38 30', '#e8dcc4', 1.4) + p('M31 41q-11-8-8-13.5 3-4.5 8 .5 5-5 8-.5 3 5.5-8 13.500z', '#d3303f')}</g>` + l('M44 60 60 46', '#2c3f78', 3.4) + p('M44 60l-3 2 1-4z', '#e8c050') + e(58, 6, 5, 5, '#7a3b22') + e(58, 6, 3.4, 3.4, '#a65a34'),
  },
  {
    id: 'disco', title: 'Dance more', who: 'Mrs Pettigrew', fakes: ['Drill some teeth', 'Collect graph paper', 'Buy a pineapple'],
    went: 'The lollipop crossing’s never been so popular.',
    art: all('#3a1158') + p('M32 26 0 64h18zM32 26 64 64H46z', '#7a2aa0') + p('M32 26 24 64h16z', '#b03fb8') + l('M32 0v8', '#c8c8d8', 1.6) + o(32, 25, 18, '#8f9fc4') + many(49, (i) => { const [x, y] = [(i % 7) - 3, Math.floor(i / 7) - 3]; return x * x + y * y > 11 ? '' : b(29.8 + x * 4.9, 22.8 + y * 4.9, 4.3, 4.3, ['#eaf2ff', '#ff8ad4', '#7ae6ff', '#b9c6e6', '#ffe27a', '#6f7fae'][(i * 5 + (i % 3)) % 6]!, 0.5); }) + l('M23 11v7M19.5 14.500h7', '#ffffff', 1.2) + many(9, (i) => o((i * 29 + 6) % 62, 42 + ((i * 11) % 20), 1.5, ['#ff8ad4', '#7ae6ff', '#ffe27a'][i % 3]!)),
  },
  {
    id: 'tv', title: 'Watch less television', who: 'Mr Boon', fakes: ['Paint some stripes', 'Open a sweet shop', 'Learn the flags'],
    went: 'Watches the washing machine instead. Says it’s got better endings.',
    art: all('#c9b48a') + many(6, (i) => b(i * 12, 0, 5, 50, '#bfa779')) + b(0, 50, 64, 14, '#6b4a3a') + l('M32 12 22 2M32 12 43 3', '#55565c', 1.8) + b(5, 11, 54, 39, '#7a4427', 4) + b(9, 15, 37, 31, '#15151a', 5) + ['#f4f4f0', '#f2d530', '#38c6d9', '#3fb54a', '#cf3fb5', '#d93a32', '#2c49c8'].map((colour, i) => b(11 + i * 4.8, 17, 4.9, 27, colour)).join('') + o(52.5, 21, 3.2, '#e6d3a8') + o(52.5, 30, 3.2, '#e6d3a8') + l('M50 38h5M50 41h5M50 44h5', '#4a2816', 1.2) + l('M13 50l-3 7M51 50l3 7', '#4a2816', 3),
  },
  {
    id: 'eyes', title: 'Get my eyes tested', who: 'You', fakes: ['Learn the alphabet', 'Buy a bicycle', 'Read the small print'],
    went: 'It was the glasses. They were somebody else’s.',
    art: all('#bcd3dc') + b(12, 2, 40, 58, '#fffef8', 2) + l('M25 6v10M25 6h9M25 11h7M25 16h9', '#1d1d24', 2.6) + l('M19 22v7M19 22q6 0 5 2t-5 2M29 22v7M29 22h5M29 25.500h4M42 22q-5 0-5 3.500t5 3.5', '#1d1d24', 1.6) + many(5, (i) => b(18 + i * 6, 34, 3.6, 4, '#1d1d24')) + many(7, (i) => b(17 + i * 4.4, 53, 2, 2, '#55555f')) + o(21, 46, 11, '#d2372f') + o(43, 46, 11, '#d2372f') + o(21, 46, 8.4, '#e4f6ff') + o(43, 46, 8.4, '#e4f6ff') + l('M31 44q1-2 2 0M10 44 2 38M54 44l8-6', '#d2372f', 2.6) + l('M17 45l5-5M39 45l5-5', '#ffffff', 2),
  },
];

export const svg = (inside: string, size = ''): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"${size}>${inside}</svg>`;
