import { describe, expect, it } from 'vitest'
import { colorOf, faviconUrl, letterOf } from './index.js'

describe('faviconUrl', () => {
  it('asks the site itself by default', () => {
    expect(faviconUrl('https://github.com/org/repo', 'site')).toBe('https://github.com/favicon.ico')
  })

  it('uses a third-party service only when chosen', () => {
    expect(faviconUrl('https://github.com', 'duckduckgo')).toBe(
      'https://icons.duckduckgo.com/ip3/github.com.ico',
    )
    expect(faviconUrl('https://github.com', 'none')).toBeNull()
  })

  it('has no image for non-web links', () => {
    expect(faviconUrl('mailto:hello@example.com', 'site')).toBeNull()
    expect(faviconUrl('obsidian://open?vault=a', 'site')).toBeNull()
  })
})

describe('letterOf and colorOf', () => {
  it('takes the first letter or digit of the title, or of the domain', () => {
    expect(letterOf('(3) inbox', 'https://mail.example.com')).toBe('I')
    expect(letterOf('', 'https://www.figma.com')).toBe('F')
  })

  it('gives the same color to the same domain', () => {
    expect(colorOf('https://a.example.com/x')).toBe(colorOf('https://a.example.com/y'))
  })
})
