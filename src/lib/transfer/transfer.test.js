import { describe, expect, it } from 'vitest'
import { createDocument, createFolder, createLink, createSpace, live } from '../model/index.js'
import {
  backupFileName,
  countSynced,
  createBackup,
  isBookmarksHtml,
  mergeBackup,
  parseBookmarksHtml,
  planBookmarksImport,
  readBackup,
  replaceWithBackup,
} from './index.js'

const T1 = '2026-11-28T10:00:00.000Z'
const NOW = '2026-11-28T12:00:00.000Z'

function sample() {
  const doc = createDocument({ now: T1 })
  const space = createSpace({ name: 'Work' }, T1)
  const folder = createFolder({ spaceId: space.id, name: 'Tools' }, T1)
  const link = createLink({ folderId: folder.id, url: 'https://example.com/', title: 'Ex' }, T1)
  const gone = { ...createLink({ folderId: folder.id, url: 'https://old.example/' }, T1) }
  gone.deletedAt = T1
  doc.synced = { ...doc.synced, spaces: [space], folders: [folder], links: [link, gone] }
  return { doc, space, folder, link, gone }
}

describe('backups', () => {
  it('round-trips without device data', () => {
    const { doc } = sample()
    const text = createBackup(doc, NOW)
    expect(JSON.parse(text)).not.toHaveProperty('deviceLocal')
    const result = readBackup(text)
    expect(result.ok).toBe(true)
    expect(result.value).toEqual(doc.synced)
    expect(countSynced(result.value)).toEqual({ spaces: 1, folders: 1, links: 1 })
  })

  it('a link deleted here stays deleted when the backup is added elsewhere', () => {
    const { doc, link } = sample()
    const elsewhere = structuredClone(doc.synced)
    doc.synced.links[0] = { ...link, deletedAt: NOW, updatedAt: NOW }
    const backup = readBackup(createBackup(doc, NOW)).value
    expect(live(mergeBackup(elsewhere, backup).links)).toEqual([])
  })

  it('names the file after the day', () => {
    expect(backupFileName(NOW)).toBe('linkhome-2026-11-28.json')
  })

  it('explains files that are not backups', () => {
    expect(readBackup('{oops').issues).toEqual(['The file is not valid JSON.'])
    expect(readBackup('{"hello":1}').ok).toBe(false)
  })

  it('merge keeps local items and adds the new ones', () => {
    const { doc } = sample()
    const other = sample().doc
    const merged = mergeBackup(doc.synced, other.synced)
    expect(live(merged.links)).toHaveLength(2)
  })

  it('replace deletes what is not in the backup and stamps the rest with now', () => {
    const { doc, link } = sample()
    const backup = sample().doc.synced
    const result = replaceWithBackup(doc.synced, backup, NOW)
    const removed = result.links.find((item) => item.id === link.id)
    expect(removed.deletedAt).toBe(NOW)
    expect(live(result.links).map((item) => item.id)).toEqual([backup.links[0].id])
    expect(live(result.links)[0].updatedAt).toBe(NOW)
    expect(result.settings.updatedAt).toBe(NOW)
  })
})

const CHROME = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>
<DL><p>
    <DT><H3 ADD_DATE="1" PERSONAL_TOOLBAR_FOLDER="true">Bookmarks bar</H3>
    <DL><p>
        <DT><A HREF="https://github.com/" ADD_DATE="1" ICON="data:image/png;base64,AAA">GitHub</A>
        <DT><H3>Dev</H3>
        <DL><p>
            <DT><A HREF="https://developer.mozilla.org/">MDN &amp; docs</A>
            <DT><H3>Tools</H3>
            <DL><p>
                <DT><A HREF="https://vite.dev/" TAGS="build,js">(3) Vite docs home – Vite</A>
                <DT><A HREF="javascript:alert(1)">Bookmarklet</A>
            </DL><p>
            <DT><H3>Empty</H3>
            <DL><p>
            </DL><p>
        </DL><p>
    </DL><p>
    <DT><H3>Other bookmarks</H3>
    <DL><p>
        <DT><A HREF="place:sort=8">Recent</A>
        <DT><A HREF="https://example.com/a">A</A>
    </DL><p>
    <DT><A HREF="https://loose.example/"></A>
</DL><p>`

describe('bookmarks', () => {
  it('detects bookmark files', () => {
    expect(isBookmarksHtml(CHROME)).toBe(true)
    expect(isBookmarksHtml('{"version":1}')).toBe(false)
  })

  it('flattens folders into paths and drops the browser roots', () => {
    const { folders, skipped } = parseBookmarksHtml(CHROME)
    expect(folders.map((folder) => folder.name)).toEqual([
      'Bookmarks bar',
      'Dev',
      'Dev / Tools',
      'Other bookmarks',
      'Bookmarks',
    ])
    expect(skipped).toBe(2)
    expect(folders[1].links[0].title).toBe('MDN & docs')
    expect(folders[2].links[0]).toEqual({
      url: 'https://vite.dev/',
      title: 'Vite docs home',
      tags: ['build', 'js'],
    })
    expect(folders[4].links[0].title).toBe('loose.example')
  })

  it('plans a new space and skips links already saved', () => {
    const { doc } = sample()
    doc.synced.links[0].url = 'https://github.com/'
    const plan = planBookmarksImport(parseBookmarksHtml(CHROME), doc.synced, { now: NOW })
    expect(plan.spaces).toHaveLength(1)
    expect(plan.spaces[0]).toMatchObject({ name: 'Bookmarks', order: 1 })
    expect(plan.duplicates).toBe(1)
    expect(plan.folders.map((folder) => folder.name)).toEqual([
      'Dev',
      'Dev / Tools',
      'Other bookmarks',
      'Bookmarks',
    ])
    expect(plan.links).toHaveLength(4)
    expect(plan.links.every((link) => link.updatedAt === NOW)).toBe(true)
  })

  it('reuses a folder with the same name in an existing space', () => {
    const { doc, space, folder, link } = sample()
    folder.name = 'Dev'
    const plan = planBookmarksImport(parseBookmarksHtml(CHROME), doc.synced, {
      spaceId: space.id,
      skipDuplicates: false,
      now: NOW,
    })
    expect(plan.spaces).toEqual([])
    expect(plan.folders.map((item) => item.name)).not.toContain('Dev')
    const intoDev = plan.links.filter((item) => item.folderId === folder.id)
    expect(intoDev.map((item) => item.order)).toEqual([link.order + 1])
  })
})

describe('bookmarks without anything new', () => {
  it('does not create an empty space', () => {
    const { doc } = sample()
    const parsed = {
      folders: [{ name: 'Dev', links: [{ url: 'https://example.com/', title: 'Ex', tags: [] }] }],
      skipped: 0,
    }
    const plan = planBookmarksImport(parsed, doc.synced, { now: NOW })
    expect(plan).toMatchObject({ spaceId: null, spaces: [], folders: [], links: [], duplicates: 1 })
  })
})
