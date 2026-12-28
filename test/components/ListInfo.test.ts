import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { createPinia, setActivePinia } from 'pinia'
import List from '@/components/List.vue'
import About from '@/components/Parts/List/About.vue'
import ExternalLink from '@/components/Parts/Common/ExternalLink.vue'
import { makeWeather } from '@/test/fixtures/weather'
import { useWeatherStore } from '@/stores/weather'

const hostile = '<img src=x onerror=alert(1)>'

describe('list information', () => {
  it('renders all information in three groups with ordered headings and three detail actions', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    useWeatherStore().weather = makeWeather({
      title: '予報タイトル',
      description: { publicTime: '', publicTimeFormatted: '説明時刻', headlineText: '', bodyText: '', text: '概況本文' },
      forecasts: [...makeWeather().forecasts, ...makeWeather().forecasts, ...makeWeather().forecasts].map((forecast, index) => ({ ...forecast, date: `2026-12-${26 + index}` })),
      copyright: { title: '著作権表示', link: 'https://source.test', image: { title: 'ロゴ', link: '', url: 'https://source.test/logo.png', width: 20, height: 10 }, provider: [{ link: 'https://provider.test', name: '提供名', note: '提供説明' }] }
    })
    const wrapper = await mountSuspended(List, { global: { plugins: [pinia] }, route: '/' })

    expect(wrapper.findAll('h2').map(heading => heading.text())).toEqual(['東京都 東京の天気', 'この先の天気', '登録した地域', '天気の概況', 'この予報について', 'データの提供元'])
    expect(wrapper.findAll('h3').map(heading => heading.text())).toEqual(['概況文', '予報の対象地域', '元になっている気象データ'])
    expect(wrapper.findAll('.facts dt').map(item => item.text())).toEqual([
      '予報の発表日時', '予報を発表した気象台', '気象庁の天気予報ページ',
      '地方名', '都道府県名', '一次細分区域名', '地域名（気象観測所名）',
      '著作権表示', '提供元の URL', '提供元のロゴ', 'リンク', '名称', '説明'
    ])
    for (const value of ['2026/12/26 05:00', '気象庁', 'https://example.test/weather', '関東', '東京都', '東京地方', '東京', '著作権表示', 'https://source.test', 'ロゴ', 'https://provider.test', '提供名', '提供説明', '説明時刻', '概況本文']) {
      expect(wrapper.text()).toContain(value)
    }
    expect(wrapper.text()).not.toContain('予報タイトル')
    expect(wrapper.get('.facts img').attributes()).toMatchObject({ src: 'https://source.test/logo.png', alt: 'ロゴ', width: '20', height: '10' })
    expect(wrapper.findAll('.summary [data-forecast-date]')).toHaveLength(3)
    expect(wrapper.findAll('.summary [data-forecast-date]').every(button => button.text().includes('詳細'))).toBe(true)
    expect(wrapper.find('.overview button').exists()).toBe(false)
  })

  it('keeps API text inert, falls back for unsafe links and images, and displays empty values as dashes', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    useWeatherStore().weather = makeWeather({
      title: hostile,
      publishingOffice: hostile,
      link: 'javascript:alert(1)',
      description: { publicTime: '', publicTimeFormatted: '', headlineText: '', bodyText: '', text: hostile },
      copyright: { title: hostile, link: 'javascript:alert(1)', image: { title: 'logo fallback', link: '', url: 'data:text/html,x', width: 1, height: 1 }, provider: [{ link: 'javascript:alert(1)', name: hostile, note: hostile }] }
    })
    const wrapper = await mountSuspended(List, { global: { plugins: [pinia] }, route: '/' })

    expect(wrapper.find('img[onerror]').exists()).toBe(false)
    expect(wrapper.find('a[href^="javascript:"]').exists()).toBe(false)
    expect(wrapper.find('img[src^="data:"]').exists()).toBe(false)
    expect(wrapper.text().split(hostile)).toHaveLength(5 + 1)
    expect(wrapper.text().split('javascript:alert(1)')).toHaveLength(3 + 1)
    expect(wrapper.text()).toContain('logo fallback')
    expect(wrapper.text()).toContain('—')
  })

  it('renders only validated HTTP URLs as links', async () => {
    const safe = await mountSuspended(ExternalLink, { props: { href: 'https://example.test/path' } })
    const unsafe = await mountSuspended(ExternalLink, { props: { href: 'javascript:alert(1)' } })
    expect(safe.get('a').attributes()).toMatchObject({ href: 'https://example.test/path', target: '_blank', rel: 'noopener' })
    expect(unsafe.find('a').exists()).toBe(false)
    expect(unsafe.text()).toBe('javascript:alert(1)')
  })

  it('shows a dash for an empty link', async () => {
    const wrapper = await mountSuspended(ExternalLink, { props: { href: '' } })
    expect(wrapper.find('a').exists()).toBe(false)
    expect(wrapper.text()).toBe('—')
  })

  it('does not crash when the response lacks location or copyright', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const weather = makeWeather()
    Reflect.deleteProperty(weather, 'location')
    Reflect.deleteProperty(weather, 'copyright')
    useWeatherStore().weather = weather
    const wrapper = await mountSuspended(About, { global: { plugins: [pinia] } })
    expect(wrapper.text()).toContain('2026/12/26 05:00')
    expect(wrapper.findAll('.facts dd').slice(3).map(item => item.text())).toEqual(Array(10).fill('—'))
  })
})
