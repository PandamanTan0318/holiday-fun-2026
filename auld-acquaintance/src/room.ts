import { bust, picture } from './face';
import { type Guest, lookAt } from './guests';

/** The front room at number 9, 1600 by 900. Everything that matters is above the middle, and phones see the middle. */
export function room(): string {
  const bulbs = Array.from({ length: 23 }, (_, i) => {
    const x = 20 + i * 71;
    const y = 40 + Math.sin(((x % 400) / 400) * Math.PI) * 46;
    return `<circle class="bulb b${i % 4}" cx="${x}" cy="${Math.round(y) + 9}" r="9" fill="${['#ffd34d', '#ff6b6b', '#5fd0c5', '#ff9f43'][i % 4]}"/>`;
  }).join('');
  const frames = [[330, 170, 120, 150], [478, 210, 90, 90], [1180, 150, 110, 140], [1318, 200, 130, 100]]
    .map(([x, y, w, h], i) => `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#e2b35a"/><rect x="${x! + 9}" y="${y! + 9}" width="${w! - 18}" height="${h! - 18}" fill="${['#2f6f73', '#c65b4e', '#40518c', '#d9a441'][i]}"/><path d="${i % 2 ? `M${x! + 9} ${y! + h! - 9}l${w! * 0.3} -${h! * 0.4} ${w! * 0.2} ${h! * 0.2} ${w! * 0.2} -${h! * 0.25} ${w! * 0.3 - 18} ${h! * 0.45}z` : `M${x! + w! / 2} ${y! + 28}q34 30 0 ${h! - 58}q-34 -${h! - 88} 0 -${h! - 58}`}" fill="#f6e3b4" opacity=".75"/></g>`)
    .join('');
  return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMin slice">
<defs>
  <pattern id="paper" width="96" height="132" patternUnits="userSpaceOnUse"><rect width="96" height="132" fill="#59264f"/><path d="M48 4Q84 36 48 70Q12 36 48 4ZM0 70Q36 102 0 136Q-36 102 0 70ZM96 70Q132 102 96 136Q60 102 96 70Z" fill="#6d3160"/><path d="M48 18Q68 38 48 58Q28 38 48 18ZM0 84Q20 104 0 124ZM96 84Q76 104 96 124Z" fill="#84406f"/></pattern>
  <radialGradient id="lamp"><stop offset="0" stop-color="#ffd98a" stop-opacity=".75"/><stop offset=".45" stop-color="#ffb45e" stop-opacity=".24"/><stop offset="1" stop-color="#ffb45e" stop-opacity="0"/></radialGradient>
</defs>
<rect width="1600" height="900" fill="url(#paper)"/>
<rect y="640" width="1600" height="260" fill="#35132f"/><rect y="626" width="1600" height="20" fill="#7a3d5e"/>
<g id="window"><rect x="690" y="120" width="220" height="270" rx="8" fill="#f1dcc0"/><rect x="706" y="136" width="188" height="238" fill="#15193f"/><g class="sky"><circle cx="750" cy="180" r="2" fill="#fff"/><circle cx="800" cy="160" r="2" fill="#fff"/><circle cx="862" cy="205" r="2" fill="#fff"/><circle cx="730" cy="240" r="2" fill="#fff"/><path d="M706 374V330l26-20 26 20v-14l30-24 32 24v22l24-18 50 30v24z" fill="#2a2a5a"/><rect x="782" y="318" width="10" height="12" fill="#ffd56b"/><rect x="800" y="318" width="10" height="12" fill="#ffd56b"/></g><g class="burst"><g stroke="#ffd34d" stroke-width="4" stroke-linecap="round">${Array.from({ length: 12 }, (_, i) => `<path d="M${800 + Math.cos((i * Math.PI) / 6) * 20} ${212 + Math.sin((i * Math.PI) / 6) * 20}L${800 + Math.cos((i * Math.PI) / 6) * 56} ${212 + Math.sin((i * Math.PI) / 6) * 56}"/>`).join('')}</g></g><path d="M800 136V374M706 255H894" stroke="#f1dcc0" stroke-width="9"/><path d="M660 104H940" stroke="#e2b35a" stroke-width="10" stroke-linecap="round"/><path d="M668 106Q712 250 672 420H640V106ZM932 106Q888 250 928 420H960V106Z" fill="#d0543f"/></g>
${frames}
<g id="clock"><circle cx="1010" cy="196" r="50" fill="#e2b35a"/><circle cx="1010" cy="196" r="41" fill="#fff6e0"/><path d="M1010 162v7M1010 223v7M976 196h7M1037 196h7" stroke="#3b1737" stroke-width="4"/><path id="hour" d="M1010 196V174" stroke="#3b1737" stroke-width="7" stroke-linecap="round"/><path id="minute" d="M1010 196V164" stroke="#3b1737" stroke-width="4" stroke-linecap="round"/><circle cx="1010" cy="196" r="4" fill="#d0543f"/></g>
<g><path d="M176 640V330" stroke="#c98d3a" stroke-width="10"/><path d="M118 330L146 236H206L234 330Z" fill="#ffcf74"/><circle cx="176" cy="320" r="330" fill="url(#lamp)"/></g>
<g><rect x="1410" y="470" width="230" height="170" fill="#8a4a2c"/><path d="M1410 550H1640M1500 470V640" stroke="#6b3620" stroke-width="5"/><path d="M1440 470q4-34 46-34t46 34z" fill="#5fb0b5"/><path d="M1452 440l12-14 10 10 14-16 10 16 14-8 8 14z" fill="#ffcf5e"/><rect x="1562" y="384" width="26" height="86" rx="8" fill="#2f7a4f"/><rect x="1569" y="360" width="12" height="30" fill="#e2b35a"/></g>
<path d="M0 40Q200 132 400 40T800 40T1200 40T1600 40" fill="none" stroke="#2a0f27" stroke-width="4"/>${bulbs}
<g id="crowd"></g>
</svg>`;
}
/** The street outside, before you’ve rung the bell. */
export function outside(): string {
  const bricks = `<pattern id="brick" width="80" height="48" patternUnits="userSpaceOnUse"><rect width="80" height="48" fill="#2d2f63"/><path d="M0 1H80M0 25H80M20 0V24M60 24V48" stroke="#393c78" stroke-width="3"/></pattern>`;
  const pane = (x: number, heads: readonly (readonly [number, number, string])[]): string => `<g><rect x="${x}" y="190" width="250" height="250" fill="#f1dcc0"/><rect x="${x + 13}" y="203" width="224" height="224" fill="#ffcf74"/><g fill="#a5562f">${heads.map(([dx, r, hat]) => `<circle cx="${x + dx}" cy="${388 - r}" r="${r}"/><path d="M${x + dx - r * 1.6} 427q0 -${r * 1.4} ${r * 1.6} -${r * 1.4}t${r * 1.6} ${r * 1.4}z"/>${hat}`).join('')}</g><path d="M${x + 125} 203V427M${x + 13} 315H${x + 237}" stroke="#f1dcc0" stroke-width="10"/><path d="M${x - 14} 440h278v16h-278z" fill="#f4f7ff"/></g>`;
  const hat = (x: number, y: number): string => `<path d="M${x - 17} ${y}l17 -44 17 44z"/>`;
  const flakes = Array.from({ length: 70 }, (_, i) => `<circle class="flake s${i % 3}" cx="${(i * 233) % 1600}" cy="${(i * 137) % 760}" r="${2 + (i % 3)}" fill="#fff"/>`).join('');
  return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMin slice"><defs>${bricks}<radialGradient id="porch"><stop offset="0" stop-color="#ffd98a" stop-opacity=".6"/><stop offset="1" stop-color="#ffb45e" stop-opacity="0"/></radialGradient></defs>
<rect width="1600" height="900" fill="url(#brick)"/>${pane(120, [[74, 34, hat(194, 326)], [180, 28, '']])}${pane(1230, [[80, 28, ''], [176, 36, hat(1406, 322)]])}
<circle cx="800" cy="260" r="560" fill="url(#porch)"/><path d="M0 742Q400 700 800 744T1600 736V900H0Z" fill="#e3e9fb"/><path d="M0 800Q500 760 900 812T1600 800V900H0Z" fill="#c9d3f0"/>${flakes}</svg>`;
}
/** Some of the others, at the back, having conversations you’re glad not to be in. */
export function crowd(people: readonly Guest[], party: number): string {
  const places = [[270, 0], [1130, 1], [470, 2], [960, 3], [60, 4], [1330, 5]] as const;
  return people
    .slice(0, 6)
    .map((person, i) => {
      const [x] = places[i]!;
      const inside = bust(lookAt(person, party), { mood: i % 2 ? 'beam' : 'calm' }).replace(/id="(\w+)"/g, `id="c${i}$1"`).replace(/url\(#(\w+)\)/g, `url(#c${i}$1)`);
      return `<g transform="translate(${x} ${430 + (i % 3) * 22}) scale(1.02)"><g class="sway s${i % 3}">${inside}</g></g>`;
    })
    .join('');
}

/** The front door. The number’s on a string, which isn’t the best way to hang a number. */
export function door(turned: boolean, faces: readonly Guest[]): string {
  const peek = faces[0] ? picture(lookAt(faces[0], 5), { mood: 'beam', hat: 1 }).replace('<svg class="bust" viewBox="0 -10 240 300"', '<svg x="96" y="86" width="150" height="186" viewBox="0 -10 240 300"') : '';
  return `<svg viewBox="0 0 340 520">
<rect x="22" y="30" width="296" height="490" rx="8" fill="#f1dcc0"/><rect x="44" y="52" width="252" height="468" fill="#c3402f"/>
<path d="M44 52H296V90H44Z" fill="#a83225"/>
<rect x="74" y="82" width="192" height="146" rx="70" fill="#ffd98a"/><clipPath id="pane"><rect x="74" y="82" width="192" height="146" rx="70"/></clipPath><g clip-path="url(#pane)">${peek}</g><rect x="74" y="82" width="192" height="146" rx="70" fill="none" stroke="#f1dcc0" stroke-width="9"/>
<rect x="74" y="400" width="82" height="96" fill="#a83225"/><rect x="184" y="400" width="82" height="96" fill="#a83225"/><rect x="118" y="372" width="104" height="14" rx="7" fill="#e2b35a"/><circle cx="274" cy="312" r="10" fill="#e2b35a"/>
<g class="tag"><circle cx="170" cy="240" r="4" fill="#2a0f27"/><path d="M170 240L${turned ? '170 262' : '170 262'}" stroke="#2a0f27" stroke-width="3"/><g class="number${turned ? ' turned' : ''}"><circle cx="170" cy="306" r="47" fill="#fff6e0" stroke="#e2b35a" stroke-width="7"/><path d="M155 278H185" stroke="#3b1737" stroke-width="5" stroke-linecap="round"/><path d="M185 303A15.500 15.500 0 1 1 185.500 297Q187 326 162 332" fill="none" stroke="#3b1737" stroke-width="9.500" stroke-linecap="round"/></g></g>
</svg>`.replace(/\.500/g, '.5');
}
