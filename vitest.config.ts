import { defineVitestConfig } from '@nuxt/test-utils/config'

export default defineVitestConfig({
  test: {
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
