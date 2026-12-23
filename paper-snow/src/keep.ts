import { Look, PAPERS } from './papers';
import { layer, layers, pathData, RIM, unfolded, type Folds } from './shape';
import type { Sheet } from './flake';

/** Ways to take a snowflake with you: a picture, and a pattern to cut from real paper. */

const STEPS: Readonly<Record<Folds, readonly string[]>> = {
  4: ['Fold the circle in half.', 'Fold it in half again.', 'And once more, with the pattern on the outside.'],
  6: ['Fold the circle in half.', 'Fold that in thirds, one side to the front and one to the back.', 'Fold it in half, with the pattern on the outside.'],
  8: ['Fold the circle in half.', 'Fold it in half twice more.', 'Fold it one last time, with the pattern on the outside.'],
};

/** A page to print: one slice of the circle shows what to cut away, and dashed lines show the folds. */
export function pattern(sheet: Sheet): string {
  const { folds, paper } = sheet;
  const count = layers(folds);
  const slice = pathData([layer(paper, folds, 0)]);
  const step = Math.PI / folds;
  const spoke = (i: number): string => `M0 0L${(Math.sin(i * step) * RIM).toFixed(1)} ${(-Math.cos(i * step) * RIM).toFixed(1)}`;
  const edge = `M0 0L0 ${-RIM}A${RIM} ${RIM} 0 0 1 ${(Math.sin(step) * RIM).toFixed(1)} ${(-Math.cos(step) * RIM).toFixed(1)}Z`;
  const flake = unfolded(paper, folds) ?? Array.from({ length: count }, (_, i) => layer(paper, folds, i));
  return `
    <h2>A paper snowflake</h2>
    <svg class="sheet" viewBox="-1010 -1010 2020 2020" role="img" aria-label="The circle to cut out and fold">
      <circle r="${RIM}" fill="none" stroke="#000" stroke-width="4"/>
      <path d="${Array.from({ length: count }, (_, i) => spoke(i)).join('')}" fill="none" stroke="#777" stroke-width="2.5" stroke-dasharray="16 12"/>
      <path d="${edge}" fill="#b9b9b9"/>
      <path d="${slice}" fill="#fff" stroke="#000" stroke-width="4" stroke-linejoin="round"/>
    </svg>
    <div>
      <ol>
        <li>Cut out the circle.</li>
        ${STEPS[folds].map((text) => `<li>${text}</li>`).join('')}
        <li>Cut away the grey parts through every layer.</li>
        <li>Unfold it gently.</li>
      </ol>
      <svg class="flake" viewBox="-1010 -1010 2020 2020" role="img" aria-label="How it will look"><path d="${pathData(flake)}" fill="#444"/></svg>
    </div>`;
}

/** The snowflake on a square of winter sky. */
export function postcard(sheet: Sheet): Promise<Blob | null> {
  const size = 1400;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const pen = canvas.getContext('2d');
  if (!pen) return Promise.resolve(null);
  const night = PAPERS[sheet.colour]?.name === 'Starry night';
  const sky = pen.createLinearGradient(0, 0, 0, size);
  sky.addColorStop(0, night ? '#8dbbe4' : '#2f659f');
  sky.addColorStop(1, night ? '#fbd8c4' : '#6ea4d6');
  pen.fillStyle = sky;
  pen.fillRect(0, 0, size, size);
  const wide = size * 0.88;
  pen.drawImage(new Look(sheet).picture(wide), (size - wide) / 2, (size - wide) / 2);
  return new Promise((done) => canvas.toBlob(done, 'image/png'));
}
