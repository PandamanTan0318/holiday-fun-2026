import { ellipse, shape, trace, type Pen } from './draw';

/**
 * The sleigh, facing right, with its lantern at the origin: the lantern is what
 * plays each column. One unit is about the height of the conductor.
 */
export function drawSleigh(pen: Pen, stride: number, beat: number, santa: boolean): void {
  pen.lineCap = 'round';
  pen.lineJoin = 'round';

  // Reins first, behind everyone.
  pen.strokeStyle = '#e8b647';
  pen.lineWidth = 0.035;
  pen.beginPath();
  pen.moveTo(-0.55, -0.15);
  pen.quadraticCurveTo(1, 0.1, 2.95, -0.3);
  pen.stroke();

  for (let i = 1; i >= 0; i--) drawReindeer(pen, 1.05 + i * 1.35, 0.02 - i * 0.1, stride + i * 0.9, i === 1);

  // A conductor, who beats time.
  pen.fillStyle = '#2b4c7e';
  ellipse(pen, -0.85, -0.2, 0.3, 0.42);
  pen.strokeStyle = '#2b4c7e';
  pen.lineWidth = 0.15;
  const lift = -0.75 - 0.22 * beat;
  trace(pen, [[-0.75, -0.35], [-0.4, lift + 0.22]]);
  pen.stroke();
  pen.strokeStyle = '#fff8e6';
  pen.lineWidth = 0.035;
  trace(pen, [[-0.38, lift + 0.2], [-0.12, lift - 0.12]]);
  pen.stroke();
  pen.fillStyle = '#e9b48d';
  ellipse(pen, -0.83, -0.72, 0.19);
  pen.fillStyle = santa ? '#f7f2e8' : '#3a231a';
  if (santa) ellipse(pen, -0.76, -0.62, 0.18, 0.13);
  else ellipse(pen, -0.96, -0.68, 0.12, 0.16);
  shape(pen, santa ? '#c9382d' : '#e0a83c', [[-1.03, -0.8], [-0.62, -0.84], [-0.95, -1.2], [-1.24, -1.02]]);
  pen.fillStyle = '#fffaf0';
  pen.beginPath();
  pen.roundRect(-1.06, -0.88, 0.46, 0.11, 0.05);
  pen.fill();
  ellipse(pen, -1.25, -1.0, 0.075);
  pen.strokeStyle = '#d8412f';
  pen.lineWidth = 0.12;
  trace(pen, [[-1.02, -0.5], [-0.68, -0.49]]);
  pen.stroke();

  // The body of the sleigh and its load.
  pen.fillStyle = '#7a4a86';
  pen.beginPath();
  pen.roundRect(-1.78, -0.62, 0.42, 0.5, 0.04);
  pen.fill();
  pen.fillStyle = '#ffe08a';
  pen.fillRect(-1.61, -0.62, 0.07, 0.5);
  pen.fillStyle = '#2f7a5e';
  pen.fillRect(-1.42, -0.42, 0.32, 0.32);
  pen.fillStyle = '#c9382d';
  pen.beginPath();
  pen.moveTo(-2.02, -0.5);
  pen.quadraticCurveTo(-1.9, 0.32, -1.5, 0.34);
  pen.lineTo(-0.5, 0.34);
  pen.quadraticCurveTo(-0.12, 0.3, -0.1, -0.12);
  pen.quadraticCurveTo(-0.35, 0.02, -0.55, -0.12);
  pen.lineTo(-1.6, -0.12);
  pen.quadraticCurveTo(-1.8, -0.2, -2.02, -0.5);
  pen.fill();
  pen.strokeStyle = '#ffe08a';
  pen.lineWidth = 0.05;
  pen.beginPath();
  pen.moveTo(-1.72, 0.05);
  pen.quadraticCurveTo(-1.1, 0.2, -0.3, 0.05);
  pen.stroke();
  pen.lineWidth = 0.07;
  pen.beginPath();
  pen.moveTo(-1.85, 0.55);
  pen.lineTo(-0.2, 0.55);
  pen.quadraticCurveTo(0.12, 0.53, 0.1, 0.25);
  pen.moveTo(-1.4, 0.34);
  pen.lineTo(-1.45, 0.55);
  pen.moveTo(-0.6, 0.34);
  pen.lineTo(-0.55, 0.55);
  pen.stroke();

  pen.fillStyle = 'rgba(255,224,130,.35)';
  ellipse(pen, 0, 0, 0.34);
  pen.fillStyle = '#fff3c4';
  ellipse(pen, 0, 0, 0.12);
}

function drawReindeer(pen: Pen, x: number, y: number, stride: number, leader: boolean): void {
  pen.save();
  pen.translate(x, y);
  pen.strokeStyle = '#6d452c';
  pen.lineWidth = 0.09;
  const legs = [[-0.3, 0], [-0.2, 2.4], [0.28, 1.2], [0.38, 3.6]] as const;
  for (const [hip, phase] of legs) {
    const swing = Math.sin(stride + phase) * 0.28;
    trace(pen, [[hip, 0.1], [hip + swing * 0.5, 0.38], [hip + swing, 0.6]]);
    pen.stroke();
  }
  pen.fillStyle = '#8b5a38';
  ellipse(pen, 0.02, 0, 0.48, 0.23);
  shape(pen, '#8b5a38', [[0.25, -0.1], [0.45, 0.1], [0.74, -0.32], [0.55, -0.45]]);
  ellipse(pen, 0.72, -0.43, 0.2, 0.115, 0.25);
  pen.fillStyle = '#f3ead9';
  ellipse(pen, -0.47, -0.08, 0.09, 0.07);
  pen.strokeStyle = '#d9b98a';
  pen.lineWidth = 0.045;
  for (const lean of [0, -0.14]) {
    trace(pen, [[0.62 + lean, -0.5], [0.55 + lean, -0.78], [0.68 + lean, -0.95]]);
    pen.stroke();
    trace(pen, [[0.55 + lean, -0.76], [0.4 + lean, -0.92]]);
    pen.stroke();
  }
  pen.fillStyle = '#1c1518';
  ellipse(pen, 0.7, -0.47, 0.025);
  pen.fillStyle = leader ? '#ff4a3a' : '#2a1a14';
  ellipse(pen, 0.91, -0.38, leader ? 0.065 : 0.04);
  pen.strokeStyle = '#c9382d';
  pen.lineWidth = 0.07;
  trace(pen, [[0.44, -0.33], [0.58, -0.18]]);
  pen.stroke();
  pen.fillStyle = '#ffd45e';
  ellipse(pen, 0.52, -0.2, 0.05);
  pen.restore();
}

const COATS = ['#c23b2f', '#e0a83c', '#8c3a5a', '#2f6b5e'] as const;

/** A skater on the canal, standing on y = 0. */
export function drawSkater(pen: Pen, index: number, glide: number, facing: number): void {
  pen.save();
  pen.scale(facing, 1);
  pen.rotate(0.12);
  pen.lineCap = 'round';
  pen.strokeStyle = '#26202c';
  pen.lineWidth = 0.13;
  const kick = Math.sin(glide) * 0.3;
  trace(pen, [[0, -0.6], [0.06, -0.02]]);
  pen.stroke();
  trace(pen, [[0, -0.6], [-0.22 - kick * 0.5, -0.12 - Math.max(0, kick) * 0.4]]);
  pen.stroke();
  const coat = COATS[index % COATS.length] ?? COATS[0];
  shape(pen, coat, [[-0.13, -1.12], [0.13, -1.12], [0.24, -0.5], [-0.24, -0.5]]);
  pen.strokeStyle = coat;
  pen.lineWidth = 0.1;
  trace(pen, [[0.05, -1.02], [0.36, -0.82 + kick * 0.2]]);
  pen.stroke();
  pen.fillStyle = '#e8b48c';
  ellipse(pen, 0.02, -1.27, 0.14);
  pen.fillStyle = '#fff3d6';
  pen.beginPath();
  pen.arc(0.02, -1.3, 0.155, Math.PI, 0);
  pen.fill();
  pen.strokeStyle = '#fff3d6';
  pen.lineWidth = 0.08;
  trace(pen, [[-0.06, -1.1], [-0.36, -1.02 + kick * 0.15]]);
  pen.stroke();
  pen.restore();
}
