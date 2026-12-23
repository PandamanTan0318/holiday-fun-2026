import { burstPoints, type GameEvent, type GameState } from '../core';

export interface Hud {
  update(state: GameState, events: readonly GameEvent[]): void;
}

export function createHud(root: HTMLElement): Hud {
  const add = (className: string) => {
    const element = document.createElement('div');
    element.className = className;
    root.append(element);
    return element;
  };
  const score = add('hud-score');
  const value = add('hud-value');
  const hint = add('hud-hint');
  hint.textContent = 'Press Space, click or tap to burst your snowball';

  return {
    update(state, events) {
      score.textContent = String(state.score);
      value.textContent = state.phase === 'rolling' ? `Snowball +${burstPoints(state.snow)}` : '';
      if (events.some((event) => event.type === 'burst')) hint.hidden = true;
    },
  };
}
