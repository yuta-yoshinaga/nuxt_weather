---
globs: ["**/*.vue", "**/*.ts"]
---

- Vue コンポーネントは `<script setup lang="ts">` を使う。
- `any` や `@ts-ignore` で型検査を黙らせない。
- 新しい `v-html` を追加しない。
- 試験は `test/` 以下に置き、Vitest と `@nuxt/test-utils` の既存設定に合わせる。`$fetch` は `mockNuxtImport` で差し替える（Nuxt 4 の自動 import には `vi.stubGlobal` が効かない）。天気データは `test/fixtures/weather.ts` の `makeWeather` を使う。
