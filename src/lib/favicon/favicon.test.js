import { describe, expect, it } from 'vitest'
import { colorOf, faviconCandidates, letterOf } from './index.js'

describe('faviconCandidates', () => {
  it('asks the site itself by default, trying common addresses in order', () => {
    expect(faviconCandidates('https://github.com/org/repo', 'site')).toEqual([
      'https://github.com/favicon.ico',
      'https://github.com/apple-touch-icon.png',
    ])
  })

  it('falls back to the parent domain of a subdomain', () => {
    expect(faviconCandidates('http://docs.example.com:8080/a', 'site')).toEqual([
      'http://docs.example.com:8080/favicon.ico',
      'http://docs.example.com:8080/apple-touch-icon.png',
      'http://example.com:8080/favicon.ico',
    ])
    expect(faviconCandidates('http://192.168.1.10/', 'site')).toHaveLength(2)
  })

  it('uses a third-party service only when chosen, then the site', () => {
    expect(faviconCandidates('https://github.com', 'duckduckgo')).toEqual([
      'https://icons.duckduckgo.com/ip3/github.com.ico',
      'https://github.com/favicon.ico',
      'https://github.com/apple-touch-icon.png',
    ])
    expect(faviconCandidates('https://github.com', 'none')).toEqual([])
  })

  it('has no image for non-web links', () => {
    expect(faviconCandidates('mailto:hello@example.com', 'site')).toEqual([])
    expect(faviconCandidates('obsidian://open?vault=a', 'site')).toEqual([])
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
