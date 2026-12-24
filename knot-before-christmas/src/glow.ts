/** Bulb colours, and a soft halo for each, painted once and then copied. */
export const COLOURS = ['#ff5148', '#ffc232', '#3fd27a', '#4ab8ff', '#ff7bd0'] as const;

const halos = new Map<string, HTMLCanvasElement>();

export function halo(colour: string): HTMLCanvasElement {
  let picture = halos.get(colour);
  if (!picture) {
    picture = document.createElement('canvas');
    picture.width = picture.height = 64;
    const pen = picture.getContext('2d');
    if (pen) {
      const fade = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
      fade.addColorStop(0, `${colour}cc`);
      fade.addColorStop(0.35, `${colour}55`);
      fade.addColorStop(1, `${colour}00`);
      pen.fillStyle = fade;
      pen.fillRect(0, 0, 64, 64);
    }
    halos.set(colour, picture);
  }
  return picture;
}
