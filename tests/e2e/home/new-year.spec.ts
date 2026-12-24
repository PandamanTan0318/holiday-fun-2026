import { expect, test, type Page } from '@playwright/test';

/** The page with so many fireworks, whatever it has by now. They all lead to the panda. */
async function withFireworks(page: Page, count: number): Promise<void> {
  await page.route(/\/holiday-fun-2026\/$/, async (route) => {
    const response = await route.fetch();
    const links = Array.from({ length: count }, (_, i) => `<li><a id="show-${i}" href="./panda/" aria-labelledby="show-${i}-name"><span class="burst"></span><b id="show-${i}-name">Show ${i}</b><span class="about">Something with a bang at the end.</span><strong class="note" hidden></strong></a></li>`);
    const body = (await response.text()).replace(/(<section id="new-year"[\s\S]*?<ul>)[\s\S]*?(<\/ul>)/, (_, from: string, to: string) => from + links.join('') + to);
    await route.fulfill({ response, body });
  });
  await page.goto('./');
}

test('there is no sky without fireworks', async ({ page }) => {
  await withFireworks(page, 0);
  await expect(page.locator('#new-year')).toBeHidden();
  await expect(page.locator('#outside')).toBeHidden();
});

test('the way outside leads to the fireworks, which go off and open', async ({ page }) => {
  await withFireworks(page, 2);
  await page.getByRole('link', { name: 'And a happy New Year' }).click();
  const show = page.getByRole('link', { name: 'Show 0' });
  await expect(show).toBeInViewport();
  const sparks = () => page.locator('#new-year > canvas').nth(1).evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL());
  const before = await sparks();
  await expect.poll(async () => (await sparks()) !== before).toBe(true);
  await show.click();
  await expect(page).toHaveURL(/\/panda\/$/);
});

test('hangs still with reduced motion, and opens from the keyboard', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await withFireworks(page, 1);
  const show = page.getByRole('link', { name: 'Show 0' });
  await show.focus();
  const lit = () => page.locator('#new-year > canvas').nth(1).evaluate((canvas: HTMLCanvasElement) => canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data.some((value) => value > 0));
  await expect.poll(lit).toBe(true);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/panda\/$/);
});

test('the sky makes room on every screen', async ({ page }) => {
  for (const count of [1, 2, 3, 6]) {
    await withFireworks(page, count);
    for (const size of [{ width: 320, height: 568 }, { width: 568, height: 320 }, { width: 820, height: 1180 }, { width: 1920, height: 1080 }]) {
      await page.setViewportSize(size);
      const found = await page.evaluate(() => {
        const boxes = [...document.querySelectorAll('#new-year li a')].map((link) => link.getBoundingClientRect());
        const clash = boxes.some((a, i) => boxes.slice(i + 1).some((b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1));
        return { clash, out: boxes.some((box) => box.left < 0 || box.right > innerWidth), spill: document.documentElement.scrollWidth > innerWidth };
      });
      expect(found, `${count} at ${size.width}`).toEqual({ clash: false, out: false, spill: false });
    }
    await page.unrouteAll();
  }
});
