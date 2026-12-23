import js from '@eslint/js';
import tseslint from 'typescript-eslint';

/** Forbid imports that would cross a lane boundary. See DESIGN.md. */
const forbidImports = (files, group, message) => ({
  files,
  rules: {
    'no-restricted-imports': ['error', { patterns: [{ group, message }] }],
  },
});

export default tseslint.config(
  { ignores: ['dist/', 'coverage/'] },
  js.configs.recommended,
  {
    files: ['**/*.ts'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: { parserOptions: { projectService: true } },
  },
  forbidImports(
    ['src/core/**/*.ts'],
    ['**/render/**', '**/ui/**'],
    'src/core is pure game logic and must not depend on render or ui.',
  ),
  {
    files: ['src/core/**/*.ts'],
    rules: {
      'no-restricted-globals': ['error', 'window', 'document', 'performance', 'localStorage'],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'Core must stay deterministic.' },
      ],
    },
  },
  forbidImports(['src/render/**/*.ts'], ['**/ui/**'], 'src/render must not depend on ui.'),
  forbidImports(['src/ui/**/*.ts'], ['**/render/**'], 'src/ui must not depend on render.'),
);
