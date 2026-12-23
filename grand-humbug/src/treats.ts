export interface Treat {
  /** Finishes "Somebody has eaten". */
  readonly name: string;
  /** Inside an SVG 100 wide and 70 tall, standing on y 66. */
  readonly art: string;
}

const dots = (points: readonly (readonly [number, number])[], r: number, fill: string): string => points.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join('');
const p = (d: string, fill: string): string => `<path d="${d}" fill="${fill}"/>`;
const s = (d: string, stroke: string, width: number): string => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

export const TREATS: readonly Treat[] = [
  {
    name: 'the last gingerbread man',
    art: s('M50 34 28 30M50 34l22-4M50 40 38 60M50 40l12 20', '#b06a2c', 13) + dots([[50, 17]], 13, '#b06a2c') + p('M41 26h18v22H41z', '#b06a2c') + s('M24 26v8M76 26v8M33 57l8 5M67 57l-8 5M45 21q5 4 10 0', '#fff3e3', 2.4) + dots([[45, 15], [55, 15]], 2, '#fff3e3') + dots([[50, 34], [50, 43]], 2.8, '#d7263d'),
  },
  {
    name: 'every one of the mince pies',
    art: p('M20 44h60l-7 22H27z', '#cf9443') + s('M32 47l3 17M44 47l1 17M56 47l-1 17M68 47l-3 17', '#a8702b', 2.4) + p('M14 46q4-18 36-18t36 18z', '#e8b566') + p('M50 27l4 8 9 1-6 6 1 4H42l1-4-6-6 9-1z', '#cf9443') + dots([[30, 38], [70, 38], [64, 32], [36, 32]], 1.6, '#fff'),
  },
  {
    name: 'the candy canes off the tree',
    art: ['M44 63V24a11 11 0 0 0-22 0v4', 'M58 63V24a11 11 0 0 1 22 0v4'].map((d) => s(d, '#fff', 11) + `<path d="${d}" fill="none" stroke="#d7263d" stroke-width="11" stroke-dasharray="7 8"/>`).join('') + p('M51 44q-16-14-19-3 4 8 19 3zM51 44q16-14 19-3-4 8-19 3z', '#1f7a4d') + dots([[51, 44]], 4, '#1f7a4d'),
  },
  {
    name: 'the yule log',
    art: p('M16 36h58v28H16z', '#6a3a20') + s('M20 43h42M26 51h40M20 58h40', '#4b2614', 2.4) + `<ellipse cx="76" cy="50" rx="12" ry="15" fill="#f0cf96"/>` + s('M76 50q4-3 4 2t-7 3-5-9 9-5', '#6a3a20', 3) + p('M12 38q2-11 14-9 10-6 20-1 12-5 22 1 12-1 9 8-6 5-12 0-8 7-15 1-8 6-15 0-8 7-23 0z', '#fff') + p('M36 26q-10-10-16-2 6 6 16 2zM38 26q8-12 16-5-6 8-16 5z', '#1f7a4d') + dots([[37, 26], [42, 28]], 3, '#d7263d'),
  },
  {
    name: 'the plum pudding',
    art: p('M16 48a34 32 0 0 1 68 0q-2 18-34 18T16 48z', '#5a2c1c') + dots([[30, 54], [48, 58], [66, 53], [40, 49], [75, 48]], 2.6, '#331510') + p('M19 40q8-24 31-24t31 24q-4 8-9 1-5 10-11 1-6 12-12 1-6 8-11-1-8 10-10 0-6 4-9-2z', '#fff6e6') + p('M49 16Q38 4 32 12q6 8 17 4zM51 16q10-13 17-5-5 9-17 5z', '#1f7a4d') + dots([[47, 15], [53, 15], [50, 10]], 3.2, '#d7263d'),
  },
  {
    name: 'the whole stollen',
    art: p('M8 54q2-26 42-26t42 26q0 12-12 12H20Q8 66 8 54z', '#c98d4b') + p('M10 48q6-22 40-22t40 22q-14-8-24-2-14-10-28 0-12-8-28 2z', '#fffdf8') + dots([[24, 57], [40, 54], [72, 57]], 2.6, '#d7263d') + dots([[32, 60], [56, 58], [64, 53]], 2.6, '#1f7a4d'),
  },
  {
    name: 'the jam doughnuts',
    art: `<ellipse cx="29" cy="52" rx="21" ry="14" fill="#d99a4a"/><ellipse cx="71" cy="52" rx="21" ry="14" fill="#d99a4a"/><ellipse cx="50" cy="32" rx="21" ry="14" fill="#e5ab5b"/>` + p('M9 50q4-12 20-12t20 12q-20 6-40 0zM51 50q4-12 20-12t20 12q-20 6-40 0zM30 30q4-12 20-12t20 12q-20 6-40 0z', '#fffaf2') + dots([[50, 22], [27, 42], [72, 42]], 4.6, '#c81e3e'),
  },
  {
    name: 'the panettone',
    art: p('M24 38h52l-4 28H28z', '#c0392f') + s('M34 40l2 25M45 40l1 25M55 40l-1 25M66 40l-2 25', '#e9b94c', 2.6) + p('M20 40q-4-26 30-28 34 2 30 28z', '#c47a33') + p('M30 22q8-10 20-10t20 10q-20 8-40 0z', '#e5ab5b') + dots([[34, 32], [48, 28], [62, 33], [42, 36], [70, 28]], 2.4, '#5a2c1c'),
  },
  {
    name: 'the sherry trifle',
    art: p('M20 18h60l-7 40H27z', '#fff0c2') + p('M22 28h56l-1.700 9H23.600z', '#d7263d') + p('M23.600 37h52.800l-1.700 9H25.300z', '#f6d66e') + p('M25.300 46h49.400L73 58H27z', '#c98d4b') + p('M18 20q2-12 13-8 6-10 19-7 13-4 19 7 11-3 13 8-32 8-64 0z', '#fff') + dots([[50, 8], [34, 14], [66, 14]], 3.6, '#d7263d') + p('M44 58h12l2 5h10v4H32v-4h10z', '#b9d6df') + s('M20 18l7 40h46l7-40', '#b9d6df', 2.4),
  },
  {
    name: 'the shortbread',
    art: [0, 1, 2].map((i) => `<g transform="translate(0 ${i * -14})">` + p(`M${14 + i * 5} 53h${72 - i * 10}v13H${14 + i * 5}z`, i % 2 ? '#e6bd78' : '#efcb8c') + dots([26, 38, 50, 62, 74].slice(i > 1 ? 1 : 0, i > 1 ? 4 : 5).map((x) => [x, 59.500] as const), 1.8, '#b98a45') + '</g>').join('') + s('M50 24v42M24 45h52', '#b3243a', 4) + p('M50 24q-14-14-17-4 3 8 17 4zM50 24q14-14 17-4-3 8-17 4z', '#d7263d'),
  },
  {
    name: 'the marzipan pig',
    art: `<ellipse cx="48" cy="42" rx="32" ry="20" fill="#f4a6b0"/>` + p('M26 54h10v12H26zM58 54h10v12H58z', '#ea8d9b') + dots([[74, 34]], 16, '#f4a6b0') + p('M64 24 62 10l13 8zM80 20l9-8 1 14z', '#ea8d9b') + `<ellipse cx="84" cy="38" rx="7" ry="6" fill="#ea8d9b"/>` + dots([[82, 38], [86, 38], [74, 31], [83, 29]], 1.6, '#5a1f3a') + s('M16 38q-8-2-6-9 6-2 5 5', '#ea8d9b', 3) + s('M62 44q8 8 18 6', '#d7263d', 5),
  },
  {
    name: 'the Twelfth Night cake, bean and all',
    art: `<ellipse cx="50" cy="56" rx="42" ry="11" fill="#b8742c"/><ellipse cx="50" cy="51" rx="42" ry="12" fill="#e3a549"/>` + s('M50 51 18 45M50 51l32-6M50 51l-20 9M50 51l20 9M50 51V40', '#b8742c', 2.4) + p('M30 40 26 12l13 11L50 6l11 17 13-11-4 28q-20 7-40 0z', '#f2c230') + dots([[26, 11], [50, 6], [74, 11]], 3.6, '#d7263d') + dots([[40, 35], [50, 36], [60, 35]], 3, '#2f7fa8'),
  },
];

export const treatFor = (night: number): Treat => TREATS[(night - 1) % TREATS.length]!;
