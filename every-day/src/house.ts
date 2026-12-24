import { PEOPLE, ROOMS, dark, here, squeaking, where, type Day, type Room, type Who } from './day';
import { LOOKS, doll, type Doll, type Mood, type Pen } from './dolls';
import { BOXES, FLOOR, HIGH, WIDE, backdrop, dressing } from './rooms';

const HATS = ['#e23d28', '#f2b62f', '#2f9e7a', '#7a4fb3', '#e8772a'] as const;
const TALL = 124;

export function mood(who: Who, day: Day): Mood {
  const { t } = day;
  switch (who) {
    case 'mum':
      return t >= 34 && t < 40 && day.eaten ? 'cross' : t >= 40 ? (day.gift ? 'beam' : 'glare') : 'happy';
    case 'dad':
      return t < 6 || (t >= 55 && t < 58) ? 'asleep' : day.played === 'game' && t >= 48 ? 'cross' : t >= 40 && !day.gift && t < 44 ? 'oh' : 'happy';
    case 'gran':
      return day.teethIn ? (t >= 16 && t < 27 ? 'asleep' : 'beam') : 'flat';
    case 'holly':
      return day.met !== null && t >= day.met ? 'beam' : t < 20 ? 'flat' : 'cross';
    case 'noel':
      return t >= 45 && t < 58 ? 'asleep' : 'beam';
    case 'clive':
      return day.played === 'game' && t >= 48 ? 'cross' : 'happy';
    case 'kev':
      return day.met !== null ? 'beam' : 'flat';
    case 'dog':
      return t >= 40 && !squeaking(day) ? 'asleep' : 'happy';
    case 'pym':
      return day.thanked ? 'beam' : 'flat';
  }
}

interface Spot {
  x: number;
  y: number;
  shown: number;
}

/** The doll’s house with its front off. Only the room you’re in is lit. */
export class House {
  private readonly pen: Pen;
  private readonly still = document.createElement('canvas');
  private readonly spots = new Map<Doll, Spot>();
  private readonly glow = new Map<Room, number>();
  private scale = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.pen = canvas.getContext('2d')!;
  }

  /** Makes the canvas as sharp as its place on the page. */
  fit(): void {
    const wide = Math.round(this.canvas.clientWidth * Math.min(devicePixelRatio || 1, 2));
    if (wide === 0 || (wide === this.canvas.width && this.scale > 0)) return;
    this.canvas.width = wide;
    this.canvas.height = Math.round((wide * HIGH) / WIDE);
    this.scale = wide / WIDE;
    this.repaint();
  }
  /** What never moves is painted once. */
  repaint(): void {
    if (!this.scale) return;
    this.still.width = this.canvas.width;
    this.still.height = this.canvas.height;
    const pen = this.still.getContext('2d')!;
    pen.scale(this.scale, this.scale);
    // Snow for it all to stand on.
    pen.fillStyle = '#dfe8f3';
    pen.beginPath();
    pen.roundRect(8, 640, WIDE - 16, HIGH - 646, 26);
    pen.fill();
    // The roof, and the walls.
    pen.fillStyle = '#7c2f1b';
    pen.beginPath();
    pen.moveTo(150, 8);
    pen.lineTo(WIDE - 150, 8);
    pen.lineTo(WIDE - 2, 214);
    pen.lineTo(2, 214);
    pen.fill();
    pen.fillStyle = '#5a2214';
    for (const x of [214, 700]) pen.fillRect(x, 0, 46, 24);
    pen.fillStyle = '#fbf6ff';
    pen.beginPath();
    pen.roundRect(140, 0, WIDE - 280, 16, 8);
    pen.fill();
    pen.fillStyle = '#8f3d22';
    pen.fillRect(20, 204, WIDE - 40, 462);
    pen.fillStyle = '#6a2a17';
    pen.fillRect(14, 654, WIDE - 28, 14);
    for (const room of ROOMS) {
      const { x, y, w, h } = BOXES[room];
      pen.save();
      pen.translate(x, y);
      clip(pen, room);
      backdrop(pen, room, w, h);
      pen.restore();
    }
  }

  private aims(day: Day): Map<Doll, Spot> {
    const aims = new Map<Doll, Spot>();
    for (const room of ROOMS) {
      const dolls: Doll[] = PEOPLE.filter((who) => where(who, day) === room);
      if (day.you === room) dolls.splice(Math.ceil(dolls.length / 2), 0, 'you');
      const { x, y, w, h } = BOXES[room];
      const [from, wide] = room === 'attic' ? [300, 260] : room === 'pym' ? [106, 170] : room === 'living' && dolls.length < 6 ? [66, w - 70] : [6, w - 12];
      dolls.forEach((who, i) => aims.set(who, { x: x + from + (wide * (i + 1)) / (dolls.length + 1), y: y + h - FLOOR + (who === 'dog' || who === 'noel' ? 9 : who === 'you' ? 6 : 2), shown: 1 }));
    }
    return aims;
  }

  /** `memories` are the people you know are elsewhere, as far as you know. */
  draw(day: Day, memories: ReadonlyMap<Who, Room>, time: number, spent: number, calm: boolean): void {
    this.fit();
    if (!this.scale) return;
    const { pen } = this;
    const quick = calm ? 1 : 1 - Math.exp(-spent * 9);
    const present = new Set<Doll>([...here(day), 'you']);
    const aims = this.aims(day);
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, this.canvas.width, this.canvas.height);
    pen.drawImage(this.still, 0, 0);
    pen.setTransform(this.scale, 0, 0, this.scale, 0, 0);

    for (const room of ROOMS) {
      const { x, y, w, h } = BOXES[room];
      const mine = day.you === room;
      const glow = this.glow.get(room) ?? (mine ? 1 : 0);
      const now = glow + ((mine ? 1 : 0) - glow) * quick;
      this.glow.set(room, now);
      pen.save();
      pen.translate(x, y);
      clip(pen, room);
      dressing(pen, room, day, h, time, mine);
      const outdoors = room === 'path' || room === 'garden' || room === 'pym';
      const night = day.t >= 52 ? 1 : day.t >= 46 ? 0.5 : 0;
      const off = outdoors ? 0.3 + night * 0.25 : 0.66;
      const on = outdoors ? night * 0.34 : dark(day) ? 0.55 : 0;
      const shade = off + (on - off) * now;
      if (shade > 0.01) {
        const spot = this.spots.get('you');
        if (mine && on > 0 && spot) {
          const light = pen.createRadialGradient(spot.x - x, spot.y - y - 50, 16, spot.x - x, spot.y - y - 50, 190);
          light.addColorStop(0, 'rgb(20 10 45 / 0)');
          light.addColorStop(1, `rgb(20 10 45 / ${Math.min(1, shade + 0.25)})`);
          pen.fillStyle = light;
        } else pen.fillStyle = `rgb(28 14 50 / ${shade})`;
        pen.fillRect(0, 0, w, h);
      }
      if (room === 'pym') {
        // Her window’s always lit.
        const warm = pen.createRadialGradient(151, h - FLOOR - 78, 4, 151, h - FLOOR - 78, 70);
        warm.addColorStop(0, '#ffdf9a88');
        warm.addColorStop(1, '#ffdf9a00');
        pen.fillStyle = warm;
        pen.fillRect(0, 0, w, h);
      }
      pen.restore();
    }

    // The people you only remember.
    const rooms = new Map<Room, Who[]>();
    for (const [who, room] of memories) rooms.set(room, [...(rooms.get(room) ?? []), who]);
    for (const [room, people] of rooms) {
      const { x, y, w, h } = BOXES[room];
      people.forEach((who, i) => {
        const [from, wide] = room === 'attic' ? [300, 260] : [6, w - 12];
        doll(pen, who, { x: x + from + (wide * (i + 1)) / (people.length + 1), y: y + h - FLOOR, size: TALL * 0.92, memory: true });
      });
    }

    const lineup = [...aims].sort(([a], [b]) => height(b) - height(a));
    const about = day.you;
    const box = BOXES[about];
    for (const [who, aim] of lineup) {
      const spot = this.spots.get(who) ?? { ...aim, shown: present.has(who) ? 1 : 0 };
      const far = Math.hypot(aim.x - spot.x, aim.y - spot.y);
      if (who === 'you' || far < 240) {
        spot.x += (aim.x - spot.x) * quick;
        spot.y += (aim.y - spot.y) * quick;
      } else {
        // Nobody walks through walls where they can be seen.
        spot.x = aim.x;
        spot.y = aim.y;
        spot.shown = 0;
      }
      spot.shown += ((present.has(who) ? 1 : 0) - spot.shown) * quick;
      this.spots.set(who, spot);
      if (spot.shown < 0.03) continue;
      const beat = calm ? 0 : Math.sin(time * 2.2 + spot.x * 0.05);
      const face = who === 'you' ? 'happy' : mood(who, day);
      pen.save();
      pen.globalAlpha = spot.shown;
      if (who !== 'you' && !present.has(who)) pen.globalAlpha *= 0.5;
      pen.fillStyle = '#00000030';
      pen.beginPath();
      pen.ellipse(spot.x, spot.y + 1, 24, 5, 0, 0, Math.PI * 2);
      pen.fill();
      const middle = box.x + box.w / 2;
      doll(pen, who, {
        x: spot.x,
        y: spot.y,
        size: TALL,
        mood: who === 'you' && day.chocolates >= 3 ? 'oh' : face,
        look: who === 'you' ? 0 : Math.sign(middle - spot.x) * 0.8,
        lean: face === 'asleep' ? 0 : beat * 0.018,
        hop: (who === 'you' ? Math.min(26, far * 0.16) : 0) + (calm ? 0 : Math.max(0, beat) * (face === 'beam' ? 4 : 1.5)),
        ...(day.t >= 35 && who !== 'dog' && who !== 'kev' && who !== 'pym' && !(who === 'holly' && day.met === null) ? { hat: HATS[(PEOPLE as readonly Doll[]).indexOf(who) + 1] ?? HATS[0] } : {}),
        ...(who === 'dog' && day.hat ? { hat: '#7a4fb3' } : {}),
        ...(who === 'gran' && !day.teethIn ? { teeth: 'none' as const } : {}),
        round: who === 'dog' && day.eaten && day.t >= 33,
        green: who === 'you' && day.chocolates >= 3,
        pyjamas: who === 'you' && !day.up,
      });
      pen.restore();
    }
    for (const who of this.spots.keys()) if (!aims.has(who)) this.spots.delete(who);
    // A lit edge, so you can find yourself.
    pen.strokeStyle = '#ffe08a';
    pen.lineWidth = 6;
    pen.beginPath();
    outline(pen, about);
    pen.stroke();
  }
}
const height = (who: Doll): number => (who === 'dog' ? 0.4 : LOOKS[who].tall);

function outline(pen: Pen, room: Room): void {
  const { x, y, w, h } = BOXES[room];
  if (room !== 'attic') return pen.roundRect(x, y, w, h, 5);
  pen.moveTo(x + 112, y);
  pen.lineTo(x + w - 112, y);
  pen.lineTo(x + w, y + h);
  pen.lineTo(x, y + h);
  pen.closePath();
}
function clip(pen: Pen, room: Room): void {
  const { x, y } = BOXES[room];
  pen.beginPath();
  pen.save();
  pen.translate(-x, -y);
  outline(pen, room);
  pen.restore();
  pen.clip();
}
