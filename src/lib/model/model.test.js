import { describe, expect, it } from 'vitest'
import {
  cleanIconUrl,
  cleanTitle,
  createSettings,
  isDarkColor,
  normalizeHexColor,
  normalizeSettings,
  createDocument,
  createFolder,
  createLink,
  createSpace,
  deviceTag,
  isVisibleOnDevice,
  migrate,
  normalizeUrl,
  parseDocument,
  parseSyncedEnvelope,
  selectActiveSpaceId,
  selectLinks,
  toSyncedEnvelope,
} from './index.js'

const NOW = '2026-11-28T12:00:00.000Z'

function sampleDocument() {
  const doc = createDocument({ now: NOW, deviceName: 'Laptop' })
  const space = createSpace({ name: 'Work', icon: '🦀' }, NOW)
  const folder = createFolder({ spaceId: space.id, name: 'Clients' }, NOW)
  const link = createLink(
    { folderId: folder.id, url: 'https://example.com', title: 'Dashboard', tags: ['client'] },
    NOW,
  )
  doc.synced = { ...doc.synced, spaces: [space], folders: [folder], links: [link] }
  return { doc, space, folder, link }
}

describe('createDocument', () => {
  it('creates a valid document with the synced / deviceLocal split', () => {
    const doc = createDocument({ now: NOW })
    expect(doc.synced).toEqual({ spaces: [], folders: [], links: [], settings: createSettings() })
    expect(doc.deviceLocal.deviceId).toMatch(/^de_/)
    expect(parseDocument(doc)).toEqual({ ok: true, value: doc })
  })

  it('generates prefixed ids', () => {
    const { space, folder, link } = sampleDocument()
    expect(space.id).toMatch(/^sp_/)
    expect(folder.id).toMatch(/^fo_/)
    expect(link.id).toMatch(/^li_/)
  })
})

describe('parseDocument', () => {
  it('accepts a complete sample document', () => {
    const { doc } = sampleDocument()
    expect(parseDocument(doc).ok).toBe(true)
  })

  it('fills in optional fields and drops unknown ones', () => {
    const { doc, link } = sampleDocument()
    const minimal = {
      id: link.id,
      folderId: link.folderId,
      url: link.url,
      updatedAt: NOW,
      extra: 1,
    }
    doc.synced.links = [minimal]
    const result = parseDocument(doc)
    expect(result.ok).toBe(true)
    expect(result.value.synced.links[0]).toEqual({
      id: link.id,
      folderId: link.folderId,
      title: '',
      url: link.url,
      icon: '',
      iconUrl: '',
      tags: [],
      pinned: false,
      pinOrder: 0,
      visibleOn: 'all',
      order: 0,
      updatedAt: NOW,
      deletedAt: null,
    })
  })

  it('cleans tags and turns an empty visibility into "all"', () => {
    const { doc } = sampleDocument()
    doc.synced.links[0].tags = [' client ', 'client', '', 'web']
    doc.synced.links[0].visibleOn = []
    const { value } = parseDocument(doc)
    expect(value.synced.links[0].tags).toEqual(['client', 'web'])
    expect(value.synced.links[0].visibleOn).toBe('all')
  })

  it.each(['javascript:alert(1)', 'data:text/html,<script>', 'not a url', ''])(
    'rejects the URL %j',
    (url) => {
      const { doc } = sampleDocument()
      doc.synced.links[0].url = url
      const result = parseDocument(doc)
      expect(result.ok).toBe(false)
      expect(result.issues[0]).toMatch(/^synced\.links\[0\]\.url/)
    },
  )

  it('rejects ids without prefix and duplicates', () => {
    const { doc, space } = sampleDocument()
    doc.synced.spaces.push({ ...space })
    doc.synced.folders[0].id = 'clients'
    const result = parseDocument(doc)
    expect(result.ok).toBe(false)
    expect(result.issues).toEqual([
      'synced.spaces[1].id: is duplicated (' + space.id + ')',
      'synced.folders[0].id: must be an id with prefix "fo_"',
    ])
  })

  it('rejects invalid dates, unknown themes and empty names', () => {
    const { doc } = sampleDocument()
    doc.updatedAt = 'yesterday'
    doc.deviceLocal.theme = 'pink'
    doc.synced.spaces[0].name = '   '
    const result = parseDocument(doc)
    expect(result.ok).toBe(false)
    expect(result.issues).toHaveLength(3)
  })

  it('rejects anything that is not an object', () => {
    expect(parseDocument(null).ok).toBe(false)
    expect(parseDocument([]).ok).toBe(false)
  })
})

describe('parseSyncedEnvelope', () => {
  it('ignores deviceLocal from a full export', () => {
    const { doc } = sampleDocument()
    const result = parseSyncedEnvelope(doc)
    expect(result.ok).toBe(true)
    expect(result.value).toEqual(toSyncedEnvelope(doc))
    expect(result.value).not.toHaveProperty('deviceLocal')
  })
})

describe('migrate', () => {
  it('applies migrations in order up to the target version', () => {
    const steps = {
      1: (doc) => ({ ...doc, version: 2, a: true }),
      2: (doc) => ({ ...doc, version: 3, b: true }),
    }
    expect(migrate({ version: 1 }, { steps, target: 3 })).toEqual({
      ok: true,
      value: { version: 3, a: true, b: true },
    })
  })

  it('fails when a migration is missing or the document is newer', () => {
    expect(migrate({ version: 1 }, { steps: {}, target: 2 }).issues[0]).toMatch(
      /migration from v1 to v2 is missing/,
    )
    expect(migrate({ version: 9 }).issues[0]).toMatch(/newer version/)
    expect(migrate({}).ok).toBe(false)
  })

  it('detects a migration that does not bump the version', () => {
    const steps = { 1: (doc) => doc }
    expect(migrate({ version: 1 }, { steps, target: 2 }).ok).toBe(false)
  })
})

describe('per-device visibility', () => {
  it('shows "all" on any device and filters by tags', () => {
    const device = { ...createDocument().deviceLocal, deviceTags: ['work'] }
    const link = createLink({ folderId: 'fo_x', url: 'https://example.com' })
    expect(isVisibleOnDevice(link, device)).toBe(true)
    expect(isVisibleOnDevice({ ...link, visibleOn: ['work'] }, device)).toBe(true)
    expect(isVisibleOnDevice({ ...link, visibleOn: ['home'] }, device)).toBe(false)
  })

  it('a "this device only" link does not show up on another device after import', () => {
    const { doc: laptop, folder, link } = sampleDocument()
    link.visibleOn = [deviceTag(laptop.deviceLocal.deviceId)]
    expect(selectLinks(laptop, folder.id)).toHaveLength(1)

    const desktop = createDocument({ deviceName: 'Desktop' })
    desktop.synced = parseSyncedEnvelope(JSON.parse(JSON.stringify(laptop))).value.synced
    expect(selectLinks(desktop, folder.id)).toHaveLength(0)
  })
})

describe('selectActiveSpaceId', () => {
  it('uses the saved space or, if it was deleted, the first available one', () => {
    const { doc, space } = sampleDocument()
    const other = createSpace({ name: 'Personal', order: 1 }, NOW)
    doc.synced.spaces.push(other)
    doc.deviceLocal.activeSpaceId = other.id
    expect(selectActiveSpaceId(doc)).toBe(other.id)
    other.deletedAt = NOW
    expect(selectActiveSpaceId(doc)).toBe(space.id)
  })
})

describe('cleanIconUrl', () => {
  it.each([
    ['https://example.com/logo.png', 'https://example.com/logo.png'],
    [' http://example.com/a.svg ', 'http://example.com/a.svg'],
    ['data:image/png;base64,iVBORw0KGgo=', 'data:image/png;base64,iVBORw0KGgo='],
  ])('keeps %j', (input, expected) => {
    expect(cleanIconUrl(input)).toBe(expected)
  })

  it.each([
    '',
    null,
    'javascript:alert(1)',
    'data:text/html;base64,PGgxPg==',
    'data:image/svg+xml;base64,PHN2Zz4=',
    'ftp://example.com/a.png',
    `data:image/png;base64,${'A'.repeat(40_000)}`,
  ])('drops %j', (input) => {
    expect(cleanIconUrl(input)).toBe('')
  })

  it('drops a bad image when reading a document instead of rejecting it', () => {
    const { doc } = sampleDocument()
    doc.synced.links[0].iconUrl = 'javascript:alert(1)'
    const result = parseDocument(doc)
    expect(result.ok).toBe(true)
    expect(result.value.synced.links[0].iconUrl).toBe('')
  })
})

describe('normalizeUrl', () => {
  it.each([
    ['example.com', 'https://example.com/'],
    ['  http://localhost:3000/a ', 'http://localhost:3000/a'],
    ['mailto:hello@example.com', 'mailto:hello@example.com'],
    ['obsidian://open?vault=x', 'obsidian://open?vault=x'],
  ])('%j → %j', (input, expected) => {
    expect(normalizeUrl(input)).toBe(expected)
  })

  it.each(['', 'javascript:alert(1)', 'data:text/html,hello'])('rejects %j', (input) => {
    expect(normalizeUrl(input)).toBeNull()
  })
})

describe('settings', () => {
  it('falls back to defaults for unknown or unsafe values instead of failing', () => {
    const { doc } = sampleDocument()
    doc.synced.settings = {
      accent: 'neon',
      columns: 99,
      density: 'compact',
      backgroundImage: 'javascript:alert(1)',
      searchUrl: 'https://search.example/?q=',
      updatedAt: NOW,
    }
    const result = parseDocument(doc)
    expect(result.ok).toBe(true)
    expect(result.value.synced.settings).toEqual({
      ...createSettings(NOW),
      density: 'compact',
    })
  })

  it('accepts a custom search URL with %s', () => {
    const settings = normalizeSettings({
      searchEngine: 'custom',
      searchUrl: 'https://s.example/?q=%s',
    })
    expect(settings.searchUrl).toBe('https://s.example/?q=%s')
  })

  it('keeps a custom background color as a 6-digit lowercase hex', () => {
    expect(normalizeSettings({ backgroundColor: '#ABC' }).backgroundColor).toBe('#aabbcc')
    expect(normalizeSettings({ backgroundColor: '12ab9F' }).backgroundColor).toBe('#12ab9f')
    expect(normalizeSettings({ backgroundColor: 'red' }).backgroundColor).toBe(
      createSettings().backgroundColor,
    )
    expect(normalizeSettings({ backgroundColor: 'url(x)' }).backgroundColor).toBe(
      createSettings().backgroundColor,
    )
  })

  it('accepts the solid and custom color backgrounds', () => {
    expect(normalizeSettings({ background: 'sand' }).background).toBe('sand')
    expect(normalizeSettings({ background: 'color' }).background).toBe('color')
  })

  it('focuses the search box by default, unless turned off', () => {
    expect(normalizeSettings({}).focusSearch).toBe(true)
    expect(normalizeSettings({ focusSearch: false }).focusSearch).toBe(false)
    expect(normalizeSettings({ focusSearch: 'no' }).focusSearch).toBe(true)
  })

  it('fills in settings missing from an older document', () => {
    const { doc } = sampleDocument()
    delete doc.synced.settings
    expect(parseDocument(doc).value.synced.settings).toEqual(createSettings())
  })
})

describe('cleanTitle', () => {
  it.each([
    ['(865) YouTube', 'YouTube'],
    ['(1) Home / X', 'Home / X'],
    ['Page design – Figma', 'Page design'],
    ['Pull requests · Issues (12)', 'Pull requests'],
    ['GitHub - Home', 'GitHub - Home'],
    ['  Plain   title ', 'Plain title'],
  ])('%j → %j', (input, expected) => {
    expect(cleanTitle(input)).toBe(expected)
  })
})

describe('colors', () => {
  it('normalizes hex colors', () => {
    expect(normalizeHexColor(' #FFF ')).toBe('#ffffff')
    expect(normalizeHexColor('#12345')).toBeNull()
    expect(normalizeHexColor('')).toBeNull()
  })

  it('tells dark colors from light ones', () => {
    expect(isDarkColor('#000000')).toBe(true)
    expect(isDarkColor('#1e293b')).toBe(true)
    expect(isDarkColor('#ffffff')).toBe(false)
    expect(isDarkColor('#f3eee4')).toBe(false)
  })
})
