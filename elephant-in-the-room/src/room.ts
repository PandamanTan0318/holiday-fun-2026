/** Wallpaper, wall, carpet: two colours for the print and two for the shag. */
interface Paper {
  readonly wall: string;
  readonly print: readonly [string, string, string];
  readonly rug: string;
  readonly pile: string;
}

const PAPERS: readonly Paper[] = [
  { wall: '#e39a35', print: ['#c9702a', '#f3d9a0', '#d98327'], rug: '#7d8a35', pile: '#6c782a' },
  { wall: '#9fb8a4', print: ['#6f9282', '#e6dcb8', '#86a592'], rug: '#b5652f', pile: '#a05526' },
  { wall: '#a9a542', print: ['#7f7f2c', '#efe0a0', '#94913a'], rug: '#a8432a', pile: '#933720' },
  { wall: '#e79a92', print: ['#cc6d72', '#fbe2cd', '#da8582'], rug: '#6b8f7b', pile: '#5b7e6b' },
  { wall: '#2f6f7c', print: ['#1f5560', '#e5a544', '#28626e'], rug: '#c46a2a', pile: '#ad5a20' },
  { wall: '#8a4a6e', print: ['#6d3556', '#f0a85a', '#7c4062'], rug: '#c99433', pile: '#b38128' },
];

const WINDOW = `<svg id="window" viewBox="0 0 220 200"><path fill="#fff3da" d="M20 14h180v164H20z"/><path fill="#22365e" d="M32 26h72v66H32zM116 26h72v66h-72zM32 104h72v62H32zM116 104h72v62h-72z"/><circle cx="160" cy="56" r="17" fill="#fdf0c4"/>
<g class="flakes" fill="#fff">${Array.from({ length: 26 }, (_, i) => `<circle cx="${36 + ((i * 47) % 148)}" cy="${28 + ((i * 31) % 134)}" r="${1.4 + (i % 3) * 0.6}"/>`).join('')}</g>
<path fill="#fff" d="M32 92q16-14 34-6t38 2v4zM116 92q20-12 36-4t36-2v6zM32 166q18-16 40-8t32 0v8zM116 166q12-14 34-8t38-4v12z"/>
<path fill="#d9583a" d="M4 4h52q4 90-24 178H0zM216 4h-52q-4 90 24 178h32z"/><path fill="#b5402a" d="M18 4h9q3 90-18 178H4zM40 4h7q3 80-18 178h-6zM202 4h-9q-3 90 18 178h5zM180 4h-7q-3 80 18 178h6z"/><path fill="#7a4424" d="M0 0h220v9H0z"/><path fill="#fff3da" d="M12 176h196v10H12z"/></svg>`;

const STARBURST = `<svg id="starburst" viewBox="0 0 120 120"><g stroke-linecap="round">${Array.from({ length: 12 }, (_, i) => `<path stroke="${i % 2 ? '#7a4424' : '#f7d27a'}" stroke-width="${i % 2 ? 3 : 5}" d="M60 38V${i % 2 ? 14 : 5}" transform="rotate(${i * 30} 60 60)"/>`).join('')}</g><circle cx="60" cy="60" r="25" fill="#7a4424"/><circle cx="60" cy="60" r="20" fill="#fff3da"/><path fill="none" stroke="#3b1d14" stroke-width="3.500" stroke-linecap="round" d="M60 60V46M60 60l9 6"/></svg>`;

const LAMP = `<svg id="lamp" viewBox="0 0 120 420"><path fill="none" stroke="#f0b93a" stroke-width="6" d="M22 410V90Q22 24 78 34"/><path fill="#fff3da" d="M78 30q34 4 34 46H44q0-42 34-46z"/><path fill="#f0b93a" d="M42 74h72v8H42z"/><circle cx="78" cy="84" r="9" fill="#fffbe0"/><ellipse cx="22" cy="412" rx="22" ry="6" fill="#d9952a"/></svg>`;

const TREE = `<svg id="tinsel" viewBox="0 0 160 300"><path fill="#7a4424" d="M72 250h16v36H72z"/><path fill="#cfd9de" d="M80 24 44 84h14L28 146h18L12 212h20L4 262h152l-28-50h20l-34-66h18L102 84h14z"/><path fill="#fff" opacity=".6" d="M80 24 44 84h14L28 146h18L12 212h20L4 262h40L70 90z"/>${[[62, 92], [96, 110], [52, 150], [88, 164], [118, 190], [40, 212], [76, 226], [112, 246], [28, 250]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="8" fill="${['#d9452e', '#f0b93a', '#2f9c95', '#e2468a'][i % 4]}"/><circle cx="${x! - 2.5}" cy="${y! - 2.5}" r="2" fill="#fff"/>`).join('')}<path fill="#f0b93a" d="m80 4 6 13 14 1-11 9 4 14-13-8-13 8 4-14-11-9 14-1z"/><path fill="#d9452e" d="M50 282h60l-6 16H56z"/></svg>`;

export function decorate(wall: HTMLElement, number: number): void {
  const { wall: base, print: [dark, light, mid], rug, pile } = PAPERS[number % PAPERS.length]!;
  // Rows of rainbows, each row standing in front of the one above.
  const ring = (x: number, y: number, r: number, fill: string): string => `<path fill="${fill}" d="M${x - r} ${y + 60}V${y}a${r} ${r} 0 0 1 ${r * 2} 0v60z"/>`;
  const arch = (x: number, y: number): string => ring(x, y, 40, base) + ring(x, y, 35, dark) + ring(x, y, 27, light) + ring(x, y, 19, mid) + ring(x, y, 11, dark);
  const rows = [0, 1, 2, 3].map((row) => (row % 2 ? [40] : [0, 80]).map((x) => arch(x, row * 48 - 8)).join('')).join('');
  wall.style.setProperty('--rug', rug);
  wall.innerHTML = `<svg class="cover"><defs><pattern id="arches" width="80" height="96" patternUnits="userSpaceOnUse"><rect width="80" height="96" fill="${base}"/><g opacity=".6">${rows}</g></pattern>
<pattern id="shag" width="46" height="30" patternUnits="userSpaceOnUse"><rect width="46" height="30" fill="${rug}"/><g fill="none" stroke="${pile}" stroke-width="3" stroke-linecap="round"><path d="M6 10q3-7 7-3M28 7q-4-6-8 0M40 14q3-7 6-4M12 24q4-7 8-2M32 26q-3-8-8-4M2 24q2-4 4-4"/></g></pattern></defs>
<rect width="100%" height="100%" fill="url(#arches)"/></svg>${WINDOW}${STARBURST}<div class="floor"><svg class="cover"><rect width="100%" height="100%" fill="url(#shag)"/></svg></div>${LAMP}${TREE}`;
}
