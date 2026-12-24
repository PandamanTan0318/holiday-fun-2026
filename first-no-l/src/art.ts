import { at, B, box, D, dot, each, face, G, K, line, M, N, oval, P, path, person, poor, R, S, sheep, SKINS, text, W } from './ink';

const leaf = (x: number, y: number, turn: number, fill: string, size = 1): string => at(x, y, path('M0 0q-16 -26 0 -54q16 28 0 54z', fill), size, turn);
const star = (x: number, y: number, r: number, fill: string): string =>
  path(Array.from({ length: 10 }, (_, i) => {
    const far = i % 2 ? r * 0.45 : r;
    const turn = (i * Math.PI) / 5 - Math.PI / 2;
    return `${i ? 'L' : 'M'}${(x + far * Math.cos(turn)).toFixed(1)} ${(y + far * Math.sin(turn)).toFixed(1)}`;
  }).join('') + 'z', fill);
const bubble = (x: number, y: number, w: number, h: number, words: string, size: number, tail: string, fill = W, ink = K): string =>
  path(tail, fill) + box(x - w / 2, y - h / 2, w, h, fill, h / 2.6) + text(x, y + size * 0.36, words, size, ink);
const sway = (what: string, n = 0): string => `<g class="sway" style="--n:${n}">${what}</g>`;
const bob = (what: string, n = 0): string => `<g class="bob" style="--n:${n}">${what}</g>`;

const goatHead = (mood: 'smug' | 'plain'): string =>
  line('M-10 -52q-22 -26 -34 -2M10 -52q22 -26 34 -2', N, 9) +
  line('M-26 -34l-22 8M26 -34l22 8', W, 13) +
  path('M-24 -44q24 -18 48 0l-10 44q-14 14 -28 0z', W) + face(0, -28, mood, 0.9) + path('M-8 6q8 34 16 0z', S);
const goat = (mood: 'smug' | 'plain' = 'smug'): string =>
  line('M-28 -44V-3M-8 -44V-3M34 -44V-3M52 -44V-3', W, 11) + line('M-28 -5v3M-8 -5v3M34 -5v3M52 -5v3', K, 11) +
  path('M-40 -92q50 -22 100 4q14 30 -4 48h-88q-20 -20 -8 -52z', W) + line('M62 -88q14 -14 10 -24', W, 9) + at(-34, -92, goatHead(mood), 0.95);
const owl = (wings = ''): string =>
  path('M-46 -120l6 -30l22 16h36l22 -16l6 30v66q-6 48 -46 48t-46 -48z', N) + path('M-28 -70q28 -26 56 0v26q-8 28 -28 28t-28 -28z', P) +
  line('M-16 -56q8 8 16 0q8 8 16 0M-16 -40q8 8 16 0q8 8 16 0', N, 3.4) +
  dot(-19, -106, 20, W) + dot(19, -106, 20, W) + dot(-17, -106, 9, K) + dot(17, -106, 9, K) + path('M-8 -94h16l-8 14z', G) +
  line('M-14 -4v6M-22 -2v4M14 -4v6M22 -2v4', G, 5) + wings;
const bed = (y: number): string => line(`M-60 ${y}l30 46M60 ${y}l-30 46M-60 ${y + 46}l30 -46M60 ${y + 46}l-30 -46`, N, 10);
const manger = (what: string): string => bed(-48) + what + path('M-84 -86h168l-22 48h-124z', N) + line('M-76 -70h152M-70 -54h140', '#98563f', 4);
const straw = path('M-78 -84l-10 -14l20 4l-2 -18l20 12l8 -16l14 14l12 -18l12 18l14 -16l8 18l18 -14l4 16l22 -4l-10 18z', G);
const baby = at(0, -96, oval(0, 0, 46, 18, W) + line('M-20 -14l12 28M4 -17l12 32', S, 4) + dot(-42, -4, 17, SKINS[2]) + `<g class="awake">${face(-42, -4, 'shout', 0.55)}</g><g class="asleep">${face(-42, -4, 'asleep', 0.55)}</g>`);
const flames = (size = 1): string =>
  at(0, 0, `<g class="flicker">${path('M0 0q-46 -8 -40 -52q4 -22 20 -36q-2 22 10 26q-6 -44 22 -66q-4 34 16 52q18 20 12 44q-6 30 -40 32z', R)}${path('M2 -2q-26 -6 -20 -34q6 -18 16 -26q0 18 12 26q16 32 -8 34z', G)}</g>`, size);
const loafShape = (fill: string): string => path('M-86 -14v-66q-26 -14 -14 -48q26 -46 100 -46t100 46q12 34 -14 48v66q-86 22 -172 0z', fill);
const brickWall = (x: number, y: number, w: number, h: number): string =>
  box(x, y, w, h, S) + line(Array.from({ length: Math.floor(h / 18) }, (_, i) => `M${x} ${y + (i + 1) * 18}h${w}`).join(''), W, 3);
const cartBits = (wheel: string): string =>
  path('M-96 -120h176l-14 62h-150z', R) + line('M-92 -104h166', G, 6) + line('M78 -84h40', N, 9) +
  each([[-60, B], [-20, G], [24, M]] as const, ([x, fill]) => box(x - 18, -152, 36, 34, fill, 4) + line(`M${x} -152v34M${x - 18} -135h36`, W, 4)) + wheel;
const wheelOf = (r: number): string => dot(0, 0, r, 'none', `stroke="${N}" stroke-width="11"`) + line(`M0 ${-r}V${r}M${-r} 0H${r}M${-r * 0.7} ${-r * 0.7}L${r * 0.7} ${r * 0.7}M${r * 0.7} ${-r * 0.7}L${-r * 0.7} ${r * 0.7}`, N, 6) + dot(0, 0, 10, G);
const king = (robe: string, cloth: string, skin: string, crown: string, front = '', tall = 185): string => person({ robe, cloth, skin, tall, hat: crown, front });
const tallKing = (jewel: string): string =>
  king(B, G, SKINS[3], path('M-34 -238q-10 -50 34 -54q44 4 34 54q-34 -18 -68 0z', W) + line('M-32 -252q32 -14 64 0M-26 -272q26 -10 52 0', S, 4) + at(0, -290, jewel), line('M-24 -160q-8 34 12 44M24 -160q8 34 -12 44', B, 16) + box(-18, -136, 36, 30, R, 4) + line('M0 -136v30', G, 5), 250);
const watchman = (front: string, mood: 'cross' | 'happy'): string =>
  person({ robe: D, skin: SKINS[1], mood, tall: 185, wide: 56, hat: path('M-30 -160q0 -44 30 -44t30 44z', S) + box(-34, -164, 68, 9, K, 4) + path('M-5 -204h10l-2 -14h-6z', R), front: line('M-10 -138q10 8 20 0', N, 12) + front });
const baker = (front: string, mood: 'happy' | 'plain' = 'plain'): string =>
  person({ robe: W, skin: SKINS[2], mood, tall: 160, wide: 56, hat: path('M-22 -146q-24 -2 -18 -22q8 -14 22 -8q6 -18 24 -12q16 -8 22 10q18 0 12 20q-4 10 -18 12z', W) + box(-23, -150, 46, 12, S, 3), front: path('M-24 -92h48l10 76h-68z', P) + front });
const innkeeper = (front: string, mood: 'cross' | 'happy'): string =>
  person({ robe: N, skin: SKINS[1], mood, tall: 172, wide: 58, hat: path('M-24 -150q-2 -30 24 -30q26 0 24 30q-8 -12 -24 -12t-24 12z', G), front: path('M-28 -98h56l8 82h-72z', W) + front });
const snow = (d: string): string => path(d, W);
const rail = box(-100, -196, 5, 190, N) + box(95, -196, 5, 190, N) + line('M-98 -176Q0 -158 98 -176', K, 3);

/** Every thing in the book, standing on 0, about 200 across and 200 tall. */
export const ART: Readonly<Record<string, string>> = {
  COLD: poor('glum', false, dot(0, -122, 12, R) + line('M12 -110l26 -8', W, 5) + dot(40, -119, 5, R) + path('M-30 -140q-10 -26 14 -30q4 -8 16 -8t16 8q24 4 14 30q-30 -10 -60 0z', S) + line('M-12 -176h24', K, 5) + line('M-12 -96v10', S, 5) + bob(text(66, -150, 'atchoo', 19, W, 'transform="rotate(-10 66 -150)"'))),
  COD: poor('plain', false, at(0, -164, sway(path('M-66 -8q30 -40 86 -22l34 -18q-8 26 4 44l-34 -10q-52 28 -90 6z', S) + path('M-66 -8q18 12 40 11q-10 -18 2 -32q-28 4 -42 21z', W) + dot(-42, -14, 5, K) + line('M-12 -20q8 8 0 16M4 -22q8 8 0 18M20 -20q6 6 0 14', W, 3)))),
  CLOD: poor('glum', true, path('M-44 -142q-16 -26 6 -40q14 -28 44 -20q34 -2 38 26q16 22 -4 36q-44 16 -84 -2z', N) + each([[-20, -170], [8, -184], [26, -160], [-4, -154]] as const, ([x, y]) => dot(x, y, 5, '#5a2a20')) + leaf(4, -198, 8, M, 0.6) + leaf(4, -198, 50, M, 0.45) + dot(-52, -130, 5, N) + dot(48, -122, 6, N)),
  HOE: path('M-108 0v-84q8 -34 36 -26q14 -36 44 -20q26 -30 56 -4q34 -14 44 18q34 -6 36 32v84z', D) + each([[-70, -60], [-26, -88], [24, -60], [66, -84], [-50, -24], [6, -22], [60, -30]] as const, ([x, y]) => leaf(x, y, (x * 7) % 90, M, 0.5)) + at(24, 0, line('M0 0L20 -186', '#d9893c', 10) + path('M20 -192l-60 -4q-14 20 -10 38l66 -14z', S)),
  HOLE: path('M-108 0v-84q8 -34 36 -26q14 -36 44 -20q26 -30 56 -4q34 -14 44 18q34 -6 36 32v84z', D) + each([[-82, -74], [-26, -112], [34, -108], [84, -78], [-86, -24], [82, -28]] as const, ([x, y]) => leaf(x, y, (x * 7) % 90, M, 0.5)) + path('M-56 0q-10 -92 56 -94q66 2 56 94z', K) + star(18, -62, 7, G) + star(-18, -44, 5, G) + path('M-56 0q30 -22 60 -14q30 -10 52 14z', B),
  PLANTS: box(-84, -34, 168, 34, N, 6) + each([-60, -20, 20, 60], (x, i) => sway(leaf(x, -28, -24, M, 1.4) + leaf(x, -28, 24, D, 1.5) + leaf(x, -28, 0, M, 2) + (i % 2 ? dot(x, -132, 13, R) + dot(x, -132, 5, G) : dot(x, -126, 13, P) + dot(x, -126, 5, R)), i)),
  PANTS: rail + sway(path('M-74 -168h62l6 96h-26l-10 -58l-12 58h-26z', R) + each([[-58, -150], [-36, -132], [-60, -110], [-24, -100]] as const, ([x, y]) => dot(x, y, 5, W)), 0) + sway(path('M14 -166h60l12 116h-28l-14 -70l-14 70h-28z', P) + line('M16 -152h60', R, 5) + path('M34 -132q10 -14 10 0q0 -14 10 0q0 10 -10 18q-10 -8 -10 -18z', R), 1) + box(-48, -190, 7, 26, G) + box(40, -190, 7, 26, G),

  GROWL: line('M-22 -30V-3M4 -30V-3M42 -30V-3M60 -30V-3', N, 12) + path('M-26 -86q50 -14 92 4q12 26 -2 52h-92z', N) + line('M66 -78q22 -10 20 -30', N, 10) + path('M-78 -110l10 -26l20 16h20l16 -20l10 34q6 44 -40 46q-44 -4 -36 -50z', N) + path('M-70 -76q32 -20 64 0q-6 22 -32 22t-32 -22z', W) + path('M-60 -74l6 11l6 -10l6 11l6 -11l6 11l6 -11l6 10l5 -9z', K) + dot(-54, -96, 5, W) + dot(-24, -96, 5, W) + line('M-64 -108l16 6M-14 -108l-16 6', K, 5) + bob(bubble(24, -168, 122, 44, 'GRRR', 27, 'M-20 -152l-8 32l34 -28z', R, W)),
  GROW: at(0, 0, line('M-22 -36V-3M4 -36V-3M42 -36V-3M60 -36V-3', N, 16) + path('M-30 -100q50 -18 100 4q14 34 -2 66h-100z', N) + sway(line('M66 -92q30 -16 26 -44', N, 13)) + path('M-84 -108q-14 34 2 44q12 -6 12 -34zM4 -108q14 34 -2 44q-12 -6 -12 -34z', '#5a2a20') + path('M-78 -106q4 -34 38 -34t38 34q6 52 -38 54q-44 -2 -38 -54z', N) + path('M-64 -80q24 -20 48 0q-4 22 -24 22t-24 -22z', W) + oval(-40, -88, 9, 6, K) + face(-40, -100, 'happy', 1.1) + path('M-44 -66h12q2 24 -6 24t-6 -24z', P) + box(-66, -52, 54, 9, R, 4) + dot(-39, -42, 8, G), 1.45),
  ADDER: line('M-90 -12h120q34 0 34 -20t-34 -20h-70q-34 0 -34 -20t34 -20h50q26 0 26 -24v-20', M, 24) + line('M-84 -12h110M-34 -52h54M-30 -92h40', K, 5, 'stroke-dasharray="2 15"') + oval(38, -140, 27, 19, M) + dot(30, -146, 5, K) + dot(48, -146, 5, K) + line('M38 -126v14l-6 8M38 -112l6 8', R, 4) + box(70, -78, 46, 62, N, 4) + text(93, -56, '2+2', 15, W) + text(93, -32, '=5', 17, G) + line('M36 -166l-14 -6h36l-14 6', K, 5),
  LADDER: at(0, 0, brickWall(-100, -196, 200, 196), 1) + line('M-44 0Q-62 -60 -44 -110T-44 -232M44 0Q26 -60 44 -110T44 -214', M, 17) + each([-22, -54, -86, -118, -150, -182], (y) => line(`M${-46 + (y % 4)} ${y}H${42 - (y % 5)}`, M, 12)) + line('M-46 -20h90M-50 -84h88M-46 -150h88', K, 3, 'stroke-dasharray="2 13"') + oval(-40, -240, 24, 16, M) + dot(-48, -246, 4.5, K) + dot(-32, -246, 4.5, K) + line('M-40 -228v10l-5 7M-40 -218l5 7', R, 4),
  PIE: brickWall(-96, -64, 192, 64) + path('M-60 -72h120l-12 -24h-96z', S) + path('M-66 -94q4 -46 66 -46t66 46z', G) + line('M-66 -94q11 14 22 0t22 0t22 0t22 0t22 0t22 0', N, 7) + line('M-14 -124l28 14M14 -124l-28 14', N, 5) + bob(line('M-20 -152q-10 -14 0 -26t0 -24M16 -152q-10 -14 0 -26t0 -24', W, 5)),
  PILE: brickWall(-96, -40, 192, 40) + each([[-60, -44], [0, -44], [60, -44], [-30, -86], [30, -86], [0, -128], [-4, -170]] as const, ([x, y], i) => at(x, y, path('M-34 0h68l-8 -14h-52z', S) + path('M-38 -12q2 -28 38 -28t38 28z', i % 2 ? G : '#e79a2c') + line('M-38 -12q9 9 19 0t19 0t19 0t19 0', N, 5), 1, i === 6 ? -8 : 0)),

  LARK: line('M-100 -6q100 -20 200 0', N, 9) + line('M-10 -16v-20M10 -16v-20', G, 5) + path('M-60 -76q-4 -56 46 -58q50 2 54 48l54 20q-32 24 -62 20q-10 14 -40 16q-44 -4 -52 -46z', N) + path('M-52 -74q34 -22 58 8q-10 36 -36 32q-20 -10 -22 -40z', P) + path('M0 -92q46 0 62 32q-46 14 -62 -32z', '#5a2a20') + path('M-58 -104l-28 8l28 10z', G) + dot(-38, -104, 5.5, K) + path('M-26 -130q-2 -26 -20 -24q8 8 2 26z', N) + bob(at(-74, -146, line('M0 0v-28l18 -5v26', W, 5) + oval(-6, 0, 7, 5, W) + oval(12, -6, 7, 5, W))),
  ARK: `<g class="rock">${path('M-128 -58h256q-14 58 -52 62h-152q-38 -4 -52 -62z', N)}${line('M-116 -40h232M-104 -22h208', '#98563f', 5)}${box(-70, -118, 140, 60, G)}${path('M-86 -114l86 -48l86 48z', R)}${box(-50, -98, 26, 26, K, 4)}${box(-13, -98, 26, 26, K, 4)}${box(24, -98, 26, 26, K, 4)}${dot(-44, -86, 3, W)}${dot(-32, -86, 3, W)}${dot(30, -84, 3, W)}${dot(42, -84, 3, W)}${line('M0 -162v-34', N, 6)}${path('M2 -196l34 10l-34 12z', M)}</g>`,
  FLOOD: path('M-60 -36v-74l54 -40l54 40v74z', P) + path('M-74 -104l68 -54l68 54z', R) + box(-34, -96, 26, 26, K) + box(12, -96, 26, 26, K) + box(22, -160, 16, 34, N) + `<g class="wash">${path('M-124 0v-46q16 -18 31 0t31 0t31 0t31 0t31 0t31 0t31 0t31 0v46z', B)}${line('M-112 -26q14 -14 28 0t28 0t28 0M0 -14q14 -14 28 0t28 0t28 0', S, 5)}</g>` + bob(line('M70 -62h30', N, 6) + box(72, -76, 26, 14, G, 3)),
  FOOD: path('M-122 0q-6 -40 40 -40h164q46 0 40 40z', N) + path('M-116 -20q116 -30 232 0', '#5a2a20') + at(-54, -38, oval(0, -34, 50, 34, '#c9743a') + oval(38, -52, 13, 26, '#c9743a', 'transform="rotate(38 38 -52)"') + line('M50 -76l10 -14', W, 9) + line('M-24 -46q14 -14 30 -10', G, 5)) + each([[24, -44], [46, -40], [36, -62], [62, -58], [80, -40]] as const, ([x, y]) => dot(x, y, 13, M) + line(`M${x - 6} ${y - 4}q6 6 12 0`, D, 3)) + each([[-96, -42], [-4, -36]] as const, ([x, y]) => oval(x, y, 18, 12, G)) + at(66, -76, dot(0, -22, 27, '#5a2a20') + path('M-22 -36q22 -22 44 0q-4 14 -12 6q-8 14 -14 0q-10 10 -18 -6z', W) + dot(0, -52, 6, R)) + bob(line('M-60 -118q-10 -14 0 -26t0 -20M-20 -118q-10 -14 0 -26', W, 5)),
  GLOAT: person({ robe: G, skin: SKINS[2], mood: 'smug', tall: 172, wide: 62, hat: path('M-26 -150q0 -28 26 -28t26 28q-26 -12 -52 0z', N), front: line('M-26 -100q-26 32 -4 44M26 -100q26 32 4 44', '#d99618', 16) + path('M-8 -114q8 34 16 0z', N) }) + bob(bubble(62, -184, 88, 36, 'HA!', 23, 'M36 -172l-12 22l30 -12z')),
  GOAT: goat(),
  OW: person({ robe: P, cloth: W, skin: SKINS[3], mood: 'shout', tall: 160, wide: 46, front: line('M-20 -92q-34 -20 -28 -46M20 -92q34 -20 28 -46', '#e793a0', 14) }) + dot(20, -8, 15, R) + line('M44 -20l12 -8M46 -4h14M36 -32l6 -12', R, 5) + bob(bubble(-62, -178, 84, 42, 'OW!', 25, 'M-46 -160l18 22l2 -30z', R, W)),
  OWL: line('M-90 -4h180', N, 10) + owl(),
  HEM: poor('glum', true, path('M-54 -14q50 18 108 0q34 -6 62 10q-30 -2 -46 6q-70 6 -124 -6z', '#63b594') + line('M-46 -8q48 12 96 0q30 -4 54 8', W, 3, 'stroke-dasharray="7 7"') + line('M104 0q12 -14 4 -26', W, 3)),
  HELM: poor('plain', true) + `<g class="steer">${at(0, -52, each([0, 45, 90, 135], (turn) => at(0, 0, line('M0 -62V62', N, 9), 1, turn)) + dot(0, 0, 42, 'none', `stroke="${N}" stroke-width="13"`) + dot(0, 0, 42, 'none', `stroke="${G}" stroke-width="3"`) + dot(0, 0, 12, G))}</g>` + dot(-42, -58, 9, SKINS[1]) + dot(42, -58, 9, SKINS[1]),

  SHOVE: `<g class="gust">${line('M-110 -150h96q34 0 34 -24t-26 -24M-116 -118h150q38 0 38 28t-30 22M-104 -88h70', D, 9)}${path('M-20 -84h52v-20q0 -10 10 -10t10 10v24q34 0 34 14t-10 14q10 4 6 14t-14 8q4 14 -12 14h-76z', R)}${line('M-20 -84v68', G, 8)}</g>`,
  SHOVEL: at(0, 0, path('M-110 0q8 -52 50 -50q24 -34 66 -14q32 -16 56 16q36 0 42 48z', '#a5d5da')) + at(-12, -20, line('M0 -30V-150', N, 11) + line('M-20 -156h40', R, 12) + path('M-30 -36h60v36q-30 34 -60 0z', S), 1, 14) + each([[60, -92], [84, -112], [44, -120], [72, -140]] as const, ([x, y], i) => dot(x, y, 9 - i, '#a5d5da')),
  FLAKE: `<g class="spin">${at(0, -110, each([0, 60, 120, 180, 240, 300], (turn) => at(0, 0, line('M0 0V-104M0 -62l-24 -22M0 -62l24 -22M0 -34l-18 -16M0 -34l18 -16M0 -88l-12 -12M0 -88l12 -12', W, 10), 1, turn)) + dot(0, 0, 14, W))}</g>`,
  FAKE: at(0, 0, line('M66 0L30 -128M66 0h-34', N, 9) + at(0, -106, each([0, 60, 120, 180, 240, 300], (turn) => at(0, 0, line('M0 0V-94M0 -58l-22 -20M0 -58l22 -20', G, 15), 1, turn)) + each([0, 60, 120, 180, 240, 300], (turn) => at(0, 0, line('M0 0V-94M0 -58l-22 -20M0 -58l22 -20', W, 8), 1, turn)) + dot(0, 0, 17, G)) + at(34, -30, box(-46, -17, 92, 34, R, 4) + text(0, 7, '3 for 2', 19, W), 1, -8), 1, 4),
  SLEDGE: line('M-104 -34q-22 -44 16 -46M-104 -34q4 26 34 26h166M-60 -10v-28M40 -10v-28', N, 10) + box(-92, -54, 180, 18, R, 7) + line('M-60 -45h116', G, 5) + line('M-92 -64q-34 20 -28 52', K, 4),
  SEDGE: each([-84, -56, -28, 0, 28, 56, 84], (x, i) => sway(line(`M${x * 0.7} 0Q${x * 0.8} -60 ${x * 1.2} ${-110 - (i % 3) * 22}`, i % 2 ? M : D, 8) + line(`M${x * 0.7 + 8} 0Q${x} -40 ${x * 1.35 + 10} -74`, M, 6) + (i % 2 ? oval(x * 1.2, -122 - (i % 3) * 22, 8, 19, N) : ''), i)),
  IMP: sway(line('M30 -30q54 6 44 -44', R, 8) + path('M74 -92l-14 22h26z', R)) + path('M-34 -4q-12 -70 34 -72q46 2 34 72q-34 12 -68 0z', R) + line('M-30 -56l-34 -30M30 -56l34 -34', R, 11) + line('M-72 -96l8 10l-14 2M72 -100l-8 10l14 2', R, 6) + path('M-36 -112l-14 -38l34 16h32l34 -16l-14 38q0 44 -36 44t-36 -44z', R) + face(0, -108, 'smug', 1.2) + path('M-8 -92l4 8l4 -7z', W),
  LIMP: path('M-94 -6q-4 -18 26 -18q14 -20 44 -14q30 -14 54 4q34 -8 50 10q20 4 16 18z', R) + path('M-84 -22l-26 -14l12 26zM-40 -34l-4 -24l22 18z', R) + line('M70 -22q40 -4 38 -16', R, 8) + path('M108 -54l-8 18l20 0z', R) + face(-62, -18, 'asleep', 0.9) + bob(line('M-20 -60q-8 -14 4 -22t2 -24', W, 4) + text(34, -76, 'pfff', 25, W)),
  LICE: sheep('plain', true),
  ICE: at(0, 0, oval(0, -8, 118, 18, M) + line('M-70 -10h48M10 -4h54M30 -14h30', W, 5) + at(6, -12, sheep('shout'), 1, 14) + line('M84 -60h26M88 -82h32M80 -38h22', W, 5)),

  CAME: at(0, 0, each([[-90, -8], [-56, -26], [-14, -18], [22, -40], [62, -32], [92, -54]] as const, ([x, y]) => oval(x - 6, y, 9, 6, N, 'opacity=".75"') + oval(x + 7, y, 9, 6, N, 'opacity=".75"')) + line('M60 -40v-64', N, 8) + path('M14 -136h76l20 18l-20 18h-76z', W) + text(56, -109, 'THAT WAY', 14, K), 1),
  CAMEL: line('M-50 -70V-4M-28 -70V-4M44 -70V-4M66 -70V-4', '#d9893c', 13) + path('M-72 -84q-2 -36 34 -34q14 -50 46 -48q34 0 42 50q36 0 34 38q-10 30 -34 26h-88q-30 -2 -34 -32z', '#d9893c') + line('M74 -84q30 -10 28 -70', '#d9893c', 22) + path('M80 -178q30 -18 58 4q8 20 -14 22h-40z', '#d9893c') + line('M88 -178l-6 -14', '#d9893c', 8) + dot(108, -168, 4, K) + line('M112 -157q12 4 20 -4', K, 3) + line('M100 -174h16', K, 4) + path('M-22 -128q30 -36 62 4l8 50h-76z', R) + line('M-24 -84h68', G, 7) + each([-18, 2, 22, 42], (x) => dot(x, -72, 5, G)) + line('M-70 -92q-22 10 -18 36', '#d9893c', 6),
  PEARL: tallKing(dot(0, 0, 19, W) + dot(-6, -6, 6, '#fff')),
  PEAR: tallKing(path('M0 -34q18 0 16 24q20 18 8 38q-24 18 -48 0q-12 -20 8 -38q-2 -24 16 -24z', M) + line('M0 -34q2 -12 10 -14', N, 5) + leaf(4, -40, 60, D, 0.4)),
  GOLD: king(R, W, SKINS[1], path('M-28 -178l-6 -34l18 14l16 -22l16 22l18 -14l-6 34z', G) + dot(0, -190, 5, R), line('M-26 -118q-4 36 12 44M26 -118q4 36 -12 44', '#cf4428', 16) + each([[-22, -80], [22, -80], [0, -102]] as const, ([x, y]) => at(x, y, path('M-22 10l6 -22h32l6 22z', G) + line('M-12 -6h24', W, 4)))),
  CLAMP: cartBits(at(-52, -36, wheelOf(35)) + path('M-104 -66h60v14h-44v34h44v16h-60z', G) + dot(-94, -34, 7, K) + line('M44 -4l16 -52l16 52z', N, 7)),
  CAMP: at(38, 0, cartBits(each([-52, 40], (x) => at(x, -36, wheelOf(35)))), 0.85) + at(0, 0, path('M-104 0L-16 -150L72 0z', G) + path('M-16 -150L-44 0H14z', K) + path('M-16 -150L-44 0h-18zM-16 -150L14 0h16z', W) + line('M-16 -150v-22', N, 6) + path('M-14 -174l30 9l-30 10z', R) + at(92, 0, line('M-18 -2l36 -10M-18 -12l36 10', N, 8) + at(0, -8, flames(0.42)))),
  WHEE: `<g class="roll">${at(0, -52, wheelOf(46))}</g>` + at(0, -98, person({ robe: M, skin: SKINS[0], mood: 'happy', tall: 104, wide: 28, front: line('M-14 -46l-40 -26M14 -46l40 -26', M, 11) + dot(-56, -74, 7, SKINS[0]) + dot(56, -74, 7, SKINS[0]) })) + bob(bubble(70, -196, 92, 36, 'WHEE!', 21, 'M44 -184l-14 18l30 -8z')),
  WHEEL: at(-26, -52, wheelOf(48)) + at(62, 0, person({ robe: M, skin: SKINS[0], mood: 'glum', tall: 128, wide: 32, front: line('M-14 -62q-20 6 -34 -6', M, 11) + dot(-50, -70, 7, SKINS[0]) })),

  FIGHT: `<g class="tussle">${each([[-62, -50, 40], [58, -56, 42], [0, -80, 48], [-34, -28, 32], [34, -26, 34], [0, -38, 44]] as const, ([x, y, r]) => dot(x, y, r, S))}${each([[-62, -50, 28], [58, -56, 30], [0, -80, 35]] as const, ([x, y, r]) => dot(x, y, r, W))}${line('M-84 -88l-24 -26M84 -96l22 -24', SKINS[1], 13)}${dot(-110, -116, 12, SKINS[1])}${dot(108, -122, 12, SKINS[3])}${line('M66 -10l32 8M-60 -10l-28 8', N, 13)}</g>` + star(-54, -138, 17, G) + star(60, -150, 13, R) + star(10, -152, 11, G) + bob(at(24, -176, path('M-28 8q2 -34 28 -34t28 34z', R) + box(-38, 4, 76, 9, R, 4))),
  FLIGHT: each([0, 1, 2, 3, 4, 5, 6], (i) => box(-104 + i * 30, -28 * (i + 1), 210 - i * 30, 28, i % 2 ? S : W) + line(`M${-104 + i * 30} ${-28 * (i + 1)}h${30}`, R, 6)) + line('M-96 -72L78 -240', N, 8) + line('M-92 -70V-28M-32 -132V-86M28 -190V-142M78 -240V-196', N, 6),
  HALT: line('M-60 -190v34M60 -190v34', K, 5) + box(-94, -160, 188, 82, R, 10) + box(-84, -150, 168, 62, W, 6) + text(0, -103, 'HALT', 46, R),
  HAT: line('M-60 -190l24 56M60 -190l-24 56', K, 5) + sway(path('M-50 -78q-4 -78 50 -78t50 78z', R) + path('M-51 -92q51 -14 102 0v16h-102z', G) + box(-86, -80, 172, 15, R, 7) + path('M36 -100q36 -58 56 -48q2 36 -44 60z', W) + line('M44 -96q20 -20 40 -44', S, 3)),
  CLUB: watchman(line('M26 -120q36 0 40 -34', D, 17) + at(66, -150, path('M-8 20l-8 -78q16 -24 32 0l-8 78z', N) + each([[-6, -48], [8, -40], [0, -24]] as const, ([x, y]) => dot(x, y, 4, W)), 1, 14) + dot(68, -152, 10, SKINS[1]) + line('M-26 -120q-26 20 -14 44', D, 17), 'cross'),
  CUB: watchman(at(4, -44, oval(0, -26, 30, 34, N) + dot(-22, -86, 11, N) + dot(22, -86, 11, N) + dot(0, -68, 29, N) + oval(0, -58, 13, 10, P) + oval(0, -63, 5, 4, K) + dot(-11, -73, 3.4, K) + dot(11, -73, 3.4, K) + line('M-26 6l-8 14M26 6l8 14', N, 13)) + line('M-26 -120q-38 40 10 66M26 -120q42 44 -6 68', D, 17) + dot(-14, -52, 9, SKINS[1]) + dot(18, -50, 9, SKINS[1]), 'happy'),
  PAY: line('M0 0v-60', N, 12) + box(-52, -138, 104, 82, G, 8) + box(-26, -122, 52, 9, K, 4) + text(0, -74, 'PAY', 33, K) + dot(34, -152, 13, G) + dot(34, -152, 8, '#e79a2c'),
  PLAY: line('M-40 0v-48M40 0v-48', N, 9) + path('M-92 -48h184l-16 -26h-152z', N) + path('M-80 -52h160l-10 -18h-140z', M) + each([-64, -40, -16, 8, 32, 56], (x, i) => path(`M${x - 6} -53h14l-4 -16h-6z`, i % 2 ? R : W)) + each([[-56, -80, W], [-44, -80, W], [-50, -90, W], [40, -80, R], [52, -80, R], [2, -80, R]] as const, ([x, y, fill]) => oval(x, y, 8, 6, fill)) + bob(at(8, -128, box(-16, -16, 32, 32, W, 6) + dot(-8, -8, 3.6, K) + dot(8, 8, 3.6, K) + dot(0, 0, 3.6, K), 1, 16) + at(44, -118, box(-13, -13, 26, 26, W, 5) + dot(0, 0, 3.6, K), 1, -12)),

  FAME: box(-74, -196, 148, 182, W, 4) + box(-64, -186, 128, 162, B) + each(Array.from({ length: 9 }, (_, i) => i * 20 - 80), (turn) => at(0, -76, path('M-7 0L0 -108L7 0z', G, 'opacity=".55"'), 1, turn)) + at(0, -24, person({ robe: W, skin: SKINS[2], mood: 'smug', tall: 116, wide: 40, hat: path('M-22 -102q-20 -4 -14 -22q8 -10 18 -6q8 -14 22 -8q14 -2 16 12q12 6 2 22z', W) }), 0.95) + star(-42, -164, 13, G) + star(42, -164, 13, G) + box(-64, -50, 128, 26, R) + text(0, -30, 'STAR BAKER', 17, W) + line('M-30 -14l-6 14M30 -14l6 14', N, 6),
  FLAME: box(-90, -176, 180, 176, S, 10) + line('M-90 -140h180M-90 -100h20M70 -100h20M-90 -60h20M70 -60h20', W, 4) + path('M-62 0v-76q0 -58 62 -58t62 58v76z', K) + at(0, -8, flames(0.98)) + line('M-40 -6h80', N, 13) + box(-34, -224, 68, 50, S),
  FLAN: line('M-96 -46h192', N, 11) + line('M-70 -46l-16 30M70 -46l16 30', N, 7) + path('M-66 -54h132l14 -30h-160z', '#e79a2c') + oval(0, -86, 80, 17, G) + each([[-46, -88], [-16, -80], [18, -92], [46, -84], [-8, -96]] as const, ([x, y], i) => dot(x, y, 8, i % 2 ? R : P)) + line('M-74 -80q9 12 18 2t18 2t18 2t20 0t18 -2t18 -2t18 -2', N, 4),
  FAN: line('M-96 -46h192', N, 11) + line('M-70 -46l-16 30M70 -46l16 30', N, 7) + path('M-34 -52h68l-12 -16h-44z', K) + line('M0 -68v-22', K, 9) + `<g class="whirl">${each([0, 90, 180, 270], (turn) => at(0, -124, path('M0 0q-34 -16 -20 -48q28 -10 34 22z', R), 1, turn))}</g>` + dot(0, -124, 55, 'none', `stroke="${K}" stroke-width="6"`) + dot(0, -124, 9, G) + line('M-68 -146h-34M-68 -124h-44M-68 -102h-34', W, 5),
  FOUR: box(-62, -112, 124, 112, P, 8) + text(0, -30, '4', 92, R) + each([[-40, -112], [-14, -112], [14, -112], [40, -112]] as const, ([x, y], i) => bob(at(x, y, path('M-15 0q-4 -26 15 -28q19 2 15 28z', i % 2 ? G : W) + path('M-4 -26q4 -12 8 0z', R) + dot(-5, -15, 2.6, K) + dot(5, -15, 2.6, K) + path('M-4 -10h8l-4 6z', R)), i)),
  FLOUR: snow('M-104 0q12 -46 54 -44q10 -26 48 -24q42 0 52 26q42 0 54 42z') + path('M-50 -14q-16 -80 -2 -116h104q14 36 -2 116q-50 16 -100 0z', W) + path('M-52 -130q-16 -22 -4 -30q56 18 112 0q12 8 -4 30z', S) + line('M-50 -14q-16 -80 -2 -116M50 -14q16 -80 2 -116', S, 5) + text(0, -62, 'FLOUR', 26, R) + bob(each([[-70, -146, 8], [66, -156, 10], [84, -120, 6], [-88, -112, 6], [10, -186, 7]] as const, ([x, y, r]) => dot(x, y, r, W))),
  SLACK: line('M-104 0V-52h70M-60 -52V0', N, 9) + path('M-92 -56q34 -46 96 -22l56 30q14 40 -4 48h-24l-8 -34l-64 -4z', B) + at(-72, -106, oval(0, 6, 22, 25, SKINS[0]) + face(0, 6, 'asleep', 0.95) + path('M-24 -2q0 -30 24 -30t24 30z', W)) + oval(54, 0, 18, 8, K) + oval(26, 0, 18, 8, K) + bob(text(6, -132, 'Z', 30, W) + text(34, -158, 'Z', 22, W)),
  SACK: path('M-56 -6q-28 -76 14 -118h84q42 42 14 118q-56 18 -112 0z', '#c79a62') + path('M-44 -122q-20 -26 -4 -40q48 20 96 0q16 14 -4 40z', '#b18450') + line('M-46 -124h92', N, 8) + face(0, -66, 'asleep', 1.5) + line('M-46 -30l10 8M36 -28l12 -8', N, 4),
  PLAN: baker(line('M-26 -84q-16 8 -20 18M26 -84q16 8 20 18', S, 14) + box(-60, -88, 120, 74, B, 3) + line('M-34 -26v-22h68v22zM-22 -48v-16h44v16M-10 -64v-10h20v10M0 -76v-6', W, 3.4) + line('M-46 -26v-22M46 -74h-14M46 -30h-8', G, 3)),
  PAN: baker(line('M-26 -84q-20 16 -24 32M26 -84q20 16 24 32', S, 14) + path('M-58 -58h116l-12 34h-92z', K) + line('M56 -52h40', K, 11) + path('M-50 -58q4 -26 24 -22q10 -18 28 -8q22 -8 26 10q20 0 22 20z', G) + dot(-14, -74, 5, R) + dot(16, -76, 5, R), 'happy'),

  BOLT: box(-62, -196, 124, 196, N, 6) + line('M-22 -192v188M20 -192v188', '#5a2a20', 4) + line('M-60 -160h36M-60 -40h36', K, 8) + box(-20, -116, 96, 26, S, 5) + box(-36, -124, 20, 42, K, 4) + box(64, -124, 20, 42, K, 4) + dot(22, -94, 9, G) + line('M22 -90v12', G, 7),
  BOT: box(-62, -196, 124, 196, K, 6) + path('M-62 -196l-34 14v190l34 -8z', N) + line('M-26 -22v18M18 -22v18', S, 13) + box(-44, -94, 80, 74, S, 12) + dot(-22, -58, 9, R) + dot(6, -58, 9, G) + line('M-24 -36h40', K, 4) + `<g class="wave">${line('M38 -78q32 -4 34 -42', S, 11)}${dot(72, -126, 11, R)}</g>` + line('M-46 -76q-16 10 -10 34', S, 11) + box(-38, -152, 68, 52, S, 12) + box(-30, -142, 52, 24, K, 8) + dot(-16, -130, 6, M) + dot(8, -130, 6, M) + line('M-4 -152v-16', S, 5) + dot(-4, -172, 7, R),
  BLOT: box(-62, -196, 124, 196, N, 6) + line('M-22 -192v188M20 -192v188', '#5a2a20', 4) + line('M-60 -160h36M-60 -40h36', K, 8) + path('M-20 -134q22 -26 42 0q34 -8 28 22q26 22 -6 36q-4 34 -34 18q-34 20 -40 -14q-34 -6 -18 -34q-6 -26 28 -28z', K) + dot(72, -140, 8, K) + dot(-46, -152, 6, K) + line('M20 -60v26M-6 -64v14', K, 9) + dot(4, -108, 6, B),
  OAF: person({ robe: '#8a62b8', skin: SKINS[1], mood: 'plain', tall: 186, wide: 92, hat: path('M-26 -158q-2 -32 26 -34q28 2 26 34q-26 -10 -52 0z', N), front: path('M-86 -8Q-84 -120 -28 -136H28Q84 -120 86 -8Q0 8 -86 -8z', '#8a62b8') + line('M-58 -106q-30 50 2 66M58 -106q30 50 -2 66', '#6d489b', 20) + line('M-78 -34q78 20 156 0', K, 9) + box(-13, -38, 26, 19, G, 3) }),
  LOAF: loafShape('#c9743a') + path('M-72 -20v-58q-22 -12 -14 -42q22 -38 86 -38t86 38q8 30 -14 42v58q-72 16 -144 0z', G) + path('M-28 -150q-10 14 8 22M6 -156q-10 14 8 24M38 -148q-10 14 6 22', N, 'fill-opacity="0" stroke="#7b3f2f" stroke-width="6" stroke-linecap="round"') + face(0, -78, 'asleep', 1.8),
  CLASH: person({ robe: R, skin: SKINS[3], mood: 'shout', tall: 164, wide: 46, hat: box(-24, -178, 48, 26, G, 4), front: line('M-20 -98l-22 26M20 -98l22 26', '#cf4428', 14) }) + `<g class="crash">${oval(-34, -76, 13, 42, G)}${oval(34, -76, 13, 42, G)}${oval(-34, -76, 5, 12, N)}${oval(34, -76, 5, 12, N)}</g>` + line('M-66 -126l-20 -16M66 -126l20 -16M-72 -76h-26M72 -76h26M-62 -30l-18 12M62 -30l18 12', W, 6),
  CASH: person({ robe: R, skin: SKINS[3], mood: 'happy', tall: 164, wide: 46, hat: box(-24, -178, 48, 26, G, 4), front: line('M-20 -98q-24 26 6 40M20 -98q24 26 -6 40', '#cf4428', 14) }) + path('M-38 -14q-16 -46 24 -58h28q40 12 24 58q-38 12 -76 0z', M) + line('M-18 -72h36', D, 7) + dot(0, -36, 14, G) + dot(0, -36, 8, '#e79a2c') + each([[-70, -4], [-58, -12], [66, -4], [56, -14], [76, -14]] as const, ([x, y]) => oval(x, y, 14, 6, G)),
  PEASANT: innkeeper(line('M-28 -104q-28 24 10 40M28 -104q28 24 -10 40', '#5a2a20', 17) + line('M-20 -66q20 -10 40 4', '#5a2a20', 15) + bob(bubble(-58, -196, 72, 38, 'NO.', 22, 'M-40 -184l16 22l8 -26z')), 'cross'),
  PLEASANT: innkeeper(line('M-28 -104q-52 0 -62 -36M28 -104q52 0 62 -36', '#5a2a20', 17) + dot(-92, -146, 10, SKINS[1]) + dot(92, -146, 10, SKINS[1]) + dot(-14, -122, 5, P) + dot(14, -122, 5, P) + path('M0 -52q-20 -20 -9 -28q8 -4 9 6q1 -10 9 -6q11 8 -9 28z', R), 'happy'),
  PANE: box(-78, -166, 156, 152, N, 6) + box(-64, -152, 60, 58, G) + box(4, -152, 60, 58, G) + box(-64, -86, 60, 58, G) + box(4, -86, 60, 58, G) + path('M22 -28q-2 -40 18 -42q20 2 18 42z', K) + box(-92, -18, 184, 15, W, 4) + line('M-52 -106l20 -32M-38 -104l12 -20', W, 5),
  PLANE: box(-78, -166, 156, 152, N, 6) + box(-64, -152, 128, 124, K) + bob(at(6, -84, path('M-104 0q10 -26 60 -26h100l30 -42h22l-10 58q-14 24 -54 26h-88q-52 0 -60 -16z', W) + path('M-24 0h54l34 50h-28z', R) + path('M-10 -26l20 -30h20l4 30z', S) + each([-60, -38, 34, 54], (x) => dot(x, -8, 6, B)) + line('M-108 -28v52', K, 8) + line('M-112 -2h12', G, 9))),
  PANEL: box(-78, -166, 156, 152, N, 6) + box(-64, -152, 128, 124, B) + each([[-46, SKINS[1], N], [-15, SKINS[3], W], [16, SKINS[2], K], [47, SKINS[0], G]] as const, ([x, skin, hair], i) => at(x, -78, path('M-15 32q-2 -26 15 -26t15 26z', [R, M, P, G][i]!) + oval(0, -14, 14, 16, skin) + path('M-15 -16q0 -20 15 -20t15 20q-15 -10 -30 0z', hair) + face(0, -12, i % 2 ? 'cross' : 'shout', 0.5))) + box(-92, -50, 184, 48, W, 6) + each([-50, -16, 18, 52], (x, i) => text(x, -18, String([3, 9, 1, 4][i]), 27, R)),

  BLOW: `<g class="gust">${line('M-20 -120h84q34 0 34 -26t-28 -22M-24 -90h120q30 0 30 26t-26 20M-20 -60h50', W, 9)}</g>` + path('M-108 -60q-18 -48 26 -60q12 -34 50 -22q34 4 30 40q14 34 -18 46q-52 24 -88 -4z', S) + face(-56, -92, 'plain', 1.3, K) + oval(-12, -78, 9, 11, K) + dot(-30, -78, 9, P),
  BOW: sway(path('M0 -100q-70 -62 -86 -18q-6 56 86 18zM0 -100q70 -62 86 -18q6 56 -86 18z', R) + path('M-8 -94l-36 84l24 -10l14 20l12 -90zM8 -94l36 84l-24 -10l-14 20l-12 -90z', '#cf4428') + box(-17, -118, 34, 34, G, 9)),
  BOWL: path('M-90 -84h180q-6 78 -60 82h-60q-54 -4 -60 -82z', B) + oval(0, -84, 90, 18, K) + line('M-70 -52q35 20 70 20t70 -20', W, 6) + text(0, -42, 'PIG', 21, G) + box(-34, -8, 68, 9, B, 3),
  AMP: box(-84, -152, 124, 152, K, 8) + box(-74, -118, 104, 108, '#34386f', 6) + dot(-22, -64, 42, K) + `<g class="thump">${dot(-22, -64, 34, S)}${dot(-22, -64, 14, K)}</g>` + each([-60, -40, -20, 0, 20], (x, i) => dot(x, -135, 6, i === 4 ? R : G)) + at(70, 0, line('M0 -42L18 -176', N, 9) + path('M-22 -4q-18 -22 2 -38q-10 -22 8 -26q12 2 18 0q14 6 2 24q20 18 2 40q-16 12 -32 0z', R) + line('M-2 -22L16 -170', W, 2.4) + box(8, -192, 20, 20, N, 4), 1, 8) + bob(line('M-60 -166l-12 -20M-24 -168v-24M12 -166l12 -20', R, 7)),
  LAMP: dot(0, -112, 100, G, 'opacity=".22"') + dot(0, -112, 66, G, 'opacity=".3"') + line('M0 0v-62', N, 10) + path('M-34 0h68l-10 -14h-48z', N) + path('M-34 -62h68l8 -72h-84z', W) + at(0, -66, flames(0.5)) + line('M-34 -62h68M-42 -134h84M-34 -62l-8 -72M34 -62l8 -72', K, 7) + path('M-46 -134l46 -30l46 30z', K) + dot(0, -170, 9, 'none', `stroke="${K}" stroke-width="6"`),
  SPIT: fence(false) + line('M-84 -8L64 -186', K, 9) + line('M64 -186h24v20', K, 8) + at(-14, -92, oval(0, 0, 40, 26, '#c9743a', 'transform="rotate(-50)"') + line('M-12 -34l-22 -10M22 18l10 20', '#c9743a', 13)),
  SPLIT: fence(true),
  SPILT: fence(false) + oval(10, -4, 92, 14, W) + at(-46, -24, path('M-20 -34h44q14 24 8 54h-60q-6 -30 8 -54z', S) + path('M-14 -34v-18h32v18z', S) + oval(2, -52, 18, 6, W), 1, 78) + line('M-10 -22q26 4 40 14', W, 14) + at(66, -16, path('M-22 10q-4 -26 16 -28q14 -14 30 -4l2 22q-20 16 -48 10z', G) + path('M2 -20l-2 -16l12 10zM18 -22l6 -14l4 14z', G) + dot(8, -8, 3, K) + dot(20, -8, 3, K)),
  PLEAS: bob(bubble(-52, -112, 118, 42, 'please', 25, 'M-56 -96l8 40l22 -44z'), 0) + bob(bubble(48, -66, 128, 46, 'PLEASE', 26, 'M34 -50l-6 44l32 -44z', R, W), 1) + bob(bubble(54, -138, 92, 34, 'please?', 18, 'M30 -126l-12 22l30 -12z', P), 2),
  PEAS: each([[-70, -12], [-46, -10], [-20, -13], [6, -11], [32, -12], [58, -11], [80, -9], [-56, -32], [-32, -32], [-6, -34], [20, -33], [44, -32], [-20, -54], [6, -55], [30, -53], [-6, -75], [16, -74]] as const, ([x, y], i) => dot(x, y, 13, i % 3 ? M : '#6fbf98') + dot(x - 4, y - 4, 3.5, W)),
  SOW: sow(bob(text(-86, -138, 'z', 30, W) + text(-108, -166, 'z', 22, W))),
  SLOW: sow(line('M0 -70v-74', N, 8) + at(0, -166, path('M0 -46L52 34H-52z', R) + path('M0 -28L36 24H-36z', W) + text(0, 19, 'SLOW', 17, K))),

  WORD: banner('WORD'),
  WORLD: banner('WORLD'),
  LOX: line('M-50 0v-60M50 0v-60', N, 10) + box(-74, -72, 148, 15, N, 4) + oval(0, -78, 66, 13, W) + path('M-46 -80q-6 -28 22 -24q8 -22 32 -12q30 -6 36 20q8 14 -8 18q-40 10 -82 -2z', R) + line('M-28 -92q10 -8 16 2M-2 -98q10 -8 18 4M24 -90q8 -6 14 4', P, 4) + at(30, -110, dot(0, 0, 12, G) + dot(0, 0, 8, W) + line('M0 -8v16M-8 0h16', G, 3)) + leaf(-24, -100, -20, M, 0.6),
  OX: line('M-50 -60V-4M-22 -60V-4M40 -60V-4M68 -60V-4', N, 18) + path('M-76 -110q70 -28 144 2q24 32 6 66h-140q-30 -30 -10 -68z', N) + line('M80 -98q16 26 6 54', N, 7) + path('M-122 -146q-16 -24 6 -38M-44 -146q16 -24 -6 -38', 'none', `stroke="${W}" stroke-width="11" stroke-linecap="round"`) + line('M-122 -128l-20 6M-46 -128l20 6', N, 14) + path('M-118 -144q34 -20 68 0l-6 60q-28 22 -56 0z', '#98563f') + oval(-84, -82, 28, 19, P) + dot(-94, -84, 4.5, N) + dot(-74, -84, 4.5, N) + dot(-100, -118, 5, K) + dot(-68, -118, 5, K) + bob(line('M-122 -72q-14 -4 -20 6M-124 -88q-18 -6 -26 4', W, 5)),
  LASS: person({ robe: B, skin: SKINS[2], mood: 'happy', tall: 146, wide: 44, hat: path('M-26 -100q-12 -52 26 -54q38 2 26 54q-4 -34 -26 -34t-26 34z', N) + line('M-26 -106q-10 20 -4 34M26 -106q10 20 4 34', N, 9) + dot(-31, -70, 6, R) + dot(31, -70, 6, R), front: line('M-20 -80q-20 18 4 28M20 -80q20 18 -4 28', '#2c42a0', 13) + dot(0, -50, 9, SKINS[2]) + leaf(0, -48, 0, M, 0.6) }),
  ASS: at(0, 0, line('M-54 -56V-4M-30 -56V-4M34 -56V-4M56 -56V-4', '#8486b8', 15) + path('M-66 -98q64 -20 128 4q16 28 2 54h-122q-24 -26 -8 -58z', S) + line('M-64 -92q-20 18 -16 40', '#8486b8', 6) + dot(-80, -48, 8, K) + line('M54 -86L84 -128', S, 30) + sway(path('M70 -146q-22 -46 -4 -56q20 10 18 52zM92 -148q2 -50 22 -52q12 20 -8 58z', S)) + path('M66 -132q8 -26 38 -18l32 40q0 22 -22 20l-42 -16z', S) + oval(124, -102, 15, 13, W) + dot(98, -130, 5, K) + line('M112 -92q8 4 16 -4', K, 3) + line('M62 -142L44 -96', K, 7) + dot(92, -110, 5, P)),
  COLT: manger(straw + at(4, -92, path('M-50 6q0 -36 44 -36q40 0 44 36z', '#d9893c') + line('M-34 -20L-58 -60', '#d9893c', 21) + path('M-50 -88q22 6 18 30q-14 22 -46 16q-16 -8 -2 -20z', '#d9893c') + path('M-44 -92q26 12 22 56l12 14q12 -52 -20 -74z', N) + dot(-54, -66, 4, K) + line('M-76 -50q6 4 12 0', K, 3) + line('M14 -26l28 -26M28 -18l34 -18', '#d9893c', 9))),
  COT: manger(straw + baby),
  CLOT: manger(path('M-70 -84q-20 -34 14 -40q10 -30 44 -20q30 -16 46 10q34 -2 30 26q16 14 0 26z', P) + face(6, -110, 'glum', 1.1)) + path('M50 -86q14 0 14 26q-2 14 -12 12q-10 -2 -8 -14z', P),
  SEEP: `<g class="drip">${path('M-6 -190q-22 34 -22 48q2 20 22 20t22 -20q0 -14 -22 -48z', B)}</g><g class="drip" style="--n:1">${path('M34 -140q-16 26 -16 36q2 15 16 15t16 -15q0 -10 -16 -36z', B)}</g>` + path('M-46 -56h84l-10 54h-64z', S) + line('M-46 -56q42 -52 84 0', K, 5) + oval(-4, -56, 42, 9, B),
  SLEEP: bob(text(-24, -40, 'Z', 58, W), 0) + bob(text(22, -86, 'Z', 44, W), 1) + bob(text(-8, -130, 'Z', 32, W), 2) + star(60, -40, 9, G) + star(-66, -84, 7, G),
  BOOM: drummer(line('M-22 -92L-62 -122M22 -92L62 -122', '#d99618', 13) + line('M-64 -124L-30 -152M64 -124L30 -152', N, 6), line('M-78 -34l-22 10M-80 -52h-26M78 -34l22 10M80 -52h26', R, 7) + bob(text(0, -186, 'BOOM', 36, R, `stroke="${W}" stroke-width="6" paint-order="stroke"`)), 'happy'),
  BLOOM: drummer(line('M-22 -92L-46 -62M22 -92L46 -62', '#d99618', 13), each([[-46, -86, R], [-22, -108, P], [4, -96, W], [28, -110, G], [48, -88, R], [-34, -66, G], [36, -66, P], [2, -70, R]] as const, ([x, y, fill], i) => sway(line(`M${x * 0.6} -52L${x} ${y}`, D, 5) + each([0, 72, 144, 216, 288], (turn) => at(x, y, oval(0, -10, 7, 10, fill), 1, turn)) + dot(x, y, 6, i % 2 ? N : G), i)), 'happy', true),
  KNEE: at(-46, 0, person({ robe: R, cloth: G, skin: SKINS[0], tall: 195, wide: 40 }), 1) + at(48, 0, person({ robe: M, cloth: B, skin: SKINS[1], tall: 156, wide: 44 }), 1) + dot(-34, -54, 15, SKINS[0]) + dot(60, -44, 15, SKINS[1]) + box(52, -52, 16, 9, W, 2, 'transform="rotate(24 60 -46)"') + line('M-64 -112q-6 40 24 46M34 -86q-2 26 20 32', K, 0),
  KNEEL: at(-48, 0, kneeler(R, G, SKINS[0], 1.08)) + at(50, 0, kneeler(M, B, SKINS[1], 0.96)),

  LEND: page('The Lend'),
  END: page('The End'),
  NOE: sky('NOE'),
  NOEL: sky('NOEL'),
};

function fence(split: boolean): string {
  const boards = [-90, -54, -18, 18, 54, 90];
  return (
    line('M-108 -120h216M-108 -44h216', '#5a2a20', 11) +
    (split ? box(-34, -136, 70, 110, K) + star(4, -108, 6, G) + star(-14, -84, 4, W) : '') +
    each(boards, (x, i) => {
      const board = path('M-16 0v-150l16 -16l16 16V0z', i % 2 ? N : '#98563f') + dot(0, -120, 3, K) + dot(0, -44, 3, K);
      const lean = split ? [0, 0, -17, 17, 0, 0][i]! : 0;
      return at(x + lean * 1.1, 0, board, 1, lean);
    })
  );
}
function sow(front: string): string {
  return (
    path('M-104 -4q-14 -92 74 -100q104 -10 130 52q14 40 -6 48z', P) + line('M100 -56q20 -14 14 -26t-16 0t16 10', '#e793a0', 6) +
    path('M-62 -84l-34 -26l-4 40zM-24 -88l4 -34l26 26z', '#e793a0') + oval(-54, -52, 46, 42, P) + oval(-66, -42, 21, 16, '#e793a0') +
    dot(-73, -42, 4, N) + dot(-59, -42, 4, N) + line('M-84 -66q6 6 12 0M-48 -68q6 6 12 0', K, 3.6) + line('M-70 -18q8 6 16 0', K, 3) +
    line('M10 -4q10 -14 22 0M44 -4q10 -14 22 0', '#e793a0', 7) + front
  );
}
function banner(word: string): string {
  return line('M-150 -150v-24M150 -150v-24', N, 6) + sway(path('M-168 -152q168 34 336 0v72q-168 34 -336 0z', W) + path('M-168 -152q168 34 336 0v9q-168 34 -336 0zM-168 -89q168 34 336 0v9q-168 34 -336 0z', R) + text(0, -111, 'JOY TO THE', 19, K) + text(0, -83, word, 31, R));
}
function drummer(arms: string, front: string, mood: 'happy', full = false): string {
  return (
    person({ robe: G, skin: SKINS[0], mood, tall: 156, wide: 42, hat: path('M-26 -128q-2 -30 26 -32q28 2 26 32q-26 -10 -52 0z', R) }) +
    path('M-46 -56v46q46 18 92 0v-46z', R) + line('M-46 -48l23 36l23 -34l23 34l23 -36', W, 5) + oval(0, -56, 46, 11, full ? N : W) + arms + front
  );
}
function kneeler(robe: string, cloth: string, skin: string, size: number): string {
  return at(0, 0,
    path('M-34 -4q-6 -72 14 -92h28q22 34 26 66q26 6 32 26z', robe) +
    path('M-28 -76q-14 -66 14 -76q36 -4 32 40q0 22 -10 38q-18 -8 -36 -2z', cloth) + oval(6, -116, 19, 23, skin) +
    line('M2 -118q5 5 9 0', K, 3.4) + line('M6 -103q5 4 9 0', K, 3) + line('M4 -74q20 -2 32 -20', robe, 14) + line('M4 -74q20 -2 32 -20', K, 14, 'opacity=".12"') + dot(39, -98, 9, skin), size);
}
function page(name: string): string {
  return box(-128, -78, 256, 78, W, 5) + box(-120, -70, 240, 62, 'none', 3, `stroke="${R}" stroke-width="3"`) + text(0, -25, name, 40, K);
}
function sky(word: string): string {
  const letters = [...word];
  const wide = 62;
  const lit = word === 'NOEL';
  return (
    (lit ? `<g class="rays">${each(Array.from({ length: 16 }, (_, i) => i * 22.5), (turn) => at(0, -100, path('M-10 -60L0 -330L10 -60z', G, 'opacity=".5"'), 1, turn))}</g>` : '') +
    line('M-150 -118Q0 -92 150 -118', G, 5) +
    each(letters, (letter, i) => {
      const x = (i - 1.5) * wide;
      return sway(line(`M${x} -108v16`, G, 4) + box(x - 27, -94, 54, 68, lit ? G : W, 6) + text(x, -42, letter, 46, lit ? R : K), i);
    }) +
    (lit ? '' : line(`M${1.5 * wide} -108q4 8 0 14`, G, 4))
  );
}
