import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      'node_modules',
      'reports',
      '.stryker-tmp',
      'test-results',
      'playwright-report',
      '.arbetskopior',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    // Hookarna körs av Claude Code med Node.
    files: ['.claude/hooks/**/*.mjs'],
    languageOptions: {
      globals: {
        console: 'readonly',
        process: 'readonly',
      },
    },
  },
  {
    files: ['public/**/*.js'],
    languageOptions: {
      globals: {
        document: 'readonly',
        fetch: 'readonly',
        FormData: 'readonly',
        Option: 'readonly',
      },
    },
  },
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
);
