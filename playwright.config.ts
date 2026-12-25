import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
/** The site is tested in a subfolder, because that is where GitHub Pages serves it. */
const FOLDER = '/holiday-fun-2026';
const SITE = `http://localhost:${PORT}${FOLDER}`;

const SCREENS = [
  { screen: 'desktop', device: devices['Desktop Chrome'] },
  { screen: 'phone', device: devices['Pixel 7'] },
];
/** Tests open './', which is the address of their own page. */
const PAGES = [
  { page: 'home', testDir: 'tests/e2e/home', path: '/' },
  { page: 'panda', testDir: 'tests/e2e/panda', path: '/panda/' },
  { page: 'street', testDir: 'holiday/e2e', path: '/holiday/' },
  { page: 'fireside', testDir: 'fireside/e2e', path: '/fireside/' },
  { page: 'paper-snow', testDir: 'paper-snow/e2e', path: '/paper-snow/' },
  { page: 'grand-humbug', testDir: 'grand-humbug/e2e', path: '/grand-humbug/' },
  { page: 'tinsel-line', testDir: 'tinsel-line/e2e', path: '/tinsel-line/' },
  { page: 'stop-sending-birds', testDir: 'stop-sending-birds/e2e', path: '/stop-sending-birds/' },
  { page: 'shoebox-winter', testDir: 'shoebox-winter/e2e', path: '/shoebox-winter/' },
  { page: 'gingerbread-bakery', testDir: 'gingerbread-bakery/e2e', path: '/gingerbread-bakery/' },
  { page: 'seen-gerald', testDir: 'seen-gerald/e2e', path: '/seen-gerald/' },
  { page: 'knot-before-christmas', testDir: 'knot-before-christmas/e2e', path: '/knot-before-christmas/' },
  { page: 'pursued-by-a-goose', testDir: 'pursued-by-a-goose/e2e', path: '/pursued-by-a-goose/' },
  { page: 'par-three', testDir: 'par-three/e2e', path: '/par-three/' },
  { page: 'elephant-in-the-room', testDir: 'elephant-in-the-room/e2e', path: '/elephant-in-the-room/' },
  { page: 'not-even-a-mouse', testDir: 'not-even-a-mouse/e2e', path: '/not-even-a-mouse/' },
  { page: 'some-assembly-required', testDir: 'some-assembly-required/e2e', path: '/some-assembly-required/' },
  { page: 'more-of-gravy', testDir: 'more-of-gravy/e2e', path: '/more-of-gravy/' },
  { page: 'first-no-l', testDir: 'first-no-l/e2e', path: '/first-no-l/' },
  { page: 'aunts-go-marching', testDir: 'aunts-go-marching/e2e', path: '/aunts-go-marching/' },
  { page: 'merrily-on-high', testDir: 'merrily-on-high/e2e', path: '/merrily-on-high/' },
  { page: 'do-you-hear', testDir: 'do-you-hear/e2e', path: '/do-you-hear/' },
  { page: 'watch-out', testDir: 'watch-out/e2e', path: '/watch-out/' },
  { page: 'socks-by-night', testDir: 'socks-by-night/e2e', path: '/socks-by-night/' },
  { page: 'itchy-gentlemen', testDir: 'itchy-gentlemen/e2e', path: '/itchy-gentlemen/' },
  { page: 'yonder-peasant', testDir: 'yonder-peasant/e2e', path: '/yonder-peasant/' },
  { page: 'herald-angels-swing', testDir: 'herald-angels-swing/e2e', path: '/herald-angels-swing/' },
  { page: 'every-day', testDir: 'every-day/e2e', path: '/every-day/' },
  { page: 'snow-on-snow', testDir: 'snow-on-snow/e2e', path: '/snow-on-snow/' },
  { page: 'wreck-the-halls', testDir: 'wreck-the-halls/e2e', path: '/wreck-the-halls/' },
  { page: 'lords-a-leaping', testDir: 'lords-a-leaping/e2e', path: '/lords-a-leaping/' },
  { page: 'grow-up-so-fast', testDir: 'grow-up-so-fast/e2e', path: '/grow-up-so-fast/' },
  { page: 'auld-acquaintance', testDir: 'auld-acquaintance/e2e', path: '/auld-acquaintance/' },
  { page: 'new-years-resolution', testDir: 'new-years-resolution/e2e', path: '/new-years-resolution/' },
  { page: 'lost-in-translation', testDir: 'lost-in-translation/e2e', path: '/lost-in-translation/' },
  { page: 'holly-v-ivy', testDir: 'holly-v-ivy/e2e', path: '/holly-v-ivy/' },
  { page: 'city-council', testDir: 'city-council/e2e', path: '/city-council/' },
  { page: 'mid-printer', testDir: 'mid-printer/e2e', path: '/mid-printer/' },
  { page: 'mince-field', testDir: 'mince-field/e2e', path: '/mince-field/' },
  { page: 'cross-words', testDir: 'cross-words/e2e', path: '/cross-words/' },
  { page: 'second-hand', testDir: 'second-hand/e2e', path: '/second-hand/' },
  { page: 'tin-omens', testDir: 'tin-omens/e2e', path: '/tin-omens/' },
  { page: 'going-gold', testDir: 'going-gold/e2e', path: '/going-gold/' },
  { page: 'we-three-kings', testDir: 'we-three-kings/e2e', path: '/we-three-kings/' },
  { page: 'three-ships', testDir: 'three-ships/e2e', path: '/three-ships/' },
  { page: 'everybody-in', testDir: 'everybody-in/e2e', path: '/everybody-in/' },
  { page: 'in-a-mangle', testDir: 'in-a-mangle/e2e', path: '/in-a-mangle/' },
  { page: 'coal-outside', testDir: 'coal-outside/e2e', path: '/coal-outside/' },
  { page: 'midnight-somewhere', testDir: 'midnight-somewhere/e2e', path: '/midnight-somewhere/' },
  { page: 'ministry-of-resolutions', testDir: 'ministry-of-resolutions/e2e', path: '/ministry-of-resolutions/' },
  { page: 'stand-well-back', testDir: 'stand-well-back/e2e', path: '/stand-well-back/' },
  { page: 'best-foot-forward', testDir: 'best-foot-forward/e2e', path: '/best-foot-forward/' },
  { page: 'driving-home', testDir: 'driving-home/e2e', path: '/driving-home/' },
  { page: 'fishful', testDir: 'fishful/e2e', path: '/fishful/' },
  { page: 'until-we-get-some', testDir: 'until-we-get-some/e2e', path: '/until-we-get-some/' },
  { page: 'let-us-draw-him', testDir: 'let-us-draw-him/e2e', path: '/let-us-draw-him/' },
];

/** Smoke tests against the built site. Run `npm run build` first. */
export default defineConfig({
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { screenshot: 'only-on-failure' },
  projects: PAGES.flatMap(({ page, testDir, path }) =>
    SCREENS.map(({ screen, device }) => ({
      name: `${page}-${screen}`,
      testDir,
      use: { ...device, baseURL: SITE + path },
    })),
  ),
  webServer: {
    command: `npm run preview -- --port ${PORT} --strictPort --base ${FOLDER}/`,
    url: `${SITE}/`,
    reuseExistingServer: !process.env.CI,
  },
});
