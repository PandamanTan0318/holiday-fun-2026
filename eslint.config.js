import js from '@eslint/js';
import tseslint from 'typescript-eslint';

const CORE_INNER_FILES = {
  group: ['**/core/*'],
  message: 'Import core through src/core/index.ts.',
};

/** Forbid imports that would cross a lane boundary. See DESIGN.md. */
const forbidImports = (files, ...patterns) => ({
  files,
  rules: {
    'no-restricted-imports': ['error', { patterns }],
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
    {
      group: ['**/render', '**/ui'],
      message: 'src/core is pure game logic and must not depend on render or ui.',
    },
  ),
  {
    files: ['src/core/**/*.ts'],
    rules: {
      'no-restricted-globals': ['error', 'window', 'document', 'performance', 'localStorage', 'Date'],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'Core must stay deterministic.' },
      ],
    },
  },
  forbidImports(
    ['src/render/**/*.ts'],
    { group: ['**/ui'], message: 'src/render must not depend on ui.' },
    CORE_INNER_FILES,
  ),
  forbidImports(
    ['src/ui/**/*.ts'],
    { group: ['**/render'], message: 'src/ui must not depend on render.' },
    CORE_INNER_FILES,
  ),
  forbidImports(['src/main.ts', 'tests/**/*.ts'], CORE_INNER_FILES),
);
