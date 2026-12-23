import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listenForPress } from '../../src/ui/input';

/** Node has events but no DOM, so attach the few fields the listener reads. */
function send(target: EventTarget, type: string, fields: object): Event {
  const event = Object.assign(new Event(type, { cancelable: true }), fields);
  target.dispatchEvent(event);
  return event;
}

describe('listenForPress', () => {
  const onPress = vi.fn();
  let page: EventTarget;
  let game: EventTarget;

  beforeEach(() => {
    onPress.mockClear();
    page = new EventTarget();
    game = new EventTarget();
    vi.stubGlobal('window', page);
    listenForPress(game as HTMLElement, onPress);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each(['Space', 'ArrowUp', 'Enter'])('presses on %s and stops the page scrolling', (code) => {
    const event = send(page, 'keydown', { code, repeat: false });
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
  });

  it('presses once while a key is held down', () => {
    send(page, 'keydown', { code: 'Space', repeat: false });
    const repeat = send(page, 'keydown', { code: 'Space', repeat: true });
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(repeat.defaultPrevented).toBe(true);
  });

  it('leaves other keys to the browser', () => {
    const event = send(page, 'keydown', { code: 'Tab', repeat: false });
    expect(onPress).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
  });

  it.each(['ctrlKey', 'metaKey', 'altKey'])('leaves shortcuts with %s to the browser', (held) => {
    const event = send(page, 'keydown', { code: 'Enter', repeat: false, [held]: true });
    expect(onPress).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
  });

  it('presses on a click or a first finger only', () => {
    send(game, 'pointerdown', { isPrimary: true, button: 0 });
    expect(onPress).toHaveBeenCalledTimes(1);
    send(game, 'pointerdown', { isPrimary: false, button: 0 });
    send(game, 'pointerdown', { isPrimary: true, button: 2 });
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
