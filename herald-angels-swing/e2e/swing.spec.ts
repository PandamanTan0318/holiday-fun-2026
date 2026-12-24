import { expect, test, type Page } from '@playwright/test';
import { Judge } from '../src/judge';
import { number, rehearsal } from '../src/numbers';
import type { Act, Id } from '../src/programme';
import type { Score } from '../src/score';

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto('./');
});
test.afterEach(() => expect(errors).toEqual([]));

const card = (page: Page, id: string) => page.locator(`.card[data-id="${id}"]`);
/** Presses Space at all the right moments from inside the page, up to `until` beats. */
async function perform(page: Page, score: Score, until = Infinity, from = 0): Promise<void> {
  const presses = new Judge(score).results.filter(({ hit }) => hit.at >= from && hit.at < until).map(({ hit, time }) => ({ time, up: hit.up }));
  const quick = score.hits.some(({ up }) => up);
  await page.waitForFunction(() => document.querySelector<HTMLElement>('#stage')!.dataset.began);
  await page.evaluate(
    async ({ presses, quick }) => {
      const stage = document.querySelector<HTMLElement>('#stage')!;
      const send = (type: string) => stage.dispatchEvent(new KeyboardEvent(type, { key: ' ', code: 'Space', bubbles: true, cancelable: true }));
      for (const { time, up } of presses) {
        const wait = Number(stage.dataset.began) + time * 1000 - performance.now();
        await new Promise((done) => setTimeout(done, Math.max(0, wait)));
        send(up ? 'keyup' : 'keydown');
        if (!quick) send('keyup');
      }
    },
    { presses, quick },
  );
}
const played = async (page: Page, id: Id): Promise<void> => {
  await page.evaluate((id) => localStorage.setItem('herald-angels-swing:book', JSON.stringify({ best: { [id]: { points: 1, halo: false } } })), id);
  await page.reload();
};

test('rehearses, and then goes on', async ({ page }) => {
  test.slow();
  await page.getByRole('button', { name: 'Play the first number' }).click();
  await expect(page.locator('#what')).toContainText('Watch the one in yellow');
  const score = rehearsal('clap');
  await perform(page, score, 24, score.hits.find(({ go }) => go === 2)!.at);
  await expect(page.locator('#now')).toHaveText('On Two and Four', { timeout: 15_000 });
  await expect(page.locator('#rule')).toBeHidden();
});

test('plays a whole number, gets a review, and remembers it', async ({ page }) => {
  test.setTimeout(150_000);
  await played(page, 'kings');
  await card(page, 'kings').click();
  await perform(page, number('kings'));
  await expect(page.locator('#over')).toBeVisible({ timeout: 15_000 });
  const points = Number(/^\d+/.exec((await page.locator('#points').textContent())!)![0]);
  expect(points).toBeGreaterThan(60);
  await expect(page.getByRole('button', { name: 'Next: Silent Night, Mostly' })).toBeVisible();
  await page.locator('#over [data-to-bill]').click();
  await expect(card(page, 'kings')).toContainText(`${points} out of 100`);
  await page.reload();
  await expect(card(page, 'kings')).toContainText(`${points} out of 100`);
});

test('goes home after three slips', async ({ page }) => {
  await card(page, 'late').click();
  await expect(page.locator('#over')).toBeVisible({ timeout: 25_000 });
  await expect(page.locator('#points')).toContainText('0 kept in time');
  await expect(page.locator('#over')).not.toHaveAttribute('inert');
  await page.getByRole('button', { name: 'Once more' }).click();
  await expect(page.locator('#over')).toBeHidden();
});

test('takes five, and carries on without losing anything', async ({ page }) => {
  await played(page, 'clap');
  await card(page, 'clap').click();
  await perform(page, number('clap'), 6);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Take five' })).toBeFocused();
  await page.getByRole('button', { name: 'Carry on' }).click();
  await expect(page.locator('#paused')).toBeHidden();
  await expect(page.locator('#stage')).toBeFocused();
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: 'The programme' }).click();
  await expect(card(page, 'clap')).toBeFocused();
});

test('tunes up', async ({ page }) => {
  await page.getByRole('button', { name: 'Tune up' }).click();
  const tap = page.locator('#tap');
  await expect(tap).toHaveClass(/beat/, { timeout: 5000 });
  await tap.evaluate(async (button) => {
    // Always a little after the light.
    for (let i = 0; i < 8; i++) {
      await new Promise<void>((done) => {
        const look = new MutationObserver(() => {
          if (!button.classList.contains('beat')) return;
          look.disconnect();
          done();
        });
        look.observe(button, { attributes: true });
      });
      await new Promise((done) => setTimeout(done, 90));
      button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    }
  });
  await expect(page.locator('#reading')).toContainText('Got it. The band is allowing for');
  await page.getByRole('button', { name: 'Set it to nothing' }).click();
  await expect(page.locator('#reading')).toContainText('isn’t allowing');
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.locator('#tuning')).toBeHidden();
});

for (const [width, height] of [[320, 568], [568, 320], [1024, 600]] as const)
  test(`fits ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    expect(await fits()).toBe(true);
    await card(page, 'march').click();
    await expect(page.locator('#skip')).toBeInViewport({ ratio: 0.9 });
    await expect(page.locator('#pause')).toBeInViewport({ ratio: 0.9 });
    await page.keyboard.press('p');
    for (const button of await page.locator('#paused button:visible').all()) await expect(button).toBeInViewport({ ratio: 0.9 });
    expect(await fits()).toBe(true);
  });

test('the sound can go off and come back', async ({ page }) => {
  const act: Act = 'echo';
  await card(page, act).click();
  await page.keyboard.press('m');
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('m');
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#rule')).toBeVisible();
});
