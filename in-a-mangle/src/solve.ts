import { folds, key, lay, turnOver, type Move, type Pile } from './fold';
import { height, met, width, type Goal, type Print } from './goals';

/** The shortest way there. Turning over is free, and there’s a turn first or last only if it’s needed. */
export function solve(print: Print, goals: readonly Goal[], deepest: number): Move[] | null {
  const done = (pile: Pile): boolean => goals.every((goal) => met(goal, pile, print));
  let edge: { pile: Pile; moves: Move[] }[] = [{ pile: lay(width(print), height(print)), moves: [] }];
  const known = new Set(edge.map(({ pile }) => key(pile)));
  for (let depth = 0; depth <= deepest; depth += 1) {
    const sides = edge.flatMap(({ pile, moves }) => [{ pile, moves }, { pile: turnOver(pile), moves: [...moves, { kind: 'turn' } as const] }]);
    const found = sides.find(({ pile }) => done(pile));
    if (found) return found.moves;
    if (depth === deepest) return null;
    edge = [];
    for (const { pile, moves } of sides) {
      for (const next of folds(pile)) {
        const name = key(next.pile);
        if (known.has(name)) continue;
        known.add(name);
        known.add(key(turnOver(next.pile)));
        edge.push({ pile: next.pile, moves: [...moves, next.move] });
      }
    }
  }
  return null;
}
