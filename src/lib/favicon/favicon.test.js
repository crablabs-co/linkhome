import { describe, expect, it } from 'vitest'
import { colorOf, faviconCandidates, letterOf, serviceIconUrl } from './index.js'
import { createIconMemory } from './memory.js'

const SITE_PATHS = [
  '/favicon.ico',
  '/apple-touch-icon.png',
  '/icon.png',
  '/icon.svg',
  '/favicon.svg',
  '/favicon.png',
]

describe('faviconCandidates', () => {
  it('asks the site itself by default, whatever the path of the link', () => {
    expect(faviconCandidates('https://github.com/org/repo#x', 'site')).toEqual(
      SITE_PATHS.map((path) => `https://github.com${path}`),
    )
  })

  it('tries the icon files of frameworks such as Next.js', () => {
    expect(faviconCandidates('https://example.com/panel', 'site')).toContain(
      'https://example.com/icon.png',
    )
  })

  it('ends with the parent domain of a subdomain', () => {
    const candidates = faviconCandidates('http://docs.example.com:8080/a', 'site')
    expect(candidates[0]).toBe('http://docs.example.com:8080/favicon.ico')
    expect(candidates.at(-1)).toBe('http://example.com:8080/favicon.ico')
    expect(faviconCandidates('http://192.168.1.10/', 'site')).toHaveLength(SITE_PATHS.length)
  })

  it('uses a third-party service only when chosen, then the site', () => {
    const candidates = faviconCandidates('https://github.com', 'duckduckgo')
    expect(candidates[0]).toBe('https://icons.duckduckgo.com/ip3/github.com.ico')
    expect(candidates[1]).toBe('https://github.com/favicon.ico')
    expect(faviconCandidates('https://github.com', 'none')).toEqual([])
  })

  it('has no image for non-web links', () => {
    expect(faviconCandidates('mailto:hello@example.com', 'site')).toEqual([])
    expect(faviconCandidates('obsidian://open?vault=a', 'site')).toEqual([])
    expect(serviceIconUrl('mailto:hello@example.com', 'google')).toBeNull()
  })

  it('builds the address of one service for one site', () => {
    expect(serviceIconUrl('https://mail.google.com/mail/u/0/#inbox', 'google')).toBe(
      'https://www.google.com/s2/favicons?domain=mail.google.com&sz=64',
    )
  })
})

describe('createIconMemory', () => {
  const DAY = 24 * 60 * 60 * 1000
  const list = ['https://a.com/favicon.ico', 'https://a.com/icon.png', 'https://a.com/icon.svg']

  function setup() {
    const data = new Map()
    const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }
    let time = 1_000_000
    const clock = { now: () => time, advance: (ms) => (time += ms) }
    const make = () => createIconMemory({ storage, now: clock.now })
    return { make, clock }
  }

  it('tries the address that worked first, also after reopening the page', () => {
    const { make } = setup()
    make().found(list, list[2])
    expect(make().order(list)).toEqual([list[2], list[0], list[1]])
  })

  it('skips a site with no icon for a few days, unless asked to retry', () => {
    const { make, clock } = setup()
    const memory = make()
    memory.missing(list)
    expect(memory.order(list)).toEqual([])
    expect(memory.order(list, { retry: true })).toEqual(list)
    clock.advance(4 * DAY)
    expect(memory.order(list)).toEqual(list)
  })

  it('survives broken storage', () => {
    const storage = {
      getItem: () => '{not json',
      setItem: () => {
        throw new Error('full')
      },
    }
    const memory = createIconMemory({ storage })
    expect(() => memory.found(list, list[1])).not.toThrow()
    expect(memory.order(list)[0]).toBe(list[1])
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
