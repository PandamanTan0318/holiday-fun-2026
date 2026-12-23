import { describe, expect, it } from 'vitest';
import { medalFor, MEDALS, nextMedal } from './scoring';
import { createSession, type Session } from './session';
import { createStore, loadRecords, type StorageLike } from './storage';

function fakeStorage(initial: Record<string, string> = {}): StorageLike & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  };
}

function advance(session: Session, seconds: number): void {
  for (let i = 0; i < seconds * 20; i++) session.advance(0.05);
}

describe('createSession', () => {
  it('saves a new best score when the run ends and keeps it for the next', () => {
    const storage = fakeStorage();
    const session = createSession({ seed: 4, store: createStore(() => storage) });
    session.press();
    advance(session, 2);
    session.press();
    advance(session, 60);
    expect(session.state.phase).toBe('wrecked');
    const { score } = session.state;
    expect(score).toBeGreaterThan(0);
    expect(session.state).toMatchObject({ best: score, newBest: true });
    expect(storage.data.get('snowball-panda:best')).toBe(String(score));

    session.press();
    session.advance(0.05);
    expect(session.state).toMatchObject({ phase: 'rolling', best: score, newBest: false });
    const { bestDistance, goalsDone } = session.state;
    expect(bestDistance).toBeGreaterThan(0);
    const later = createSession({ store: createStore(() => storage) }).state;
    expect(later).toMatchObject({ best: score, bestDistance: Math.floor(bestDistance), goalsDone });
  });

  it('pauses without letting an earlier press resume it', () => {
    const session = createSession();
    session.press();
    session.advance(0.05);
    session.press();
    session.pause();
    advance(session, 1);
    expect(session.state.paused).toBe(true);
    session.press();
    session.advance(0.05);
    expect(session.state).toMatchObject({ paused: false, score: 0, phase: 'rolling' });
  });
});

describe('createStore', () => {
  it('works in memory when storage is missing, blocked or full', () => {
    const fail = () => {
      throw new Error('blocked');
    };
    for (const open of [undefined, fail, () => ({ getItem: fail, setItem: fail })]) {
      const store = createStore(open);
      expect(store.get('muted')).toBeNull();
      store.set('muted', 'yes');
      expect(store.get('muted')).toBe('yes');
    }
  });

  it('ignores damaged records', () => {
    const load = (key: string, value: string) =>
      loadRecords(createStore(() => fakeStorage({ [`snowball-panda:${key}`]: value })));
    for (const value of ['lots', '-5', '1.5', 'Infinity', '']) {
      expect(load('best', value).best).toBe(0);
    }
    expect(load('best', '42').best).toBe(42);
    expect(load('goals', 'score-1000,nonsense,score-1000').goalsDone).toEqual(['score-1000']);
    expect(load('goals', '').goalsDone).toEqual([]);
  });
});

describe('medals', () => {
  it('go to scores that reach them, and name the next goal', () => {
    const bronze = MEDALS.at(-1)!;
    const top = MEDALS[0]!;
    expect(medalFor(bronze.score - 1)).toBeNull();
    expect(medalFor(bronze.score)).toBe('bronze');
    expect(medalFor(top.score)).toBe(top.medal);
    expect(nextMedal(0)).toEqual(bronze);
    expect(nextMedal(bronze.score)?.medal).toBe('silver');
    expect(nextMedal(top.score)).toBeNull();
  });
});
