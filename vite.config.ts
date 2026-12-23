import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative asset paths, so the build works from any static host or subfolder.
  base: './',
  build: {
    rollupOptions: {
      // The menu, the game and the Singing Street are separate pages.
      input: ['index.html', 'panda/index.html', 'holiday/index.html'],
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
