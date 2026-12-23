import { CONFIG, createStore, type GameEvent, type GameState } from '../core';
import { buzz } from './haptics';
import { createScreens } from './screens';
import { createSound } from './sound';
import { burstValue, hintFor, milestoneFor, nextRock } from './view';

export interface Hud {
  update(state: GameState, events: readonly GameEvent[]): void;
}

const MUTE_KEY = 'muted';
const SPEAKER = '<path d="M3 9v6h4l5 4V5L7 9z" fill="currentColor"/>';
const line = (d: string) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`;
const ICON_ON = `<svg viewBox="0 0 24 24" aria-hidden="true">${SPEAKER}${line('M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11')}</svg>`;
const ICON_OFF = `<svg viewBox="0 0 24 24" aria-hidden="true">${SPEAKER}${line('M16 9.5l5 5M21 9.5l-5 5')}</svg>`;

/** Everything on top of the canvas: score, screens, the mute button and sound. */
export function createHud(root: HTMLElement): Hud {
  const add = (className: string, parent = root) => {
    const element = document.createElement('div');
    element.className = className;
    parent.append(element);
    return element;
  };
  const playing = add('hud-playing');
  const score = add('hud-score', playing);
  const meter = add('hud-meter', playing);
  const fill = add('hud-meter-fill', meter);
  const goal = add('hud-meter-goal', meter);
  const value = add('hud-value', playing);
  const hint = add('hud-hint', playing);
  const combo = add('hud-combo', playing);
  const banner = add('hud-banner', playing);
  banner.setAttribute('role', 'status');
  let lastScore = 0;
  const screens = createScreens(root);
  const sound = createSound();
  const store = createStore(() => window.localStorage);
  let muted = store.get(MUTE_KEY) === '1';
  addMuteButton();

  // Browsers differ in which of these counts as a press that allows sound.
  for (const type of ['pointerdown', 'pointerup', 'keydown']) {
    window.addEventListener(type, () => sound.unlock(), { capture: true });
  }

  function addMuteButton(): void {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'hud-mute';
    root.append(button);
    const apply = () => {
      sound.setMuted(muted);
      button.innerHTML = muted ? ICON_OFF : ICON_ON;
      button.setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off');
    };
    const toggle = () => {
      muted = !muted;
      store.set(MUTE_KEY, muted ? '1' : '0');
      apply();
    };
    // Using this button must not press the game's button as well.
    button.addEventListener('pointerdown', (event) => event.stopPropagation());
    button.addEventListener('keydown', (event) => event.stopPropagation());
    button.addEventListener('click', (event) => {
      toggle();
      // After a click, Space should go back to bursting snowballs.
      if (event.detail > 0) button.blur();
    });
    window.addEventListener('keydown', (event) => {
      if (event.code === 'KeyM' && !event.repeat) toggle();
    });
    apply();
  }

  function react(event: GameEvent, state: GameState): void {
    switch (event.type) {
      case 'start':
        sound.start();
        lastScore = 0;
        banner.textContent = '';
        break;
      case 'burst':
        sound.burst(event.snow / CONFIG.maxSnow);
        pop(score);
        break;
      case 'land':
        sound.land(0.5);
        break;
      case 'crush':
        sound.crush(event.combo);
        pop(score);
        pop(combo);
        break;
      case 'catch':
        sound.catchBamboo(event.combo);
        pop(combo);
        break;
      case 'comboLost':
        break;
      case 'crash':
        sound.crash(event.lostSnow / CONFIG.maxSnow);
        if (event.newBest && state.score > 0) sound.best();
    }
  }

  return {
    update(state, events) {
      for (const event of events) {
        react(event, state);
        // Muting asks for quiet, so it stops the buzzing too.
        if (!muted) buzz(event);
      }
      const rolling = state.phase === 'rolling' && !state.paused;
      sound.rumble(rolling, state.snow / CONFIG.maxSnow);

      sound.music(!state.paused && (rolling || state.phase === 'airborne'), state.combo);
      const milestone = milestoneFor(lastScore, state.score, state.best);
      lastScore = state.score;
      if (milestone && state.phase !== 'wrecked') {
        banner.textContent = milestone;
        replay(banner, 'hud-banner-show');
        sound.milestone();
      }

      playing.hidden = state.paused || state.phase === 'ready' || state.phase === 'wrecked';
      setText(score, String(state.score));
      const worth = burstValue(state);
      setText(value, worth > 0 ? `+${worth}` : '');
      setText(hint, state.paused ? '' : hintFor(state));
      combo.hidden = state.combo < 2;
      setText(combo, `Combo x${state.combo}`);

      const empty = 100 - (state.snow / CONFIG.maxSnow) * 100;
      fill.style.clipPath = `inset(0 ${empty.toFixed(1)}% 0 0 round 99px)`;
      const rock = state.phase === 'rolling' ? nextRock(state) : undefined;
      goal.hidden = !rock;
      if (rock) {
        goal.style.left = `${(rock.height / CONFIG.maxSnow) * 100}%`;
        goal.classList.toggle('reached', state.snow >= rock.height);
      }
      screens.update(state);
    },
  };
}

function setText(element: HTMLElement, text: string): void {
  if (element.textContent !== text) element.textContent = text;
}

function pop(element: HTMLElement): void {
  replay(element, 'hud-pop');
}

/** Restart a CSS animation, even if it is still running. */
function replay(element: HTMLElement, className: string): void {
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);
}
