import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import Box from '@/components/Parts/Common/Box.vue'
import BoxWrap from '@/components/Parts/Common/BoxWrap.vue'

const hostileText = '<img src=x onerror=alert(1)>'

describe('Box', () => {
  it('uses a paragraph for a non-control label', () => {
    const wrapper = mount(Box, { props: { curTitle: 'title' } })
    expect(wrapper.get('.label').element.tagName).toBe('P')
  })

  it('uses h2 by default and supports h3 for wrapped headings', () => {
    const props = { label: 'group', elements: [{ title: 'item', propaty: 'value' }] }
    const defaultHeading = mount(BoxWrap, { props })
    const nestedHeading = mount(BoxWrap, { props: { ...props, headingLevel: 'h3' } })
    expect(defaultHeading.get('.label').element.tagName).toBe('H2')
    expect(nestedHeading.get('.label').element.tagName).toBe('H3')
  })

  it('renders strings as text', () => {
    const wrapper = mount(Box, { props: { curTitle: 'title', curPropaty: hostileText } })
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.text()).toContain(hostileText)
  })

  it('renders safe links with target and rel', () => {
    const wrapper = mount(Box, { props: { curTitle: 'title', curPropaty: { type: 'link', href: 'https://example.test/path' } } })
    expect(wrapper.get('a').attributes()).toMatchObject({ href: 'https://example.test/path', target: '_blank', rel: 'noopener' })
    expect(wrapper.get('a').text()).toBe('https://example.test/path')
  })

  it('renders unsafe links as text', () => {
    const wrapper = mount(Box, { props: { curTitle: 'title', curPropaty: { type: 'link', href: 'javascript:alert(1)' } } })
    expect(wrapper.find('a').exists()).toBe(false)
    expect(wrapper.text()).toContain('javascript:alert(1)')
  })

  it('renders safe images and falls back to alt text for unsafe sources', () => {
    const safe = mount(Box, { props: { curTitle: 'title', curPropaty: { type: 'image', src: 'https://example.test/img.png', alt: 'photo', width: 10, height: 20 } } })
    expect(safe.get('img').attributes()).toMatchObject({ src: 'https://example.test/img.png', alt: 'photo', width: '10', height: '20' })
    const unsafe = mount(Box, { props: { curTitle: 'title', curPropaty: { type: 'image', src: 'data:text/html,x', alt: 'fallback', width: 10, height: 20 } } })
    expect(unsafe.find('img').exists()).toBe(false)
    expect(unsafe.text()).toContain('fallback')
  })

  it('accepts null and empty strings and renders slot content', () => {
    for (const value of [null, '']) {
      const wrapper = mount(Box, { props: { curTitle: 'title', curPropaty: value } })
      expect(wrapper.get('.box-text').text()).toBe('—')
    }
    const wrapper = mount(Box, { props: { curTitle: 'title', curPropaty: 'ignored' }, slots: { default: '<button>slot content</button>' } })
    expect(wrapper.get('button').text()).toBe('slot content')
  })
})
