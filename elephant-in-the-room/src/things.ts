/** Pictures of the presents, a hundred units square and standing on y = 94. */
const p = (fill: string, d: string, more = ''): string => `<path fill="${fill}" d="${d}" ${more}/>`;
const c = (fill: string, x: number, y: number, r: number, ry = r): string => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${fill}"/>`;
const r = (fill: string, x: number, y: number, w: number, h: number, round = 0): string => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${round}" fill="${fill}"/>`;
const l = (stroke: string, wide: number, d: string, more = ''): string => `<path fill="none" stroke="${stroke}" stroke-width="${wide}" stroke-linecap="round" stroke-linejoin="round" d="${d}" ${more}/>`;
const eye = (x: number, y: number, size = 2.4): string => c('#231512', x, y, size) + c('#fff', x + size * 0.35, y - size * 0.35, size * 0.35);
const shine = (x: number, y: number, s = 6): string => p('#fff', `M${x} ${y - s}q${s * 0.2} ${s * 0.8} ${s} ${s}-${s * 0.8} ${s * 0.2}-${s} ${s}-${s * 0.2}-${s * 0.8}-${s}-${s} ${s * 0.8}-${s * 0.2} ${s}-${s}z`);
const many = <T>(list: readonly T[], draw: (item: T, i: number) => string): string => list.map(draw).join('');

const INK = '#3b1d14';
const RED = '#d9452e';
const GOLD = '#f0b93a';
const CREAM = '#fff3da';
const TEAL = '#2f9c95';
const BROWN = '#8a5430';
const DARK = '#5b3320';
const SILVER = '#cfd9de';
const STEEL = '#93a4ae';

const ART: Readonly<Record<string, string>> = {
  fruitcake:
    c('#e9dcc0', 50, 88, 42, 7) + p('#7a4424', 'M18 56h64v28q-32 12-64 0z') + c('#96592f', 50, 56, 32, 10) +
    many([[30, 55], [44, 60], [58, 52], [70, 58], [48, 50]] as const, ([x, y], i) => c([RED, '#5e8c4a', GOLD][i % 3]!, x, y, 4)) +
    many([[28, 72], [42, 80], [60, 74], [74, 78]] as const, ([x, y], i) => c([GOLD, RED, '#5e8c4a'][i % 3]!, x, y, 3)) +
    l('#b9b2a4', 1.6, 'M82 58l14-16M82 66l12-6M96 42l-4 18') + p('#5e8c4a', 'M50 44q-14-8-18 0 8 8 18 0 10 8 18 0-4-8-18 0z') + c(RED, 50, 43, 3.5),
  trifle:
    p('#dff0f2', 'M16 34h68l-8 44q-26 14-52 0z') + p('#d9452e', 'M22 64h56l-3 14q-25 12-50 0z') + p('#f7c948', 'M19 48h62l-3 17H22z') + p('#fff', 'M14 38q4-14 16-10 4-12 16-6 8-10 18 0 14-4 14 8 10 0 8 10-36 14-72-2z') +
    c(RED, 50, 18, 6) + l('#5e8c4a', 2, 'M50 13q2-8 8-9') + r('#c7e2e6', 44, 84, 12, 6) + c('#c7e2e6', 50, 91, 22, 4) + p('#fff', 'M22 40l5 32 4 2-4-34z', 'opacity=".6"'),
  cheese:
    p('#e0a62a', 'M8 60v22q0 10 42 10t42-10V60z') + c('#f7ce5b', 50, 58, 42, 16) + p('#fbe39a', 'M50 58 92 56q-2-10-22-13z') + p('#d9952a', 'M50 58l42-2v24l-42 12z') +
    many([[62, 70, 5], [80, 66, 4], [74, 80, 3.5], [28, 56, 5], [22, 78, 4], [38, 84, 3]] as const, ([x, y, s]) => c('#c17f1e', x, y, s, s * 0.8)) +
    l('#8fae5a', 3, 'M26 34q-6-6 0-12t0-12M46 32q-6-6 0-12t0-12M66 32q-6-6 0-12t0-12'),
  fondue:
    p(GOLD, 'M40 84q10-16 20 0z') + p('#ff8a3c', 'M44 84q6-12 12 0z') + l(INK, 4, 'M24 58l-6 34M76 58l6 34M20 80h60') + p(RED, 'M16 42h68q0 28-34 28T16 42z') + c('#f9d768', 50, 42, 34, 8) + r(DARK, 82, 40, 16, 6, 3) +
    p('#f9d768', 'M26 46q2 14 5 0zM58 48q3 18 6 0z') + l(STEEL, 2.5, 'M44 42 28 12M58 42l12-32') + l(RED, 5, 'M28 12l-3-6M70 10l3-6') + l(TEAL, 5, 'M70 10l3-6'),
  chocolates:
    p('#8c2338', 'M6 60h88l-6 32H12z') + p('#b23350', 'M14 24h72l8 36H6z') + p('#5b3320', 'M18 28h64l6 28H12z') +
    many([[26, 36], [42, 36], [58, 36], [74, 36], [22, 48], [40, 48], [60, 48], [79, 48]] as const, ([x, y], i) => (i === 2 || i === 4 || i === 7 ? c('#3b1d14', x, y, 6, 4) : c(GOLD, x, y, 6.5, 4.5) + c('#ffe9a8', x - 1.5, y - 1.5, 2.4, 1.4))) +
    p(GOLD, 'M50 76q-16-12-18 0t18 0q16-12 18 0t-18 0z') + c('#d9952a', 50, 76, 4),
  gingerbread:
    p('#b8692f', 'M50 6c14 0 20 10 18 20-1 5-3 8-5 10 10 0 22-8 26 2s-12 14-22 16c2 14 14 28 6 36s-18-6-23-16c-5 10-15 24-23 16s4-22 6-36c-10-2-26-6-22-16s16-2 26-2c-2-2-4-5-5-10C30 16 36 6 50 6z') +
    eye(43, 22, 2.8) + eye(57, 22, 2.8) + c('#5b2413', 50, 31, 5, 4.5) + many([48, 58, 68], (y) => c(RED, 50, y, 3)) + l('#fff', 2.4, 'M14 42q4 6 8 8M86 42q-4 6-8 8M28 84q6 0 10 5M72 84q-6 0-10 5') + p(INK, 'M78 8l10-3v14a4 4 0 1 1-3-4V10l-4 1v11a4 4 0 1 1-3-4z'),
  keith:
    p('#dcecea', 'M22 34h56v52q0 8-8 8H30q-8 0-8-8z') + p('#f1dfb8', 'M24 42q8-6 14 0t14-2 14 2 10 0v42q0 8-8 8H32q-8 0-8-8z') +
    many([[32, 80, 4], [68, 82, 5], [70, 52, 4], [32, 54, 3]] as const, ([x, y, s]) => c('#fffaf0', x, y, s)) + eye(42, 58, 3.4) + eye(58, 58, 3.4) + l(INK, 2.5, 'M44 66q6 6 12 0') +
    r('#fff', 34, 72, 32, 13, 2) + `<text x="50" y="82" text-anchor="middle" font-family="Caprasimo, serif" font-size="10" fill="${RED}">Keith</text>` +
    p('#f1dfb8', 'M20 34q-4-18 10-16 4-12 18-8 12-8 20 4 16 0 12 20-2 14-10 2-20 6-36 0-8 10-14-2z') + many([[34, 24, 4], [52, 20, 5], [68, 26, 3]] as const, ([x, y, s]) => c('#fffaf0', x, y, s)),
  soup:
    p('#d9452e', 'M36 18h28v12c18 6 22 18 22 34 0 22-10 30-36 30s-36-8-36-30c0-16 4-28 22-34z') + p('#b8322c', 'M34 10h32v10H34z') + c(CREAM, 50, 64, 24, 20) + c('#e8622e', 50, 64, 20, 16) + c('#f58a4a', 50, 62, 15, 10) +
    p('#fff', 'M42 60q8-8 14 0t-6 6-8-6z') + p('#5e8c4a', 'M56 66q6-4 8 1-5 3-8-1z') + l('#fff', 2.5, 'M42 42q-4-4 0-8M56 42q-4-4 0-8', 'opacity=".8"'),
  pie:
    p('#c8d3d8', 'M10 66h80l-10 26H20z') + p('#d9943f', 'M6 66q4-30 44-30t44 30q-44 12-88 0z') + p('#f0b86a', 'M14 62q8-20 36-20t36 20q-36 8-72 0z') + p('#7a3f1c', 'M44 48q6-6 12 0l-6 8zM24 58l8-8 2 9zM76 58l-8-8-2 9z') +
    p(INK, 'M40 44q-6-24 10-26t10 14q0 8-4 12z') + p(GOLD, 'M58 24l12 2-11 5z') + c('#fff', 54, 25, 3) + c('#111', 55, 25, 1.5) +
    p(INK, 'M18 54q-6-16 5-18t9 12l-4 5zM82 54q6-16-5-18t-9 12l4 5z') + p(GOLD, 'M17 40l-9 1 9 4zM83 40l9 1-9 4z') + c('#fff', 21, 42, 2) + c('#fff', 79, 42, 2),
  bagpipes:
    l(DARK, 6, 'M40 46 26 6M52 42l2-36M62 46l18-34') + l(CREAM, 6, 'M28 12l-1-3M54 12v-3M77 18l1.500-3') + l(CREAM, 6, 'M34 30l1 3M53 28v3M70 32l-1 3') +
    p(RED, 'M22 52q8-16 34-12t28 22-16 22-34-6-12-26z') + l('#1f5a3a', 4, 'M28 48l34 36M44 40l34 34') + l('#1f5a3a', 4, 'M22 66l44-24M34 80l44-26') + l(GOLD, 1.5, 'M22 56l34 28M36 42l40 38M28 74l44-26') + l(DARK, 7, 'M38 78l-6 18') + l(DARK, 5, 'M80 58l12-14'),
  drums:
    c(STEEL, 20, 26, 16, 4) + l(STEEL, 2.5, 'M20 26v62') + c(GOLD, 20, 24, 17, 4) + l(STEEL, 2.5, 'M82 22v66') + c(GOLD, 82, 21, 16, 4) +
    r(TEAL, 32, 26, 18, 16, 3) + c(CREAM, 41, 27, 9, 3) + r(TEAL, 53, 26, 18, 16, 3) + c(CREAM, 62, 27, 9, 3) + c('#a82f1c', 50, 66, 28) + c(CREAM, 50, 66, 23) + p(RED, 'M50 52l4 9 10 1-8 7 3 10-9-6-9 6 3-10-8-7 10-1z') + l(STEEL, 4, 'M28 86l-6 8M72 86l6 8') + l('#d9a066', 3, 'M30 14l18 12M72 10 60 26'),
  fish:
    p(BROWN, 'M10 26q0-8 8-8h64q8 0 8 8v48q0 8-8 8H18q-8 0-8-8z') + p('#a86a3e', 'M15 27q0-5 5-5h60q5 0 5 5v46q0 5-5 5H20q-5 0-5-5z') + p('#5e9c5a', 'M22 52q8-20 34-18 12 2 16 14l12-10-2 18 4 14-14-8q-8 10-24 10-20-2-26-20z') + p('#b9dc8a', 'M24 56q20 10 44 4-6 12-20 12-18-2-24-16z') +
    p('#8c2338', 'M18 50l14 4-12 6q-6-4-2-10z') + c('#fff', 38, 46, 5) + c('#111', 37, 46, 2.5) + l('#3f7a3c', 2.5, 'M50 40q6 10 0 20M60 42q5 8 0 16') + p(INK, 'M80 4l12-3v14a4 4 0 1 1-3-4V5l-6 1.500V18a4 4 0 1 1-3-4z') + r(GOLD, 40, 84, 20, 6, 1),
  cuckoo:
    p(DARK, 'M50 4 8 38l6 6L50 16l36 28 6-6z') + p(BROWN, 'M20 38 50 14l30 24v40H20z') + p('#3b1d14', 'M42 20h16v14H42z') + p('#6fb0d0', 'M46 32q-4-12 6-12 8 0 8 6l6 2-6 3q-2 4-8 4z') + eye(56, 25, 1.6) + c(CREAM, 50, 56, 16) + l(INK, 3, 'M50 56V46M50 56l8 4') + many([0, 1, 2, 3], (i) => c(INK, 50 + Math.cos((i * Math.PI) / 2) * 13, 56 + Math.sin((i * Math.PI) / 2) * 13, 1.4)) +
    p('#5e8c4a', 'M14 76q10-8 18 2-8 8-18-2zM86 76q-10-8-18 2 8 8 18-2z') + l(GOLD, 2, 'M36 78v12M64 78v8') + c(DARK, 36, 91, 4, 6) + c(DARK, 64, 88, 4, 6),
  slippers:
    p('#c23a63', 'M6 78q0-18 18-20l12-18q14 0 12 18-2 26-6 32H14q-8-2-8-12z') + p('#e2628a', 'M52 82q0-20 18-22l10-18q14 2 13 18-1 24-5 32H62q-10-2-10-10z') + c('#fff', 36, 42, 11, 7) + c('#fff', 82, 44, 11, 7) + c('#fff', 16, 66, 7) + c('#fff', 63, 69, 7) + r(CREAM, 8, 88, 36, 5, 2.5) + r(CREAM, 55, 90, 36, 5, 2.5) + l(INK, 2.5, 'M8 48 2 42M16 44l-2-9M52 52l-6-5M58 47l-2-8'),
  parrot:
    l(BROWN, 5, 'M50 94V84M24 84h52') + p('#2d8a4a', 'M34 84q-10-30 4-54 4-18 20-18 18 2 18 22 0 12-8 22-2 20-14 28l-4 14-8-2z') + p(RED, 'M38 32q2-20 20-20 18 2 18 20-8 10-20 8-12 0-18-8z') + p('#2f6fb0', 'M36 46q16 0 18 20 0 14-8 20-14-12-10-40z') + p(GOLD, 'M46 46q8 6 8 20') + c('#fff', 62, 26, 6.5) + eye(63, 26, 3) + p(INK, 'M72 26q14 0 10 16-6-6-12-6z') + l(INK, 3, 'M46 84v5M56 84v5'),
  torch:
    p('#ffe48a', 'M62 24 98 2v54L66 44z', 'opacity=".75"') + p(STEEL, 'M44 30 60 16l14 32-20 4z') + p(RED, 'M14 72 48 36l12 14-32 36q-8 4-14-2t0-12z') + c('#ffd23c', 42, 58, 4) + p('#fff', 'M4 6h36q5 0 5 5v14q0 5-5 5H22l-8 8v-8H4z') + `<text x="23" y="24" text-anchor="middle" font-family="Caprasimo, serif" font-size="16" fill="${RED}">ON!</text>`,
  tortoise:
    c('#8fae5a', 22, 84, 8, 9) + c('#8fae5a', 66, 84, 8, 9) + p('#8fae5a', 'M70 76q2-22 14-26 12 0 12 12t-10 14z') + eye(88, 58, 2.4) + l(INK, 2, 'M88 67q4 1 6-2') + p('#7a5a2a', 'M8 80q0-46 36-46t36 46z') + p('#a47c3a', 'M36 40h18l8 16-14 12-18-8zM16 56l12 6 2 14-18 0q0-12 4-20zM52 72l14-10 8 14H52z') +
    p('#fff', 'M80 50q4-10 14-2-6-2-14 2z') + l('#4a5c28', 1.500, 'M80 62q4 2 6 0M80 70h6') + l(CREAM, 2, 'M83 57q5-5 10 0', 'opacity=".8"') + r(RED, 30, 24, 18, 12, 1) + r(INK, 25, 34, 28, 4, 2),
  cactus:
    p('#c9643a', 'M30 72h40l-6 22H36z') + r('#de7a4c', 26, 68, 48, 9, 2) + p('#4f9a57', 'M34 70V26q0-18 16-18t16 18v44z') + p('#4f9a57', 'M66 52q18 0 18-20 0-6 5-6t6 6q0 30-29 30zM34 48q-16 0-16-14 0-5-5-5t-5 5q0 24 26 24z') + p(RED, 'M33 38h34v30H33z') + p(CREAM, 'M33 44h34v5H33zM33 57h34v5H33z') + eye(44, 26, 2.6) + eye(56, 26, 2.6) + l(INK, 2.4, 'M46 32q4 3 8 0') + l('#dff0c8', 1.800, 'M38 18l-4-3M62 18l4-3M50 12V6M88 36l4-2M12 36l-4-2') + c('#ef6f8f', 58, 8, 6) + c(GOLD, 58, 8, 2.5),
  ants:
    r(BROWN, 8, 20, 84, 8, 2) + r(BROWN, 8, 86, 84, 8, 2) + r('#dff0f2', 12, 28, 76, 58) + p('#d9a35c', 'M12 44q20-8 38 0t38-2v44H12z') + l('#8a5430', 5, 'M24 42v20q0 8 12 8h16M60 44v14h16v20M36 70v12h22') + many([[24, 56], [44, 70], [60, 52], [76, 70], [50, 82], [30, 38], [66, 38]] as const, ([x, y]) => c(INK, x - 3, y, 2.2) + c(INK, x, y, 1.800) + c(INK, x + 3.500, y, 2.6)) + p('#fff', 'M52 6h34v14H52z') + l(INK, 1.500, 'M56 11h22M56 15h16') + l(BROWN, 2, 'M52 4v34'),
  goldfish:
    c('#cfe9ee', 50, 54, 38, 36) + p('#8fcbd9', 'M13 46q18-6 37 0t37 0q4 16-6 30-31 22-62 0-10-14-6-30z') + p('#f0822c', 'M34 60q14-16 30-2l12-8-2 20-11-7q-16 12-29-3z') + eye(43, 58, 2.6) + p('#ffc36b', 'M52 60q8 2 10-4z') + c('#fff', 32, 42, 2.500) + c('#fff', 36, 34, 1.800) + p('#fff', 'M20 40q4-12 14-18-6 10-10 20z', 'opacity=".8"') + p('#e9f7fa', 'M24 18h52l-4 8H28z') + c(STEEL, 50, 91, 24, 4) + shine(82, 18, 9) + shine(14, 74, 6),
  tree:
    r(DARK, 44, 80, 12, 14) + p('#2d6b45', 'M50 6 28 34h10L18 60h12L8 84h84L70 60h12L62 34h10z') + p('#3f8a58', 'M50 6 28 34h10L18 60h12L8 84h30L50 40z', 'opacity=".6"') + many([[42, 32], [60, 46], [34, 56], [50, 68], [72, 74], [24, 76]] as const, ([x, y], i) => c([RED, GOLD, '#8bc0e0'][i % 3]!, x, y, 4.500)) + p(GOLD, 'M50 0l3 6 7 1-5 4 1 7-6-3-6 3 1-7-5-4 7-1z'),
  cat:
    p('#c9945a', 'M10 52h80v42H10z') + p('#7a4f28', 'M14 52h72v10H14z') + p(INK, 'M28 60q-4-26 4-46l12 9q6-2 12 0l12-9q8 20 4 46z') + p('#7fc46a', 'M36 36q6-6 11 0-5 6-11 0zM54 36q5-6 11 0-6 6-11 0z') + c('#111', 41.500, 36, 1.500, 3) + c('#111', 59.500, 36, 1.500, 3) + p('#ef8f9a', 'M47 44h6l-3 3.500z') + l('#fff', 1.300, 'M44 48l-16-3M44 50l-15 2M56 48l16-3M56 50l15 2') +
    p('#d9a66c', 'M10 56h80v38H10z') + p('#e6bb85', 'M10 56 0 66l12 6 6-16zM90 56l10 10-12 6-6-16z') + r('#c9945a', 44, 56, 12, 38) + c(INK, 30, 58, 7, 5) + c(INK, 68, 58, 7, 5) + l('#8a5a2c', 2, 'M18 86h12M18 81v9M26 81v9'),
  egg:
    p('#b98a4a', 'M12 82q6-10 16-6 6-8 16-2 10-6 18 0 12-4 26 8-6 12-38 12T12 82z') + p('#cfe0c0', 'M50 10c18 0 30 30 30 46s-12 26-30 26-30-10-30-26 12-46 30-46z') + many([[38, 34, 5], [62, 30, 4], [66, 54, 6], [36, 60, 6], [50, 72, 4]] as const, ([x, y, s]) => c('#7ea37a', x, y, s, s * 0.8)) + l(INK, 2.500, 'M42 40l6 5-4 6 9 3-2 7 8 2') + c('#fff', 53, 45, 5) + p('#e0a62a', 'M50 45a4 4 0 1 0 8 0 4 4 0 1 0-8 0z') + c('#111', 54, 45, 1.200, 3.500) + l('#e8622e', 2.500, 'M12 46q-5-5 0-10t0-10M88 46q-5-5 0-10t0-10'),
  ladder:
    l('#d9a066', 6, 'M34 94 40 4M66 94 60 4') + l('#b97f45', 5, 'M39 18h22M38 34h24M37 50h26M36 66h28M35 82h30') + p(RED, 'M28 38h44v10H28z') + p(RED, 'M50 42q-20-18-24-4t24 4q20-18 24-4t-24 4z') + c('#a82f1c', 50, 42, 5) + p(RED, 'M46 46l-10 18 8-2 6-14zM54 46l10 18-8-2-6-14z'),
  socks:
    many([[6, 40, '#d9452e'], [30, 28, '#2f9c95'], [54, 36, '#f0b93a']] as const, ([x, y, fill]) => `<g transform="translate(${x} ${y})">${p(fill, 'M8 0h24v28l8 12q4 12-8 14-10 0-16-8L8 34z')}${p('#fff3da', 'M8 0h24v7H8zM8 13h24v5H8z')}${p('#00000022', 'M27 32l13 8q4 12-8 14-6 0-9-3 10-6 4-19z')}</g>`) + r('#fff', 38, 6, 26, 15, 2) + `<text x="51" y="18" text-anchor="middle" font-family="Caprasimo, serif" font-size="12" fill="${INK}">x40</text>`,
  map:
    p('#f3e2b4', 'M6 26l22-8v64L6 90zM50 26l22-8v64l-22 8z') + p('#e3cc92', 'M28 18l22 8v64l-22-8zM72 18l22 8v64l-22-8z') + l('#d9452e', 2.500, 'M12 40q16 10 26 6t22 14 28 8') + l('#2f6fb0', 2.500, 'M10 74q20-14 34-8t24-26 24-4') + l('#5e8c4a', 2, 'M34 28l8 52M60 28l20 50') + l(RED, 4, 'M56 34l10 10M66 34 56 44') + c(INK, 38, 46, 2.500) + c(INK, 80, 65, 2.500),
  iron:
    p(STEEL, 'M8 82q6-30 44-30h32l8 30z') + p(TEAL, 'M22 62q12-16 40-16h22l6 28H14q2-6 8-12z') + l(INK, 8, 'M40 46q2-18 20-18h16q10 0 10 18') + c(GOLD, 40, 62, 5) + l('#6d7f88', 3, 'M8 85h84') + l(INK, 3, 'M88 40q10-8 4-18t2-16') + l('#dfeef2', 3, 'M12 48q-5-5 0-10t0-10M24 42q-5-5 0-10t0-10'),
  disco:
    l(INK, 2, 'M50 0v14') + r(STEEL, 45, 10, 10, 6, 1) + c('#8fa6b8', 50, 52, 37) + `<clipPath id="mirror-ball"><circle cx="50" cy="52" r="37"/></clipPath><g clip-path="url(#mirror-ball)">${many([0, 1, 2, 3, 4, 5, 6, 7], (row) => many([0, 1, 2, 3, 4, 5, 6, 7], (col) => r(['#dfeef6', '#b7cbd8', '#f3a6c0', '#9fd8d2', '#ffe08a', '#c6b4e6'][(row * 5 + col * 7 + row * col) % 6]!, 14 + col * 9.500, 16 + row * 9.500, 8, 8)))}</g>` + `<circle cx="50" cy="52" r="37" fill="#1f2d4a" opacity=".12"/>` + shine(34, 34, 11) + shine(66, 66, 7) + shine(86, 16, 7) + shine(12, 84, 6),
  tiara:
    p(GOLD, 'M12 74 6 36l18 16 10-28 16 20 16-20 10 28 18-16-6 38q-38 12-76 0z') + p('#d9952a', 'M12 74l-1-9q39 12 78 0l-1 9q-38 12-76 0z') + c('#e2468a', 34, 24, 4.500) + c('#e2468a', 66, 24, 4.500) + c('#6fc3d9', 6, 36, 4) + c('#6fc3d9', 94, 36, 4) + p('#e2468a', 'M50 52l8 8-8 9-8-9z') + p('#f7ce5b', 'M42 34q0-14 8-14t8 14l4 6H38z') + c(INK, 50, 41, 3) + l(INK, 2.200, 'M34 12l-5-6M66 12l5-6M50 12V4'),
  trophy:
    r(DARK, 30, 80, 40, 14, 2) + r(GOLD, 38, 84, 24, 6) + p('#cfa030', 'M44 62h12l4 18H40z') + l(SILVER, 5, 'M26 20q-16 0-14 14t18 14M74 20q16 0 14 14T70 48') + p(SILVER, 'M24 10h52q2 52-26 56-28-4-26-56z') + p('#fff', 'M32 16q0 28 10 40-16-12-14-40z', 'opacity=".7"') + c(STEEL, 50, 10, 26, 5) + `<text x="52" y="44" text-anchor="middle" font-family="Caprasimo, serif" font-size="24" fill="#6d7f88">2</text>`,
  gown:
    p('#c9a2e8', 'M36 12h28l22 18-10 22-8-6 6 46H26l6-46-8 6-10-22z') + p('#8d5fbb', 'M42 12l8 24 8-24 6 0-10 46v34h-8V58L36 12z') + l('#f6f0ff', 6, 'M42 12 50 38v54M58 12 50 38', 'stroke-dasharray="1 7"') + l('#f6f0ff', 6, 'M28 91h44M14 30l10 21M86 30 76 51', 'stroke-dasharray="1 7"') + p(GOLD, 'M30 56h40v6H30z') + p(GOLD, 'M50 58l-8 18 5 1 5-15 4 15 5-2z') + shine(28, 30, 6) + shine(72, 74, 6) + shine(66, 28, 4),
  lava:
    p(GOLD, 'M36 78h28l8 16H28z') + p('#d9952a', 'M38 72h24l2 6H36z') + p('#f7a23c', 'M40 14h20l8 58H32z') + p('#ffcf6b', 'M40 14h20l1 8H39z') + c(RED, 50, 64, 13, 8) + c(RED, 45, 46, 7, 9) + c(RED, 56, 34, 5, 6) + c(RED, 48, 22, 3.500) + p(GOLD, 'M42 4h16l3 10H39z') + p('#fff', 'M41 22l-6 44 3 0 6-44z', 'opacity=".6"'),
  spoon:
    l(STEEL, 9, 'M34 64 88 8') + l(SILVER, 6, 'M34 64 88 8') + `<ellipse cx="26" cy="72" rx="24" ry="17" transform="rotate(-46 26 72)" fill="${STEEL}"/><ellipse cx="25" cy="71" rx="20" ry="13" transform="rotate(-46 25 71)" fill="${SILVER}"/>` + p('#fff', 'M14 74q2-14 14-20-4 10-14 20z') + shine(40, 86, 7) + l(INK, 2, 'M74 72h18M74 66v12M92 66v12') + `<text x="83" y="90" text-anchor="middle" font-family="Caprasimo, serif" font-size="11" fill="${INK}">2m</text>`,
  beanbag:
    p('#b5402a', 'M50 18q12 0 16 14 26 12 28 40 0 22-44 22T6 72q2-28 28-40 4-14 16-14z') + p('#d9583a', 'M50 18q12 0 16 14 14 16 10 38-22 10-52 0-4-22 10-38 4-14 16-14z') + l('#8c2a1a', 2, 'M50 24q-14 26-12 66M50 24q14 26 12 66M50 24q-30 20-36 56M50 24q30 20 36 56') + l('#8c2a1a', 5, 'M42 18q8-10 16 0') + p('#fff', 'M28 44q4-8 10-10-4 8-6 18z', 'opacity=".25"'),
  canoe:
    p('#c9643a', 'M4 40q8 38 40 42h40l0-36H36q-18 0-32-6z') + p('#8a3f20', 'M4 40q14 6 32 6h48l0 6H38q-22 0-34-12z') + p('#f1dfb8', 'M84 46l6 6-5 6 7 6-6 6 5 6-7 6h-6V46z') + r(DARK, 52, 44, 6, 22) + l('#d9a066', 4, 'M24 12l44 62') + p('#d9a066', 'M14 2q10-4 16 6t0 16q-10-2-14-8t-2-14z') + p(CREAM, 'M18 58q18 12 60 10v5q-46 2-60-15z'),
  clock:
    p(DARK, 'M30 18q20-22 40 0v76H30z') + p(BROWN, 'M34 20q16-16 32 0v70H34z') + c(CREAM, 50, 28, 13) + l(INK, 2.500, 'M50 28v-8M50 28l6 3') + r('#3b1d14', 40, 48, 20, 34, 2) + l(GOLD, 2, 'M50 48v22') + c(GOLD, 50, 72, 6) + r(DARK, 26, 88, 48, 6, 1) + c(GOLD, 50, 5, 3.500) + l('#fff', 2, 'M66 40l14-8M66 40l10 4M80 32l-3 8') + l('#fff', 1.500, 'M36 52l-10 12M36 52l-12 2'),
  portrait:
    p('#b8862a', 'M10 4h80v88H10z') + p(GOLD, 'M14 8h72v80H14z') + p('#d9952a', 'M20 14h60v68H20z') + p('#3f5a4a', 'M23 17h54v62H23z') + p('#5b2f4d', 'M28 79q2-22 22-22t22 22z') + p('#f0bfa0', 'M50 26q15 0 15 17t-15 19-15-19 15-17z') + p('#7b4a22', 'M34 42q-2-20 16-20t16 20q-4-8-6-10-10 4-20 0-4 4-6 10z') + c('#fff', 43.500, 42, 4.500) + c('#fff', 56.500, 42, 4.500) + `<g class="pupil">${c('#111', 43.500, 42, 2.200)}${c('#111', 56.500, 42, 2.200)}</g>` + l(INK, 2.200, 'M42 52q8 7 16 0') + p('#fff', 'M44 62h12l-6 7z') + r(CREAM, 38, 83, 24, 5, 1),
  scarf:
    many([0, 1, 2, 3], (i) => l([RED, '#f0b93a', TEAL, '#f58a4a'][i]!, 15, ['M20 86h52', 'M72 86q16 0 14-14t-16-12H28', 'M28 60Q12 58 14 46t16-12h40', 'M70 34q16-2 14-14'][i]!)) + l('#ffffff66', 3, 'M24 80v12M40 80v12M56 80v12M34 54v12M50 54v12M66 54v12M36 28v12M52 28v12M66 28v12') + l(RED, 3, 'M12 82H6M12 87H5M12 92H6') + l('#d9a066', 3, 'M74 22 96 6M94 24 72 4') + c(INK, 96, 6, 2.500) + c(INK, 72, 4, 2.500),
  sandal:
    p('#8a5430', 'M6 78q-2-12 10-14 14 6 30-2 20-12 40-4 10 6 6 18-6 10-36 12-44 2-50-10z') + p('#c98a4a', 'M8 74q0-8 10-9 14 6 30-2 18-10 36-5 8 6 6 12-20 14-82 4z') + l('#6b3a1c', 6, 'M22 66q4-26 20-34M22 66q18 2 34-6M42 32q14 6 26 26M56 60q-2-14-14-28') + l('#6b3a1c', 5, 'M36 30q10-10 18-2M30 20q14-8 26 2') + c(GOLD, 46, 48, 4) + c(GOLD, 66, 58, 3) + l('#d9e6ea', 1.500, 'M76 40l8-8M82 44l10-4M76 34l2-10'),
  typewriter:
    r('#fffaf0', 26, 4, 48, 36, 1) + l(INK, 2, 'M32 14h30M32 21h36M32 28h20') + r(INK, 12, 34, 76, 9, 4) + p('#2f7c86', 'M18 42h64l6 28H12z') + p('#24606b', 'M8 68h84l4 22q-46 8-92 0z') + many([0, 1, 2, 3, 4, 5, 6, 7], (i) => (i === 2 ? '' : c(CREAM, 20 + i * 8.600, 74, 3.200))) + many([0, 1, 2, 3, 4, 5, 6], (i) => c(CREAM, 24 + i * 8.600, 83, 3.200)) + r('#ffffff55', 36, 50, 28, 9, 2) + l(SILVER, 4, 'M88 38l8-8'),
  quilt:
    p('#7a3f5a', 'M10 24q40-10 80 0v66q-40 8-80 0z') + many([0, 1, 2, 3], (row) => many([0, 1, 2, 3, 4], (col) => r(['#e2622e', '#f0b93a', '#2f9c95', '#ef6f8f', '#5e8c4a', '#fff3da', '#8bc0e0'][(row * 3 + col * 5 + row) % 7]!, 13 + col * 15, 24 + row * 16, 14, 15, 1))) + l('#ffffff99', 1.200, 'M15 32h70M15 48h70M15 64h70M15 80h70', 'stroke-dasharray="3 3"') + p('#00000022', 'M58 90q4-30 32-36v34q-16 4-32 2z') + p('#fff3da', 'M90 54q-22 4-30 36 16 0 30-2z') + r('#fff', 48, 44, 5, 5, 2),
};

const elephant = `<g><path fill="#dfe3ee" d="M150 60q12 4 8 26" stroke="#c3c9da" stroke-width="4"/>
<path fill="#d3d8e6" d="M58 92h22v36H58zM122 92h22v36h-22z"/><path fill="#f7f7fc" d="M48 78q0-46 56-46t54 48q0 22-6 48h-22l-4-24q-20 6-36 0l-4 24H66z"/>
<path fill="#c3c9da" d="M66 128h20v-5H66zM130 128h22v-5h-22z"/>
<path fill="#dfe3ee" d="M74 32q34-8 30 30-6 24-26 18-16-10-12-34z"/><path fill="#f6b9c0" d="M79 40q19-2 18 20-5 14-15 11-9-8-9-24z"/>
<path fill="#f7f7fc" d="M28 50q4-30 32-28 24 4 24 30 0 28-24 30-6 0-10-2-6 10-4 26 2 8 10 6l2 8q-18 6-22-12-2-20-2-34-6-10-6-24z"/>
<path fill="none" stroke="#c3c9da" stroke-width="2.500" stroke-linecap="round" d="M35 84h11M35 93h10M37 102h10"/>
<path fill="#fff" stroke="#c3c9da" d="M52 78q-2 14-14 14 8-6 6-16z"/>
<ellipse cx="50" cy="50" rx="6" ry="7" fill="#fff"/><g class="pupil"><circle cx="50" cy="51" r="3.800" fill="#231512"/><circle cx="51.500" cy="49.500" r="1.200" fill="#fff"/></g><path fill="none" stroke="#a9b0c6" stroke-width="2.500" stroke-linecap="round" d="M43 40q6-4 12 0"/>
<ellipse cx="60" cy="64" rx="6" ry="4" fill="#f6b9c0" opacity=".8"/>
<path fill="#e2468a" d="M40 26 34 4l12 8 6-13 10 12 11-9-1 22q-16-6-32 2z"/></g>`;

let drawn = 0;

export function thing(id: string): string {
  if (id === 'elephant') return `<svg class="elephant" viewBox="0 -4 170 134" aria-hidden="true">${elephant}</svg>`;
  const art = ART[id];
  if (!art) throw new Error(`No picture of ${id}`);
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${art.replaceAll('mirror-ball', `mirror-ball-${drawn++}`)}</svg>`;
}

const PAPERS = [
  ['#e2622e', '#f7c35a', '#fff3da'],
  ['#2f9c95', '#fff3da', '#d9452e'],
  ['#c23a63', '#f7b7c6', '#f7c948'],
  ['#5e8c4a', '#d8e29a', '#d9452e'],
  ['#3f6fa8', '#bfe0ee', '#f7c948'],
  ['#8d4fa0', '#e8c2ea', '#fff3da'],
] as const;

/** A wrapped parcel. What it looks like says nothing about what is in it. */
export function parcel(number: number): string {
  const [base, print, ribbon] = PAPERS[(number * 5 + 1) % PAPERS.length]!;
  const shape = [
    { x: 12, y: 34, w: 76, h: 60 },
    { x: 22, y: 20, w: 56, h: 74 },
    { x: 6, y: 50, w: 88, h: 44 },
    { x: 26, y: 46, w: 48, h: 48 },
  ][(number * 3) % 4]!;
  const { x, y, w, h } = shape;
  const id = `paper-${drawn++}`;
  const marks = [
    many([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], (i) => l(print, 5, `M${x - 40 + i * 14} ${y + h}l${h} ${-h}`)),
    many([0, 1, 2, 3, 4], (row) => many([0, 1, 2, 3, 4, 5], (col) => c(print, x + 6 + col * 17 + (row % 2) * 8, y + 8 + row * 16, 5.500) + c(base, x + 6 + col * 17 + (row % 2) * 8, y + 8 + row * 16, 2.500))),
    many([0, 1, 2, 3], (row) => many([0, 1, 2, 3, 4], (col) => `<g transform="translate(${x + 10 + col * 21 + (row % 2) * 10} ${y + 11 + row * 20})">${many([0, 1, 2, 3, 4], (i) => `<circle r="4" cy="-5" transform="rotate(${i * 72})" fill="${print}"/>`)}${c(ribbon, 0, 0, 3)}</g>`)),
  ][number % 3]!;
  const mid = x + w / 2;
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/></clipPath>
<g clip-path="url(#${id})">${r(base, x, y, w, h)}${marks}${p('#00000024', `M${x + w * 0.82} ${y}h${w}v${h}h${-w}z`)}${r(ribbon, mid - 5, y, 10, h)}${r(ribbon, x, y + h * 0.45, w, 9)}</g>
<path fill="${ribbon}" d="M${mid} ${y + 2}q-26-24-27-5 1 11 27 5 26-24 27-5-1 11-27 5z" stroke="#00000022" stroke-width="1.500"/>${c(ribbon, mid, y + 1, 5.500)}${c('#00000022', mid, y + 1, 3)}</svg>`;
}
