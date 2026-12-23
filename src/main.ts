import { createSession } from './core';
import { createRenderer } from './render';
import { createHud, listenForPress } from './ui';

function find<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing element: ${selector}`);
  return element;
}

const session = createSession();
const renderer = createRenderer(find<HTMLCanvasElement>('#stage'));
const hud = createHud(find<HTMLElement>('#hud'));
listenForPress(find<HTMLElement>('#game'), () => session.press());

let previous = performance.now();
function frame(now: number): void {
  const events = session.advance((now - previous) / 1000);
  previous = now;
  renderer.draw(session.state);
  hud.update(session.state, events);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
