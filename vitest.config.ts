import { defineVitestConfig } from '@nuxt/test-utils/config'
import { configDefaults } from 'vitest/config'

export default defineVitestConfig({
  test: {
    exclude: [...configDefaults.exclude, 'e2e/**', 'e2e-site/**'],
    environment: 'nuxt',
    environmentOptions: {
      nuxt: { domEnvironment: 'happy-dom' }
    },
    coverage: {
      provider: 'v8',
      reporter: ['text'],
      include: ['{components,composables,layouts,pages,stores,utils}/**/*.{ts,vue}'],
      thresholds: { branches: 80 }
    }
  }
})
