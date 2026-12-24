import { canRollThrough, CONFIG, type GameEvent, type GameState, type OutfitId, type Phase, zoneAt } from '../core';
import { Effects, labelX } from './effects';
import { framingFor } from './framing';
import { drawFurthestFlag, drawGap, drawPickup, drawRock } from './hazards';
import { OUTFIT_LOOKS } from './outfits';
import { PALETTE, skyAt } from './palette';
import { drawPanda, type Pose } from './panda';
import { ellipse } from './shapes';
import { drawCrowd, drawGrowth, drawHills, drawPeaks, drawSky, drawSnowfall, drawWind, HILL_SPEED } from './scenery';
import { drawSnowball } from './snowball';
import { rushFor, tensionFor } from './tension';
import { LEDGE_DEPTH, tumbleFor } from './wreck';

export interface Renderer {
  /** Draw one frame. `events` are the ones that led to this state. */
  draw(state: GameState, events?: readonly GameEvent[]): void;
}

const SLOPE_ANGLE = 0.16;
/** The panda is drawn this much bigger on the title screen. */
const TITLE_ZOOM = 2.3;
/** How far back the track in the snow is kept. */
const TRACK_LENGTH = 900;

const POSES: Record<Exclude<Phase, 'rolling'>, Pose> = {
  ready: 'waving',
  airborne: 'flying',
  wrecked: 'dizzy',
};

/** `outfit` says what the panda wears just now. */
export function createRenderer(canvas: HTMLCanvasElement, outfit: () => OutfitId = () => 'red-scarf'): Renderer {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser does not support the 2D canvas.');
  const ctx: CanvasRenderingContext2D = context;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const effects = new Effects({ reducedMotion: () => motion.matches });
  let time = 0;
  let previous = performance.now();
  let zoom = TITLE_ZOOM;
  /** How excited the crowd is, 0 to 1. A big burst sets them off. */
  let cheer = 0;
  /** How hard it is snowing, 0 to 1. */
  let blizzard = 0;
  /** Highest point of the current flight, which decides how hard it lands. */
  let peak = 0;
  /** Where the best earlier run ended. Core moves its own as soon as a run ends. */
  let flagAt = 0;
  /** Stretches of slope that the ball has rolled over, for its track. */
  let track: { from: number; to: number }[] = [];

  /** Match the canvas to its displayed size and return the logical view. */
  function fit() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const framing = framingFor(width, height);
    const scale = Math.min(width / framing.minWidth, height / framing.minHeight);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    return { width: width / scale, height: height / scale, framing };
  }

  return {
    draw(state, events = []) {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0, (now - previous) / 1000));
      previous = now;
      if (!state.paused) {
        time += dt;
        for (const event of events) react(event, state);
        follow(state, dt);
        effects.update(dt);
      }

      const view = fit();
      const { framing } = view;
      const { distance } = state;
      // 1 on the title screen, easing to 0 as a run starts.
      const title = (zoom - 1) / (TITLE_ZOOM - 1);
      drawSky(ctx, view, skyAt(distance), time);
      drawPeaks(ctx, view, view.height * (framing.ground - 0.12), distance * 0.04);
      const ridge = view.height * (framing.ground - 0.02);
      const hills = distance * HILL_SPEED;
      drawHills(ctx, view, PALETTE.nearHills, ridge, hills);
      drawGrowth(ctx, view, ridge, hills);
      drawCrowd(ctx, view, ridge, hills, motion.matches ? 0 : cheer, time);

      // From here on, the origin is the point on the slope under the panda,
      // x runs downhill and y points out of the snow (negative is up).
      const pandaX = view.width * (framing.pandaX + (0.5 - framing.pandaX) * title);
      const left = -pandaX - 200;
      const right = view.width - pandaX + 200;
      const camera = effects.camera;
      ctx.save();
      ctx.translate(pandaX + camera.x, view.height * framing.ground + camera.y);
      ctx.rotate(SLOPE_ANGLE + camera.angle);

      const moving = state.phase === 'rolling' || state.phase === 'airborne';
      if (moving && !motion.matches) drawWind(ctx, left, right, distance, rushFor(state));
      drawSnow(left, right, view.height);
      drawTrack(distance);
      drawCourse(state, left, right, view.height);
      // The panda is the star, so nothing is drawn in front of it.
      effects.particles.draw(ctx, distance);
      drawLabels(distance, -pandaX);
      drawHero(state);
      ctx.restore();

      drawSnowfall(ctx, view, distance, time, blizzard);
      if (effects.flash > 0) {
        ctx.fillStyle = `rgb(255 255 255 / ${effects.flash * 100}%)`;
        ctx.fillRect(0, 0, view.width, view.height);
      }
    },
  };

  function react(event: GameEvent, state: GameState): void {
    const { distance, speed, height, course } = state;
    switch (event.type) {
      case 'start':
        effects.reset();
        track = [];
        flagAt = state.bestDistance;
        break;
      case 'burst':
        cheer = Math.max(cheer, 0.3 + (event.snow / CONFIG.maxSnow) * 0.7);
        effects.burst(distance, CONFIG.pandaRadius + event.snow, event.snow / CONFIG.maxSnow, event.points, speed);
        break;
      case 'land':
        effects.land(distance, Math.min(1, peak / 180), speed);
        break;
      case 'crush': {
        const rock = course.hazards.find((hazard) => hazard.id === event.hazardId);
        effects.crush(rock ? rock.at + rock.width / 2 : distance, `+${event.points}`, speed);
        break;
      }
      case 'catch':
        effects.catchBamboo(distance, height + CONFIG.pandaRadius, `Combo x${event.combo}`);
        break;
      case 'crash':
        effects.crash(distance, CONFIG.pandaRadius + event.lostSnow, event.lostSnow / CONFIG.maxSnow);
        break;
      case 'golden':
        effects.golden(distance, height + CONFIG.pandaRadius);
        break;
      case 'closeCall':
        effects.label(`Close call +${event.points}`, distance - 40, 30, 26);
        break;
      case 'comboLost':
        effects.label('Combo lost', distance, 90, 20, false);
    }
  }

  /** Keep the track, the spray and the title zoom up to date. */
  function follow(state: GameState, dt: number): void {
    const target = state.phase === 'ready' ? TITLE_ZOOM : 1;
    zoom = motion.matches ? target : target + (zoom - target) * Math.exp(-dt * 7);
    // Snow falls thickest among the crevasses.
    const storm = zoneAt(state.distance) === 'crevasses' && !motion.matches ? 1 : 0;
    blizzard += (storm - blizzard) * (1 - Math.exp(-dt * 0.8));
    cheer = Math.max(0, cheer - dt * 0.45);
    peak = state.phase === 'airborne' ? Math.max(peak, state.height) : 0;
    if (state.phase !== 'rolling') return;

    effects.spray(state.distance, state.snow / CONFIG.maxSnow, state.speed, dt);
    const last = track.at(-1);
    if (last && state.distance - last.to < 60) last.to = state.distance;
    else track.push({ from: state.distance, to: state.distance });
    track = track.filter((stretch) => stretch.to > state.distance - TRACK_LENGTH);
  }

  function drawTrack(distance: number): void {
    ctx.fillStyle = PALETTE.snowDeep;
    for (const { from, to } of track) {
      const start = Math.max(from, distance - TRACK_LENGTH) - distance;
      ctx.beginPath();
      ctx.roundRect(start - 10, 1, to - distance - start + 20, 7, 4);
      ctx.fill();
    }
  }

  function drawCourse(state: GameState, left: number, right: number, depth: number): void {
    const { hazards, bamboo } = state.course;
    for (const hazard of hazards) {
      const x = hazard.at - state.distance;
      if (x > right || x + hazard.width < left) continue;
      ctx.save();
      ctx.translate(x, 0);
      if (hazard.kind === 'gap') {
        drawGap(ctx, hazard, depth);
        if (state.wreck?.hazardId === hazard.id) {
          ellipse(ctx, PALETTE.snowShade, hazard.width / 2, LEDGE_DEPTH + 10, hazard.width * 0.44, 14);
        }
      } else drawRock(ctx, hazard, canRollThrough(state.snow, hazard));
      ctx.restore();
    }
    if (flagAt > 0 && Math.abs(flagAt - state.distance) < right - left) {
      ctx.save();
      ctx.translate(flagAt - state.distance, 0);
      ctx.rotate(-SLOPE_ANGLE);
      drawFurthestFlag(ctx, time);
      ctx.restore();
    }
    for (const shoot of bamboo) {
      const x = shoot.at - state.distance;
      if (x > right || x < left) continue;
      ctx.save();
      ctx.translate(x, -shoot.height);
      ctx.rotate(-SLOPE_ANGLE);
      drawPickup(ctx, shoot, time);
      ctx.restore();
    }
  }

  function drawSnow(left: number, right: number, depth: number): void {
    const fill = ctx.createLinearGradient(0, 0, 0, depth * 0.45);
    fill.addColorStop(0, PALETTE.snow);
    fill.addColorStop(1, PALETTE.snowDeep);
    ctx.fillStyle = fill;
    ctx.fillRect(left, 0, right - left, depth * 2);
    ctx.fillStyle = PALETTE.snowShade;
    ctx.fillRect(left, 0, right - left, 4);
  }

  function drawHero(state: GameState): void {
    const radius = CONFIG.pandaRadius + state.snow;
    const squash = effects.squash;
    const tumble = tumbleFor(state);
    const height = state.height + tumble.y;
    const overGap = state.course.hazards.some(
      ({ kind, at, width }) => kind === 'gap' && state.distance > at && state.distance < at + width,
    );
    if (height >= 0 && !overGap) {
      // Contact shadow, which shrinks as the panda climbs.
      const lift = Math.min(1, height / 220);
      const shadow = `rgb(90 110 160 / ${(1 - lift * 0.7) * 35}%)`;
      ellipse(ctx, shadow, tumble.x, 4, radius * zoom * (0.9 - lift * 0.4), 6);
    }

    ctx.save();
    ctx.translate(tumble.x, -height);
    ctx.scale(squash.x * zoom, squash.y * zoom);
    ctx.translate(0, -radius);
    if (state.phase === 'rolling') {
      const tension = tensionFor(state);
      if (tension > 0 && !motion.matches) {
        const shiver = tension * tension * 2.6;
        ctx.translate(Math.sin(time * 71) * shiver, Math.sin(time * 83) * shiver);
      }
      drawSnowball(ctx, radius, state.roll, SLOPE_ANGLE, tension, Math.min(1, state.goldenSeconds));
      ctx.rotate(state.roll);
      drawPanda(ctx, CONFIG.pandaRadius, { pose: 'tucked', joy: state.snow / CONFIG.maxSnow, time, outfit: OUTFIT_LOOKS[outfit()] });
    } else {
      const lean = state.phase === 'airborne' ? state.verticalSpeed * 0.0004 : 0;
      ctx.rotate(tumble.angle - SLOPE_ANGLE - lean);
      const pose = POSES[state.phase];
      drawPanda(ctx, CONFIG.pandaRadius, { pose, joy: pose === 'flying' ? 1 : 0.5, time, outfit: OUTFIT_LOOKS[outfit()] });
    }
    ctx.restore();
  }

  function drawLabels(distance: number, leftEdge: number): void {
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    for (const label of effects.labels) {
      const t = label.age / label.life;
      const grow = Math.min(1, label.age / 0.12);
      ctx.save();
      ctx.globalAlpha = Math.min(1, (1 - t) * 3);
      ctx.font = `900 ${label.size * (0.5 + grow * 0.5)}px ui-rounded, 'Trebuchet MS', system-ui, sans-serif`;
      const x = labelX(label.x - distance, ctx.measureText(label.text).width, leftEdge);
      ctx.translate(x, -label.y - t * 60);
      ctx.rotate(-SLOPE_ANGLE);
      ctx.strokeStyle = PALETTE.pandaBlack;
      ctx.lineWidth = 6;
      ctx.strokeText(label.text, 0, 0);
      ctx.fillStyle = label.good ? PALETTE.gold : PALETTE.snowShade;
      ctx.fillText(label.text, 0, 0);
      ctx.restore();
    }
  }
}
