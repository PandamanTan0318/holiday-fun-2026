import { goalProgress, medalFor, nextMedal, rankFor, type GameState } from '../core';
import { medalIcon } from './medal';
import { createWardrobe, type WardrobeOptions } from './wardrobe';
import { causeText, MEDAL_NAMES, rankProgress } from './view';

export interface Screens {
  update(state: GameState): void;
}

type ScreenName = 'title' | 'over' | 'paused' | 'none';

/** Which screen covers the game. */
export function screenFor(state: GameState): ScreenName {
  if (state.paused) return 'paused';
  if (state.phase === 'ready') return 'title';
  // Let the crash play out before the card drops in.
  if (state.phase === 'wrecked' && state.phaseSeconds >= 0.5) return 'over';
  return 'none';
}

export function createScreens(root: HTMLElement, wardrobe: WardrobeOptions): Screens {
  let shown: ScreenName = 'none';
  const layer = document.createElement('div');
  layer.setAttribute('role', 'status');
  root.append(layer);

  const make = (tag: string, className: string, text = '', ...children: HTMLElement[]) => {
    const element = document.createElement(tag);
    element.className = className;
    if (text) element.textContent = text;
    element.append(...children);
    return element;
  };

  function goals(state: GameState): HTMLElement[] {
    if (state.goals.length === 0) return [];
    const list = make('ul', 'goals-list');
    for (const goal of state.goals) {
      const item = make('li', goal.done ? 'goal-done' : '', goal.text);
      const progress = goalProgress(state, goal);
      const note = goal.done ? 'Done' : goal.target > 1 && progress > 0 ? `${progress} / ${goal.target}` : '';
      if (note) item.append(make('span', 'goal-note', note));
      list.append(item);
    }
    const done = state.goalsDone.length;
    const count = make('span', 'goal-note', rankProgress(done));
    return [make('div', 'goals', '', make('h3', '', rankFor(done).name, count), list)];
  }

  function title(state: GameState): HTMLElement {
    const screen = make('section', 'screen');
    const name = make('h1', 'screen-title');
    name.append('Snowball', document.createElement('br'), 'Panda');
    screen.append(name, make('p', 'screen-tagline', 'Roll big. Burst for points. Don’t get greedy.'));
    if (state.best > 0) {
      const best = make('p', 'screen-best');
      const medal = medalFor(state.best);
      if (medal) best.innerHTML = medalIcon(medal);
      best.append(`Best ${state.best}`);
      screen.append(best);
    }
    screen.append(...goals(state), createWardrobe(state.goalsDone.length, wardrobe), make('p', 'screen-press', 'Press Space or tap to roll'));
    return screen;
  }

  function over(state: GameState): HTMLElement {
    const card = make('div', 'card', '', make('h2', '', 'Wipeout!'));
    card.append(make('p', 'card-cause', causeText(state)), make('div', 'card-score', String(state.score)));
    const awards = make('div', 'card-awards');
    awards.append(
      state.newBest
        ? make('p', 'card-best card-record', 'New best!')
        : make('p', 'card-best', `Best ${state.best}`),
    );
    const medal = medalFor(state.score);
    if (medal) {
      const award = make('p', 'card-medal');
      award.innerHTML = medalIcon(medal);
      award.append(MEDAL_NAMES[medal]);
      awards.append(award);
    }
    card.append(awards);
    const next = nextMedal(state.score);
    if (next) {
      card.append(make('p', 'card-next', `${next.score - state.score} more for the ${MEDAL_NAMES[next.medal].toLowerCase()}`));
    }
    const { biggestBurst, bestCombo, rocksCrushed } = state.stats;
    const stats = make('dl', 'card-stats');
    for (const [label, value] of [
      ['Best burst', String(biggestBurst)],
      ['Best combo', `x${bestCombo}`],
      ['Rocks crushed', String(rocksCrushed)],
    ] as const) {
      stats.append(make('div', '', '', make('dt', '', label), make('dd', '', value)));
    }
    card.append(stats, ...goals(state));
    return make('section', 'screen', '', card, createWardrobe(state.goalsDone.length, wardrobe, true), make('p', 'screen-press', 'Press Space or tap to roll again'));
  }

  function paused(): HTMLElement {
    return make('section', 'screen', '', make('h2', 'screen-title', 'Paused'), make('p', 'screen-press', 'Press Space or tap to carry on'));
  }

  return {
    update(state) {
      const next = screenFor(state);
      if (next === shown) return;
      shown = next;
      if (next === 'none') layer.replaceChildren();
      else layer.replaceChildren(next === 'title' ? title(state) : next === 'over' ? over(state) : paused());
    },
  };
}
