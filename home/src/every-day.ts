import { doll } from '../../every-day/src/dolls';
import { circles, pane, tree } from '../../every-day/src/rooms';
import { SIZE, type Pen, type Scene } from './scene';

/** Robin, by the tree, with the clock going round and round. */
export class EveryDay implements Scene {
  /** Hours since midnight, more or less. */
  private hour = 8;
  private time = 0;
  private spun = 0;

  ground(x: number): number {
    return 344 + Math.sin(x / 60) * 4;
  }
  advance(seconds: number, lively: boolean): void {
    this.time += seconds;
    this.spun = Math.max(0, this.spun - seconds);
    // Eight in the morning until six at night, and then it's eight in the morning.
    this.hour += seconds * (this.spun > 0 ? -9 : lively ? 1.6 : 0.45);
    if (this.hour >= 18) this.hour = 8;
    if (this.hour < 8) this.hour = 18;
  }
  jolt(): void {
    this.spun = 1.2;
  }
  draw(pen: Pen): void {
    circles(pen, SIZE, SIZE, 84);
    pen.fillStyle = '#6d7a2b';
    pen.fillRect(0, 330, SIZE, 90);
    // The window, where the day goes by.
    pen.fillStyle = '#fff6e0';
    pen.fillRect(60, 100, 96, 100);
    pane(pen, (this.hour - 8) * 6, 68, 108, 80, 84);
    pen.fillStyle = '#fff6e0';
    pen.fillRect(105, 108, 6, 84);
    pen.fillRect(68, 147, 80, 6);

    // The clock.
    pen.fillStyle = '#7c2f1b';
    pen.beginPath();
    pen.arc(218, 112, 61, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = '#fff4da';
    pen.beginPath();
    pen.arc(218, 112, 51, 0, Math.PI * 2);
    pen.fill();
    pen.lineCap = 'round';
    pen.strokeStyle = '#35160d';
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      pen.lineWidth = i % 3 ? 3 : 6;
      pen.beginPath();
      pen.moveTo(218 + Math.sin(angle) * 40, 112 - Math.cos(angle) * 40);
      pen.lineTo(218 + Math.sin(angle) * 45, 112 - Math.cos(angle) * 45);
      pen.stroke();
    }
    for (const [turn, long, wide, colour] of [[this.hour / 12, 24, 8, '#35160d'], [this.hour, 37, 5, '#b8411a']] as const) {
      const angle = turn * Math.PI * 2;
      pen.strokeStyle = colour;
      pen.lineWidth = wide;
      pen.beginPath();
      pen.moveTo(218, 112);
      pen.lineTo(218 + Math.sin(angle) * long, 112 - Math.cos(angle) * long);
      pen.stroke();
    }

    tree(pen, 322, 352, 235, Math.sin(this.time * 9) * this.spun * 0.09, true, this.time);
    const beat = Math.sin(this.time * 2.4);
    doll(pen, 'you', { x: 196, y: 358, size: 218, mood: this.spun > 0 ? 'oh' : 'beam', lean: beat * 0.03, hop: Math.max(0, beat) * 5, hat: '#1f8a83' });
    doll(pen, 'dog', { x: 92, y: 362, size: 165, look: 1, hop: Math.max(0, -beat) * 4 });
  }
}
