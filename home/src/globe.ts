import { SIZE, type Pen, type Scene } from './scene';
import { Snow } from './snow';

/** The canvas, in units that `.globe` in style.css matches: 240 by 262. */
const WIDE = 240;
const TALL = 262;
const GLASS = { x: 120, y: 108, r: 104 } as const;
const HARD_SHAKE = 0.9;

/** One snow globe: the scene, its loose snow, the glass and the stand. */
export class Globe {
  lively = false;
  private readonly pen: Pen | null;
  private readonly snow: Snow;
  /** How far the globe is pulled sideways, in glass radii. It springs back. */
  private pull = 0;
  private speed = 0;
  private held = false;
  private effort = 0;
  /** Whether it is on the screen. The page can hold more globes than a phone could draw at once. */
  private seen = true;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly scene: Scene,
  ) {
    this.pen = canvas.getContext('2d');
    this.snow = new Snow(120, (x) => (scene.ground((x + 1) * (SIZE / 2)) / SIZE) * 2 - 1);
  }

  /** Move the water. `x` and `y` are in CSS pixels. */
  stir(x: number, y: number): void {
    const radius = (this.canvas.clientWidth * GLASS.r) / WIDE || 1;
    this.shake(x / radius, y / radius);
  }

  /** Drag the globe itself to `x` CSS pixels from its place. */
  hold(x: number): void {
    const radius = (this.canvas.clientWidth * GLASS.r) / WIDE || 1;
    // Harder to pull the further it goes, so that it stays on the shelf.
    const pull = Math.tanh(x / radius) * 0.22;
    this.held = true;
    this.pull = pull;
    this.speed = 0;
  }

  letGo(): void {
    this.held = false;
  }

  private shake(x: number, y: number): void {
    this.snow.shake(x, y);
    this.effort += Math.hypot(x, y);
    if (this.effort > HARD_SHAKE * 3) {
      this.effort = 0;
      this.scene.jolt();
    }
  }

  advance(seconds: number): void {
    if (!this.seen) return;
    this.effort *= Math.exp(-1.6 * seconds);
    if (!this.held) {
      this.speed += (-this.pull * 260 - this.speed * 7) * seconds;
      this.pull += this.speed * seconds;
    }
    this.snow.advance(seconds);
    this.scene.advance(seconds, this.lively);
  }

  draw(): void {
    const { pen, canvas } = this;
    const { top, bottom } = canvas.getBoundingClientRect();
    this.seen = bottom > 0 && top < innerHeight;
    if (!pen || !this.seen) return;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (!width || !height) return;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    pen.setTransform(width / WIDE, 0, 0, height / TALL, 0, 0);
    pen.clearRect(0, 0, WIDE, TALL);
    pen.save();
    // It rocks on its foot. The canvas has little room, so it leans more than it slides.
    pen.translate(WIDE / 2, TALL - 6);
    pen.rotate(this.pull * 0.16);
    pen.translate(-WIDE / 2, -(TALL - 6));
    this.drawGlass(pen, width / WIDE);
    drawStand(pen, this.scene.nicks ?? 0);
    this.scene.stamp?.(pen);
    pen.restore();
  }

  private drawGlass(pen: Pen, scale: number): void {
    const { x, y, r } = GLASS;
    pen.save();
    pen.beginPath();
    pen.arc(x, y, r, 0, Math.PI * 2);
    pen.clip();
    pen.translate(x - r, y - r);
    const unit = (r * 2) / SIZE;
    pen.scale(unit, unit);
    this.scene.draw(pen, scale * unit);
    pen.fillStyle = this.scene.flakes ?? '#fff';
    for (const flake of this.snow.flakes) {
      if (flake.resting) continue;
      pen.globalAlpha = 0.5 + flake.size * 0.5;
      pen.beginPath();
      pen.arc((flake.x + 1) * (SIZE / 2), (flake.y + 1) * (SIZE / 2), 1 + flake.size * 2.3, 0, Math.PI * 2);
      pen.fill();
    }
    pen.restore();

    // Thick glass: darker round the edge, with the lamp reflected at the top left.
    const edge = pen.createRadialGradient(x, y, r * 0.72, x, y, r);
    edge.addColorStop(0, 'rgb(24 20 60 / 0%)');
    edge.addColorStop(0.8, 'rgb(24 20 60 / 22%)');
    edge.addColorStop(1, 'rgb(24 20 60 / 62%)');
    pen.fillStyle = edge;
    pen.beginPath();
    pen.arc(x, y, r, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = 'rgb(255 250 235 / 42%)';
    pen.beginPath();
    pen.arc(x, y, r * 0.92, Math.PI * 1.08, Math.PI * 1.42);
    // Back along a flatter curve, so that the highlight tapers at both ends.
    pen.quadraticCurveTo(
      x + Math.cos(Math.PI * 1.25) * r * 0.86,
      y + Math.sin(Math.PI * 1.25) * r * 0.86,
      x + Math.cos(Math.PI * 1.08) * r * 0.92,
      y + Math.sin(Math.PI * 1.08) * r * 0.92,
    );
    pen.fill();
    pen.beginPath();
    pen.ellipse(x - r * 0.1, y - r * 0.89, 7, 2.6, -0.1, 0, Math.PI * 2);
    pen.fill();
    pen.strokeStyle = 'rgb(255 214 150 / 55%)';
    pen.lineWidth = 1.6;
    pen.lineCap = 'round';
    pen.beginPath();
    pen.arc(x, y, r * 0.95, 0.12, 0.72);
    pen.stroke();
  }
}

/** A turned walnut stand with a brass collar, and a brass plate for the name. */
function drawStand(pen: Pen, nicks: number): void {
  const wood = pen.createLinearGradient(24, 0, 216, 0);
  wood.addColorStop(0, '#3b1c15');
  wood.addColorStop(0.3, '#82492c');
  wood.addColorStop(0.62, '#6a3824');
  wood.addColorStop(1, '#2e1511');
  pen.fillStyle = wood;
  pen.beginPath();
  pen.moveTo(58, 200);
  pen.lineTo(182, 200);
  pen.bezierCurveTo(186, 212, 206, 210, 210, 250);
  pen.lineTo(30, 250);
  pen.bezierCurveTo(34, 210, 54, 212, 58, 200);
  pen.fill();
  pen.beginPath();
  pen.roundRect(22, 247, 196, 12, 4);
  pen.fill();
  pen.fillStyle = 'rgb(255 214 170 / 22%)';
  pen.fillRect(26, 247.5, 188, 1.6);
  pen.fillStyle = 'rgb(22 8 5 / 48%)';
  for (let i = 0; i < nicks; i++) pen.fillRect(55 + (i * 128) / Math.max(1, nicks - 1), 256.2, 1.5, 2.8);

  const brass = pen.createLinearGradient(40, 0, 200, 0);
  brass.addColorStop(0, '#a8752c');
  brass.addColorStop(0.32, '#ffe7a6');
  brass.addColorStop(0.6, '#e2b45c');
  brass.addColorStop(1, '#94631f');
  pen.fillStyle = brass;
  pen.beginPath();
  pen.roundRect(52, 192, 136, 10, 5);
  pen.fill();

  pen.fillStyle = 'rgb(30 10 8 / 45%)';
  pen.beginPath();
  pen.roundRect(40, 217, 160, 31, 5);
  pen.fill();
  pen.fillStyle = '#eec878';
  pen.beginPath();
  pen.roundRect(40, 215.5, 160, 30.5, 5);
  pen.fill();
  pen.strokeStyle = '#fff0c4';
  pen.lineWidth = 0.9;
  pen.beginPath();
  pen.roundRect(42.5, 218, 155, 25.5, 3.5);
  pen.stroke();
}
