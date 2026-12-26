import type { WeatherData } from '@/types/weather'

export const makeWeather = (overrides: Partial<WeatherData> = {}): WeatherData => ({
  publicTime: '2026-12-26T05:00:00+09:00',
  publicTimeFormatted: '2026/12/26 05:00',
  publishingOffice: '気象庁',
  title: '東京都の天気',
  link: 'https://example.test/weather',
  description: {
    publicTime: '2026-12-26T05:00:00+09:00',
    publicTimeFormatted: '2026/12/26 05:00',
    headlineText: '',
    bodyText: '',
    text: ''
  },
  forecasts: [{
    date: '2026-12-26',
    dateLabel: '今日',
    telop: '晴れ',
    detail: { weather: '晴れ', wind: '北の風', wave: '0.5メートル' },
    temperature: {
      min: { celsius: '10', fahrenheit: '50' },
      max: { celsius: '18', fahrenheit: '64.4' }
    },
    chanceOfRain: { T00_06: '0%', T06_12: '0%', T12_18: '10%', T18_24: '10%' },
    image: { title: '晴れ', url: 'https://example.test/sun.png', width: 1, height: 1 }
  }],
  location: { area: '関東', prefecture: '東京都', district: '東京地方', city: '東京' },
  copyright: {
    title: 'Weather',
    link: 'https://example.test',
    image: { title: 'Weather', link: 'https://example.test', url: 'https://example.test/logo.png', width: 1, height: 1 },
    provider: []
  },
  ...overrides
})
