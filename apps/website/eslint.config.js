import js from '@eslint/js'
import globals from 'globals'
import tseslint from 'typescript-eslint'

// Lints the TypeScript modules. .astro templates are checked by the build.
export default tseslint.config(
  { ignores: ['dist', '.astro'] },
  {
    files: ['**/*.ts'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: { ecmaVersion: 2022, globals: globals.browser },
  },
)
