const KEYS = new Set(['Space', 'ArrowUp', 'Enter']);

/** Call `onPress` for the game's one button: a key, a click or a tap. */
export function listenForPress(target: HTMLElement, onPress: () => void): void {
  target.addEventListener('pointerdown', (event) => {
    if (event.isPrimary && event.button === 0) onPress();
  });
  window.addEventListener('keydown', (event) => {
    if (!KEYS.has(event.code)) return;
    event.preventDefault();
    if (!event.repeat) onPress();
  });
}
