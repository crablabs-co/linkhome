import { describe, expect, it } from 'vitest'
import { createLink, createSettings } from '../model/index.js'
import { isSameSynced, mergeCollection, mergeSynced, pickWinner } from './index.js'

const T1 = '2026-11-28T10:00:00.000Z'
const T2 = '2026-11-28T11:00:00.000Z'
const T3 = '2026-11-28T12:00:00.000Z'

const link = (overrides = {}) => ({
  ...createLink({ folderId: 'fo_a', url: 'https://example.com', title: 'Example' }, T1),
  ...overrides,
})
const settings = createSettings()
const synced = (links, s = settings) => ({ spaces: [], folders: [], links, settings: s })

describe('pickWinner', () => {
  it('the most recent updatedAt wins', () => {
    const old = link({ title: 'old' })
    const fresh = { ...old, title: 'new', updatedAt: T2 }
    expect(pickWinner(old, fresh)).toBe(fresh)
    expect(pickWinner(fresh, old)).toBe(fresh)
  })

  it('on a tie the deletion wins', () => {
    const a = link({ updatedAt: T2 })
    const deleted = { ...a, deletedAt: T2 }
    expect(pickWinner(a, deleted)).toBe(deleted)
    expect(pickWinner(deleted, a)).toBe(deleted)
  })

  it('on a tie without deletion it picks the same one in both directions', () => {
    const a = link({ title: 'A', updatedAt: T2 })
    const b = { ...a, title: 'B' }
    expect(pickWinner(a, b)).toBe(pickWinner(b, a))
  })
})

describe('mergeCollection', () => {
  it('combines items that only exist in one of the copies', () => {
    const a = link()
    const b = link()
    expect(mergeCollection([a], [b])).toEqual([a, b])
  })

  it('returns the same reference when nothing changes', () => {
    const a = link()
    const local = [a]
    expect(mergeCollection(local, [{ ...a }])).toBe(local)
    expect(mergeCollection(local, [])).toBe(local)
  })

  it('a deletion does not come back even if the other copy has the item unchanged', () => {
    const original = link()
    const deleted = { ...original, deletedAt: T2, updatedAt: T2 }
    expect(mergeCollection([original], [deleted])).toEqual([deleted])
    expect(mergeCollection([deleted], [original])).toEqual([deleted])
  })

  it('an edit made after the deletion wins', () => {
    const original = link()
    const deleted = { ...original, deletedAt: T2, updatedAt: T2 }
    const edited = { ...original, title: 'Edited', updatedAt: T3 }
    expect(mergeCollection([deleted], [edited])).toEqual([edited])
  })

  it('moving a link to another folder does not duplicate it', () => {
    const original = link({ folderId: 'fo_a' })
    const moved = { ...original, folderId: 'fo_b', updatedAt: T2 }
    const merged = mergeCollection([original], [moved])
    expect(merged).toHaveLength(1)
    expect(merged[0].folderId).toBe('fo_b')
  })
})

describe('mergeSynced', () => {
  it('is commutative in content', () => {
    const shared = link()
    const local = synced([{ ...shared, title: 'Local', updatedAt: T2 }, link()])
    const remote = synced([{ ...shared, title: 'Remote', updatedAt: T3 }, link()])
    expect(isSameSynced(mergeSynced(local, remote), mergeSynced(remote, local))).toBe(true)
  })

  it('returns the same local object when the remote adds nothing', () => {
    const local = synced([link()])
    expect(mergeSynced(local, synced([]))).toBe(local)
  })
})

describe('isSameSynced', () => {
  it('ignores list order', () => {
    const a = link()
    const b = link()
    expect(isSameSynced(synced([a, b]), synced([b, a]))).toBe(true)
    expect(isSameSynced(synced([a]), synced([{ ...a, title: 'other' }]))).toBe(false)
  })
})

describe('settings', () => {
  it('the most recent settings win as a whole', () => {
    const local = synced([], { ...settings, accent: 'green', updatedAt: T2 })
    const remote = synced([], { ...settings, accent: 'pink', density: 'compact', updatedAt: T3 })
    expect(mergeSynced(local, remote).settings).toBe(remote.settings)
    expect(mergeSynced(remote, local)).toBe(remote)
  })

  it('real settings win over the defaults of a new device', () => {
    const fresh = synced([])
    const used = synced([], { ...settings, accent: 'teal', updatedAt: T1 })
    expect(mergeSynced(fresh, used).settings.accent).toBe('teal')
  })
})
