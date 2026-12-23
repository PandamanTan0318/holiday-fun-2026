const KEYS = new Set(['Space', 'ArrowUp', 'Enter']);

/** Call `onPress` for the game's one button: a key, a click or a tap. */
export function listenForPress(target: HTMLElement, onPress: () => void): void {
  target.addEventListener('pointerdown', (event) => {
    if (event.isPrimary && event.button === 0) onPress();
  });
  window.addEventListener('keydown', (event) => {
    // Alt+Up, Ctrl+Enter and the like belong to the browser.
    if (!KEYS.has(event.code) || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    if (!event.repeat) onPress();
  });
}
