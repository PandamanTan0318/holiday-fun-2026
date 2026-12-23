import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative asset paths, so the build works from any static host or subfolder.
  base: './',
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
