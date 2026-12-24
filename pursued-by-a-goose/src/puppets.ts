import type { Id } from './cast';
import { circle, diamond, flake, limb, oval, row, star } from './shapes';

export const GLASS = { red: '#e02a1f', orange: '#ff8a1c', yellow: '#ffd23c', green: '#2ea05a', blue: '#3a86d8', pink: '#f0588e' } as const;

/**
 * One piece of card. Everything is drawn facing right, with the feet at 0, 0 and
 * the head at a negative y, just as it hangs when nobody moves it.
 */
export interface Part {
  readonly name: string;
  readonly card: string;
  /** Cut out, so that the lamp shines through. */
  readonly holes?: string;
  /** Holes with coloured cellophane over them. */
  readonly glass?: readonly (readonly [string, string])[];
  /** Card stuck on last of all, over the holes. */
  readonly over?: string;
  /** Where the pin goes through it. */
  readonly pin?: readonly [number, number];
  /** What it is pinned to. The body, if it does not say. */
  readonly to?: string;
  /** How easily it swings: 0 is stiff. */
  readonly loose?: number;
  /** How far it strides, and which foot goes first. */
  readonly stride?: number;
}

/** What a part does while its puppet acts. */
export interface Move {
  /** Turns, in radians, at the furthest. */
  readonly turn?: number;
  readonly across?: number;
  readonly up?: number;
  /** How often, back and forth. Once there and back if it does not say. */
  readonly beats?: number;
}

export interface Puppet {
  /** From the back to the front. The first with no pin is the body. */
  readonly parts: readonly Part[];
  readonly act: Readonly<Record<string, Move>>;
  /** Where the rod is fixed. */
  readonly rod: readonly [number, number];
}

const leg = (name: string, x: number, top: number, stride: number, width = 13, toe = 15): Part => ({
  name,
  card: `M${x - width / 2} ${top}L${x + width / 2} ${top}L${x + width / 2 - 2} -8Q${x + toe} -9 ${x + toe + 1} 0L${x - width / 2} 0z`,
  pin: [x, top + 5],
  stride,
});

export const ART: Readonly<Record<Id, Puppet>> = {
  granny: {
    rod: [0, -70],
    parts: [
      {
        name: 'bun',
        card: `${circle(-21, -148, 11)}${limb([[-39, -160], [-8, -138]], 2.6)}${limb([[-38, -138], [-8, -158]], 2.6)}`,
        holes: 'M-28 -150Q-21 -157 -14 -150Q-21 -153 -28 -150zM-28 -144Q-21 -151 -14 -144Q-21 -147 -28 -144z',
        pin: [-13, -147],
        loose: 0.2,
        to: 'head',
      },
      {
        name: 'body',
        card: 'M-13 -92C-20 -58 -50 -34 -52 -4Q-45 3 -39 -3Q-32 4 -26 -3Q-19 4 -13 -3Q-6 4 0 -3Q7 4 13 -3Q20 4 26 -3Q33 4 39 -3Q45 3 50 -4C46 -34 20 -60 14 -92z',
        holes: `${row(9, [-40, -14], [38, -14], (x, y) => diamond(x, y, 3, 5))}${row(6, [-30, -30], [28, -30], (x, y) => circle(x, y, 2))}`,
        glass: [
          ['M2 -80L18 -76L32 -42L-2 -42z', GLASS.red],
        ],
        over: `${limb([[8, -80], [10, -42]], 2)}${limb([[14, -78], [22, -42]], 2)}${limb([[0, -66], [23, -65]], 2)}${limb([[-1, -54], [28, -53]], 2)}`,
      },
      {
        name: 'shawl',
        card: 'M4 -134C-14 -134 -28 -112 -32 -84L-22 -90L-19 -78L-9 -87L-3 -75L5 -86L14 -76L18 -88L28 -84C27 -110 18 -132 4 -134z',
        holes: `${row(4, [-22, -98], [18, -98], (x, y) => star(x, y, 5, 4, 0.35))}${row(3, [-13, -112], [13, -112], (x, y) => star(x, y, 4.5, 4, 0.35))}`,
      },
      {
        name: 'head',
        card: 'M-8 -128C-17 -136 -20 -146 -16 -156C-12 -168 6 -172 15 -164C20 -160 21 -156 20 -152L33 -144Q33 -140 22 -141L24 -137L19 -135C20 -128 14 -125 8 -127L6 -124z',
        glass: [[circle(14, -151, 5.4), GLASS.yellow]],
        over: `${circle(15.5, -151, 1.8)}`,
        holes: 'M-11 -158Q-2 -167 9 -163Q-2 -162 -8 -154zM13 -132L20 -134L19 -132.6z',
        pin: [2, -128],
        loose: 0.12,
      },
      {
        name: 'arm',
        card: `${limb([[0, -116], [22, -92], [47, -101]], 14, 8)}${limb([[42, -88], [62, -128]], 4)}M50 -130Q54 -114 64 -116Q75 -118 74 -134z`,
        holes: diamond(12, -103, 2.4, 4),
        pin: [1, -114],
        loose: 0.35,
      },
    ],
    act: { arm: { turn: -0.7, beats: 3 }, head: { turn: 0.22, beats: 3 } },
  },

  snowman: {
    rod: [0, -60],
    parts: [
      { name: 'back arm', card: limb([[-22, -104], [-54, -122], [-72, -146]], 6, 3) + limb([[-60, -128], [-80, -128]], 4, 2) + limb([[-64, -136], [-60, -152]], 3.5, 2), pin: [-24, -105], loose: 0.3 },
      {
        name: 'body',
        card: `${circle(0, -43, 44)}${circle(0, -104, 32)}`,
        holes: `${flake(0, -42, 32)}${row(3, [0, -122], [0, -88], (x, y) => star(x, y, 4.6, 5, 0.5))}`,
      },
      {
        name: 'head',
        card: circle(2, -147, 24),
        glass: [['M16 -153L56 -144L17 -139z', GLASS.orange]],
        over: limb([[20, -150], [57, -144], [20, -141]], 2.4),
        holes: `${circle(12, -156, 3.6)}M-2 -138Q8 -127 19 -134Q8 -122 -4 -134z`,
        pin: [0, -126],
        loose: 0.14,
      },
      {
        name: 'scarf tail',
        card: 'M-16 -126L-4 -124L-14 -72L-32 -76z',
        glass: [['M-15 -113L-9 -112L-12 -100L-19 -102zM-20 -96L-13 -94L-16 -81L-25 -83z', GLASS.red]],
        pin: [-11, -124],
        loose: 0.9,
      },
      { name: 'scarf', card: 'M-24 -133Q2 -118 27 -132L29 -120Q2 -104 -26 -120z', glass: [['M-16 -125L-8 -122L-9 -114L-18 -117zM-1 -121L8 -121L9 -113L-1 -113zM15 -122L23 -125L25 -118L16 -115z', GLASS.red]] },
      {
        name: 'hat',
        card: 'M-28 -170Q2 -162 32 -171L32 -164Q2 -155 -28 -163zM-17 -166L-21 -206Q2 -200 24 -207L21 -166z',
        glass: [['M-17 -180Q2 -174 20.500 -181L19.800 -171Q2 -165 -16.500 -170z', GLASS.green]],
        pin: [2, -166],
        to: 'head',
        loose: 0.1,
      },
      { name: 'arm', card: limb([[20, -106], [48, -112], [70, -136]], 6, 3) + limb([[56, -120], [76, -118]], 4, 2) + limb([[60, -126], [58, -144]], 3.5, 2), pin: [22, -106], loose: 0.3 },
    ],
    act: { hat: { up: 30, across: 8, turn: 0.4 }, arm: { turn: -0.7 }, head: { turn: 0.16 } },
  },

  pudding: {
    rod: [0, -20],
    parts: [
      {
        name: 'body',
        card: 'M-34 -9C-37 -56 37 -56 34 -9zM-48 -10L48 -10Q36 0 22 0L-22 0Q-36 0 -48 -10z',
        holes: `${circle(-20, -18, 2.4)}${circle(-7, -23, 2.8)}${circle(9, -17, 2.4)}${circle(22, -21, 2.6)}`,
        glass: [['M-25 -31C-20 -48 20 -48 25 -31Q19 -23 13 -31Q6 -20 0 -31Q-7 -22 -12 -30Q-18 -23 -25 -31z', GLASS.yellow]],
      },
      {
        name: 'holly',
        card: 'M-2 -44Q-20 -46 -27 -60Q-10 -64 0 -50Q10 -65 28 -59Q20 -44 2 -44zM-6 -50a6 6 0 1 0 12 0a6 6 0 1 0 -12 0z',
        glass: [['M-8 -49Q-17 -50 -22 -57Q-12 -59 -8 -49zM8 -49Q17 -50 23 -56Q12 -59 8 -49z', GLASS.green], [circle(0, -51, 4), GLASS.red]],
        pin: [0, -44],
        loose: 0.3,
      },
    ],
    act: { holly: { turn: 0.5, beats: 3 }, body: { up: 14, beats: 2 } },
  },

  star: {
    rod: [0, -30],
    parts: [
      ...([[-13, 0.9, GLASS.pink], [0, 1, GLASS.yellow], [13, 0.8, GLASS.blue]] as const).map(([x, loose, colour], i): Part => ({
        name: `ribbon ${i}`,
        card: `M${x - 4} -30L${x + 4} -30Q${x + 9} -16 ${x + 3} 0L${x} -5L${x - 4} 0Q${x + 1} -16 ${x - 4} -30z`,
        glass: [[`M${x - 1} -24L${x + 2.500} -24Q${x + 5} -14 ${x + 2} -7L${x - 1} -8Q${x + 2} -15 ${x - 1} -24z`, colour]],
        pin: [x, -30],
        loose,
      })),
      {
        name: 'body',
        card: star(0, -46, 42, 5, 0.56),
        glass: [[star(0, -46, 32, 5, 0.58), GLASS.yellow]],
        over: `${circle(-6, -51, 2.7)}${circle(9, -51, 2.7)}M-8 -42Q2 -32 13 -42Q3 -27 -8 -42z`,
        pin: [0, -46],
      },
    ],
    act: { body: { turn: 6.283, beats: 0 } },
  },

  moon: {
    rod: [-10, -50],
    parts: [
      {
        name: 'body',
        card: 'M16 -124C-34 -132 -62 -98 -60 -62C-58 -24 -22 2 22 -6C2 -14 -8 -26 -10 -38Q-3 -36 0 -41Q-7 -43 -8 -47Q2 -47 3 -53Q-1 -55 -5 -56L14 -68Q15 -73 -2 -78C-8 -94 0 -114 16 -124z',
        glass: [['M4 -119C-32 -120 -54 -94 -53 -63C-51 -34 -28 -9 4 -7C-12 -17 -19 -34 -17 -50Q-10 -58 -11 -64Q-2 -66 -5 -70Q-14 -74 -13 -88C-12 -102 -5 -112 4 -119z', GLASS.yellow]],
        over: `M-34 -81Q-25 -74 -14 -79Q-24 -67 -36 -77z${limb([[-38, -92], [-28, -96], [-16, -92]], 3)}${circle(-33, -52, 5)}M-24 -34Q-17 -30 -10 -34L-10 -31Q-18 -25 -26 -31z`,
        pin: [-20, -64],
      },
      {
        name: 'cap',
        card: 'M-59 -84Q-24 -104 13 -112L17 -124C2 -140 -36 -138 -52 -116Q-60 -102 -59 -84z',
        glass: [['M-50 -96Q-44 -120 -26 -127L-19 -110Q-36 -103 -50 -96zM-14 -130Q0 -130 8 -122L5 -116L-9 -113z', GLASS.blue]],
      },
      {
        name: 'cap end',
        card: `M-46 -122L-30 -134Q-58 -136 -72 -100L-66 -98Q-60 -112 -46 -122z${circle(-70, -92, 9)}`,
        holes: star(-70, -92, 5, 6, 0.4),
        pin: [-44, -126],
        loose: 0.8,
      },
    ],
    act: { body: { turn: 0.3, beats: 1.5 }, cap: { turn: 0.3, beats: 1.5 } },
  },

  pip: {
    rod: [0, -50],
    parts: [
      leg('back leg', -7, -36, 0.5, 13, 9),
      leg('front leg', 8, -36, -0.5, 13, 9),
      { name: 'scarf tail', card: 'M-6 -82L-12 -92L-46 -78L-42 -68z', glass: [['M-18 -87L-15 -82L-24 -78L-26 -84zM-31 -81L-29 -76L-39 -72L-40 -77z', GLASS.yellow]], pin: [-8, -86], loose: 1 },
      {
        name: 'body',
        card: 'M-8 -88Q-20 -60 -28 -26Q0 -18 30 -26Q22 -60 11 -88z',
        holes: `${row(3, [6, -72], [11, -42], (x, y) => circle(x, y, 2.6))}${row(6, [-20, -31], [23, -31], (x, y) => diamond(x, y, 2.4, 3))}`,
        glass: [['M-15 -52L-3 -52L-4 -38L-18 -38z', GLASS.blue]],
      },
      {
        name: 'head',
        card: `${circle(3, -102, 17)}M17 -106L25 -100L17 -97z M-16 -92L18 -90L16 -80L-13 -80z`,
        holes: `${circle(11, -105, 2.4)}M5 -95Q11 -90 16 -94Q11 -86 4 -93z`,
        pin: [2, -86],
        loose: 0.15,
      },
      { name: 'hat', card: 'M-17 -107Q3 -116 22 -110L21 -118C16 -134 -10 -134 -15 -116z', glass: [['M-10 -117Q3 -122 16 -118C10 -130 -6 -129 -10 -117z', GLASS.red]], pin: [2, -112], to: 'head' },
      { name: 'bobble', card: circle(0, -133, 8), holes: star(0, -133, 4.5, 6, 0.4), pin: [2, -126], to: 'hat', loose: 0.5 },
      {
        name: 'arm',
        card: limb([[2, -78], [20, -60], [40, -68]], 11, 7),
        pin: [3, -77],
        loose: 0.25,
      },
      {
        name: 'lantern',
        card: `${limb([[38, -68], [38, -58]], 2)}M29 -52L38 -60L47 -52zM29 -52L47 -52L47 -28L29 -28zM26 -29L50 -29L50 -25L26 -25z`,
        glass: [['M32 -49L44 -49L44 -31L32 -31z', GLASS.yellow]],
        over: limb([[38, -50], [38, -30]], 1.6),
        pin: [38, -68],
        to: 'arm',
        loose: 0.9,
      },
    ],
    act: { arm: { turn: -1, beats: 2 }, head: { turn: -0.2 }, body: { up: 8, beats: 2 }, hat: { up: 5 } },
  },

  clara: {
    rod: [0, -70],
    parts: [
      leg('back leg', -6, -44, 0.55, 8, 11),
      leg('front leg', 7, -44, -0.55, 8, 11),
      { name: 'plait', card: 'M-10 -140Q-24 -136 -24 -124Q-32 -118 -26 -110Q-34 -102 -27 -94L-34 -80L-20 -84L-19 -96Q-12 -104 -17 -112Q-10 -120 -8 -130z', glass: [['M-26 -93L-19 -94L-21 -87L-29 -84z', GLASS.pink]], pin: [-10, -134], to: 'head', loose: 0.8 },
      {
        name: 'body',
        card: 'M-9 -114Q-14 -96 -8 -86C-16 -66 -36 -52 -44 -34Q-38 -27 -32 -33Q-26 -25 -20 -32Q-14 -24 -7 -31Q0 -23 6 -31Q13 -24 19 -32Q26 -25 31 -33Q38 -27 43 -34C34 -52 16 -66 9 -86Q14 -98 10 -114z',
        holes: `${row(8, [-33, -41], [32, -41], (x, y) => circle(x, y, 2.6))}${row(6, [-24, -52], [23, -52], (x, y) => diamond(x, y, 2.4, 4.5))}${row(4, [-13, -64], [13, -64], (x, y) => circle(x, y, 1.8))}`,
        glass: [['M-8.500 -90L9 -90L10 -82L-10 -82z', GLASS.pink]],
      },
      {
        name: 'head',
        card: 'M-7 -112L-6 -120C-17 -126 -17 -146 -2 -150C12 -153 19 -145 18 -137L25 -130L18 -128Q19 -119 10 -119L8 -112z',
        holes: `${circle(12, -136, 2.2)}M9 -125Q14 -122 18 -125Q13 -118 8 -124zM-10 -138Q-4 -148 6 -147Q-3 -143 -7 -133z`,
        pin: [1, -116],
        loose: 0.14,
      },
      { name: 'bow', card: 'M-6 -149L-24 -160L-20 -142zM-6 -149L8 -164L12 -147zM-10 -153L-2 -153L-2 -145L-10 -145z', glass: [['M-12 -149.500L-21 -155L-18.500 -146zM-1 -151L6.500 -159L8 -149.500z', GLASS.pink]], pin: [-6, -149], to: 'head', loose: 0.2 },
      { name: 'arm', card: limb([[0, -106], [18, -92], [38, -104], [44, -102]], 9, 5), pin: [1, -105], loose: 0.4 },
    ],
    act: { arm: { turn: -1.3 }, 'front leg': { turn: -1.4 }, body: { up: 12 }, head: { turn: -0.2 } },
  },

  nutcracker: {
    rod: [0, -80],
    parts: [
      leg('back leg', -11, -66, 0.4, 16, 14),
      leg('front leg', 11, -66, -0.4, 16, 14),
      { name: 'coat tail', card: 'M-22 -84L-8 -84L-14 -40L-34 -44z', holes: diamond(-21, -58, 3, 6), pin: [-15, -80], loose: 0.6 },
      {
        name: 'body',
        card: 'M-22 -124L22 -124L26 -60L-24 -60z',
        holes: `${row(3, [-15, -113], [-12, -87], (x, y) => `M${x} ${y}l12 5l12 -5l0 4l-12 5l-12 -5z`)}`,
        glass: [['M-19 -75L21 -75L21.500 -68L-20 -68z', GLASS.yellow]],
        over: 'M-3 -77L6 -77L6 -66L-3 -66z',
      },
      { name: 'epaulette', card: 'M-30 -122Q-20 -132 -8 -124L-12 -119L-14 -113L-18 -119L-21 -112L-24 -118L-28 -111z' },
      { name: 'jaw', card: 'M-4 -136L25 -136L25 -122Q18 -114 5 -118z', holes: row(5, [3, -133], [21, -133], (x, y) => `M${x} ${y}l3 0l0 5l-3 0z`), pin: [-2, -132], to: 'head' },
      {
        name: 'head',
        card: 'M-18 -160L22 -160L22 -152L32 -145L23 -142L25 -136L-4 -136L-4 -122L-15 -122Q-22 -140 -18 -160z',
        holes: `${circle(12, -152, 3.2)}M-13 -153Q-6 -150 -8 -128Q-14 -134 -13 -153z`,
        over: 'M10 -143Q20 -148 34 -138Q22 -139 12 -139z',
        pin: [-4, -124],
        loose: 0.06,
      },
      {
        name: 'hat',
        card: 'M-20 -158L24 -158L27 -198Q2 -206 -23 -198zM18 -160L38 -156L36 -152L16 -154z',
        glass: [['M-15 -166L19 -166L21 -192Q2 -197 -17 -192z', GLASS.red]],
        over: `${star(2, -179, 12, 8, 0.5)}`,
        pin: [0, -158],
        to: 'head',
        loose: 0.04,
      },
      { name: 'plume', card: 'M-4 -200Q-14 -222 -30 -218Q-24 -214 -26 -208Q-18 -210 -18 -204Q-10 -206 2 -196z', pin: [0, -199], to: 'hat', loose: 0.7 },
      { name: 'arm', card: `${limb([[0, -116], [16, -92], [36, -92]], 13, 9)}${limb([[34, -92], [84, -124]], 5, 1.5)}${limb([[34, -104], [44, -84]], 4)}`, holes: row(2, [5, -109], [12, -98], (x, y) => circle(x, y, 1.8)), pin: [1, -115], loose: 0.2 },
    ],
    act: { jaw: { turn: 0.5, beats: 4 }, head: { turn: -0.12, beats: 4 }, arm: { turn: -0.7 } },
  },

  mouse: {
    rod: [0, -70],
    parts: [
      { name: 'tail', card: limb([[-18, -26], [-48, -12], [-70, -20]], 7, 4), pin: [-18, -26], loose: 0.4 },
      { name: 'tail end', card: limb([[-69, -20], [-90, -34], [-94, -56], [-84, -64]], 4, 1.5), pin: [-69, -20], to: 'tail', loose: 0.8 },
      leg('back leg', -9, -34, 0.5, 14, 17),
      leg('front leg', 10, -34, -0.5, 14, 17),
      { name: 'cape', card: 'M-4 -112L-20 -112C-34 -80 -40 -50 -50 -18L-38 -24L-30 -12L-20 -24L-8 -16z', glass: [['M-21 -98C-29 -76 -33 -54 -40 -34L-28 -34L-16 -90z', GLASS.red]], pin: [-10, -110], loose: 0.5 },
      {
        name: 'body',
        card: 'M-14 -114C-26 -84 -28 -52 -20 -28Q4 -18 24 -30C32 -56 22 -92 12 -114z',
        holes: `${row(4, [6, -96], [12, -48], (x, y) => star(x, y, 4, 4, 0.4))}${row(4, [-10, -92], [-12, -44], (x, y) => circle(x, y, 1.9))}`,
      },
      {
        name: 'head',
        card: `M-14 -112C-24 -128 -14 -146 4 -145Q14 -146 24 -134L50 -119Q53 -113 46 -112L26 -109Q8 -100 -14 -112z${circle(-12, -142, 14)}${limb([[42, -116], [62, -128]], 1.6)}${limb([[42, -114], [66, -117]], 1.6)}${limb([[42, -113], [62, -105]], 1.6)}`,
        holes: `${circle(-12, -142, 8)}M14 -132L25 -128L15 -125z M26 -112l5 5l3 -6z`,
        pin: [-3, -112],
        loose: 0.12,
      },
      { name: 'crown', card: 'M-4 -143L-10 -168L-1 -158L5 -174L11 -159L22 -168L18 -142Q7 -148 -4 -143z', glass: [[`M-1 -149L-3 -156L5 -163L14 -156L14.500 -148Q7 -152 -1 -149z`, GLASS.yellow]], pin: [7, -145], to: 'head', loose: 0.12 },
      { name: 'arm', card: `${limb([[-2, -102], [16, -82], [36, -88]], 12, 8)}M34 -96Q74 -92 86 -124Q82 -84 36 -82z${limb([[36, -100], [40, -76]], 4)}`, pin: [-1, -101], loose: 0.22 },
    ],
    act: { arm: { turn: -1.1, beats: 2 }, head: { turn: -0.25, beats: 2 }, crown: { up: 6, beats: 2 } },
  },

  slipper: {
    rod: [0, -10],
    parts: [
      { name: 'ribbon', card: 'M-18 -18Q-34 -30 -26 -44Q-38 -38 -42 -26Q-44 -14 -24 -12z', pin: [-20, -15], loose: 1 },
      { name: 'body', card: 'M-26 -20Q-30 0 -16 0L34 0Q42 -4 34 -11Q18 -14 8 -22Q0 -10 -12 -14Q-18 -16 -26 -20z', glass: [['M-20 -12Q-20 -4 -14 -4L30 -4Q34 -6 29 -8Q16 -10 8 -15Q-2 -6 -20 -12z', GLASS.pink]] },
    ],
    act: { body: { turn: 6.283, beats: 0, up: 20 } },
  },

  santa: {
    rod: [0, -60],
    parts: [
      {
        name: 'sack',
        card: 'M-22 -108C-46 -118 -72 -96 -74 -64C-76 -36 -52 -28 -30 -34C-14 -48 -12 -84 -22 -108z',
        glass: [['M-58 -92L-40 -96L-38 -78L-56 -74z', GLASS.green], ['M-64 -66L-46 -68L-46 -48L-62 -46z', GLASS.red], [circle(-32, -58, 8), GLASS.blue]],
        over: `${limb([[-49, -95], [-47, -75]], 2)}${limb([[-55, -68], [-54, -46]], 2)}${limb([[-40, -58], [-24, -58]], 1.6)}`,
        pin: [-20, -104],
        loose: 0.3,
      },
      leg('back leg', -10, -36, 0.45, 18, 17),
      leg('front leg', 14, -36, -0.45, 18, 17),
      {
        name: 'body',
        card: 'M-16 -112C-32 -88 -34 -52 -28 -28Q4 -18 36 -28C46 -60 34 -96 16 -112z',
        glass: [['M-18 -92C-25 -78 -26 -68 -26 -60L34 -60Q32 -78 26 -90Q18 -72 4 -72Q-12 -74 -18 -92z', GLASS.red], ['M-22 -40L-20 -32Q4 -24 31 -32L33 -40Q4 -34 -22 -40z', GLASS.red]],
        over: 'M4 -62L20 -62L20 -44L4 -44z',
        // Behind the beard, so that what is cut out of the beard shows.
        holes: 'M8 -56L16 -56L16 -48L8 -48zM-11 -108L17 -108Q18 -92 8 -80Q-6 -90 -11 -108z',
      },
      {
        name: 'head',
        card: 'M-14 -116C-20 -132 -12 -144 4 -144Q18 -144 19 -132L27 -126Q28 -120 19 -121C30 -106 24 -84 8 -74C-10 -84 -18 -100 -14 -116z',
        holes: `${circle(12, -132, 2.5)}M4 -112Q12 -106 9 -88Q2 -96 4 -112zM-7 -112Q0 -106 -1 -92Q-9 -100 -7 -112zM15 -110Q19 -102 14 -92Q11 -102 15 -110z`,
        over: 'M6 -120Q16 -126 30 -114Q18 -114 8 -115z',
        pin: [0, -112],
        loose: 0.12,
      },
      { name: 'hat', card: 'M-18 -136Q2 -146 22 -138L23 -146Q2 -155 -19 -144zM-16 -144C-14 -166 6 -172 14 -166L20 -146z', glass: [['M-9 -150C-6 -160 4 -166 11 -162L14 -152Q2 -156 -9 -150z', GLASS.red]], pin: [0, -142], to: 'head' },
      { name: 'hat end', card: `M2 -170L14 -164Q-14 -166 -28 -138L-34 -140Q-26 -168 2 -170z${circle(-32, -134, 8)}`, holes: star(-32, -134, 4.4, 6, 0.4), pin: [6, -166], to: 'hat', loose: 0.7 },
      { name: 'arm', card: `${limb([[2, -100], [22, -76], [44, -86]], 17, 12)}${circle(48, -88, 9)}`, holes: 'M33 -90L38 -77L41 -79L36 -92z', pin: [3, -98], loose: 0.25 },
    ],
    act: { body: { up: 7, beats: 3 }, head: { turn: -0.16, beats: 3 }, arm: { turn: -0.8 } },
  },

  reindeer: {
    rod: [0, -80],
    parts: [
      ...([['far back', -40, 0.6], ['far front', 34, -0.6]] as const).map(([name, x, stride]): Part => ({ name, card: `M${x - 7} -78L${x + 7} -78L${x + 1} -40L${x + 7} -6L${x + 11} 0L${x - 1} 0L${x - 6} -40z`, pin: [x, -74], stride, loose: 0.3 })),
      { name: 'tail', card: 'M-50 -98Q-66 -104 -66 -88Q-58 -90 -50 -86z', pin: [-50, -94], loose: 0.5 },
      {
        name: 'body',
        card: 'M-52 -94C-54 -106 -40 -110 -20 -106L18 -106Q34 -110 44 -102C50 -88 42 -72 30 -68Q-4 -60 -38 -68Q-52 -76 -52 -94z',
        holes: `${row(5, [-30, -92], [20, -92], (x, y) => star(x, y, 4.500, 4, 0.35))}`,
        glass: [['M20 -104L28 -106L30 -70L22 -68z', GLASS.red]],
      },
      {
        name: 'head',
        card: 'M26 -92C32 -114 36 -128 46 -140L38 -148L50 -148Q58 -152 66 -146L88 -132Q92 -122 82 -120L64 -122C58 -110 54 -96 46 -84z',
        glass: [[circle(85, -127, 5.500), GLASS.red]],
        over: '',
        holes: `${circle(63, -138, 2.800)}${row(4, [38, -100], [54, -108], (x, y) => circle(x, y, 2.200))}`,
        pin: [36, -92],
        loose: 0.12,
      },
      { name: 'antlers', card: limb([[52, -146], [44, -166], [50, -190], [44, -202]], 5, 2) + limb([[46, -168], [30, -180], [28, -194]], 4, 1.5) + limb([[49, -184], [60, -200]], 3.5, 1.5) + limb([[56, -146], [64, -168], [78, -178], [80, -196]], 4.5, 2) + limb([[65, -168], [62, -186]], 3.5, 1.5), pin: [54, -146], to: 'head' },
      ...([['near back', -30, -0.6], ['near front', 26, 0.6]] as const).map(([name, x, stride]): Part => ({ name, card: `M${x - 9} -80L${x + 8} -80L${x + 1} -40L${x + 7} -6L${x + 11} 0L${x - 1} 0L${x - 6} -40z`, pin: [x, -74], stride, loose: 0.3 })),
    ],
    act: { head: { turn: -0.4, beats: 2 }, 'near front': { turn: -0.9 }, 'far front': { turn: -0.6 } },
  },

  cat: {
    rod: [0, -30],
    parts: [
      { name: 'tail', card: limb([[-34, -40], [-52, -48], [-58, -68]], 9, 7), pin: [-34, -40], loose: 0.4 },
      { name: 'tail end', card: limb([[-58, -66], [-56, -86], [-44, -94]], 7, 4), pin: [-58, -67], to: 'tail', loose: 0.7 },
      leg('far back', -22, -30, 0.6, 9, 7),
      leg('far front', 26, -30, -0.6, 9, 7),
      { name: 'body', card: 'M-38 -42C-36 -58 -16 -54 0 -50Q18 -50 32 -56C42 -44 36 -26 26 -22Q-4 -14 -30 -20Q-40 -28 -38 -42z', holes: row(5, [-24, -44], [12, -42], (x, y) => `M${x} ${y}l3 1l1 12l-3 1z`) },
      leg('near back', -30, -30, -0.6, 10, 7),
      leg('near front', 18, -30, 0.6, 10, 7),
      {
        name: 'head',
        card: `M18 -58C16 -72 22 -78 24 -80L22 -94L34 -84L44 -84L54 -93L55 -78Q62 -66 54 -56Q38 -46 24 -52z${limb([[50, -62], [70, -66]], 1.4)}${limb([[50, -60], [70, -58]], 1.4)}`,
        glass: [['M31 -71Q36 -77 41 -71Q36 -65 31 -71zM47 -71Q51 -77 56 -71Q51 -65 47 -71z', GLASS.green]],
        over: `${oval(37, -71, 1.300, 3.600)}${oval(52, -71, 1.300, 3.600)}`,
        pin: [30, -54],
        loose: 0.12,
      },
    ],
    act: { head: { turn: -0.35 }, tail: { turn: 0.8, beats: 2 }, 'near front': { turn: -1.1, beats: 2 } },
  },

  goose: {
    rod: [0, -40],
    parts: [
      { name: 'back leg', card: 'M-8 -30L-1 -30L-3 -7L12 -2L10 0L-9 0z', pin: [-4, -27], stride: 0.7 },
      { name: 'front leg', card: 'M6 -30L13 -30L11 -7L26 -2L24 0L5 0z', pin: [9, -27], stride: -0.7 },
      {
        name: 'body',
        card: 'M-64 -66L-50 -62L-56 -52L-42 -54C-26 -66 2 -72 26 -62C42 -54 42 -34 24 -26C-2 -16 -34 -22 -50 -42z',
        holes: row(3, [-44, -48], [-30, -36], (x, y) => `M${x} ${y}q8 -4 16 0q-8 5 -16 0z`),
      },
      { name: 'beak', card: 'M42 -114L64 -110Q58 -105 42 -107z', pin: [43, -111], to: 'neck' },
      {
        name: 'neck',
        card: 'M8 -58C22 -66 18 -84 18 -100C16 -120 26 -130 38 -128C46 -127 49 -121 48 -117L68 -112L46 -109C42 -106 36 -106 34 -102C32 -84 44 -66 32 -48z',
        glass: [['M20 -88L33.500 -88L34.500 -80L19.500 -80z', GLASS.red]],
        holes: 'M34 -121L45 -117L36 -115z',
        pin: [22, -54],
        loose: 0.16,
      },
      {
        name: 'wing',
        card: 'M14 -56C-2 -70 -34 -64 -54 -72Q-50 -60 -40 -56L-52 -54Q-42 -46 -32 -46L-40 -42Q-14 -28 8 -40Q18 -46 14 -56z',
        holes: 'M2 -54Q-12 -60 -28 -59Q-12 -55 2 -50zM-2 -47Q-14 -50 -24 -49Q-12 -45 -2 -43z',
        pin: [8, -50],
        loose: 0.3,
      },
    ],
    act: { neck: { turn: 0.35, beats: 2 }, beak: { turn: 0.5, beats: 4 }, wing: { turn: 1.3, beats: 4 } },
  },
};
