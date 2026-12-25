import { expect, test, type Page } from '@playwright/test';

const problems: string[] = [];

test.beforeEach(async ({ page }) => {
  problems.length = 0;
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('requestfailed', (request) => problems.push(`Failed to load ${request.url()}`));
  await page.goto('./');
});

test.afterEach(() => expect(problems).toEqual([]));

const panda = (page: Page) => page.getByRole('link', { name: 'Snowball Panda' });
const street = (page: Page) => page.getByRole('link', { name: 'The Singing Street' });

test('opens the panda game', async ({ page, hasTouch }) => {
  await (hasTouch ? panda(page).tap() : panda(page).click());
  await expect(page).toHaveURL(/\/panda\/$/);
  await expect(page.getByRole('heading', { name: 'Snowball Panda' })).toBeVisible();
});

test('opens the Singing Street from the keyboard', async ({ page }) => {
  await street(page).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/holiday\/$/);
  await expect(page.getByRole('heading', { name: 'The Singing Street' })).toBeVisible();
});

test('opens the fireside', async ({ page, hasTouch }) => {
  const fireside = page.getByRole('link', { name: 'A Long Winter\u2019s Nap' });
  await (hasTouch ? fireside.tap() : fireside.click());
  await expect(page).toHaveURL(/\/fireside\/$/);
  await expect(page.getByRole('heading', { name: 'A Long Winter\u2019s Nap' })).toBeVisible();
});

test('opens Paper Snow', async ({ page, hasTouch }) => {
  const paperSnow = page.getByRole('link', { name: 'Paper Snow' });
  await (hasTouch ? paperSnow.tap() : paperSnow.click());
  await expect(page).toHaveURL(/\/paper-snow\/$/);
  await expect(page.getByRole('heading', { name: 'Paper Snow' })).toBeVisible();
});

test('opens the Grand Humbug', async ({ page, hasTouch }) => {
  const hotel = page.getByRole('link', { name: 'The Grand Humbug' });
  await (hasTouch ? hotel.tap() : hotel.click());
  await expect(page).toHaveURL(/\/grand-humbug\/$/);
  await expect(page.getByRole('heading', { name: 'The Grand Humbug' })).toBeVisible();
});

test('opens the Tinsel Line', async ({ page, hasTouch }) => {
  const line = page.getByRole('link', { name: 'The Tinsel Line' });
  await (hasTouch ? line.tap() : line.click());
  await expect(page).toHaveURL(/\/tinsel-line\/$/);
  await expect(page.getByRole('heading', { name: 'The Tinsel Line' })).toBeVisible();
});

test('opens Please Stop Sending Birds', async ({ page, hasTouch }) => {
  const birds = page.getByRole('link', { name: 'Please Stop Sending Birds' });
  await (hasTouch ? birds.tap() : birds.click());
  await expect(page).toHaveURL(/\/stop-sending-birds\/$/);
  await expect(page.getByRole('heading', { name: 'Please Stop Sending Birds' })).toBeVisible();
});

test('opens Shoebox Winter', async ({ page, hasTouch }) => {
  const box = page.getByRole('link', { name: 'Shoebox Winter' });
  await (hasTouch ? box.tap() : box.click());
  await expect(page).toHaveURL(/\/shoebox-winter\/$/);
  await expect(page.getByRole('heading', { name: 'Shoebox Winter' })).toBeVisible();
});

test('opens the Gingerbread Bakery', async ({ page, hasTouch }) => {
  const bakery = page.getByRole('link', { name: 'Gingerbread Bakery' });
  await (hasTouch ? bakery.tap() : bakery.click());
  await expect(page).toHaveURL(/\/gingerbread-bakery\/$/);
  await expect(page.getByRole('heading', { name: 'Gingerbread Bakery' })).toBeVisible();
});

test('opens Has Anybody Seen Gerald?', async ({ page, hasTouch }) => {
  const market = page.getByRole('link', { name: 'Has Anybody Seen Gerald?' });
  await (hasTouch ? market.tap() : market.click());
  await expect(page).toHaveURL(/\/seen-gerald\/$/);
  await expect(page.getByRole('heading', { name: 'Has Anybody Seen Gerald?' })).toBeVisible();
});

test('opens Enter, Pursued by a Goose', async ({ page, hasTouch }) => {
  const theatre = page.getByRole('link', { name: 'Enter, Pursued by a Goose' });
  await (hasTouch ? theatre.tap() : theatre.click());
  await expect(page).toHaveURL(/\/pursued-by-a-goose\/$/);
  await expect(page.getByRole('heading', { name: 'Enter, Pursued by a Goose' })).toBeVisible();
});

test('opens A Partridge in a Par Three', async ({ page, hasTouch }) => {
  const golf = page.getByRole('link', { name: 'A Partridge in a Par Three' });
  await (hasTouch ? golf.tap() : golf.click());
  await expect(page).toHaveURL(/\/par-three\/$/);
  await expect(page.getByRole('heading', { name: 'A Partridge in a Par Three' })).toBeVisible();
});

test('opens The Elephant in the Room', async ({ page, hasTouch }) => {
  const party = page.getByRole('link', { name: 'The Elephant in the Room' });
  await (hasTouch ? party.tap() : party.click());
  await expect(page).toHaveURL(/\/elephant-in-the-room\/$/);
  await expect(page.getByRole('heading', { name: 'The Elephant in the Room' })).toBeVisible();
});

test('opens Not Even a Mouse', async ({ page, hasTouch }) => {
  const house = page.getByRole('link', { name: 'Not Even a Mouse' });
  await (hasTouch ? house.tap() : house.click());
  await expect(page).toHaveURL(/\/not-even-a-mouse\/$/);
  await expect(page.getByRole('heading', { name: 'Not Even a Mouse' })).toBeVisible();
});

test('opens Some Assembly Required', async ({ page, hasTouch }) => {
  const toys = page.getByRole('link', { name: 'Some Assembly Required' });
  await (hasTouch ? toys.tap() : toys.click());
  await expect(page).toHaveURL(/\/some-assembly-required\/$/);
  await expect(page.getByRole('heading', { name: 'Some Assembly Required' })).toBeVisible();
});

test('opens More of Gravy Than of Grave', async ({ page, hasTouch }) => {
  const gravy = page.getByRole('link', { name: 'More of Gravy Than of Grave' });
  await (hasTouch ? gravy.tap() : gravy.click());
  await expect(page).toHaveURL(/\/more-of-gravy\/$/);
  await expect(page.getByRole('heading', { name: 'More of Gravy Than of Grave' })).toBeVisible();
});

test('opens The First No L', async ({ page, hasTouch }) => {
  const words = page.getByRole('link', { name: 'The First No L' });
  await (hasTouch ? words.tap() : words.click());
  await expect(page).toHaveURL(/\/first-no-l\/$/);
  await expect(page.getByRole('heading', { name: 'The First No L' })).toBeVisible();
});

test('opens The Aunts Go Marching', async ({ page, hasTouch }) => {
  const aunts = page.getByRole('link', { name: 'The Aunts Go Marching' });
  await (hasTouch ? aunts.tap() : aunts.click());
  await expect(page).toHaveURL(/\/aunts-go-marching\/$/);
  await expect(page.getByRole('heading', { name: 'The Aunts Go Marching' })).toBeVisible();
});

test('opens Ding Dong Merrily on High Score', async ({ page, hasTouch }) => {
  const table = page.getByRole('link', { name: 'Ding Dong Merrily on High Score' });
  await (hasTouch ? table.tap() : table.click());
  await expect(page).toHaveURL(/\/merrily-on-high\/$/);
  await expect(page.getByRole('heading', { name: 'Ding Dong Merrily on High Score' })).toBeVisible();
});

test('opens Do You Hear What I Hear?', async ({ page, hasTouch }) => {
  const exchange = page.getByRole('link', { name: 'Do You Hear What I Hear?' });
  await (hasTouch ? exchange.tap() : exchange.click());
  await expect(page).toHaveURL(/\/do-you-hear\/$/);
  await expect(page.getByRole('heading', { name: 'Do You Hear What I Hear?' })).toBeVisible();
});

test('opens You Better Watch Out', async ({ page, hasTouch }) => {
  const lessons = page.getByRole('link', { name: 'You Better Watch Out' });
  await (hasTouch ? lessons.tap() : lessons.click());
  await expect(page).toHaveURL(/\/watch-out\/$/);
  await expect(page.getByRole('heading', { name: 'You Better Watch Out' })).toBeVisible();
});

test('opens While Shepherds Washed Their Socks', async ({ page, hasTouch }) => {
  const sheep = page.getByRole('link', { name: 'While Shepherds Washed Their Socks' });
  await (hasTouch ? sheep.tap() : sheep.click());
  await expect(page).toHaveURL(/\/socks-by-night\/$/);
  await expect(page.getByRole('heading', { name: 'While Shepherds Washed Their Socks' })).toBeVisible();
});

test('opens God Rest Ye Itchy Gentlemen', async ({ page, hasTouch }) => {
  const jumpers = page.getByRole('link', { name: 'God Rest Ye Itchy Gentlemen' });
  await (hasTouch ? jumpers.tap() : jumpers.click());
  await expect(page).toHaveURL(/\/itchy-gentlemen\/$/);
  await expect(page.getByRole('heading', { name: 'God Rest Ye Itchy Gentlemen' })).toBeVisible();
});

test('opens Yonder Peasant, Who Is He?', async ({ page, hasTouch }) => {
  const peasant = page.getByRole('link', { name: 'Yonder Peasant, Who Is He?' });
  await (hasTouch ? peasant.tap() : peasant.click());
  await expect(page).toHaveURL(/\/yonder-peasant\/$/);
  await expect(page.getByRole('heading', { name: 'Yonder Peasant, Who Is He?' })).toBeVisible();
});

test('opens Hark! The Herald Angels Swing', async ({ page, hasTouch }) => {
  const swing = page.getByRole('link', { name: 'Hark! The Herald Angels Swing' });
  await (hasTouch ? swing.tap() : swing.click());
  await expect(page).toHaveURL(/\/herald-angels-swing\/$/);
  await expect(page.getByRole('heading', { name: 'Hark! The Herald Angels Swing' })).toBeVisible();
});

test('opens I Wished It Could Be Christmas Every Day', async ({ page, hasTouch }) => {
  const loop = page.getByRole('link', { name: 'I Wished It Could Be Christmas Every Day' });
  await (hasTouch ? loop.tap() : loop.click());
  await expect(page).toHaveURL(/\/every-day\/$/);
  await expect(page.getByRole('heading', { name: 'I Wished It Could Be Christmas Every Day' })).toBeVisible();
});

test('opens Snow on Snow on Snow', async ({ page, hasTouch }) => {
  const snow = page.getByRole('link', { name: 'Snow on Snow on Snow' });
  await (hasTouch ? snow.tap() : snow.click());
  await expect(page).toHaveURL(/\/snow-on-snow\/$/);
  await expect(page.getByRole('heading', { name: 'Snow on Snow on Snow' })).toBeVisible();
});

test('opens Wreck the Halls', async ({ page, hasTouch }) => {
  const halls = page.getByRole('link', { name: 'Wreck the Halls' });
  await (hasTouch ? halls.tap() : halls.click());
  await expect(page).toHaveURL(/\/wreck-the-halls\/$/);
  await expect(page.getByRole('heading', { name: 'Wreck the Halls' })).toBeVisible();
});

test('opens Ten Lords A-Leaping', async ({ page, hasTouch }) => {
  const lords = page.getByRole('link', { name: 'Ten Lords A-Leaping' });
  await (hasTouch ? lords.tap() : lords.click());
  await expect(page).toHaveURL(/\/lords-a-leaping\/$/);
  await expect(page.getByRole('heading', { name: 'Ten Lords A-Leaping to Conclusions' })).toBeVisible();
});

test('opens The Second Hand from the New Year\u2019s sky', async ({ page, hasTouch }) => {
  const clock = page.getByRole('link', { name: 'The Second Hand' });
  await (hasTouch ? clock.tap() : clock.click());
  await expect(page).toHaveURL(/\/second-hand\/$/);
  await expect(page.getByRole('heading', { name: 'The Second Hand' })).toBeVisible();
});

test('opens Tin Omens from the New Year\u2019s sky', async ({ page, hasTouch }) => {
  const tin = page.getByRole('link', { name: 'Tin Omens' });
  await (hasTouch ? tin.tap() : tin.click());
  // It builds its tin before it shows anything, which takes a while on a machine with no graphics card.
  await expect(page).toHaveURL(/\/tin-omens\/$/, { timeout: 20_000 });
  await expect(page.getByRole('heading', { name: 'Tin Omens' })).toBeVisible();
});

test('opens Going, Going, Gold', async ({ page, hasTouch }) => {
  const sale = page.getByRole('link', { name: 'Going, Going, Gold' });
  await (hasTouch ? sale.tap() : sale.click());
  await expect(page).toHaveURL(/\/going-gold\/$/);
  await expect(page.getByRole('heading', { name: 'Going, Going, Gold' })).toBeVisible();
});

test('opens We Three Kings', async ({ page, hasTouch }) => {
  const cards = page.getByRole('link', { name: 'We Three Kings' });
  await (hasTouch ? cards.tap() : cards.click());
  await expect(page).toHaveURL(/\/we-three-kings\/$/);
  await expect(page.getByRole('heading', { name: 'We Three Kings' })).toBeVisible();
});

test('opens I Saw Three Ships', async ({ page, hasTouch }) => {
  const ships = page.getByRole('link', { name: 'I Saw Three Ships' });
  await (hasTouch ? ships.tap() : ships.click());
  await expect(page).toHaveURL(/\/three-ships\/$/);
  await expect(page.getByRole('heading', { name: 'I Saw Three Ships' })).toBeVisible();
});

test('opens Everybody In from the New Year\u2019s sky', async ({ page, hasTouch }) => {
  const photograph = page.getByRole('link', { name: 'Everybody In' });
  await (hasTouch ? photograph.tap() : photograph.click());
  await expect(page).toHaveURL(/\/everybody-in\/$/);
  await expect(page.getByRole('heading', { name: 'Everybody In' })).toBeVisible();
});

test('opens Fa La La Lost in Translation', async ({ page, hasTouch }) => {
  const fala = page.getByRole('link', { name: 'Fa La La' });
  await (hasTouch ? fala.tap() : fala.click());
  await expect(page).toHaveURL(/\/lost-in-translation\/$/);
  await expect(page.getByRole('heading', { name: 'Fa La La Lost in Translation' })).toBeVisible();
});

test('opens The Holly v. The Ivy', async ({ page, hasTouch }) => {
  const ivy = page.getByRole('link', { name: 'The Holly v. The Ivy' });
  await (hasTouch ? ivy.tap() : ivy.click());
  await expect(page).toHaveURL(/\/holly-v-ivy\/$/);
  await expect(page.getByRole('heading', { name: 'The Holly v. The Ivy' })).toBeVisible();
});

test('opens the City Council', async ({ page, hasTouch }) => {
  const council = page.getByRole('link', { name: 'City Council' });
  await (hasTouch ? council.tap() : council.click());
  await expect(page).toHaveURL(/\/city-council\/$/);
  await expect(page.getByRole('heading', { name: 'Once in Royal David’s City Council' })).toBeVisible();
});

test('opens the Bleak Mid-Printer', async ({ page, hasTouch }) => {
  const printer = page.getByRole('link', { name: 'Bleak Mid-Printer' });
  await (hasTouch ? printer.tap() : printer.click());
  await expect(page).toHaveURL(/\/mid-printer\/$/);
  await expect(page.getByRole('heading', { name: 'In the Bleak Mid-Printer' })).toBeVisible();
});

test('opens The Mince Field', async ({ page, hasTouch }) => {
  const field = page.getByRole('link', { name: 'The Mince Field' });
  await (hasTouch ? field.tap() : field.click());
  await expect(page).toHaveURL(/\/mince-field\/$/);
  await expect(page.getByRole('heading', { name: 'The Mince Field' })).toBeVisible();
});

test('opens We Won’t Go Until We Get Some', async ({ page, hasTouch }) => {
  const door = page.getByRole('link', { name: 'We Won’t Go' });
  await (hasTouch ? door.tap() : door.click());
  await expect(page).toHaveURL(/\/until-we-get-some\/$/);
  await expect(page.getByRole('heading', { name: 'We Won’t Go Until We Get Some' })).toBeVisible();
});

test('opens O Come, All Ye Fishful', async ({ page, hasTouch }) => {
  const fishful = page.getByRole('link', { name: 'All Ye Fishful' });
  await (hasTouch ? fishful.tap() : fishful.click());
  await expect(page).toHaveURL(/\/fishful\/$/);
  await expect(page.getByRole('heading', { name: 'O Come, All Ye Fishful' })).toBeVisible();
});

test('opens Driving Home with Christmas', async ({ page, hasTouch }) => {
  const driving = page.getByRole('link', { name: 'Driving Home' });
  await (hasTouch ? driving.tap() : driving.click());
  await expect(page).toHaveURL(/\/driving-home\/$/);
  await expect(page.getByRole('heading', { name: 'Driving Home with Christmas' })).toBeVisible();
});

test('opens Knot Before Christmas', async ({ page, hasTouch }) => {
  const knot = page.getByRole('link', { name: 'Knot Before Christmas' });
  await (hasTouch ? knot.tap() : knot.click());
  await expect(page).toHaveURL(/\/knot-before-christmas\/$/);
  await expect(page.getByRole('heading', { name: 'Knot Before Christmas' })).toBeVisible();
});

test('shows every globe, moving', async ({ page }) => {
  const globes = ['#panda canvas', '#street canvas', '#fireside canvas', '#paper-snow canvas', '#grand-humbug canvas', '#tinsel-line canvas', '#stop-sending-birds canvas', '#shoebox-winter canvas', '#gingerbread-bakery canvas', '#seen-gerald canvas', '#knot-before-christmas canvas', '#pursued-by-a-goose canvas', '#par-three canvas', '#elephant-in-the-room canvas', '#not-even-a-mouse canvas', '#some-assembly-required canvas', '#more-of-gravy canvas', '#first-no-l canvas', '#aunts-go-marching canvas', '#merrily-on-high canvas', '#do-you-hear canvas', '#watch-out canvas', '#socks-by-night canvas', '#itchy-gentlemen canvas', '#yonder-peasant canvas', '#herald-angels-swing canvas', '#every-day canvas', '#snow-on-snow canvas', '#wreck-the-halls canvas', '#lords-a-leaping canvas', '#lost-in-translation canvas', '#in-a-mangle canvas', '#three-ships canvas', '#city-council canvas', '#mid-printer canvas', '#mince-field canvas', '#holly-v-ivy canvas', '#we-three-kings canvas', '#going-gold canvas', '#driving-home canvas', '#fishful canvas', '#until-we-get-some canvas'];
  // Each one takes a moment to draw and copy, so the more there are the longer this needs.
  test.setTimeout(10_000 + globes.length * 2_000);
  for (const globe of globes) {
    await page.locator(globe).scrollIntoViewIfNeeded();
    const picture = () => page.locator(globe).evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL());
    const before = await picture();
    // Compared here, not by the matcher, which would print both images on failure.
    await expect.poll(async () => (await picture()) !== before).toBe(true);
  }
});

test('dragging a globe shakes it without opening it', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Playwright cannot drag by touch');
  const box = (await panda(page).locator('.globe').boundingBox())!;
  const middle = { x: box.x + box.width / 2, y: box.y + box.height * 0.4 };
  await page.mouse.move(middle.x, middle.y);
  await page.mouse.down();
  for (const dx of [40, -40, 40, -40]) await page.mouse.move(middle.x + dx, middle.y, { steps: 4 });
  await page.mouse.up();
  await page.waitForTimeout(900);
  await expect(page).toHaveTitle('Holiday fun');
  // The next click is an ordinary one.
  await panda(page).click();
  await expect(page).toHaveURL(/\/panda\/$/);
});

test('a globe let go of outside itself is not still held', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Playwright cannot drag by touch');
  const box = (await panda(page).locator('.globe').boundingBox())!;
  const x = box.x + box.width / 2;
  await page.mouse.move(x, box.y + 30);
  await page.mouse.down();
  await page.mouse.move(x, box.y - 30, { steps: 4 });
  await page.mouse.up();
  await page.mouse.move(x, box.y + 30, { steps: 4 });
  await page.mouse.move(x + 60, box.y + 60, { steps: 4 });
  // Had it been dragged, this click would only have let go of it.
  await page.mouse.click(x + 60, box.y + 60);
  await expect(page).toHaveURL(/\/panda\/$/);
});

test('shows what was left behind, also after Back', async ({ page }) => {
  await expect(page.locator('.note:visible')).toHaveCount(0);
  await street(page).click();
  await page.locator('#song').selectOption({ label: 'Ma\u2019oz Tzur' });
  await page.evaluate(() => localStorage.setItem('snowball-panda:best', '3282'));
  await page.evaluate(() => localStorage.setItem('winters-nap:found', 'fig yarn'));
  await page.goBack();
  await expect(street(page)).toContainText('Last carol: Ma\u2019oz Tzur');
  await expect(panda(page)).toContainText('Your best: 3,282');
  await expect(page.getByRole('link', { name: 'A Long Winter\u2019s Nap' })).toContainText('2 of 12 bulbs lit');
  await expect(page.locator('.entering')).toHaveCount(0);
});

test('picks a globe that has nothing to show yet, and not the same one twice', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const been = new Set<string>();
  for (let i = 0; i < 3; i++) {
    await page.goto('./');
    await page.getByRole('button', { name: 'Pick one for me' }).click();
    await expect(page).not.toHaveURL(/holiday-fun-2026\/$/);
    been.add(page.url());
  }
  expect(been.size).toBe(3);
});

test('shakes the globe it picks, then steps inside', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('holiday-fun:picked', [...document.querySelectorAll('nav a')].map(({ id }) => id).filter((id) => id !== 'paper-snow').join(' ')));
  await page.getByRole('button', { name: 'Pick one for me' }).click();
  await expect(page).toHaveURL(/\/paper-snow\/$/);
});

test('fits every screen without scrolling sideways', async ({ page }) => {
  for (const size of [
    { width: 320, height: 568 },
    { width: 568, height: 320 },
    { width: 820, height: 1180 },
    { width: 1920, height: 1080 },
  ]) {
    await page.setViewportSize(size);
    const spill = await page.evaluate(() => {
      const { scrollWidth, clientWidth } = document.documentElement;
      const cut = [...document.querySelectorAll('h1, header p, .plaque, .tag')].filter((element) => {
        const box = element.getBoundingClientRect();
        return box.left < 0 || box.right > innerWidth || element.scrollWidth > element.clientWidth + 1;
      });
      return [scrollWidth - clientWidth, cut.length];
    });
    expect(spill, `at ${size.width}`).toEqual([0, 0]);
  }
});

test('keeps growing past six globes', async ({ page }) => {
  const now = await page.locator('nav a').count();
  for (const count of [0, 1, 2, 3, 4, 7].map((more) => now + more)) {
    await page.evaluate((globes) => {
      const nav = document.querySelector('nav')!;
      while (nav.children.length < globes) nav.append(nav.lastElementChild!.cloneNode(true));
    }, count);
    for (const size of [{ width: 320, height: 568 }, { width: 844, height: 390 }, { width: 1440, height: 900 }]) {
      await page.setViewportSize(size);
      const found = await page.evaluate(() => {
        const boxes = [...document.querySelectorAll('nav a')].map((link) => link.getBoundingClientRect());
        const clash = boxes.some((a, i) => boxes.slice(i + 1).some((b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1));
        const cut = [...document.querySelectorAll('.plaque, .tag')].some((part) => {
          const box = part.getBoundingClientRect();
          return box.left < 0 || box.right > innerWidth || part.scrollWidth > part.clientWidth + 1;
        });
        return { clash, cut, spill: document.documentElement.scrollWidth > innerWidth, shelves: new Set(boxes.map((box) => Math.round(box.top))).size };
      });
      const wide = size.width > 1100 ? 4 : size.width > size.height ? 3 : 2;
      expect(found, `${count} at ${size.width}`).toEqual({ clash: false, cut: false, spill: false, shelves: Math.ceil(count / wide) });
    }
  }
});

test('paints globes further down with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  const last = page.locator('#tinsel-line canvas');
  await last.scrollIntoViewIfNeeded();
  await expect.poll(() => last.evaluate((canvas: HTMLCanvasElement) => canvas.getContext('2d')!.getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data[3])).toBe(255);
});

test('stands still and opens at once with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await page.waitForTimeout(300);
  const picture = () => page.locator('#panda canvas').evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL());
  const before = await picture();
  await page.waitForTimeout(300);
  expect((await picture()) === before).toBe(true);
  await panda(page).click();
  await expect(page).toHaveURL(/\/panda\/$/);
});

test('works when the browser blocks storage', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Blocked', 'SecurityError');
      },
    });
  });
  await page.reload();
  await street(page).click();
  await expect(page).toHaveURL(/\/holiday\/$/);
});
