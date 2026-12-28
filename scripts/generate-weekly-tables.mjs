import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const args = process.argv.slice(2)
const fromIndex = args.indexOf('--from')
const sourceDir = fromIndex >= 0 ? args[fromIndex + 1] : null
const urls = {
  week_area05: 'https://www.jma.go.jp/bosai/forecast/const/week_area05.json',
  week_area: 'https://www.jma.go.jp/bosai/forecast/const/week_area.json',
  area: 'https://www.jma.go.jp/bosai/common/const/area.json',
  page: 'https://www.jma.go.jp/bosai/forecast/'
}

async function get (name) {
  if (sourceDir) { return readFile(join(sourceDir, `${name}${name === 'page' ? '.html' : '.json'}`), 'utf8') }
  const response = await fetch(urls[name])
  if (!response.ok) { throw new Error(`${urls[name]}: ${response.status}`) }
  return response.text()
}

const files = {}
for (const name of Object.keys(urls)) {
  files[name] = await get(name)
  if (!sourceDir && name !== 'page') { await new Promise(resolve => setTimeout(resolve, 500)) }
}
const candidates = JSON.parse(files.week_area05)
const prefectures = JSON.parse(files.week_area)
const area = JSON.parse(files.area)
const match = files.page.match(/TELOPS\s*=\s*(\{[\s\S]*?\})\s*[,;]/)
if (!match) { throw new Error('TELOPS table was not found') }
const telops = JSON.parse(match[1].replace(/(\d+)\s*:/g, '"$1":'))
const infoSource = await readFile(new URL('../utils/consts.ts', import.meta.url), 'utf8')
const cityIds = [...infoSource.matchAll(/id: '(\d{6})'/g)].map(item => item[1])
const weeklyAreas = {}
const weeklyStations = {}
for (const cityId of cityIds) {
  const codes = candidates[cityId]
  const office = cityId === '014030' ? '014100' : cityId === '460040' ? '460100' : area.class10s?.[cityId]?.parent
  if (!Array.isArray(codes) || !office) { throw new Error(`Missing area mapping for ${cityId}`) }
  weeklyAreas[cityId] = { office, areas: codes }
  for (const entries of Object.values(prefectures)) {
    if (!Array.isArray(entries)) { continue }
    for (const entry of entries) { if (codes.includes(entry.week)) { weeklyStations[entry.week] = [...new Set([...(weeklyStations[entry.week] ?? []), entry.amedas])] } }
  }
}
const weatherCodes = Object.fromEntries(Object.entries(telops).map(([code, value]) => [code, { icon: value[0], telop: value[3] }]))
const quote = value => `'${value.replaceAll('\\', '\\\\').replaceAll('\'', '\\\'').replaceAll('\n', '\\n')}'`
const serialize = (value, depth = 0) => {
  const pad = '  '.repeat(depth)
  const childPad = '  '.repeat(depth + 1)
  if (Array.isArray(value)) { return value.length ? `[\n${value.map(item => `${childPad}${serialize(item, depth + 1)}`).join(',\n')}\n${pad}]` : '[]' }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value)
    if (!entries.length) { return '{}' }
    return `{\n${entries.map(([key, item]) => `${childPad}${/^([1-9]\d*)$/.test(key) || /^[$A-Z_a-z][$\w]*$/.test(key) ? key : quote(key)}: ${serialize(item, depth + 1)}`).join(',\n')}\n${pad}}`
  }
  return typeof value === 'string' ? quote(value) : String(value)
}
const output = `/** 気象庁の週間予報で使う区域、観測所、天気コードの対応表です。生成物のため手で直さず、scripts/generate-weekly-tables.mjs を実行してください。 */\n/** 発表官署と選択地域に対応する予報区域コードです。 */\nexport type WeeklyAreaMapping = {\n  /** 予報 JSON の発表官署コード。 */\n  office: string\n  /** 選択地域に対応する予報区域コード。 */\n  areas: string[]\n}\n\n/** 気象庁の週間予報で使う地域別の対応表です。 */\nexport const WEEKLY_AREAS: Record<string, WeeklyAreaMapping> = ${serialize(weeklyAreas)}\n\n/** 週間予報区域コードから気温観測所コードを引く表です。 */\nexport const WEEKLY_STATIONS: Record<string, string[]> = ${serialize(weeklyStations)}\n\n/** 気象庁の天気コードに対応する表示情報です。 */\nexport type WeeklyWeatherCode = {\n  /** 天気の表示文言。 */\n  telop: string\n  /** 気象庁アイコンのファイル名。 */\n  icon: string\n}\n\n/** 気象庁の天気コードから昼の表示文言とアイコンを引く表です。 */\nexport const WEATHER_CODES: Record<string, WeeklyWeatherCode> = ${serialize(weatherCodes)}\n`
await writeFile(new URL('../utils/weeklyTables.ts', import.meta.url), output)
