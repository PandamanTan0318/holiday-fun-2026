import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative asset paths, so the build works from any static host or subfolder.
  base: './',
  build: {
    rollupOptions: {
      // Every page is its own document.
      input: ['index.html', 'in-a-mangle/index.html', 'coal-outside/index.html', 'panda/index.html', 'holiday/index.html', 'fireside/index.html', 'paper-snow/index.html', 'grand-humbug/index.html', 'tinsel-line/index.html', 'stop-sending-birds/index.html', 'shoebox-winter/index.html', 'gingerbread-bakery/index.html', 'seen-gerald/index.html', 'knot-before-christmas/index.html', 'pursued-by-a-goose/index.html', 'par-three/index.html', 'elephant-in-the-room/index.html', 'not-even-a-mouse/index.html', 'some-assembly-required/index.html', 'more-of-gravy/index.html', 'first-no-l/index.html', 'aunts-go-marching/index.html', 'merrily-on-high/index.html', 'do-you-hear/index.html', 'watch-out/index.html', 'socks-by-night/index.html', 'itchy-gentlemen/index.html', 'yonder-peasant/index.html', 'herald-angels-swing/index.html', 'every-day/index.html', 'snow-on-snow/index.html', 'wreck-the-halls/index.html', 'lords-a-leaping/index.html', 'lost-in-translation/index.html', 'midnight-somewhere/index.html', 'grow-up-so-fast/index.html', 'ministry-of-resolutions/index.html', 'auld-acquaintance/index.html', 'second-hand/index.html', 'tin-omens/index.html', 'new-years-resolution/index.html', 'stand-well-back/index.html', 'best-foot-forward/index.html', 'everybody-in/index.html', 'three-ships/index.html', 'holly-v-ivy/index.html', 'city-council/index.html', 'mid-printer/index.html', 'mince-field/index.html', 'we-three-kings/index.html', 'going-gold/index.html', 'driving-home/index.html', 'fishful/index.html', 'until-we-get-some/index.html', 'let-us-draw-him/index.html', 'cross-words/index.html'],
    },
  },
  test: {
    environment: 'node',
    // Lanes keep unit tests beside their code. Cross-lane tests live in tests/.
    include: ['tests/**/*.test.ts', 'src/**/*.test.ts'],
    // Simulations play hours of game time. Coverage and slow machines add to it.
    testTimeout: 30_000,
    coverage: {
      include: ['src/core/**/*.ts'],
      exclude: ['**/*.test.ts', 'src/core/testing.ts'],
      reporter: ['text'],
      thresholds: { statements: 90, branches: 90, functions: 90, lines: 90 },
    },
  },
});
