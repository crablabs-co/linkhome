import { describe, expect, it } from 'vitest'
import { createLink, createSettings } from '../model/index.js'
import { asUrl, parseQuery, searchEntries, webSearchUrl } from './index.js'

const space = { name: 'Work' }
const folder = { name: 'Clients' }
const entry = (input) => ({ link: createLink({ folderId: 'fo_a', ...input }), folder, space })

const entries = [
  entry({ url: 'https://github.com', title: 'GitHub', tags: ['dev'] }),
  entry({ url: 'https://figma.com/file/1', title: 'Diseño de páginas', tags: ['client'] }),
  entry({ url: 'https://mail.example.com', title: 'Mail' }),
  entry({ url: 'https://docs.example.com/hub', title: 'Team docs', tags: ['dev', 'client'] }),
]
const titles = (query) => searchEntries(entries, query).map((e) => e.link.title)

describe('searchEntries', () => {
  it('ignores accents and case', () => {
    expect(titles('DISENO')).toEqual(['Diseño de páginas'])
  })

  it('every word must match something', () => {
    expect(titles('team docs')).toEqual(['Team docs'])
    expect(titles('team nothing')).toEqual([])
  })

  it('ranks title matches above host matches', () => {
    expect(titles('hub')).toEqual(['GitHub', 'Team docs'])
  })

  it('#tag filters by tag prefix', () => {
    expect(titles('#cli')).toEqual(['Diseño de páginas', 'Team docs'])
    expect(titles('#dev #client')).toEqual(['Team docs'])
  })

  it('matches folder and space names', () => {
    expect(titles('clients')).toHaveLength(4)
  })

  it('returns nothing for an empty query', () => {
    expect(parseQuery(' # ')).toEqual({ words: [], tags: [] })
    expect(titles('  ')).toEqual([])
  })
})

describe('asUrl', () => {
  it.each([
    ['example.com', 'https://example.com/'],
    ['localhost:3000/app', 'https://localhost:3000/app'],
    ['http://intranet', 'http://intranet/'],
    ['192.168.1.1', 'https://192.168.1.1/'],
  ])('%j is an address', (input, expected) => {
    expect(asUrl(input)).toBe(expected)
  })

  it.each(['github', 'two words.com', 'javascript:alert(1)', ''])('%j is not', (input) => {
    expect(asUrl(input)).toBeNull()
  })
})

describe('webSearchUrl', () => {
  it('uses the chosen engine and encodes the query', () => {
    const settings = { ...createSettings(), searchEngine: 'google' }
    expect(webSearchUrl(settings, ' a&b ')).toBe('https://www.google.com/search?q=a%26b')
  })

  it('uses the custom URL, or DuckDuckGo when it is empty', () => {
    const custom = {
      ...createSettings(),
      searchEngine: 'custom',
      searchUrl: 'https://s.example/?q=%s',
    }
    expect(webSearchUrl(custom, 'x')).toBe('https://s.example/?q=x')
    expect(webSearchUrl({ ...custom, searchUrl: '' }, 'x')).toBe('https://duckduckgo.com/?q=x')
  })
})
