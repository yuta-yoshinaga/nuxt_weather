module.exports = {
  root: true,
  env: {
    browser: true,
    node: true
  },
  extends: [
    '@nuxtjs/eslint-config-typescript',
    'plugin:vue/vue3-recommended'
  ],
  ignorePatterns: ['.nuxt', '.output', 'dist', 'coverage'],
  rules: {
    // Parts は Nuxt の自動 import でパスが接頭辞になり、pages/layouts は単語 1 つが規約。
    'vue/multi-word-component-names': 'off'
  }
}
