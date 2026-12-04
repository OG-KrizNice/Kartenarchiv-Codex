import js from '@eslint/js'
import ts from 'typescript-eslint'

export default [
  { ignores: ['dist/**', 'playwright-report/**', 'test-results/**', 'scripts/**'] },
  js.configs.recommended,
  ...ts.configs.recommended,
]

