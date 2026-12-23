import { describe, expect, it } from 'vitest';
import { medalFor, MEDALS, nextMedal } from './scoring';
import { createSession, type Session } from './session';
import { createStore, loadBest, type StorageLike } from './storage';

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
    expect([...storage.data.values()]).toEqual([String(score)]);

    session.press();
    session.advance(0.05);
    expect(session.state).toMatchObject({ phase: 'rolling', best: score, newBest: false });
    expect(createSession({ store: createStore(() => storage) }).state.best).toBe(score);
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

  it('ignores a damaged best score', () => {
    for (const best of ['lots', '-5', '1.5', 'Infinity', '']) {
      expect(loadBest(createStore(() => fakeStorage({ 'snowball-panda:best': best })))).toBe(0);
    }
    expect(loadBest(createStore(() => fakeStorage({ 'snowball-panda:best': '42' })))).toBe(42);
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
