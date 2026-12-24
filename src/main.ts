import { createSession, createStore, outfitWorn, type GameEvent, type GameState } from './core';
import { createRenderer, drawInOutfit } from './render';
import { createHud, listenForPress } from './ui';

function find<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing element: ${selector}`);
  return element;
}

const store = createStore(() => window.localStorage);
const session = createSession({ seed: Date.now(), store });
// Declared here so that a renderer may react to events, but does not have to.
const renderer: { draw(state: GameState, events: readonly GameEvent[]): void } = createRenderer(
  find<HTMLCanvasElement>('#stage'),
  () => outfitWorn(store, session.state.goalsDone.length),
);
const hud = createHud(find<HTMLElement>('#hud'), { store, paint: drawInOutfit });
listenForPress(find<HTMLElement>('#game'), () => session.press());
// Coming back to a hidden tab in the middle of a run would be a sure crash.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  session.pause();
  // Hidden pages draw no more frames, so quiet the rolling now.
  hud.update(session.state, []);
});

let previous = performance.now();
function frame(now: number): void {
  const events = session.advance((now - previous) / 1000);
  previous = now;
  renderer.draw(session.state, events);
  hud.update(session.state, events);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
