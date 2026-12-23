import { CONFIG, type GameState } from '../core';
import { PALETTE } from './palette';
import { drawPanda } from './panda';
import { drawBamboo, drawHills, drawSky } from './scenery';

export interface Renderer {
  draw(state: GameState): void;
}

/** Smallest area of the world, in logical pixels, that is always visible. */
const MIN_VIEW = { width: 640, height: 480 };
const SLOPE_ANGLE = 0.16;
const BAMBOO_SPACING = 340;

export function createRenderer(canvas: HTMLCanvasElement): Renderer {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser does not support the 2D canvas.');

  /** Match the canvas to its displayed size and return the logical view. */
  function fit(context: CanvasRenderingContext2D) {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const scale = Math.min(width / MIN_VIEW.width, height / MIN_VIEW.height);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    return { width: width / scale, height: height / scale };
  }

  return {
    draw(state) {
      const view = fit(ctx);
      drawSky(ctx, view);
      drawHills(ctx, view, PALETTE.farHills, view.height * 0.55, state.distance * 0.08);
      drawHills(ctx, view, PALETTE.nearHills, view.height * 0.66, state.distance * 0.2 + 400);

      // From here on, the origin is the point on the slope under the panda,
      // x runs downhill and y points out of the snow (negative is up).
      const pandaX = view.width * 0.3;
      ctx.save();
      ctx.translate(pandaX, view.height * 0.68);
      ctx.rotate(SLOPE_ANGLE);

      const left = -pandaX - 200;
      const right = view.width - pandaX + 200;
      const first = Math.ceil((state.distance + left) / BAMBOO_SPACING);
      const last = Math.floor((state.distance + right) / BAMBOO_SPACING);
      for (let i = first; i <= last; i++) {
        ctx.save();
        ctx.translate(i * BAMBOO_SPACING - state.distance, 4);
        ctx.rotate(-SLOPE_ANGLE);
        drawBamboo(ctx, 110 + (Math.abs(i * 37) % 60));
        ctx.restore();
      }

      ctx.fillStyle = PALETTE.snow;
      ctx.fillRect(left, 0, right - left, view.height * 2);
      ctx.fillStyle = PALETTE.snowShade;
      ctx.fillRect(left, 0, right - left, 5);

      const radius = CONFIG.pandaRadius + state.snow;
      ctx.translate(0, -radius - state.height);
      if (state.phase === 'airborne') {
        ctx.rotate(-SLOPE_ANGLE);
        drawPanda(ctx, CONFIG.pandaRadius, true);
      } else {
        ctx.rotate(state.roll);
        ctx.fillStyle = PALETTE.snow;
        ctx.strokeStyle = PALETTE.snowShade;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        drawPanda(ctx, CONFIG.pandaRadius, false);
      }
      ctx.restore();
    },
  };
}
