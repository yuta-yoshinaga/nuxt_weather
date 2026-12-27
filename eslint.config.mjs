import { createConfigForNuxt } from '@nuxt/eslint-config'

export default createConfigForNuxt({
  features: {
    stylistic: {
      semi: false,
      quotes: 'single',
      commaDangle: 'never',
      braceStyle: '1tbs'
    }
  }
}).append({
  ignores: ['docs-dist/**']
}).append({
  name: 'project-rules',
  rules: {
    '@stylistic/space-before-function-paren': ['error', 'always'],
    '@stylistic/quote-props': ['error', 'as-needed'],
    '@stylistic/max-statements-per-line': 'off',
    eqeqeq: ['error', 'always', { null: 'ignore' }],
    curly: ['error', 'all'],
    'dot-notation': 'error',
    'object-shorthand': 'error',
    'no-eval': 'error',
    'no-implied-eval': 'error',
    'no-new-func': 'error',
    'no-throw-literal': 'error',
    'no-self-compare': 'error',
    'no-lonely-if': 'error',
    'no-unneeded-ternary': 'error',
    'no-useless-return': 'error',
    'no-useless-rename': 'error',
    'no-useless-computed-key': 'error',
    'no-return-assign': 'error',
    'no-template-curly-in-string': 'error',
    'array-callback-return': 'error',
    'prefer-promise-reject-errors': 'error',
    'require-await': 'error'
  }
}).append({
  name: 'vue-rules',
  files: ['**/*.vue'],
  rules: {
    // Parts は Nuxt の自動 import でパスが接頭辞になり、pages/layouts は単語 1 つが規約。
    'vue/multi-word-component-names': 'off',
    'vue/max-attributes-per-line': ['warn', { singleline: 5 }],
    'vue/no-v-html': 'error'
  }
})
