---
trigger: always_on
---

# Nuxt 規則

- Nuxt 3 の SPA (`ssr: false`) と Pinia の既存構成に沿う。
- データ取得は Pinia store に集約し、試験では `$fetch` を必ず stub する。
- 天気 fixture は `test/fixtures/weather.ts` の `makeWeather` を使う。
- 変更に対応する単体試験を追加し、分岐カバレッジ 80% 以上を目標にする。
