import { chooseOutfit, OUTFITS, outfitWorn, type OutfitId, type Store } from '../core';

/** Draws the panda in an outfit, or only its outline while it is not earned. */
export type PaintOutfit = (canvas: HTMLCanvasElement, id: OutfitId, earned: boolean) => void;

export interface WardrobeOptions {
  readonly store: Store;
  readonly paint: PaintOutfit;
}

/** Presses this soon after a crash are meant for the game, not for getting dressed. */
const HURRY_MS = 600;

/** Bigger than shown, so that it stays sharp. */
const PICTURE_PIXELS = 96;
/** The keys that press the game's one button. */
const GAME_KEYS = new Set(['Space', 'Enter']);

/** Outfits to choose from between runs. Those of higher ranks are only outlines. */
export function createWardrobe(goalsDone: number, { store, paint }: WardrobeOptions, justCrashed = false): HTMLElement {
  const openAt = performance.now() + (justCrashed ? HURRY_MS : 0);
  const wardrobe = document.createElement('div');
  wardrobe.className = 'wardrobe';
  wardrobe.setAttribute('role', 'group');
  wardrobe.setAttribute('aria-label', 'Outfits');
  // It sits in a part of the page that is read out when it changes.
  wardrobe.setAttribute('aria-live', 'off');
  const about = document.createElement('p');
  const pegs = document.createElement('div');
  pegs.className = 'wardrobe-pegs';

  const show = (): void => {
    const worn = outfitWorn(store, goalsDone);
    for (const peg of pegs.children) peg.setAttribute('aria-pressed', String((peg as HTMLElement).dataset['outfit'] === worn));
    about.textContent = OUTFITS.find(({ id }) => id === worn)!.name;
  };

  for (const { id, name, rank, goals } of OUTFITS) {
    const earned = goals <= goalsDone;
    const peg = document.createElement('button');
    peg.type = 'button';
    peg.dataset['outfit'] = id;
    const label = earned ? name : `${name}, for a ${rank}`;
    peg.setAttribute('aria-label', label);
    if (!earned) peg.setAttribute('aria-disabled', 'true');
    peg.title = label;
    const picture = document.createElement('canvas');
    picture.width = picture.height = PICTURE_PIXELS;
    paint(picture, id, earned);
    peg.append(picture);
    peg.addEventListener('click', (event) => {
      if (earned) {
        chooseOutfit(store, id);
        show();
      } else {
        about.textContent = `Be a ${rank} (${goals} goals)`;
      }
      // After a click, Space should go back to starting a run.
      if (event.detail > 0) peg.blur();
    });
    pegs.append(peg);
  }
  // Getting dressed must not press the game's button as well.
  wardrobe.addEventListener('pointerdown', (event) => {
    const onPeg = (event.target as Element).closest('button') !== null;
    if (onPeg && performance.now() >= openAt) event.stopPropagation();
  });
  wardrobe.addEventListener('keydown', (event) => {
    if (GAME_KEYS.has(event.code) || event.code === 'NumpadEnter') event.stopPropagation();
  });
  show();
  wardrobe.append(about, pegs);
  return wardrobe;
}
