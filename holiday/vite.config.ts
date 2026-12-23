import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

/** Builds this page on its own, next to the game, so neither affects the other. */
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: './',
  build: { outDir: '../dist/holiday', emptyOutDir: true },
});
