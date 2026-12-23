import { CONFIG, type GameEvent, type GameState } from '../core';
import { Effects } from './effects';
import { PALETTE, skyAt } from './palette';
import { drawPanda, type PandaLook } from './panda';
import { hash } from './shapes';
import { drawBamboo, drawHills, drawPeaks, drawPines, drawSky, drawSnowfall } from './scenery';
import { drawSnowball } from './snowball';

export interface Renderer {
  /** Draw one frame. `events` are the ones that led to this state. */
  draw(state: GameState, events?: readonly GameEvent[]): void;
}

/** Smallest area of the world, in logical pixels, that is always visible. */
const MIN_VIEW = { width: 640, height: 480 };
const SLOPE_ANGLE = 0.16;
const BAMBOO_SPACING = 340;

export function createRenderer(canvas: HTMLCanvasElement): Renderer {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser does not support the 2D canvas.');
  const ctx: CanvasRenderingContext2D = context;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const effects = new Effects({ reducedMotion: () => motion.matches });
  let time = 0;
  let previous = performance.now();

  /** Match the canvas to its displayed size and return the logical view. */
  function fit() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const scale = Math.min(width / MIN_VIEW.width, height / MIN_VIEW.height);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    return { width: width / scale, height: height / scale };
  }

  return {
    draw(state, events = []) {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0, (now - previous) / 1000));
      previous = now;
      time += dt;
      const power = state.snow / CONFIG.maxSnow;
      for (const event of events) {
        if (event.type === 'burst') {
          effects.burst(state.distance, CONFIG.pandaRadius + event.snow, event.snow / CONFIG.maxSnow, event.points, CONFIG.speed);
        } else effects.land(state.distance, 0.5, CONFIG.speed);
      }
      if (state.phase === 'rolling') effects.spray(state.distance, power, CONFIG.speed, dt);
      effects.update(dt);

      const view = fit();
      const { distance } = state;
      drawSky(ctx, view, skyAt(distance), time);
      drawPeaks(ctx, view, view.height * 0.56, distance * 0.04);
      drawHills(ctx, view, PALETTE.nearHills, view.height * 0.66, distance * 0.14 + 400);
      drawPines(ctx, view, view.height * 0.66, distance * 0.14 + 400);

      // From here on, the origin is the point on the slope under the panda,
      // x runs downhill and y points out of the snow (negative is up).
      const pandaX = view.width * 0.3;
      const left = -pandaX - 200;
      const right = view.width - pandaX + 200;
      const camera = effects.camera;
      ctx.save();
      ctx.translate(pandaX + camera.x, view.height * 0.68 + camera.y);
      ctx.rotate(SLOPE_ANGLE + camera.angle);

      const first = Math.ceil((distance + left) / BAMBOO_SPACING);
      const last = Math.floor((distance + right) / BAMBOO_SPACING);
      for (let i = first; i <= last; i++) {
        ctx.save();
        ctx.translate(i * BAMBOO_SPACING - distance, 4);
        ctx.rotate(-SLOPE_ANGLE);
        drawBamboo(ctx, 100 + hash(i) * 60, Math.sin(time * 1.6 + i) * 0.02);
        ctx.restore();
      }

      drawSnow(left, right, view.height);
      drawHero(state, power);
      effects.particles.draw(ctx, distance);
      drawLabels(distance);
      ctx.restore();

      drawSnowfall(ctx, view, distance, time);
      if (effects.flash > 0) {
        ctx.fillStyle = `rgb(255 255 255 / ${effects.flash * 100}%)`;
        ctx.fillRect(0, 0, view.width, view.height);
      }
    },
  };

  function drawSnow(left: number, right: number, depth: number): void {
    const fill = ctx.createLinearGradient(0, 0, 0, depth * 0.45);
    fill.addColorStop(0, PALETTE.snow);
    fill.addColorStop(1, PALETTE.snowDeep);
    ctx.fillStyle = fill;
    ctx.fillRect(left, 0, right - left, depth * 2);
    ctx.fillStyle = PALETTE.snowShade;
    ctx.fillRect(left, 0, right - left, 4);
  }

  function drawHero(state: GameState, power: number): void {
    const radius = CONFIG.pandaRadius + state.snow;
    const { x, y } = effects.squash;
    // Contact shadow, which shrinks as the panda climbs.
    const lift = Math.min(1, state.height / 220);
    ctx.fillStyle = `rgb(90 110 160 / ${(1 - lift * 0.7) * 35}%)`;
    ctx.beginPath();
    ctx.ellipse(0, 4, radius * (0.9 - lift * 0.4), 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, -state.height);
    ctx.scale(x, y);
    ctx.translate(0, -radius);
    if (state.phase === 'airborne') {
      const look: PandaLook = { pose: 'flying', joy: 1, time };
      ctx.rotate(-SLOPE_ANGLE - state.verticalSpeed * 0.0005);
      drawPanda(ctx, CONFIG.pandaRadius, look);
    } else {
      drawSnowball(ctx, radius, state.roll, SLOPE_ANGLE);
      ctx.rotate(state.roll);
      drawPanda(ctx, CONFIG.pandaRadius, { pose: 'tucked', joy: power, time });
    }
    ctx.restore();
  }

  function drawLabels(distance: number): void {
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    for (const label of effects.labels) {
      const t = label.age / label.life;
      const grow = Math.min(1, label.age / 0.12);
      ctx.save();
      ctx.globalAlpha = Math.min(1, (1 - t) * 3);
      ctx.translate(label.x - distance, -label.y - t * 60);
      ctx.rotate(-SLOPE_ANGLE);
      ctx.font = `900 ${label.size * (0.5 + grow * 0.5)}px ui-rounded, 'Trebuchet MS', system-ui, sans-serif`;
      ctx.strokeStyle = PALETTE.pandaBlack;
      ctx.lineWidth = 6;
      ctx.strokeText(label.text, 0, 0);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillText(label.text, 0, 0);
      ctx.restore();
    }
  }
}
