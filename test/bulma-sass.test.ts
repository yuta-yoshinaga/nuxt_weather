// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { readFile } from 'node:fs/promises'
import { compileString } from 'sass'

describe('Bulma の Sass 構成', () => {
  it('使用する部品とテーマ変数だけを出力する', async () => {
    const source = await readFile('assets/sass/bulma.scss', 'utf8')
    const { css } = compileString(source, { loadPaths: ['node_modules'], quietDeps: true })

    for (const selector of [
      '.button.is-primary', '.button.is-link', '.button.is-loading', '.button.is-small',
      '.box', '.title.is-4', '.title.is-5', '.title.is-6', '.message.is-danger',
      '.select select', '.label', '.section', '.columns.is-mobile', '.columns.is-multiline',
      '.column.is-half-mobile', '.column.is-full-mobile', '.column.is-one-third',
      '.column.is-one-third-tablet', '.mt-2', '.mt-3', '.mt-4', '.mt-5',
      '.mb-2', '.mb-3', '.mb-4', '.mb-5', '.ml-2'
    ]) {
      expect(css, `missing ${selector}`).toContain(selector)
    }
    for (const variable of ['--bulma-text:', '--bulma-text-strong:', '--bulma-border-weak:', '--bulma-control-height:']) {
      expect(css, `missing ${variable}`).toContain(variable)
    }
    expect(css).toMatch(/@media \(prefers-color-scheme: dark\)/)
    expect(css).toMatch(/@media \(prefers-color-scheme: light\)/)
    expect(css).toContain('@keyframes spinAround')
    expect(css).not.toContain('.navbar')
    expect(css).not.toContain('.modal')
  // Bulma のコンパイルは、他の試験と並ぶと既定の 5 秒を超えることがある。
  }, 30_000)
})
