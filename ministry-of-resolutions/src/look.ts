/** Everybody's face, cut out of flat shapes like a 1950s poster. */

export interface Look {
  /** Whose face it is. Two looks with the same `who` are the same person. */
  readonly who: string;
  readonly skin?: string;
  readonly tone?: string;
  readonly hair?: 'short' | 'side' | 'bald' | 'bun' | 'curls' | 'bob' | 'waves' | 'plaits' | 'tuft' | 'long';
  readonly face?: 'round' | 'long' | 'square' | 'egg';
  readonly eyes?: 'dots' | 'wide' | 'sleepy' | 'happy' | 'cross';
  readonly nose?: 'button' | 'long' | 'round' | 'hook';
  readonly mouth?: 'smile' | 'flat' | 'grin' | 'small' | 'glum' | 'open' | 'full';
  readonly glasses?: 'round' | 'wing' | 'half';
  readonly beard?: 'tash' | 'walrus' | 'full' | 'long';
  readonly hat?: 'bowler' | 'cap' | 'grand' | 'captain' | 'scarf' | 'mask';
  readonly coat?: string;
  readonly top?: string;
  readonly wear?: 'tie' | 'collar' | 'beads' | 'bow' | 'apron' | 'medals' | 'sash' | 'stripes' | 'plain';
  readonly old?: boolean;
  readonly small?: boolean;
  readonly dog?: boolean;
  readonly mole?: 'left' | 'right';
  /** What they've got with them. It isn't on the photograph. */
  readonly holds?: 'biscuit' | 'shoe' | 'cup' | 'trumpet' | 'cat' | 'ice' | 'phone' | 'umbrella' | 'paper' | 'clock' | 'swag' | 'knitting';
}

const INK = '#22303a';
const PALE = '#fbf3e2';
const f = (d: string, fill: string, more = ''): string => `<path d="${d}" fill="${fill}" ${more}/>`;
const line = (d: string, colour = INK, wide = 4): string => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${wide}" stroke-linecap="round" stroke-linejoin="round"/>`;
const oval = (x: number, y: number, rx: number, ry: number, fill: string, more = ''): string => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;

/** The same colour, `by` darker (or lighter, below 0). */
export function shade(hex: string, by: number): string {
  const parts = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
  return `#${parts.map((part) => Math.round(Math.max(0, Math.min(255, by > 0 ? part * (1 - by) : part + (255 - part) * -by))).toString(16).padStart(2, '0')).join('')}`;
}

const HEADS: Record<NonNullable<Look['face']>, string> = {
  round: 'M150 82C188 82 208 112 206 152C204 194 182 222 150 222C118 222 96 194 94 152C92 112 112 82 150 82Z',
  long: 'M150 72C182 72 199 98 198 142C197 194 176 236 150 236C124 236 103 194 102 142C101 98 118 72 150 72Z',
  square: 'M150 78C188 78 204 98 203 136L200 186C198 214 178 228 150 228C122 228 102 214 100 186L97 136C96 98 112 78 150 78Z',
  egg: 'M150 74C180 74 200 108 204 148C208 192 184 224 150 224C116 224 92 192 96 148C100 108 120 74 150 74Z',
};
const CHINS = { round: 222, long: 236, square: 228, egg: 224 } as const;

function hairBehind(look: Look, tone: string): string {
  switch (look.hair) {
    case 'bob':
      return f('M150 58C206 58 222 104 220 156C219 186 216 204 208 214L92 214C84 204 81 186 80 156C78 104 94 58 150 58Z', tone);
    case 'waves':
      return f('M150 54C200 50 226 86 220 124C236 142 222 166 226 184C230 208 210 222 192 214L108 214C90 222 70 208 74 184C78 166 64 142 80 124C74 86 100 50 150 54Z', tone);
    case 'long':
      return f('M150 58C210 58 222 110 222 170L228 290L72 290L78 170C78 110 90 58 150 58Z', tone);
    case 'curls':
      return [[92, 104], [84, 138], [90, 172], [208, 104], [216, 138], [210, 172], [112, 76], [188, 76], [150, 64]].map(([x, y]) => oval(x!, y!, 27, 26, tone)).join('');
    case 'plaits':
      return `${[0, 1, 2, 3].map((i) => oval(84 - i * 3, 190 + i * 21, 14, 14, i % 2 ? shade(tone, 0.12) : tone) + oval(216 + i * 3, 190 + i * 21, 14, 14, i % 2 ? shade(tone, 0.12) : tone)).join('')}${f('M60 268l14 6 14-6-4 20-10-8-10 8z', '#d94f3d')}${f('M212 268l14 6 14-6-4 20-10-8-10 8z', '#d94f3d')}`;
    case 'bun':
      return oval(150, 60, 34, 28, tone) + line('M128 58q22 -20 44 0', shade(tone, 0.2), 3);
    default:
      return '';
  }
}

function hairInFront(look: Look, tone: string): string {
  const dark = shade(tone, 0.18);
  switch (look.hair) {
    case 'short':
      return f('M96 146C88 96 112 66 152 66C194 66 212 98 204 146C200 128 194 116 184 108C160 116 128 114 112 104C104 116 98 130 96 146Z', tone);
    case 'side':
      return f('M95 150C84 98 108 62 156 64C196 66 214 98 205 150C202 130 198 118 190 110C164 112 138 104 122 88C118 108 102 124 95 150Z', tone) + line('M122 88C132 76 146 70 160 69', dark, 3);
    case 'bob':
      return f('M94 152C90 108 112 78 150 78C190 78 210 108 206 152C202 134 198 124 192 118L108 118C100 126 97 138 94 152Z', tone);
    case 'waves':
      return f('M92 154C90 124 100 104 124 102C112 90 134 74 156 80C190 80 212 110 207 154C200 132 190 122 172 118C150 114 140 108 134 100C130 118 104 124 92 154Z', tone) + line('M150 60q28 -2 40 18M96 118q-14 22 0 42M206 122q14 20 2 42', dark, 3);
    case 'long':
      return f('M94 160C88 112 112 78 150 78C188 78 212 112 206 160C200 130 180 108 150 100C120 108 100 130 94 160Z', tone);
    case 'curls':
      return [[104, 112], [124, 96], [150, 90], [176, 96], [196, 112]].map(([x, y]) => oval(x!, y!, 19, 18, tone)).join('') + line('M116 92q8 -10 18 -4M160 84q10 -6 16 4M92 134q-6 10 2 18M208 134q6 10 -2 18', dark, 3);
    case 'plaits':
      return f('M94 150C88 104 112 74 150 74C188 74 212 104 206 150C198 122 180 108 152 106L150 80L148 106C120 108 102 122 94 150Z', tone);
    case 'bun':
      return f('M95 146C90 104 114 76 150 76C186 76 210 104 205 146C196 116 176 104 150 104C124 104 104 116 95 146Z', tone);
    case 'tuft':
      return line('M150 80c-4 -14 4 -22 14 -22c10 0 10 14 0 13', tone, 6);
    case 'bald':
      return f('M97 158C86 150 86 124 95 112C96 126 101 134 104 142Z', tone) + f('M203 158C214 150 214 124 205 112C204 126 199 134 196 142Z', tone) + line('M124 90q10 -8 22 -9', shade('#ffffff', 0) + '88', 5);
    default:
      return '';
  }
}

function eyes(look: Look): string {
  const brow = look.old ? '#d8d6cc' : shade(look.tone ?? '#4a3428', 0.25);
  const at = (x: number, side: number): string => {
    switch (look.eyes) {
      case 'wide':
        return oval(x, 148, 9, 11, '#fff') + oval(x + 1, 149, 4.5, 5.5, INK) + line(`M${x - 11} 128q11 -7 22 0`, brow, 4);
      case 'sleepy':
        return line(`M${x - 9} 149h18`, INK, 4) + oval(x + 1, 152, 4, 3, INK) + line(`M${x - 10} 133q10 -3 20 ${side * 2}`, brow, 4);
      case 'happy':
        return line(`M${x - 9} 151q9 -12 18 0`, INK, 4) + line(`M${x - 10} 131q10 -8 20 0`, brow, 4);
      case 'cross':
        return oval(x, 150, 4.5, 5, INK) + line(`M${x - 11} ${136 - side * 5}L${x + 11} ${136 + side * 5}`, brow, 5);
      default:
        return oval(x, 148, 4.5, 6, INK) + line(`M${x - 10} 133q10 -5 20 0`, brow, 4);
    }
  };
  return at(128, 1) + at(172, -1);
}

function nose(look: Look, skin: string): string {
  const dark = shade(skin, 0.2);
  switch (look.nose) {
    case 'long':
      return f('M150 142C154 158 164 172 162 180C160 187 148 188 143 183C147 170 148 158 150 142Z', dark);
    case 'round':
      return oval(150, 172, 15, 13, shade(skin, 0.14)) + oval(145, 167, 4, 3, shade(skin, -0.35));
    case 'hook':
      return f('M148 140C166 150 172 168 160 184C156 178 150 178 144 180C150 168 150 154 148 140Z', dark);
    default:
      return line('M143 170q7 8 14 0', dark, 5);
  }
}

function mouth(look: Look, chin: number): string {
  const y = chin - 27;
  switch (look.mouth) {
    case 'flat':
      return line(`M136 ${y}h28`, INK, 4);
    case 'grin':
      return f(`M128 ${y - 6}Q150 ${y + 0} 172 ${y - 6}Q168 ${y + 14} 150 ${y + 14}Q132 ${y + 14} 128 ${y - 6}Z`, INK) + f(`M133 ${y - 3}Q150 ${y + 1} 167 ${y - 3}L165 ${y + 3}Q150 ${y + 6} 135 ${y + 3}Z`, '#fff');
    case 'small':
      return line(`M144 ${y}q6 3 12 0`, INK, 4);
    case 'glum':
      return line(`M137 ${y + 4}q13 -9 26 0`, INK, 4);
    case 'open':
      return oval(150, y + 1, 9, 11, INK) + oval(150, y + 7, 6, 4, '#d9644f');
    case 'full':
      return oval(150, y, 7, 4, INK) + oval(118, y - 6, 12, 11, '#e7886a', 'opacity=".55"') + oval(182, y - 6, 12, 11, '#e7886a', 'opacity=".55"');
    default:
      return line(`M134 ${y - 3}q16 13 32 0`, INK, 4);
  }
}

function beard(look: Look, chin: number, tone: string): string {
  const dark = shade(tone, 0.15);
  switch (look.beard) {
    case 'tash':
      return f(`M150 ${chin - 41}C160 ${chin - 47} 174 ${chin - 42} 180 ${chin - 32}C168 ${chin - 34} 158 ${chin - 32} 150 ${chin - 34}C142 ${chin - 32} 132 ${chin - 34} 120 ${chin - 32}C126 ${chin - 42} 140 ${chin - 47} 150 ${chin - 41}Z`, tone);
    case 'walrus':
      return f(`M150 ${chin - 46}C172 ${chin - 52} 192 ${chin - 32} 190 ${chin - 8}C176 ${chin - 20} 162 ${chin - 24} 150 ${chin - 26}C138 ${chin - 24} 124 ${chin - 20} 110 ${chin - 8}C108 ${chin - 32} 128 ${chin - 52} 150 ${chin - 46}Z`, tone) + line(`M150 ${chin - 42}v12`, dark, 3);
    case 'full':
      return f(`M96 150C100 176 112 ${chin - 46} 150 ${chin - 44}C188 ${chin - 46} 200 176 204 150C212 210 196 ${chin + 26} 150 ${chin + 28}C104 ${chin + 26} 88 210 96 150Z`, tone) + line(`M138 ${chin - 24}q12 7 24 0`, INK, 4);
    case 'long':
      return f(`M96 150C100 176 112 ${chin - 46} 150 ${chin - 44}C188 ${chin - 46} 200 176 204 150C216 220 196 306 150 336C104 306 84 220 96 150Z`, tone) + line(`M138 ${chin - 24}q12 7 24 0`, INK, 4) + line(`M126 ${chin + 4}q4 40 18 68M174 ${chin + 4}q-4 40 -18 68`, dark, 3);
    default:
      return '';
  }
}

function hat(look: Look): string {
  switch (look.hat) {
    case 'bowler':
      return f('M102 102C98 50 118 34 150 34C182 34 202 50 198 102Z', '#2c3338') + f('M101 90h98v12h-98z', '#171c20') + f('M78 100C100 92 200 92 222 100C226 110 210 114 150 114C90 114 74 110 78 100Z', '#2c3338');
    case 'cap':
      return f('M92 108C86 70 112 52 150 52C190 52 214 72 208 104C170 92 130 94 92 108Z', '#5d6b58') + f('M92 108C120 92 176 90 212 100C224 108 216 118 200 114C164 104 130 106 100 118C90 120 86 114 92 108Z', '#465243') + oval(150, 53, 7, 4, '#465243');
    case 'grand':
      return f('M44 104C70 66 230 58 258 98C262 116 210 118 150 118C96 118 40 122 44 104Z', '#c9503f') + f('M96 96C94 48 118 34 152 34C188 34 206 52 204 94C170 106 130 106 96 96Z', '#d9644f') + f('M95 84C130 98 172 98 205 82L204 96C170 108 130 108 96 98Z', '#22303a') + oval(200, 66, 25, 21, '#e8b13a') + oval(222, 50, 17, 15, '#f3d27c') + oval(216, 78, 17, 14, PALE) + oval(200, 66, 8, 7, '#7a3a22') + line('M208 46C230 14 262 18 270 34C250 30 236 38 226 56', '#2f7d74', 6);
    case 'captain':
      return f('M90 92C80 58 112 42 150 42C188 42 220 58 210 92C172 80 128 80 90 92Z', '#fff') + f('M92 90C130 78 170 78 208 90L206 108C170 98 130 98 94 108Z', '#1f3350') + f('M100 106C130 96 170 96 200 106C190 122 110 122 100 106Z', '#0f1b2c') + oval(150, 91, 9, 8, '#e8b13a');
    case 'scarf':
      return f('M150 56C202 56 218 98 212 150C210 184 196 214 176 232L150 240L124 232C104 214 90 184 88 150C82 98 98 56 150 56ZM150 92C118 92 104 118 104 150C104 190 124 220 150 220C176 220 196 190 196 150C196 118 182 92 150 92Z', '#3d8f86', 'fill-rule="evenodd"') + [[112, 88], [150, 72], [188, 88], [96, 128], [204, 128], [98, 170], [202, 170], [116, 212], [184, 212]].map(([x, y]) => oval(x!, y!, 5, 5, PALE)).join('') + f('M140 236L112 262L146 254L150 246L154 254L188 262L160 236Z', '#2f7d74');
    case 'mask':
      return f('M92 142C110 128 134 132 150 140C166 132 190 128 208 142C208 164 190 172 172 168C160 166 154 160 150 156C146 160 140 166 128 168C110 172 92 164 92 142Z', '#1b2328') + oval(128, 149, 10, 8, '#fff') + oval(172, 149, 10, 8, '#fff') + oval(131, 149, 4.5, 5, INK) + oval(169, 149, 4.5, 5, INK) + f('M96 106C96 66 118 54 150 54C182 54 204 66 204 106C170 96 130 96 96 106Z', '#2c3a42') + f('M94 104C130 92 170 92 206 104L205 118C170 106 130 106 95 118Z', '#1f2a30');
    default:
      return '';
  }
}

function glasses(look: Look): string {
  switch (look.glasses) {
    case 'round':
      return `<g fill="#ffffff44" stroke="${INK}" stroke-width="4"><circle cx="127" cy="149" r="18"/><circle cx="173" cy="149" r="18"/></g>${line('M145 146q5 -4 10 0M109 146l-12 -4M191 146l12 -4')}`;
    case 'wing':
      return `<g fill="#ffffff44" stroke="#a5352c" stroke-width="5" stroke-linejoin="round"><path d="M104 134L146 142C148 160 138 168 126 167C112 166 106 154 104 134Z"/><path d="M196 134L154 142C152 160 162 168 174 167C188 166 194 154 196 134Z"/></g>${line('M146 145h8', '#a5352c', 5)}`;
    case 'half':
      return `<g fill="#ffffff55" stroke="#b98a2c" stroke-width="3.5"><path d="M111 160h32a16 14 0 0 1 -32 0z"/><path d="M157 160h32a16 14 0 0 1 -32 0z"/></g>${line('M143 161q7 -5 14 0M111 160L97 150M189 160L203 150', '#b98a2c', 3)}`;
    default:
      return '';
  }
}

function clothes(look: Look, chin: number): string {
  const coat = look.coat ?? '#3f6f7d';
  const top = look.top ?? PALE;
  const dark = shade(coat, 0.2);
  const y = chin + 14;
  const shoulders = `M150 ${y - 4}C186 ${y} 206 ${y + 8} 236 ${y + 18}C262 ${y + 28} 272 ${y + 58} 276 350L24 350C28 ${y + 58} 38 ${y + 28} 64 ${y + 18}C94 ${y + 8} 114 ${y} 150 ${y - 4}Z`;
  const body = f(shoulders, coat) + line(`M66 350C66 ${y + 80} 70 ${y + 66} 78 ${y + 54}M234 350C234 ${y + 80} 230 ${y + 66} 222 ${y + 54}`, dark, 4);
  const vee = f(`M122 ${y}L150 ${y + 74}L178 ${y}Z`, top);
  const lapels = f(`M122 ${y - 4}L104 ${y + 16}L118 ${y + 40}L112 ${y + 46}L150 ${y + 92}L150 ${y + 74}Z`, dark) + f(`M178 ${y - 4}L196 ${y + 16}L182 ${y + 40}L188 ${y + 46}L150 ${y + 92}L150 ${y + 74}Z`, dark);
  switch (look.wear) {
    case 'tie':
      return body + vee + f(`M142 ${y + 12}h16l-4 12l8 34l-12 16l-12 -16l8 -34z`, '#d94f3d') + lapels;
    case 'bow':
      return body + vee + lapels + f(`M150 ${y + 16}L124 ${y + 4}V${y + 30}ZM150 ${y + 16}L176 ${y + 4}V${y + 30}Z`, '#e8b13a') + oval(150, y + 17, 6, 7, '#c08c1e');
    case 'beads':
      return body + f(`M112 ${y}Q150 ${y + 56} 188 ${y}L176 ${y - 8}H124Z`, look.skin ?? '#f0c9a4') + Array.from({ length: 9 }, (_, i) => oval(150 + (i - 4) * 9.5, y + 27 - ((i - 4) / 4) ** 2 * 24, 6, 6, i % 2 ? '#e8b13a' : PALE)).join('');
    case 'apron':
      return body + f(`M108 ${y + 6}L122 350H178L192 ${y + 6}L180 ${y - 2}L170 ${y + 46}H130L120 ${y - 2}Z`, PALE) + line(`M130 ${y + 58}h40`, '#c9bfa6', 3);
    case 'medals':
      return body + vee + f(`M142 ${y + 12}h16l-4 12l8 34l-12 16l-12 -16l8 -34z`, INK) + lapels + [0, 1, 2].map((i) => f(`M${200 + i * 14} ${y + 44}h10v14h-10z`, ['#d94f3d', '#e8b13a', '#3d8f86'][i]!) + oval(205 + i * 14, y + 65, 6, 6, '#e8b13a')).join('');
    case 'sash':
      return body + f(`M84 ${y + 12}L108 ${y + 4}L216 350H178Z`, '#e8b13a') + line(`M92 ${y + 10}L190 350`, PALE, 3);
    case 'stripes':
      return `${body}<g opacity=".9">${[26, 54, 82].map((down) => line(`M${70 - down / 3} ${y + down + 6}Q150 ${y + down - 14} ${230 + down / 3} ${y + down + 6}`, PALE, 10)).join('')}</g>${f(`M118 ${y - 2}Q150 ${y + 24} 182 ${y - 2}L176 ${y - 10}H124Z`, dark)}`;
    case 'collar':
      return body + f(`M150 ${y + 24}L116 ${y - 6}L98 ${y + 14}L128 ${y + 40}ZM150 ${y + 24}L184 ${y - 6}L202 ${y + 14}L172 ${y + 40}Z`, top) + [44, 74].map((down) => oval(150, y + down, 4.5, 4.5, top)).join('');
    default:
      return body + f(`M116 ${y - 2}Q150 ${y + 26} 184 ${y - 2}L176 ${y - 12}H124Z`, dark);
  }
}

const hand = (x: number, y: number, skin: string, coat: string): string => f(`M${x - 4} ${y + 10}L${x + 26} ${y + 4}L${x + 46} 350H${x - 6}Z`, shade(coat, 0.1)) + oval(x + 8, y + 2, 17, 15, skin) + line(`M${x - 4} ${y - 4}h12M${x - 6} ${y + 4}h13`, shade(skin, 0.22), 3);

function holding(look: Look, skin: string, coat: string): string {
  switch (look.holds) {
    case 'biscuit':
      return `${oval(196, 226, 21, 21, '#c98a45')}${oval(196, 226, 16, 16, '#dba65f')}${oval(180, 210, 11, 11, skin)}${[[190, 220], [203, 224], [194, 233]].map(([x, y]) => oval(x!, y!, 2.5, 2.5, '#8a5626')).join('')}${hand(204, 244, skin, coat)}<g fill="#c98a45">${[[132, 246, 3], [146, 262, 4], [160, 250, 3], [120, 270, 3], [168, 276, 3.5], [138, 284, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
    case 'cup':
      return `${f('M168 214h48l-5 34q-19 9 -38 0z', '#fff')}${line('M216 220q17 3 10 15q-4 6 -13 5', '#fff', 6)}${f('M169 224h46l-1 8h-44z', '#d94f3d')}${line('M182 204q-7 -9 0 -18q7 -9 0 -18M200 204q-7 -9 0 -18q7 -9 0 -18', '#ffffffcc', 4)}${hand(196, 256, skin, coat)}`;
    case 'trumpet':
      return `${line('M154 200L238 226', '#e8b13a', 10)}${f('M226 214L272 206L256 262L222 232Z', '#e8b13a')}${oval(264, 234, 8, 28, '#b98a2c', 'transform="rotate(16 264 234)"')}${line('M180 208q-6 26 20 28q24 0 24 -16', '#c99a2e', 7)}${hand(190, 246, skin, coat)}${f('M262 170q0 -8 8 -8v-26l18 -5v28q0 8 -8 8t-8 -8v-14l-4 1v16q0 8 -6 8z', INK)}`;
    case 'cat':
      return `${f('M176 350C168 296 180 268 206 264C196 250 194 236 198 216L212 228H232L246 216C250 238 248 252 238 264C262 272 270 300 264 350Z', '#e58a3c')}${line('M184 300q14 8 26 4M186 322q14 8 26 4M262 300q-10 8 -18 4', '#b8621f', 5)}${oval(212, 242, 3, 4, INK)}${oval(232, 242, 3, 4, INK)}${f('M218 249h8l-4 5z', '#7a3a22')}${line('M222 254q-5 6 -10 2M222 254q5 6 10 2', INK, 2.5)}`;
    case 'ice':
      return `${f('M180 236h36l-18 58z', '#dba65f')}${line('M186 246l18 22M208 246l-16 18', '#b0793a', 3)}${oval(198, 226, 23, 20, '#f6b3b0')}${oval(198, 208, 17, 15, PALE)}${oval(198, 192, 6, 6, '#d94f3d')}${hand(196, 272, skin, coat)}`;
    case 'phone':
      return `${line('M206 118Q230 160 204 204', '#22303a', 14)}${oval(203, 118, 13, 17, INK, 'transform="rotate(-24 203 118)"')}${oval(201, 206, 13, 17, INK, 'transform="rotate(30 201 206)"')}${line('M208 222q22 12 8 26q-14 14 8 26q20 12 8 40', INK, 4)}${hand(216, 170, skin, coat)}`;
    case 'umbrella':
      return `${line('M222 262V34', '#7a4a26', 7)}${f('M66 74C84 10 330 -6 340 74C318 60 298 62 284 76C268 60 244 60 226 76C208 60 184 60 166 78C150 62 128 62 116 78C100 64 80 64 66 74Z', '#d94f3d')}${line('M226 76C226 46 216 20 202 8M116 78C124 50 150 22 202 8M284 76C278 50 252 22 202 8', '#a5352c', 3)}${hand(214, 252, skin, coat)}`;
    case 'paper':
      return `${f('M36 244L150 254L264 244V350H36Z', '#f1ead8')}${line('M150 254V350', '#b9b09a', 3)}${f('M52 262l84 7v14l-84 -5z', INK)}${line('M52 292l84 4M52 306l84 4M52 320l84 4M166 268l82 -6M166 284l82 -5M166 300l82 -4M166 316l82 -4', '#8b8674', 4)}${oval(52, 284, 13, 16, skin)}${oval(250, 284, 13, 16, skin)}`;
    case 'clock':
      return `${oval(202, 270, 46, 46, '#7a4a26')}${oval(202, 270, 37, 37, PALE)}${line('M202 270V244M202 270l17 9', INK, 5)}${[0, 1, 2, 3].map((i) => oval(202 + Math.sin((i * Math.PI) / 2) * 30, 270 - Math.cos((i * Math.PI) / 2) * 30, 3, 3, INK)).join('')}${oval(156, 292, 15, 14, skin)}${oval(246, 294, 15, 14, skin)}`;
    case 'swag':
      return `${f('M196 350C178 300 196 262 224 256L214 234Q230 242 246 232L240 256C276 264 290 310 280 350Z', '#b59a6a')}${line('M216 256q14 7 26 0', '#7f6840', 5)}<text x="234" y="314" font-family="Hammersmith One, sans-serif" font-size="25" text-anchor="middle" fill="#4a3c22">SWAG</text>${oval(222, 246, 14, 12, skin)}`;
    case 'knitting':
      return `${f('M94 278H190L198 350H86Z', '#d94f3d')}${[292, 308, 324, 340].map((y) => line(`M92 ${y}h102`, '#a5352c', 3)).join('')}${line('M70 262L196 286M214 262L88 286', '#e8b13a', 6)}${oval(70, 262, 6, 6, PALE)}${oval(214, 262, 6, 6, PALE)}${oval(98, 282, 15, 13, skin)}${oval(186, 282, 15, 13, skin)}`;
    default:
      return '';
  }
}

function dog(look: Look): string {
  const coat = '#b98048';
  const dark = '#7a4a26';
  return `<g transform="translate(0 34)">${f('M150 214C200 214 226 250 230 330H70C74 250 100 214 150 214Z', coat)}${f('M122 236C140 262 160 262 178 236L172 330H128Z', PALE)}
    ${f('M150 74C198 72 214 108 210 148C206 200 184 226 150 226C116 226 94 200 90 148C86 108 102 72 150 74Z', coat)}
    ${f('M150 78C160 110 162 130 178 158C190 196 174 224 150 224C126 224 110 196 122 158C138 130 140 110 150 78Z', PALE)}
    ${f('M104 86C70 78 56 112 60 152C62 184 82 192 92 172C100 152 98 116 116 94Z', dark)}${f('M196 86C230 78 244 112 240 152C238 184 218 192 208 172C200 152 202 116 184 94Z', dark)}
    ${oval(122, 140, 6, 8, INK)}${oval(178, 140, 6, 8, INK)}${oval(124, 137, 2, 2.5, '#fff')}${oval(180, 137, 2, 2.5, '#fff')}${line('M112 120q9 -7 18 -2M170 118q9 -5 18 2', dark, 4)}
    ${f('M134 164Q150 154 166 164Q164 180 150 184Q136 180 134 164Z', INK)}${line('M150 184v10M150 194q-12 12 -24 3M150 194q12 12 24 3')}
    ${f('M112 226H188L186 240Q150 250 114 240Z', '#d94f3d')}${oval(150, 250, 10, 10, '#e8b13a')}
    ${look.holds === 'shoe' ? `${f('M84 196C96 190 120 196 134 196C156 196 176 206 206 208C222 210 226 222 222 230H86Z', '#2c3338')}${f('M82 228h142v8h-116v8h-26z', '#6d4a30')}${line('M132 198l6 14M144 199l6 13M156 202l5 11', PALE, 3)}` : f('M142 200Q150 206 158 200V216Q150 226 142 216Z', '#e7886a')}</g>`;
}

/** A bust, 300 by 350. `photo` leaves out whatever they're holding. */
export function portrait(look: Look, photo = false): string {
  const skin = look.skin ?? '#f0c9a4';
  const tone = look.old ? '#d8d6cc' : (look.tone ?? '#4a3428');
  const shape = look.face ?? 'egg';
  const chin = CHINS[shape];
  const coat = look.coat ?? '#3f6f7d';
  if (look.dog) return `<svg viewBox="0 0 300 350" aria-hidden="true">${dog(photo ? { ...look, holds: undefined } : look)}</svg>`;
  const covered = look.hat && look.hat !== 'scarf';
  const head = `${hairBehind(look, tone)}
    ${f(`M124 ${chin - 34}H176V${chin + 14}Q150 ${chin + 34} 124 ${chin + 14}Z`, shade(skin, 0.14))}
    ${clothes(look, chin)}
    ${oval(96, 154, 12, 16, skin)}${oval(204, 154, 12, 16, skin)}
    ${f(HEADS[shape], skin)}
    ${look.beard ? '' : oval(116, 176, 12, 9, '#e5735a', 'opacity=".28"') + oval(184, 176, 12, 9, '#e5735a', 'opacity=".28"')}
    ${look.old ? line(`M112 164q4 5 10 5M188 164q-4 5 -10 5M132 112q18 -5 36 0`, shade(skin, 0.18), 3) : ''}
    ${beard(look, chin, tone)}
    ${look.beard === 'full' || look.beard === 'long' || look.beard === 'walrus' ? '' : mouth(look, chin)}
    ${look.hat === 'mask' ? '' : eyes(look)}${nose(look, skin)}
    ${look.mole ? oval(look.mole === 'left' ? 124 : 176, chin - 34, 4, 4, '#5a3424') : ''}
    ${covered && look.hair === 'tuft' ? '' : hairInFront(look, tone)}${glasses(look)}${hat(look)}`;
  return `<svg viewBox="0 0 300 350" aria-hidden="true">${look.small ? `<g transform="translate(24 66) scale(.84)">${head}</g>` : head}${photo ? '' : holding(look, skin, coat)}</svg>`;
}
