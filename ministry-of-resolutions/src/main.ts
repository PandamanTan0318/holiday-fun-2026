import { portrait, type Look } from './look';
import { next as another } from './overtime';
import { BACK_AGAIN, DAYS, LAST, NEW_YEAR, SHIFTS } from './people';
import { comingYear, dated, inForce, right, slip, type Applicant, type RuleId, type Verdict } from './rules';
import { Sound } from './sound';
import { close, due, FILE_AS, finished, leave, LONGEST, readFile, SOUND_AS, unlocked, type File } from './store';

const find = <T extends HTMLElement = HTMLElement>(selector: string): T => document.querySelector<T>(selector)!;
function make(tag: string, kind: string, ...inside: (string | Node)[]): HTMLElement {
  const thing = document.createElement(tag);
  if (kind) thing.className = kind;
  thing.append(...inside);
  return thing;
}
const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const keep = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // It's only for next time.
  }
};
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const sound = new Sound();
const YEAR = comingYear(new Date());
const say = (text: string): string => dated(text, YEAR);
const plural = (count: number, thing: string): string => `${count} ${thing}${count === 1 ? '' : 's'}`;

let file = readFile(read(FILE_AS));
function save(next: File): void {
  file = next;
  keep(FILE_AS, JSON.stringify(file));
}

/** Overtime works to every regulation, like the last day. */
const LAST_DAY = SHIFTS.length - 1;
const OVERTIME = 180;
const SLIPS = 3;
/** How long the tea stays warm for, for each person in the queue. */
const PER_PERSON = 26;

interface Desk {
  readonly shift: number;
  readonly overtime: boolean;
  readonly verdicts: Verdict[];
  right: number;
  slips: number;
  /** Seconds spent deciding. */
  spent: number;
  readonly long: number;
  /** Sips left. */
  tea: number;
  sips: { readonly warmth: number }[];
  who: Applicant;
  picked: RuleId | null;
  /** Stamped, and waiting for the next one. */
  done: boolean;
  /** How often the last one's been sent back. */
  returns: number;
}
let desk: Desk | null = null;
/** What was stamped last. It isn't on the list until the next one's called. */
let verdictNow: Verdict = 'granted';
let ring = 0;
/** When the stamps and the bell last changed places. A click that was meant for the one shouldn't get the other. */
let swapped = 0;
const meant = (event: MouseEvent): boolean => event.detail === 0 || performance.now() - swapped > 300;

// The window.
const clockAt = (hour: number, minute: number): void => {
  find('#hour').setAttribute('transform', `rotate(${((hour % 12) + minute / 60) * 30} 50 50)`);
  find('#minute').setAttribute('transform', `rotate(${minute * 6} 50 50)`);
};
/** Nobby takes the clock on the second day, and brings it back on the last. */
function clockThere(): boolean {
  if (!desk || desk.overtime) return true;
  const at = desk.verdicts.length;
  const taken = SHIFTS[1]!.findIndex(({ id }) => id === 'nobby');
  const back = SHIFTS[4]!.findIndex(({ id }) => id === 'clock');
  if (desk.shift === 1) return at < taken || (at === taken && !desk.done);
  if (desk.shift === 4) return (desk.verdicts[back] ?? (at === back && desk.done ? verdictNow : null)) === 'granted';
  return desk.shift === 0;
}
function showWall(): void {
  const on = desk;
  find('#wall-clock').style.visibility = clockThere() ? '' : 'hidden';
  if (!on) return clockAt(11, 55);
  find('#day span').textContent = on.overtime ? 'Overtime' : DAYS[on.shift]!.date.split(' ')[1]!;
  find('#day b').textContent = on.overtime ? '31' : DAYS[on.shift]!.date.split(' ')[0]!;
  const queue = on.overtime ? 0 : SHIFTS[on.shift]!.length;
  if (on.overtime) clockAt(5, 30 + (on.spent / on.long) * 30);
  else if (on.who.id === LAST) clockAt(11, 55);
  else {
    const at = 9 + (on.verdicts.length / queue) * (on.shift === LAST_DAY ? 14.5 : 8);
    clockAt(Math.floor(at), (at % 1) * 60);
  }
  find('#queue').textContent = on.overtime ? `${on.right} right · ${plural(SLIPS - on.slips, 'slip')} left` : `${on.verdicts.length + 1} of ${queue}`;
}
function showPerson(look: Look, name: string, arrives: boolean): void {
  const person = find('#person');
  person.innerHTML = portrait(look);
  person.setAttribute('aria-label', described(look, name));
  if (arrives && !calm.matches) person.animate([{ transform: 'translateX(-115%) rotate(-3deg)' }, { transform: 'translateX(4%) rotate(1deg)', offset: 0.75 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
}
const HOLDING: Record<NonNullable<Look['holds']>, string> = {
  biscuit: 'eating a biscuit', shoe: 'with a shoe in its mouth', cup: 'with a cup of tea', trumpet: 'playing a trumpet', cat: 'with a cat', ice: 'with an ice cream', phone: 'on the telephone', umbrella: 'under an open umbrella', paper: 'reading a newspaper', clock: 'holding your clock', swag: 'with a sack marked swag', knitting: 'knitting',
};
const HATS: Record<NonNullable<Look['hat']>, string> = { bowler: 'a bowler hat', cap: 'a cap', grand: 'an enormous hat', captain: 'a captain’s hat', scarf: 'a headscarf', mask: 'a burglar’s mask' };
const HAIR: Record<NonNullable<Look['hair']>, string> = { short: 'short hair', side: 'a side parting', bald: 'a bald head', bun: 'hair in a bun', curls: 'curly hair', bob: 'a bob', waves: 'wavy hair', plaits: 'plaits', tuft: 'one tuft of hair', long: 'long hair' };
const BEARDS: Record<NonNullable<Look['beard']>, string> = { tash: 'a small moustache', walrus: 'a walrus moustache', full: 'a full beard', long: 'a very long beard' };
const GLASSES: Record<NonNullable<Look['glasses']>, string> = { round: 'round glasses', wing: 'winged glasses', half: 'half-moon glasses' };
/** Everything that anybody looking could tell, for anybody listening. */
function described(look: Look, name: string, photo = false): string {
  if (look.dog) return [name, 'a brown and white dog', !photo && look.holds && HOLDING[look.holds]].filter(Boolean).join(', ');
  const hair = look.hair && `${look.old && look.hair !== 'bald' ? 'grey, with ' : ''}${HAIR[look.hair]}`;
  return [name, hair, look.beard && BEARDS[look.beard], look.glasses && GLASSES[look.glasses], look.hat && HATS[look.hat], !photo && look.holds && HOLDING[look.holds]].filter(Boolean).join(', ');
}
function speak(who: Applicant, text: string): void {
  find('#speech').textContent = say(text);
  sound.mumble(who.look.who, text);
}

// The papers.
const DUTY = { sixpence: ['6d', '#7b4a8c'], shilling: ['1/-', '#2f7d5a'] } as const;
const dutyStamp = (duty: keyof typeof DUTY): string => {
  const [price, colour] = DUTY[duty];
  // The Ministry's stamps have a panda on, and always have had.
  return `<svg viewBox="0 0 60 72" role="img" aria-label="${duty === 'sixpence' ? 'Sixpenny' : 'Shilling'} stamp"><rect x="1.5" y="1.5" width="57" height="69" fill="#fffaf0" stroke="#fffaf0" stroke-width="3" stroke-dasharray="3 2.6"/><rect x="6" y="6" width="48" height="60" fill="${colour}"/><g fill="#fffaf0"><circle cx="30" cy="31" r="15"/></g><g fill="${colour}"><circle cx="19" cy="19" r="6"/><circle cx="41" cy="19" r="6"/><ellipse cx="24" cy="30" rx="4" ry="5.5" transform="rotate(24 24 30)"/><ellipse cx="36" cy="30" rx="4" ry="5.5" transform="rotate(-24 36 30)"/><ellipse cx="30" cy="37" rx="3" ry="2"/></g><circle cx="24.5" cy="29.5" r="1.3" fill="#fffaf0"/><circle cx="35.5" cy="29.5" r="1.3" fill="#fffaf0"/><text x="30" y="61" text-anchor="middle" font-family="Hammersmith One, sans-serif" font-size="14" fill="#fffaf0">${price}</text></svg>`;
};
function field(label: string, value: string | Node, kind = ''): HTMLElement {
  return make('p', `field ${kind}`, make('span', '', label), typeof value === 'string' ? make('b', '', value) : value);
}
const CREST = '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M30 57C12 48 7 36 7 14h46c0 22 -5 34 -23 43z" fill="none" stroke="currentColor" stroke-width="3"/><path d="m18 30 9 10 16-19" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 9l5 -7 5 5 6 -6 6 6 5 -5 5 7z" fill="currentColor"/></svg>';

function showForm(who: Applicant, shift: number): void {
  const form = find('#form');
  form.className = `paper by-${who.hand}`;
  const crest = make('i', 'crest');
  crest.innerHTML = CREST;
  const signed = who.signed === null ? make('b', 'empty', '') : make('b', 'signature', ...(who.hand === 'paw' ? [paw()] : []), say(who.signed));
  if (who.signed === null) signed.append(make('span', 'unseen', 'Not signed'));
  const parts: Node[] = [
    make('div', 'top', crest, make('h2', '', make('small', '', 'Form NY1'), 'Application to improve')),
    make('div', 'pair', field('Full name', say(who.name)), field('Occupation', say(who.job))),
    make('div', 'wish', make('span', '', who.lines.length > 1 ? 'I hereby resolve, one, that' : 'I hereby resolve that'), make('b', 'written', say(who.lines[0]!))),
  ];
  if (who.lines[1]) parts.push(make('div', 'wish', make('span', '', 'and, two, that'), make('b', 'written', say(who.lines[1]))));
  parts.push(make('div', 'pair', field('For the year', String(YEAR + who.late), 'year'), make('p', 'field', make('span', '', 'Signed'), signed)));
  if (shift >= 3) {
    const duty = make('div', 'duty');
    duty.innerHTML = dutyStamp(who.duty);
    parts.push(duty);
  }
  parts.push(make('div', 'mark'));
  form.replaceChildren(...parts);
}
function paw(): Node {
  const print = make('i', 'paw');
  print.innerHTML = '<svg viewBox="0 0 40 36" aria-hidden="true"><g fill="#4a3428"><path d="M20 15c7 0 11 7 10 13c-1 6 -6 4 -10 4s-9 2 -10 -4c-1 -6 3 -13 10 -13z"/><ellipse cx="6" cy="16" rx="4" ry="6" transform="rotate(-24 6 16)"/><ellipse cx="15" cy="7" rx="4" ry="6.5"/><ellipse cx="26" cy="7" rx="4" ry="6.5"/><ellipse cx="35" cy="16" rx="4" ry="6" transform="rotate(24 35 16)"/></g></svg>';
  return print;
}
function showPapers(who: Applicant, shift: number): void {
  showForm(who, shift);
  const card = find('#card');
  card.hidden = shift < 1;
  if (who.card) {
    const photo = make('div', 'photo');
    photo.innerHTML = portrait(who.card.look, true);
    photo.setAttribute('role', 'img');
    photo.setAttribute('aria-label', described(who.card.look, 'Photograph', true));
    card.className = 'paper';
    card.replaceChildren(make('h2', '', 'Identity card'), make('div', 'inside', photo, make('div', '', field('Name', say(who.card.name)), field('Born', say(who.card.born)))));
  } else {
    card.className = 'paper missing';
    card.replaceChildren(make('h2', '', 'Identity card'), make('p', '', 'Not handed over'));
  }
  const record = find('#record');
  record.hidden = shift < 2;
  record.replaceChildren(
    make('h2', '', `The drawer, ${YEAR - 1}`),
    ...(who.record ? [make('p', 'line', say(who.record.line)), make('p', 'how', who.record.how)] : [make('p', 'line', 'Nothing on file.')]),
  );
  if (!calm.matches)
    [find('#form'), card, record].forEach((paper, i) =>
      paper.animate([{ transform: 'translateY(-60vh) rotate(8deg)', opacity: 0 }, { opacity: 1, offset: 0.4 }, {}], { duration: 420 + i * 90, delay: 160 + i * 60, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' }),
    );
}

function showRules(): void {
  if (!desk) return;
  find('#rules ol').replaceChildren(
    ...inForce(desk.shift).map((rule) => {
      const button = make('button', 'rule', make('i', '', String(rule.id)), make('b', '', rule.name), make('span', '', say(rule.text))) as HTMLButtonElement;
      button.type = 'button';
      button.dataset.rule = String(rule.id);
      button.addEventListener('click', () => pick(rule.id));
      const item = make('li', !desk!.overtime && rule.from === desk!.shift && desk!.shift > 0 ? 'fresh' : '', button);
      return item;
    }),
  );
}
function pick(id: RuleId | null): void {
  if (!desk || desk.done) return;
  desk.picked = desk.picked === id ? null : id;
  if (id) sound.tick();
  showPicked();
  if (desk.picked) shutRules();
}
function showPicked(): void {
  const picked = desk?.picked ?? null;
  for (const button of document.querySelectorAll<HTMLElement>('#rules .rule')) button.setAttribute('aria-pressed', String(button.dataset.rule === String(picked)));
  find('#refuse span').textContent = picked ? `under ${picked}` : 'under …';
  find('#refuse').classList.toggle('ready', picked !== null);
  document.body.classList.toggle('decided', !!desk?.done);
  for (const button of document.querySelectorAll<HTMLButtonElement>('#rules .rule')) button.disabled = !!desk?.done;
}
const narrow = matchMedia('(max-width: 979px)');
const lookingUp = (): boolean => document.body.classList.contains('looking-up');
/** On a small screen, the regulations slide up over everything else. */
function lookUp(up: boolean): void {
  document.body.classList.toggle('looking-up', up);
  for (const part of ['#wall', '#desk', '#stamps', 'header']) find(part).inert = up;
}
function openRules(): void {
  if (!desk || desk.done) return;
  lookUp(true);
  (document.querySelector<HTMLElement>('#rules [aria-pressed="true"]') ?? find('#rules .rule')).focus();
}
narrow.addEventListener('change', () => lookUp(false));
find('#open-rules').addEventListener('click', openRules);
function shutRules(): void {
  if (!lookingUp()) return;
  lookUp(false);
  find('#refuse').focus({ preventScroll: true });
}
find('#shut-rules').addEventListener('click', shutRules);

// The tea.
const warmth = (on: Desk): number => Math.max(0, 1 - on.spent / on.long);
let teaDrawn = '';
function showTea(): void {
  if (!desk) return;
  const warm = warmth(desk);
  const key = `${desk.tea} ${Math.ceil(warm * 12)}`;
  if (key === teaDrawn) return;
  teaDrawn = key;
  const top = 34 + (5 - desk.tea) * 8;
  const wide = 32 - (top - 34) * 0.19;
  const steam = warm > 0.08 && desk.tea ? `<g class="steam" fill="none" stroke="#c9d6cf" stroke-width="5" stroke-linecap="round" opacity="${(warm * 0.85).toFixed(2)}">${[36, 52, 68].map((x, i) => `<path d="M${x} 20q-6 -7 0 -14q6 -7 0 -14" style="animation-delay:${-i * 0.7}s"/>`).join('')}</g>` : '';
  find('#tea').innerHTML = `<svg viewBox="0 -14 118 110" aria-hidden="true"><ellipse cx="52" cy="85" rx="50" ry="9" fill="#d9cfb8" stroke="#22303a" stroke-width="3"/><path d="M83 40q26 -2 21 18q-4 14 -27 13" fill="none" stroke="#22303a" stroke-width="12"/><path d="M83 40q26 -2 21 18q-4 14 -27 13" fill="none" stroke="#fffaf0" stroke-width="6"/><path d="M18 30H86L79 72Q74 82 52 82Q30 82 25 72Z" fill="#fffaf0" stroke="#22303a" stroke-width="3"/><path d="M20 44L84 44L83 51L21 51Z" fill="#3d8f86"/><ellipse cx="52" cy="30" rx="34" ry="8" fill="#e9dfc8" stroke="#22303a" stroke-width="3"/>${desk.tea ? `<ellipse cx="52" cy="${31 + (5 - desk.tea)}" rx="${wide - 2}" ry="${6.4 - (5 - desk.tea) * 0.9}" fill="${warm > 0.35 ? '#a8622a' : '#8a6244'}"/>` : ''}${steam}</svg>`;
  const how = !desk.tea ? 'All gone' : warm > 0.7 ? 'Tea, hot' : warm > 0.35 ? 'Tea, just right' : warm > 0 ? 'Tea, lukewarm' : 'Tea, stone cold';
  find('#tea').setAttribute('aria-label', desk.tea ? `${how}. Have some.` : how);
  find('#tea').title = how;
}
find('#tea').addEventListener('click', () => {
  if (!desk?.tea) return;
  const warm = warmth(desk);
  desk.tea--;
  desk.sips.push({ warmth: warm });
  sound.sip(warm <= 0.35);
  showTea();
  if (!calm.matches) find('#tea').animate([{ transform: 'none' }, { transform: 'translateY(-26px) rotate(-16deg)' }, { transform: 'none' }], { duration: 620, easing: 'ease-in-out' });
});
function teaReport(on: Desk): string {
  const drunk = on.sips.length;
  if (!drunk) return warmth(on) > 0 ? 'Not touched, still warm' : 'Not touched, stone cold';
  const warm = on.sips.reduce((sum, sip) => sum + sip.warmth, 0) / drunk;
  const how = warm > 0.7 ? 'hot' : warm > 0.35 ? 'just right' : warm > 0 ? 'lukewarm' : 'cold, on principle';
  return `${on.tea ? `${['One sip', 'Two sips', 'Three sips', 'Four sips'][drunk - 1]}` : 'All of it'}, ${how}`;
}

// Working through the queue.
function begin(shift: number, overtime = false): void {
  clearTimeout(ring);
  const verdicts = overtime ? [] : [...(file.open[shift] ?? [])];
  const queue = SHIFTS[shift]!;
  desk = {
    shift,
    overtime,
    verdicts,
    right: verdicts.filter((verdict, i) => right(queue[i]!, verdict, shift)).length,
    slips: 0,
    spent: verdicts.length * PER_PERSON * 0.5,
    long: overtime ? OVERTIME : queue.length * PER_PERSON,
    tea: 5,
    sips: [],
    who: overtime ? another(0) : queue[verdicts.length]!,
    picked: null,
    done: false,
    returns: 0,
  };
  teaDrawn = '';
  document.body.dataset.stage = 'work';
  lookUp(false);
  showRules();
  call();
  document.querySelector('#rules .fresh:last-child')?.scrollIntoView({ block: 'nearest' });
}
/** Whoever's next comes up to the window. */
function call(): void {
  if (!desk) return;
  desk.picked = null;
  desk.done = false;
  swapped = performance.now();
  const { who, shift, returns } = desk;
  find('#slip').replaceChildren();
  find('#next').hidden = true;
  showPerson(who.look, say(who.name), true);
  showPapers(who, shift);
  showPicked();
  showWall();
  showTea();
  find('#desk').scrollTop = 0;
  speak(who, returns ? BACK_AGAIN[(returns - 1) % BACK_AGAIN.length]! : who.says);
  sound.paper();
  find('#form').focus({ preventScroll: true });
}
function decide(verdict: Verdict): void {
  if (!desk || desk.done || document.querySelector('dialog[open]')) return;
  const { who, shift, overtime } = desk;
  desk.done = true;
  verdictNow = verdict;
  swapped = performance.now();
  sound.stamp(verdict === 'granted');
  const mark = find('#form .mark');
  mark.className = `mark ${verdict === 'granted' ? 'granted' : 'refused'}`;
  mark.replaceChildren(make('b', '', verdict === 'granted' ? 'Granted' : 'Refused'), make('span', '', verdict === 'granted' ? 'Window 4' : `Regulation ${verdict}`));
  if (!calm.matches) {
    mark.animate([{ transform: 'rotate(-9deg) scale(2.4)', opacity: 0 }, { transform: 'rotate(-9deg) scale(1)', opacity: 1 }], { duration: 130, easing: 'ease-in' });
    find('#form').animate([{ translate: '0 0' }, { translate: '0 5px' }, { translate: '0 0' }], { duration: 170, delay: 110 });
  }
  const wrong = slip(who, verdict, shift, YEAR);
  if (wrong) desk.slips++;
  else desk.right++;
  // The very last one is a different matter.
  const last = who.id === LAST;
  const turnedAway = last && verdict !== 'granted';
  if (!last || !turnedAway) {
    if (!overtime) save({ ...file, stamped: { ...file.stamped, [who.id]: verdict } });
  }
  speak(who, verdict === 'granted' ? (who.granted ?? 'Thank you very much.') : (who.refused ?? 'Oh. Oh, I see.'));
  if (last) sendSlip(turnedAway ? `${verdict === 4 ? 'Regulation 4. Perfectly correct.' : `It’s regulation 4, not ${verdict}, but never mind that now.`} There’s nobody behind it in the queue, so it’ll be back. It’s still five to midnight. I’ve looked. – A. Tring` : 'It didn’t say how much better. Regulation 4. You knew that, and so did I. Happy New Year. – A. Tring', true);
  else if (wrong) sendSlip(wrong, false);
  // The clock's back on the wall, and not in two places.
  if (who.id === 'clock' && verdict === 'granted') showPerson({ ...who.look, holds: undefined }, say(who.name), false);
  showPicked();
  showWall();
  const over = overtime && (desk.slips >= SLIPS || desk.spent >= desk.long);
  const button = find('#next');
  button.textContent = turnedAway ? 'Next, please. Oh.' : last ? 'Midnight' : over || (!overtime && desk.verdicts.length + 1 >= SHIFTS[shift]!.length) ? 'Shut the window' : 'Next, please';
  button.hidden = false;
  button.focus({ preventScroll: true });
  // There's no hanging about in overtime.
  if (overtime && !wrong && !over) ring = window.setTimeout(onward, calm.matches ? 900 : 750);
  if (!overtime && !last && desk.verdicts.length + 1 < SHIFTS[shift]!.length) save(leave(file, shift, [...desk.verdicts, verdict]));
}
function sendSlip(text: string, kind: boolean): void {
  const paper = make('div', kind ? 'pink kind' : 'pink', make('h3', '', kind ? 'A note' : 'Pink slip'), make('p', '', text));
  find('#slip').replaceChildren(paper);
  sound.tube();
  if (!calm.matches) paper.animate([{ transform: 'translateY(-70vh) rotate(-14deg)' }, { transform: 'translateY(8px) rotate(2deg)', offset: 0.8 }, {}], { duration: 620, easing: 'cubic-bezier(.3,.7,.4,1)' });
  if (narrow.matches) paper.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
}
function onward(): void {
  clearTimeout(ring);
  if (!desk?.done) return;
  const on = desk;
  if (on.who.id === LAST && verdictNow !== 'granted') {
    on.returns++;
    on.slips = Math.max(0, on.slips);
    call();
    return;
  }
  on.verdicts.push(verdictNow);
  if (on.overtime) {
    if (on.slips >= SLIPS || on.spent >= on.long) return endOvertime(on);
    on.who = another(on.verdicts.length);
  } else {
    const queue = SHIFTS[on.shift]!;
    if (on.verdicts.length >= queue.length) return endShift(on);
    on.who = queue[on.verdicts.length]!;
  }
  sound.bell();
  call();
}

// The end of a day.
const VERDICTS: readonly (readonly [from: number, name: string, says: string])[] = [
  [1, 'Not one pink slip', 'Miss Tring looked for a mistake until six o’clock, and then she watered your plant.'],
  [0.8, 'Very nearly spotless', 'Miss Tring has written “satisfactory”. She’s underlined it. Nobody’s ever seen that before.'],
  [0.5, 'More right than wrong', 'Which is the Ministry’s motto. It’s over the door, in Latin, with a mistake in it.'],
  [0, 'A lot of happy people', 'There’s a queue at the lift of people who can’t believe their luck. The Ministry’s out of pink paper.'],
];
let after: () => void = goHome;
function endShift(on: Desk): void {
  const people = SHIFTS[on.shift]!.length;
  // Whatever you did about the last one, it was right.
  const score = SHIFTS[on.shift]!.filter((who, i) => who.id === LAST || right(who, on.verdicts[i]!, on.shift)).length;
  save(close(file, on.shift, score));
  const [, name, says] = VERDICTS.find(([from]) => score / people >= from)!;
  find('#report-name').textContent = name;
  find('#report .head').textContent = DAYS[on.shift]!.date;
  find('#report-text').textContent = says;
  figures([['Seen', String(people)], ['Stamped right', String(score)], ['Tea', teaReport(on)]]);
  const end = on.shift === LAST_DAY;
  find('#onward').textContent = end ? 'One more form' : `On to ${DAYS[on.shift + 1]!.date}`;
  after = end ? showOwn : () => showMemo(on.shift + 1);
  find('#again').hidden = false;
  if (end) sound.midnight();
  open('#report', '#report-name', end ? showOwn : goHome);
}
function endOvertime(on: Desk): void {
  const best = on.right > file.overtime;
  if (best) save({ ...file, overtime: on.right });
  find('#report .head').textContent = 'Overtime';
  find('#report-name').textContent = `${plural(on.right, 'form')} stamped right`;
  find('#report-text').textContent = `${on.slips >= SLIPS ? 'Three pink slips, and Miss Tring pulled the blind down.' : 'The tea’s gone cold, so that’s that.'} ${best ? 'It’s your best yet.' : `Your best is ${file.overtime}.`}`;
  figures([['Seen', String(on.verdicts.length)], ['Pink slips', String(on.slips)], ['Tea', teaReport(on)]]);
  find('#onward').textContent = 'More overtime';
  after = () => begin(LAST_DAY, true);
  find('#again').hidden = true;
  open('#report', '#report-name');
}
function figures(rows: readonly (readonly [string, string])[]): void {
  find('#figures').replaceChildren(...rows.flatMap(([label, value]) => [make('dt', '', label), make('dd', '', value)]));
}

// Dialogs. What happens next is decided by the button, and Escape does whatever's safest.
let opened = 0;
const DOUBLE = 400;
let then: () => void = () => undefined;
function open(which: string, focus: string, onClose: () => void = goHome): void {
  const box = find<HTMLDialogElement>(which);
  then = onClose;
  if (!box.open) box.showModal();
  opened = performance.now();
  box.scrollTop = 0;
  find(focus).focus({ preventScroll: true });
}
function shut(which: string, next: () => void): void {
  then = next;
  find<HTMLDialogElement>(which).close();
}
for (const box of document.querySelectorAll('dialog')) {
  box.addEventListener('close', () => {
    const next = then;
    then = () => undefined;
    next();
  });
  // The second half of a double click isn't meant for whatever's just opened under it.
  box.addEventListener('click', (event) => {
    if (event.detail < 2 || performance.now() - opened > DOUBLE) return;
    event.preventDefault();
    event.stopPropagation();
  }, { capture: true });
}
let memoFor = 0;
function showMemo(shift: number): void {
  memoFor = shift;
  showTitle();
  find('#memo-name').textContent = DAYS[shift]!.date;
  find('#memo-text').replaceChildren(...DAYS[shift]!.memo.map((text) => make('p', '', say(text))));
  find('#memo-rules').replaceChildren(...inForce(shift).filter(({ from }) => from === shift).map((rule) => make('li', '', make('i', '', String(rule.id)), make('b', '', `${rule.name}. `), say(rule.text))));
  open('#memo', '#memo-name');
}
find('#open-window').addEventListener('click', () => shut('#memo', () => begin(memoFor)));
find('#onward').addEventListener('click', () => shut('#report', after));
find('#again').addEventListener('click', () => {
  const shift = desk?.shift ?? 0;
  shut('#report', () => begin(shift));
});
find('#report-shut').addEventListener('click', () => shut('#report', goHome));

// Yours.
function showOwn(): void {
  const { mine } = file;
  const same = mine?.year === YEAR;
  find<HTMLTextAreaElement>('#own-line').value = same ? mine.line : '';
  find<HTMLInputElement>('#own-signed').value = same ? mine.name : '';
  find('#own-says').textContent = '';
  open('#own', '#own-name', finished(file) ? showLater : goHome);
}
function sign(granted: boolean): void {
  const line = find<HTMLTextAreaElement>('#own-line').value.replace(/\s+/g, ' ').trim();
  const name = find<HTMLInputElement>('#own-signed').value.trim();
  const says = find('#own-says');
  if (!line) {
    says.textContent = 'It’s blank. Even Norman wrote something.';
    find('#own-line').focus();
    return;
  }
  if (!name) {
    says.textContent = 'Regulation 2. It isn’t signed.';
    find('#own-signed').focus();
    return;
  }
  save({ ...file, mine: { year: YEAR, name, line, granted, kept: null } });
  sound.stamp(granted);
  shut('#own', showLater);
}
find<HTMLTextAreaElement>('#own-line').maxLength = LONGEST.line;
find<HTMLInputElement>('#own-signed').maxLength = LONGEST.name;
find('#own-grant').addEventListener('click', () => sign(true));
find('#own-refuse').addEventListener('click', () => sign(false));
find('#own-skip').addEventListener('click', () => shut('#own', showLater));

function showLater(): void {
  const outcomes = SHIFTS.flat().flatMap((who) => {
    const verdict = file.stamped[who.id];
    return who.later && verdict !== undefined ? [{ who, granted: verdict === 'granted', text: verdict === 'granted' ? who.later.yes : who.later.no }] : [];
  });
  find('#outcomes').replaceChildren(
    ...outcomes.map(({ who, granted, text }) => {
      const photo = make('div', 'photo');
      photo.innerHTML = portrait(who.look, true);
      const name = say(who.name);
      return make('li', granted ? 'granted' : 'refused', photo, make('p', '', make('b', '', name), ` ${say(text)}`), make('i', 'tag', granted ? 'Granted' : 'Refused'));
    }),
  );
  if (file.mine) {
    const { mine } = file;
    const photo = make('div', 'photo blank', '?');
    find('#outcomes').append(make('li', mine.granted ? 'granted' : 'refused', photo, make('p', '', make('b', '', mine.name), ` said: “${mine.line}” ${mine.granted ? `We’ll look in the drawer at the end of ${mine.year}, and ask.` : 'You refused your own. You’re harder on yourself than Miss Tring is.'}`), make('i', 'tag', mine.granted ? 'Granted' : 'Refused')));
  }
  document.body.dataset.stage = 'title';
  desk = null;
  open('#later', '#later-name');
}
find('#later-shut').addEventListener('click', () => shut('#later', goHome));
find('#read-later').addEventListener('click', showLater);

// The front desk.
function goHome(): void {
  showTitle();
  (document.querySelector<HTMLElement>('#days .now') ?? find('#days button')).focus({ preventScroll: true });
}
function showTitle(): void {
  clearTimeout(ring);
  desk = null;
  document.body.dataset.stage = 'title';
  document.body.classList.remove('decided');
  lookUp(false);
  teaDrawn = '';
  find('#days').replaceChildren(
    ...DAYS.map((day, shift) => {
      const [date] = day.date.split(' ');
      const best = file.best[shift];
      const button = make('button', 'leaf', make('span', '', 'Dec'), make('b', '', date!), make('small', '', file.open[shift] ? 'Carry on' : best !== undefined ? `${best} of ${SHIFTS[shift]!.length}` : unlocked(file, shift) ? 'Start' : 'Shut')) as HTMLButtonElement;
      button.type = 'button';
      button.disabled = !unlocked(file, shift);
      button.classList.toggle('now', !button.disabled && (file.open[shift] !== undefined || best === undefined));
      button.addEventListener('click', () => {
        sound.wake();
        if (file.open[shift]) begin(shift);
        else showMemo(shift);
      });
      return make('li', '', button);
    }),
  );
  const overtime = find('#overtime');
  overtime.hidden = !finished(file);
  overtime.textContent = file.overtime ? `Overtime (your best is ${file.overtime})` : 'Overtime: an endless queue';
  find('#read-later').hidden = !finished(file);
  showMine();
  showWall();
  showPerson(finished(file) ? NEW_YEAR : SHIFTS[0]![2]!.look, 'Somebody waiting', false);
}
function showMine(): void {
  const { mine } = file;
  const box = find('#mine');
  box.hidden = !mine;
  if (!mine) return;
  const parts: Node[] = [make('span', '', `Yours, for ${mine.year}`), make('b', '', mine.line)];
  if (due(mine, new Date())) {
    const ask = make('div', 'row');
    for (const kept of [true, false]) {
      const button = make('button', 'plain', kept ? 'I kept it' : 'I broke it');
      button.addEventListener('click', () => {
        save({ ...file, mine: { ...mine, kept } });
        sound.wake();
        sound.stamp(kept);
        showMine();
        find('#mine').focus();
      });
      ask.append(button);
    }
    parts.push(make('span', '', 'The drawer would like to know how that went.'), ask);
  } else if (mine.kept !== null) parts.push(make('em', '', mine.kept ? 'Kept. Miss Tring has underlined it.' : 'Broken. It happens to nearly everybody. Norman says hello.'));
  else if (!mine.granted) parts.push(make('em', '', 'Refused, by you.'));
  box.tabIndex = -1;
  box.replaceChildren(...parts);
}
find('#overtime').addEventListener('click', () => {
  sound.wake();
  begin(LAST_DAY, true);
});

find('#grant').addEventListener('click', (event) => meant(event) && decide('granted'));
find('#refuse').addEventListener('click', (event) => {
  if (!desk || desk.done || !meant(event)) return;
  if (desk.picked) return decide(desk.picked);
  if (narrow.matches) openRules();
  else {
    find('#rules-ask').textContent = 'Which one does it break? Pick it first.';
    if (!calm.matches) find('#rules').animate([{ translate: '0' }, { translate: '-7px' }, { translate: '7px' }, { translate: '0' }], { duration: 260 });
    find('#rules .rule').focus({ preventScroll: true });
  }
});
find('#next').addEventListener('click', (event) => {
  if (meant(event)) onward();
});
find('#leave').addEventListener('click', () => {
  if (desk?.overtime && desk.right > file.overtime) save({ ...file, overtime: desk.right });
  goHome();
});
addEventListener('keydown', (event) => {
  // Holding Enter down shouldn't stamp the whole queue.
  if (event.repeat && (event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLButtonElement) event.preventDefault();
  if (!desk || event.repeat || event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]')) return;
  if (event.key === 'Escape') shutRules();
  if (desk.done) return;
  if (lookingUp() && /^[gr]$/i.test(event.key)) return;
  const rule = inForce(desk.shift).find(({ id }) => String(id) === event.key);
  if (rule) pick(rule.id);
  else if (event.key.toLowerCase() === 'g') decide('granted');
  else if (event.key.toLowerCase() === 'r') find('#refuse').click();
}, { capture: true });

const speaker = find<HTMLButtonElement>('#sound');
sound.on = read(SOUND_AS) !== 'off';
speaker.setAttribute('aria-pressed', String(sound.on));
speaker.addEventListener('click', () => {
  sound.set(!sound.on);
  speaker.setAttribute('aria-pressed', String(sound.on));
  keep(SOUND_AS, sound.on ? 'on' : 'off');
  if (sound.on) sound.tick();
});
addEventListener('pointerdown', () => sound.wake(), { capture: true });
addEventListener('keydown', () => sound.wake(), { capture: true });
document.addEventListener('visibilitychange', () => sound.hush(document.hidden));

// The tea cools while you make your mind up, and only then.
setInterval(() => {
  if (!desk || desk.done || document.hidden || document.querySelector('dialog[open]')) return;
  desk.spent += 0.25;
  showTea();
  if (!desk.overtime) return;
  showWall();
  if (desk.spent >= desk.long) endOvertime(desk);
}, 250);

find('#title .crest').innerHTML = CREST;
addEventListener('pageshow', (event) => {
  if (!event.persisted || desk || document.querySelector('dialog[open]')) return;
  file = readFile(read(FILE_AS));
  showTitle();
});
showTitle();
