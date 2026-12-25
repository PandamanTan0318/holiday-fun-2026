import { standIn, type Card, type Suit, type Thing } from './pack';

const RED = '#c5303a';
const DARK = '#27324f';
const GOLD = '#eab02e';
const CREAM = '#fffaec';
const line = (wide: number): string => `stroke="${DARK}" stroke-width="${wide}" stroke-linejoin="round" stroke-linecap="round"`;
const LINE = line(2);
const PIPS: Readonly<Record<Suit, string>> = {
  hearts: 'M0 9C-13-1-9-10-4.5-10-2-10 0-8 0-5.5 0-8 2-10 4.5-10 9-10 13-1 0 9z',
  diamonds: 'M0-11 8 0 0 11-8 0z',
  spades: 'M0-11C2-6 10-2 9 3 8 8 2 7 1 4q0 4 3 6h-8q3-2 3-6C-2 7-8 8-9 3-10-2-2-6 0-11z',
  clubs: 'M0-10.500a4.8 4.8 0 0 1 3.9 7.600A4.8 4.8 0 1 1 1 3.500Q1 8 4 10h-8q3-2 3-6.500a4.8 4.8 0 1 1-4.9-6.400A4.8 4.8 0 0 1 0-10.500z',
};
const colourOf = (suit: Suit): string => (suit === 'hearts' || suit === 'diamonds' ? RED : DARK);
const pip = (suit: Suit, x: number, y: number, size: number, turned = false): string => `<path d="${PIPS[suit]}" fill="${colourOf(suit)}" transform="translate(${x} ${y}) scale(${turned ? -size : size})"/>`;
const LETTERS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const [L, M, R] = [36, 50, 64];
/** Where the pips go on everything up to a ten. */
const SPOTS: readonly (readonly (readonly [x: number, y: number])[])[] = [
  [], [[M, 30], [M, 110]], [[M, 28], [M, 70], [M, 112]], [[L, 30], [R, 30], [L, 110], [R, 110]], [[L, 30], [R, 30], [M, 70], [L, 110], [R, 110]],
  [[L, 30], [R, 30], [L, 70], [R, 70], [L, 110], [R, 110]], [[L, 28], [R, 28], [M, 49], [L, 70], [R, 70], [L, 112], [R, 112]],
  [[L, 28], [R, 28], [M, 49], [L, 70], [R, 70], [M, 91], [L, 112], [R, 112]], [[L, 26], [R, 26], [L, 55], [R, 55], [M, 70], [L, 85], [R, 85], [L, 114], [R, 114]],
  [[L, 26], [R, 26], [M, 40], [L, 55], [R, 55], [L, 85], [R, 85], [M, 100], [L, 114], [R, 114]],
];

interface Look {
  readonly skin: string;
  readonly hair: string;
  readonly robe: string;
  readonly trim: string;
}
const LOOKS: Readonly<Record<Suit, Look>> = {
  spades: { skin: '#8a5638', hair: '#2b2420', robe: '#2f6f73', trim: GOLD },
  hearts: { skin: '#f3c9a5', hair: '#b9b2a6', robe: '#c5303a', trim: '#f4d9a0' },
  diamonds: { skin: '#d79a6a', hair: '#7a4a2a', robe: '#d9702b', trim: '#fff1c9' },
  clubs: { skin: '#f0c6a8', hair: '#efe8da', robe: '#4d7a45', trim: '#f6d27a' },
};
/** What each of the three kings is carrying. The fourth never brought anything. */
const GIFTS: Readonly<Record<Suit, string>> = {
  spades: `<path d="M74 56h20v14H74z" fill="${GOLD}" ${LINE}/><path d="M73 56q11-11 22 0z" fill="#ffd566" ${LINE}/><circle cx="84" cy="59" r="2.5" fill="${DARK}"/>`,
  diamonds: `<path d="M77 58h16l-3 12H80z" fill="#a8623f" ${LINE}/><path d="M81 53q-5-6 1-10t0-9M89 53q5-6-1-10t1-9" fill="none" stroke="#9aa3b5" stroke-width="2.5" stroke-linecap="round"/>`,
  clubs: `<path d="M80 48h9v7q8 4 6 15H74q-2-11 6-15z" fill="#4f9aa0" ${LINE}/><path d="M81 41h7v7h-7z" fill="#a8623f" ${LINE}/>`,
  hearts: '',
};
function half(rank: number, suit: Suit): string {
  const { skin, hair, robe, trim } = LOOKS[suit];
  const eyes = `<path d="M47 41v2M61 41v2" ${line(3)}/><path d="M54 43q3 4-1 5" fill="none" ${line(1.6)}/>`;
  const body = `<path d="M22 72q0-16 22-17h20q22 1 22 17z" fill="${robe}" ${LINE}/>`;
  const head = `<path d="M40 34h28v12q0 13-14 13T40 46z" fill="${skin}" ${LINE}/>`;
  if (rank === 12) {
    if (suit === 'hearts') {
      // Not one of the three. He’s got a cap on.
      return `${body}<path d="M46 56l8 14 8-14" fill="${CREAM}" ${LINE}/><path d="M54 60l-3 4 3 8 3-8z" fill="${DARK}"/>${head}<path d="M37 35q0-15 19-14 17 1 16 12l-35 2z" fill="#7c6a55" ${LINE}/><path d="M34 36q12-7 26-3" fill="none" ${line(4)}/>${eyes}<path d="M44 51q5-5 10-1 5-4 10 1-5 4-10 1-5 3-10-1z" fill="${hair}" ${line(1.4)}/>`;
    }
    const crown = suit === 'spades' ? `<path d="M38 33V15l8 8 8-12 8 12 8-8v18z" fill="${GOLD}" ${LINE}/><circle cx="54" cy="26" r="3" fill="${RED}"/>` : suit === 'diamonds' ? `<path d="M37 34q-4-19 17-20 21 1 17 20z" fill="${CREAM}" ${LINE}/><path d="M38 27q16-8 32 0" fill="none" ${LINE}/><path d="M54 24l5-8-5-8-5 8z" fill="${RED}" ${LINE}/>` : `<path d="M39 33V20h30v13z" fill="${GOLD}" ${LINE}/><path d="M39 20q3-9 15-9t15 9" fill="#4d7a45" ${LINE}/><path d="M54 11V4M51 7h6" ${LINE}/>`;
    return `${body}<path d="M36 57h36l-6 8H42z" fill="${trim}" ${LINE}/>${head}<path d="M40 43q3 6 8 6h12q5 0 8-6v9q-2 15-14 ${suit === 'clubs' ? 20 : 14}Q42 67 40 52z" fill="${hair}" ${LINE}/><path d="M50 53h8" stroke="${suit === 'clubs' ? DARK : CREAM}" stroke-width="2" stroke-linecap="round"/>${eyes}${crown}${GIFTS[suit]}`;
  }
  if (rank === 11) {
    const hats: Readonly<Record<Suit, string>> = {
      spades: '',
      hearts: `<path d="M34 28q20-9 40 0" fill="none" stroke="${GOLD}" stroke-width="5"/><circle cx="54" cy="21" r="6" fill="${RED}" ${LINE}/>`,
      diamonds: `<path d="M34 29q20-7 40 0l-5-13q-15-6-30 0z" fill="#e58aa0" ${LINE}/><path d="M66 18q12-12 13 1" fill="none" ${LINE}/>`,
      clubs: `<path d="M36 28q18-22 36 0" fill="#4d7a45" ${LINE}/><circle cx="54" cy="15" r="5" fill="${CREAM}" ${LINE}/>`,
    };
    return `<path d="M33 50q-7-32 21-33 28 1 21 33-3 9-21 9t-21-9z" fill="${hair === '#b9b2a6' ? '#a4502e' : hair}" ${LINE}/>${body}<path d="M44 56q10 9 20 0" fill="none" stroke="${CREAM}" stroke-width="4" stroke-dasharray="0.1 5" stroke-linecap="round"/>${head}<path d="M40 38q3-9 14-9t14 9l-1-6q-13-7-26 0z" fill="${hair === '#b9b2a6' ? '#a4502e' : hair}"/>${eyes}<path d="M50 53q4 3 8 0" fill="none" stroke="${RED}" stroke-width="3" stroke-linecap="round"/>${hats[suit]}`;
  }
  return `${body}<path d="M42 56l12 9 12-9 2 7-14 8-14-8z" fill="${trim}" ${LINE}/>${head}<path d="M39 40q-1-16 15-16t15 16q-4-7-10-7-10 3-20 7z" fill="${hair === '#b9b2a6' ? '#d99a3a' : hair}" ${LINE}/><path d="M37 30q-1-15 17-15t17 13z" fill="${robe}" ${LINE}/><path d="M69 22q10-4 8-13-9 1-11 9z" fill="${trim}" ${LINE}/>${eyes}<path d="M50 53h7" ${LINE}/>`;
}

const corner = (rank: number, suit: Suit): string => `<text x="${rank === 9 ? 15 : 14}" y="27" text-anchor="middle" font-size="${rank === 9 ? 25 : 29}" ${rank === 9 ? 'letter-spacing="-3"' : ''} fill="${colourOf(suit)}">${LETTERS[rank]!}</text>${pip(suit, 14, 40, 0.78)}`;
const sheet = (inside: string, fill = CREAM): string => `<rect x="1.5" y="1.5" width="97" height="137" rx="9" fill="${fill}" stroke="#c9b896" stroke-width="2"/>${inside}`;
function plain({ rank, suit }: Card): string {
  const corners = `${corner(rank, suit)}<g transform="rotate(180 50 70)">${corner(rank, suit)}</g>`;
  if (rank === 0) return sheet(corners + pip(suit, 50, 70, 2.9));
  if (rank < 10) return sheet(corners + SPOTS[rank]!.map(([x, y]) => pip(suit, x, y, rank > 6 ? 0.72 : 0.95, y > 71)).join(''));
  // A nested svg cuts each half off at the middle.
  const top = `<svg width="100" height="70" viewBox="0 0 100 70">${half(rank, suit)}</svg>`;
  return sheet(`${top}<g transform="rotate(180 50 70)">${top}</g><path d="M22 70h56" ${LINE}/>${corners}`);
}

const THINGS: Readonly<Record<Thing, string>> = {
  beermat: `<g transform="rotate(-5 50 70)"><rect x="4" y="24" width="92" height="92" rx="16" fill="#f2e3bd" stroke="#b69a67" stroke-width="3"/><circle cx="50" cy="70" r="37" fill="#1f5a4c"/><circle cx="50" cy="70" r="32" fill="none" stroke="${GOLD}" stroke-width="2"/><path d="M50 40l4 12 13 0-10 8 4 12-11-7-11 7 4-12-10-8h13z" fill="${GOLD}"/><text x="50" y="85" text-anchor="middle" font-size="13" fill="${CREAM}">THE STAR</text><text x="50" y="96" text-anchor="middle" font-size="8.5" fill="${GOLD}">BEST BITTER</text><circle cx="66" cy="84" r="27" fill="none" stroke="#7a4a1e" stroke-opacity="0.3" stroke-width="4"/></g>`,
  ticket: `<g transform="rotate(4 50 70)"><path d="M8 26h84v36a8 8 0 0 0 0 16v36H8V78a8 8 0 0 0 0-16z" fill="#ef9fb1" stroke="#b85f77" stroke-width="2.5"/><path d="M16 34h68v72H16z" fill="none" stroke="#b85f77" stroke-dasharray="4 4" stroke-width="1.5"/><text x="50" y="54" text-anchor="middle" font-size="13" fill="#7a2440">RAFFLE</text><text x="50" y="86" text-anchor="middle" font-size="33" fill="#7a2440">404</text><text x="50" y="101" text-anchor="middle" font-size="8.5" fill="#7a2440">KEEP THIS PART</text></g>`,
  jean: `<g transform="rotate(-3 50 70)"><rect x="5" y="8" width="90" height="124" fill="#fffdf6" stroke="#bfb49c" stroke-width="2"/><rect x="12" y="15" width="76" height="94" fill="#8fb3bd"/><path d="M14 109q2-26 24-29h24q22 3 24 29z" fill="#8b4a78"/><path d="M42 74h16v12q-8 7-16 0z" fill="#e8b795"/><path d="M26 62q-6-38 24-39 30 1 24 39-4 10-24 10T26 62z" fill="#6b4632"/><path d="M34 45q0-9 16-9t16 9v13q0 17-16 17T34 58z" fill="#f1c6a5"/><path d="M34 45q4-12 16-12t16 12q-8-6-16-6t-16 6z" fill="#6b4632"/><path d="M36 51l10 3M64 51l-10 3" stroke="#3d2a20" stroke-width="2.6" stroke-linecap="round"/><path d="M41 57v2M59 57v2" stroke="#3d2a20" stroke-width="3.5" stroke-linecap="round"/><path d="M44 69q6-4 12 0" fill="none" stroke="#b0343f" stroke-width="2.8" stroke-linecap="round"/><path d="M36 86q14 12 28 0" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="0.1 5" stroke-linecap="round"/><text x="50" y="125" text-anchor="middle" font-size="12" font-family="Lid" fill="#3b4a78">Jean, 1974</text></g>`,
  voucher: `<rect x="3" y="14" width="94" height="112" fill="#ffe45c" stroke="${DARK}" stroke-width="3" stroke-dasharray="7 5"/><path d="M3 14h94v24H3z" fill="${RED}"/><text x="50" y="31" text-anchor="middle" font-size="12.5" fill="#fff">CARPET BARN</text><text x="50" y="78" text-anchor="middle" font-size="37" fill="${RED}">10%</text><text x="50" y="97" text-anchor="middle" font-size="15" fill="${DARK}">OFF CARPETS</text><text x="50" y="114" text-anchor="middle" font-size="7.5" fill="${DARK}">Ends Boxing Day 1998</text>`,
  halves: `<g transform="translate(-3 -4) rotate(-5 50 40)"><path d="M10 2h81q8 0 8 8v50l-14 5-11-7-13 9-12-8-14 9-12-8-14 8-17-6V10q0-8 8-8z" fill="${CREAM}" stroke="#c9b896" stroke-width="2"/>${corner(1, 'hearts')}${pip('hearts', 54, 32, 1.3)}</g><g transform="translate(3 5) rotate(4 50 100)"><path d="M91 138H10q-8 0-8-8V76l15 6 13-8 14 8 13-9 12 8 14-9 11 6 14-5v57q0 8-8 8z" fill="${CREAM}" stroke="#c9b896" stroke-width="2"/><g transform="rotate(180 50 70)">${corner(1, 'hearts')}${pip('hearts', 54, 32, 1.3)}</g></g>`,
  domino: `<g><rect x="16" y="3" width="68" height="134" rx="12" fill="#2a2a30" stroke="#0f0f13" stroke-width="2"/><path d="M24 70h52" stroke="#8d8a80" stroke-width="3"/><circle cx="50" cy="70" r="4" fill="${GOLD}"/>${[[33, 20], [50, 36], [67, 52], [33, 88], [67, 88], [33, 121], [67, 121]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#f6f1e2"/>`).join('')}</g>`,
  biscuit: `<path d="M50 24a46 46 0 1 0 45 54q-9 1-11-7-9 0-9-9-10-1-9-11-9-4-5-13-9-5-11-14z" fill="#d79c4f" stroke="#9c6426" stroke-width="3"/><circle cx="47" cy="72" r="32" fill="none" stroke="#9c6426" stroke-width="2" stroke-dasharray="3 6" stroke-opacity="0.7"/>${[[34, 56], [30, 78], [48, 70], [46, 92], [64, 84]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#9c6426"/>`).join('')}<g fill="#d79c4f"><circle cx="84" cy="44" r="3"/><circle cx="92" cy="56" r="2"/><circle cx="76" cy="32" r="2"/></g>`,
  button: `<circle cx="50" cy="70" r="44" fill="#7a4fa0" stroke="#4d2d6d" stroke-width="3"/><circle cx="50" cy="70" r="33" fill="#8f64b5" stroke="#4d2d6d" stroke-width="2"/>${[[50, 54], [65, 65], [59, 83], [41, 83], [35, 65]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#3b2055"/>`).join('')}<path d="M22 52q8-16 22-19" fill="none" stroke="#fff" stroke-opacity="0.5" stroke-width="4" stroke-linecap="round"/>`,
};
const DOG = `<ellipse cx="50" cy="82" rx="46" ry="37" fill="#c98f52" ${LINE}/><path d="M12 66q14-22 40-20 34 2 42 30" fill="none" stroke="#a87038" stroke-width="3" stroke-linecap="round"/><path d="M92 92q-6 20-30 17-12-2-10-9 14 5 24-6z" fill="#e2b27c" ${LINE}/><path d="M16 84q0-20 20-20t22 18q0 20-20 21-22-1-22-19z" fill="#dba468" ${LINE}/><path d="M20 68q-14 2-13 22 9 5 14-5zM52 66q12 0 13 18-7 6-14-3z" fill="#8a5427" ${LINE}/><path d="M27 82q3 3 6 0M41 82q3 3 6 0" fill="none" ${LINE}/><ellipse cx="37" cy="91" rx="5" ry="3.5" fill="${DARK}"/><path d="M37 94v4" ${LINE}/><g class="zed" fill="${DARK}" font-size="17"><text x="62" y="42">z</text><text x="73" y="30" font-size="21">z</text><text x="85" y="16" font-size="25">z</text></g>`;
const CRACKER = `<g transform="rotate(-62 50 70)"><path d="M-16 50q8 6 0 13 8 7 0 14 8 6 0 13l28-8V58zM116 50q-8 6 0 13-8 7 0 14-8 6 0 13L88 82V58z" fill="${GOLD}" ${LINE}/><rect x="14" y="50" width="72" height="40" rx="5" fill="#2f7f79" ${LINE}/><path d="M30 50v40M70 50v40" stroke="${CREAM}" stroke-width="6"/><path d="M50 57l4 9 10 1-8 6 3 10-9-6-9 6 3-10-8-6 10-1z" fill="${GOLD}"/></g>`;
const JAM = `<g class="jam"><path d="M18 78q-4-18 14-20 4-15 20-9 16-9 23 7 16 4 9 20 5 17-13 18-4 6-6 13-5 4-7-3-1-9-9-8-6 4-8-4-20 4-23-14z" fill="#a3123f" fill-opacity="0.88" stroke="#6d0a2a" stroke-width="2"/><path d="M30 68q5-9 14-6" fill="none" stroke="#ffb3c7" stroke-width="4" stroke-linecap="round"/><g fill="#f4c96b">${[[42, 74], [58, 66], [66, 80], [50, 86], [34, 82]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.5" ry="2.5"/>`).join('')}</g></g>`;
const WORN = `<path d="M2 48q30 5 96 1M61 2q-3 60 1 136" fill="none" stroke="#a58c62" stroke-opacity="0.55" stroke-width="2"/><path d="M84 1h6q9 0 9 9v7z" fill="#d9c391"/>`;

const svg = (inside: string): string => `<svg viewBox="0 0 100 140" aria-hidden="true" focusable="false">${inside}</svg>`;
export function face(card: Card, things: readonly Thing[], jam = false): string {
  const thing = standIn(card, things);
  const king = card.rank === 12 && card.suit === 'hearts';
  return svg((card.kind === 'dog' ? DOG : card.kind === 'cracker' ? CRACKER : thing ? THINGS[thing] : plain(card) + (king ? WORN : '')) + (jam ? JAM : ''));
}
export const thingArt = (thing: Thing): string => svg(THINGS[thing]);
/** A robin, over and over. */
const ROBIN = '<path d="M-7 0q0-7 7-7 6 0 7 6l5 4-6 1q-2 4-6 4-7 0-7-8z" fill="#8a6a4a"/><circle cx="-1" cy="2" r="4.5" fill="#e2552d"/><circle cx="-2" cy="-3" r="1.1" fill="#fff"/><path d="M-7-3l-4 1 4 2z" fill="#eab02e"/>';
export const BACK = svg(`${sheet('')}<rect x="7" y="7" width="86" height="126" rx="5" fill="#24605f"/><path d="M7 70 50 7l43 63-43 63z" fill="none" stroke="#7fb8a9" stroke-width="2"/><path d="M7 7l86 126M93 7 7 133" stroke="#7fb8a9" stroke-opacity="0.35" stroke-width="1.5"/>${[[50, 38], [50, 102], [24, 24], [76, 24], [24, 116], [76, 116]].map(([x, y], i) => `<g transform="translate(${x} ${y}) scale(${i < 2 ? 1.3 : 0.9})">${ROBIN}</g>`).join('')}<circle cx="50" cy="70" r="12" fill="${CREAM}"/>${pip('hearts', 50, 70, 0.8)}`);

/** Gran, in whatever hat she got. */
export const GRAN = `<svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
<path d="M6 122q2-34 36-38h36q34 4 36 38z" fill="#7d5aa0"/><path d="M44 84l16 24 16-24z" fill="#f6e4c4"/><path d="M60 108v14" stroke="#5b3f7a" stroke-width="3"/><circle cx="66" cy="115" r="2.5" fill="#f4d06a"/>
<path d="M42 90q18 14 36 0" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="0.1 6.5" stroke-linecap="round"/>
<g fill="#efeae2" stroke="#cfc6ba" stroke-width="1.5"><circle cx="30" cy="54" r="13"/><circle cx="90" cy="54" r="13"/><circle cx="33" cy="37" r="13"/><circle cx="87" cy="37" r="13"/><circle cx="47" cy="26" r="14"/><circle cx="73" cy="26" r="14"/><circle cx="31" cy="68" r="9"/><circle cx="89" cy="68" r="9"/></g>
<path d="M33 48q0-18 27-18t27 18v16q0 26-27 26T33 64z" fill="#f3cbb0"/><path d="M36 42q8-14 24-14t24 14q-10-6-24-6t-24 6z" fill="#efeae2"/>
<circle cx="43" cy="70" r="6" fill="#ec9c8c" fill-opacity="0.6"/><circle cx="77" cy="70" r="6" fill="#ec9c8c" fill-opacity="0.6"/>
<g class="eyes"><circle cx="48" cy="57" r="3.2" fill="#27324f"/><circle cx="72" cy="57" r="3.2" fill="#27324f"/></g>
<g fill="none" stroke="#a4502e" stroke-width="2.6"><circle cx="48" cy="57" r="10.5"/><circle cx="72" cy="57" r="10.5"/><path d="M58.5 56h3M37.5 55l-6-2M82.5 55l6-2"/></g>
<path d="M58 65q3 4 6 0" fill="none" stroke="#c78768" stroke-width="2.2" stroke-linecap="round"/>
<path class="mouth plain" d="M50 77q10 5 20 0"/><path class="mouth glad" d="M47 74q13 16 26 0z"/><path class="mouth cross" d="M51 79q9-5 18 0"/>
<path class="hat" d="M31 31l3-22 12 11L60 4l14 16L86 9l3 22q-29-11-58 0z"/>
</svg>`;
