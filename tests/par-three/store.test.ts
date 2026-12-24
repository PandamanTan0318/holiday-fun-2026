import { describe, expect, it } from 'vitest';
import { against, called, EMPTY, isOpen, mark, newRound, readCard, upNext, type Card } from '../../par-three/src/store';
import { Commentator } from '../../par-three/src/talk';

describe('the card', () => {
  it('goes round the players, hole by hole', () => {
    let card: Card = { ...EMPTY, playing: newRound(2) };
    expect(upNext(card.playing!)).toEqual({ player: 0, hole: 0 });
    card = mark(card, 0, 3, true);
    expect(upNext(card.playing!)).toEqual({ player: 1, hole: 0 });
    card = mark(card, 0, 2, true);
    expect(upNext(card.playing!)).toEqual({ player: 0, hole: 1 });
    expect(card.best[0]).toBe(2);
  });

  it('keeps the best round, and the best of each hole', () => {
    let card: Card = { ...EMPTY, playing: newRound(1) };
    for (let hole = 0; hole < 12; hole++) card = mark(card, hole, 3, true);
    expect(upNext(card.playing!)).toBeNull();
    expect(card.round).toBe(36);
    card = { ...card, playing: newRound(1) };
    for (let hole = 0; hole < 12; hole++) card = mark(card, hole, 4, true);
    expect(card.round).toBe(36);
    expect(card.best.slice(0, 12)).toEqual(Array(12).fill(3));
  });

  it('leaves a round alone while somebody practises', () => {
    const card: Card = { ...EMPTY, playing: newRound(1) };
    expect(mark(card, 5, 1, false).playing).toEqual(card.playing);
  });

  it('opens the nineteenth after all twelve', () => {
    expect(isOpen(EMPTY, 11)).toBe(true);
    expect(isOpen(EMPTY, 12)).toBe(false);
    expect(isOpen({ ...EMPTY, best: [...Array<number>(12).fill(8), 0] }, 12)).toBe(true);
  });

  it('comes back as it was saved', () => {
    const card = mark({ ...EMPTY, playing: newRound(3) }, 0, 4, true);
    expect(readCard(JSON.stringify(card))).toEqual(card);
  });

  it.each([null, '', 'nonsense', '[]', '7', '{"best":"x","round":-1,"playing":{"scores":[]}}', '{"playing":{"scores":[[1],[1,2,3]]}}', '{"playing":{"scores":[[99]]}}'])('starts afresh from %j', (text) => {
    expect(readCard(text)).toEqual(EMPTY);
  });
});

describe('the words', () => {
  it('knows its golf', () => {
    expect(called(1, 1)).toBe('Cocoa!');
    expect([1, 2, 3, 4, 5, 8].map((strokes) => called(strokes, 3))).toEqual(['Hole in one!', 'Birdie!', 'Par', 'Bogey', 'Double bogey', 'A nice long walk']);
    expect([against(33, 36), against(36, 36), against(40, 36)]).toEqual(['3 under par', 'level par', '4 over par']);
  });

  it('never says the same thing twice running', () => {
    const partridge = new Commentator(() => 0);
    for (let strokes = 1; strokes <= 5; strokes++) expect(partridge.result(strokes, 3, true)).not.toBe(partridge.result(strokes, 3, true));
  });
});
