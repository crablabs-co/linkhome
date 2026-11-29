// Folder cards of the active space. One drag and drop context covers both
// folders (reordered by their header) and links (reordered within a folder
// or moved to another one). While a link is dragged, a local preview of
// every folder's contents is kept; the store is only written on drop.

import {
  DndContext,
  DragOverlay,
  closestCenter,
  pointerWithin,
  rectIntersection,
} from '@dnd-kit/core'
import { SortableContext, arrayMove, rectSortingStrategy } from '@dnd-kit/sortable'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks'
import { ui } from '../app/ui.js'
import { selectFolders, selectLinks } from '../lib/model/index.js'
import { appStore } from '../store/index.js'
import { dndAccessibility, isFolderId, isLinkId, swallowNextClick, useDndSensors } from './dnd.js'
import { FolderCard } from './FolderCard.jsx'
import { Button } from './form.jsx'
import { FolderPlusIcon } from './icons.jsx'
import { LinkRowView } from './LinkRow.jsx'

/**
 * Where a dragged link is: the link under the pointer or, over a folder, the
 * closest link in it (or the folder itself when it is empty).
 * @param {Record<string, string[]>} items  Link ids by folder id.
 */
function linkCollisions(args, items) {
  const pointerHits = pointerWithin(args)
  const hits = pointerHits.length ? pointerHits : rectIntersection(args)
  const linkHit = hits.find((hit) => isLinkId(hit.id))
  if (linkHit) return [linkHit]

  const folderHit = hits.find((hit) => isFolderId(hit.id))
  if (!folderHit) return []
  const inFolder = items[folderHit.id] ?? []
  const candidates = args.droppableContainers.filter((c) => inFolder.includes(c.id))
  return candidates.length
    ? closestCenter({ ...args, droppableContainers: candidates })
    : [folderHit]
}

export function FolderBoard({ doc, spaceId, settings }) {
  const folders = useMemo(() => selectFolders(doc.synced, spaceId), [doc.synced, spaceId])
  const folderIds = folders.map((folder) => folder.id)
  const linksById = useMemo(
    () => new Map(doc.synced.links.map((link) => [link.id, link])),
    [doc.synced.links],
  )
  const saved = useMemo(
    () =>
      Object.fromEntries(
        folders.map((folder) => [folder.id, selectLinks(doc, folder.id).map((link) => link.id)]),
      ),
    [folders, doc],
  )

  const [preview, setPreview] = useState(/** @type {Record<string, string[]>|null} */ (null))
  const [activeId, setActiveId] = useState(null)
  const items = preview ?? saved
  const itemsRef = useRef(items)
  useLayoutEffect(() => {
    itemsRef.current = items
  })
  const lastOverIdRef = useRef(null)
  const justMovedRef = useRef(false)
  const sensors = useDndSensors()

  useEffect(() => {
    requestAnimationFrame(() => {
      justMovedRef.current = false
    })
  }, [preview])

  const folderOf = (id) => {
    const current = itemsRef.current
    if (id in current) return id
    return Object.keys(current).find((folderId) => current[folderId].includes(id))
  }

  // Folders only collide with folders. A link keeps its last target while
  // the preview is moving it between folders, and when it is over nothing.
  const collisionDetection = useCallback((args) => {
    if (isFolderId(args.active.id)) {
      return closestCenter({
        ...args,
        droppableContainers: args.droppableContainers.filter((c) => isFolderId(c.id)),
      })
    }
    const lastOver = lastOverIdRef.current ? [{ id: lastOverIdRef.current }] : []
    if (justMovedRef.current && lastOver.length) return lastOver

    const hits = linkCollisions(args, itemsRef.current)
    if (!hits.length) return lastOver
    lastOverIdRef.current = hits[0].id
    return hits
  }, [])

  function onDragStart({ active }) {
    setActiveId(active.id)
    lastOverIdRef.current = null
    if (isLinkId(active.id)) setPreview(saved)
  }

  function onDragOver({ active, over }) {
    if (!isLinkId(active.id) || !over) return
    const from = folderOf(active.id)
    const to = folderOf(over.id)
    if (!from || !to || from === to) return
    const current = itemsRef.current
    const target = current[to].filter((id) => id !== active.id)
    let index = target.indexOf(over.id)
    if (index < 0) {
      index = target.length
    } else {
      const dragged = active.rect.current.translated
      if (dragged && dragged.top > over.rect.top + over.rect.height / 2) index += 1
    }
    justMovedRef.current = true
    setPreview({
      ...current,
      [from]: current[from].filter((id) => id !== active.id),
      [to]: [...target.slice(0, index), active.id, ...target.slice(index)],
    })
  }

  function finish() {
    swallowNextClick()
    setActiveId(null)
    setPreview(null)
  }

  function onDragEnd({ active, over }) {
    const current = itemsRef.current
    finish()
    if (!over) return

    if (isFolderId(active.id)) {
      if (active.id === over.id || !isFolderId(over.id)) return
      const from = folderIds.indexOf(active.id)
      const to = folderIds.indexOf(over.id)
      appStore.reorder('folders', arrayMove(folderIds, from, to))
      return
    }

    const folderId = folderOf(active.id)
    if (!folderId) return
    let ids = current[folderId]
    if (isLinkId(over.id) && over.id !== active.id && ids.includes(over.id)) {
      ids = arrayMove(ids, ids.indexOf(active.id), ids.indexOf(over.id))
    }
    const before = saved[folderId] ?? []
    const moved = linksById.get(active.id)?.folderId !== folderId
    const reordered = ids.length !== before.length || ids.some((id, i) => before[i] !== id)
    if (moved || reordered) appStore.moveLink(active.id, folderId, ids)
  }

  if (folders.length === 0) {
    return (
      <div class="mx-auto mt-6 max-w-sm rounded-2xl border border-dashed border-zinc-300 bg-white/60 p-8 text-center dark:border-zinc-700 dark:bg-zinc-900/60">
        <p class="text-sm text-zinc-600 dark:text-zinc-400">
          Folders group your links. Create one to get started.
        </p>
        <Button variant="primary" class="mt-4" onClick={() => ui.openDialog('folder', { spaceId })}>
          <FolderPlusIcon /> New folder
        </Button>
      </div>
    )
  }

  const activeLink = activeId && isLinkId(activeId) ? linksById.get(activeId) : null
  const columns = settings.columns

  return (
    <DndContext
      sensors={sensors}
      accessibility={dndAccessibility}
      collisionDetection={collisionDetection}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={finish}
    >
      <SortableContext items={folderIds} strategy={rectSortingStrategy}>
        <div
          class={
            columns
              ? 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-(--columns) compact:gap-3'
              : 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-4 compact:gap-3'
          }
          style={columns ? { '--columns': `repeat(${columns}, minmax(0, 1fr))` } : undefined}
        >
          {folders.map((folder) => (
            <FolderCard
              key={folder.id}
              folder={folder}
              links={(items[folder.id] ?? []).map((id) => linksById.get(id)).filter(Boolean)}
              settings={settings}
            />
          ))}
          <button
            type="button"
            onClick={() => ui.openDialog('folder', { spaceId })}
            class="flex min-h-24 items-center justify-center gap-2 self-start rounded-2xl border-2 border-dashed border-zinc-300 text-sm text-zinc-500 outline-accent hover:border-zinc-400 hover:text-zinc-700 focus-visible:outline-2 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-zinc-200"
          >
            <FolderPlusIcon /> New folder
          </button>
        </div>
      </SortableContext>
      <DragOverlay dropAnimation={null}>
        {activeLink ? <LinkRowView link={activeLink} settings={settings} overlay /> : null}
      </DragOverlay>
    </DndContext>
  )
}
