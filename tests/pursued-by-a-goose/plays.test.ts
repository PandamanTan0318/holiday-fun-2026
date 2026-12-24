import { describe, expect, it } from 'vitest';
import { wanted } from '../../pursued-by-a-goose/src/director';
import { LIBERTIES, MOST_ROSES, review } from '../../pursued-by-a-goose/src/critic';
import { PLAYS } from '../../pursued-by-a-goose/src/plays';
import { Show } from './puppeteer';

const play = (id: string) => PLAYS.find((each) => each.id === id)!;

describe.each(PLAYS.map((each) => [each.title, each] as const))('%s', (_, each) => {
  it('gets to the end when every direction is followed', () => {
    const show = new Show(each);
    show.run(1.2);
    for (let tries = 0; tries < 60 && !show.over; tries++) show.obey();
    show.run(8);
    expect(show.over, `stopped at “${show.director.line?.stage}”`).toBe(true);
    expect(show.news.filter(({ type }) => type === 'met')).toHaveLength(each.lines.length);
    // Doing only as told takes no liberties, though who stands together may kiss.
    expect([...show.critic.taken.keys()].filter((liberty) => liberty !== 'kiss')).toEqual([]);
    expect(review(each, show.critic).advice).toBeTruthy();
  });

  it('waits for ever for somebody who does nothing, unless the goose is loose', () => {
    const show = new Show(each);
    show.run(40);
    expect(show.over).toBe(false);
    expect(show.news.filter(({ type }) => type === 'line')).toHaveLength(1);
    expect(show.director.hint()).not.toBeNull();
  });

  it('gives the puppeteer everybody that a direction asks for', () => {
    const helped = each.lines.flatMap(({ then = [] }) => then).flatMap((effect) => (effect.do === 'enter' ? [effect.id] : []));
    for (const { cue } of each.lines) {
      for (const id of wanted(cue)) expect(id in each.cast || helped.includes(id), id).toBe(true);
    }
  });
});

describe('a show', () => {
  it('is ended by the goose, if nobody helps', () => {
    const show = new Show(play('dinner'));
    show.run(1.2);
    for (let tries = 0; tries < 60 && !show.stage.get('goose').on; tries++) show.obey();
    show.run(20);
    expect(show.over).toBe(true);
    expect(show.happened.some(({ type }) => type === 'bite')).toBe(true);
  });

  it('brings back whoever is needed and was put away', () => {
    const show = new Show(play('dinner'));
    show.run(1.2);
    while (show.news.filter(({ type }) => type === 'met').length < 3) show.obey();
    show.stage.remove('snowman');
    show.run(4);
    // Tapped once back on, the snowman carries the play further.
    expect(show.director.line!.cue).toEqual({ act: 'snowman' });
    show.stage.enter('snowman', 500);
    show.run(1);
    show.obey();
    show.run(2);
    expect(show.director.line!.cue).toEqual({ near: ['pudding', 'snowman'] });
  });

  it('never brings anybody on beside the goose', () => {
    for (const x of [90, 250, 400, 560, 700]) {
      const show = new Show(play('goose'));
      show.run(1);
      show.stage.enter('goose', x);
      show.run(5);
      expect(show.stage.get('snowman').on, `goose at ${x}`).toBe(true);
      expect(show.director.line!.cue).toEqual({ off: ['snowman'] });
    }
  });

  it('throws a rose for every liberty', () => {
    const show = new Show(play('dinner'));
    const { stage } = show;
    show.run(1);
    stage.enter('granny', 300);
    stage.enter('snowman', 360);
    show.run(4);
    stage.get('granny').dir = 1;
    stage.get('snowman').dir = -1;
    show.run(1.5);
    stage.makeNoise('thunder');
    stage.shine('rose');
    for (let i = 0; i < 3; i++) stage.act('granny');
    let time = 0;
    show.run(1.5, () => stage.hold('granny', { x: 300 + Math.sin((time += 1 / 60) * 20) * 60, y: 150 }));
    show.run(0.4, () => stage.hold('granny', { x: 300, y: 150 }));
    stage.letGo('granny');
    show.run(2);
    show.critic.shush();
    expect([...show.critic.taken.keys()].sort()).toEqual([...LIBERTIES].sort());
    expect(show.critic.roses).toBe(MOST_ROSES);
    expect(review(show.play, show.critic)).toMatchObject({ headline: 'Genius. Goose.', advice: null });
  });
});
