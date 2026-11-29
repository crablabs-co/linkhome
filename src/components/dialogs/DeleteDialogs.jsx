// Confirmation before deleting a folder or a space, with what goes with it.

import { plural } from '../../app/format.js'
import { ui } from '../../app/ui.js'
import { live } from '../../lib/model/index.js'
import { appStore, useAppState } from '../../store/index.js'
import { Dialog } from '../Dialog.jsx'
import { Button } from '../form.jsx'

export function DeleteFolderDialog({ id, folderId }) {
  const synced = useAppState((state) => state.doc.synced)
  const folder = live(synced.folders).find((f) => f.id === folderId)
  if (!folder) return null
  const links = live(synced.links).filter((link) => link.folderId === folderId).length
  return (
    <ConfirmDelete
      id={id}
      title={`Delete “${folder.name}”?`}
      message={
        links
          ? `Its ${plural(links, 'link')} will be deleted too, on every device.`
          : 'The folder is empty.'
      }
      label="Delete folder"
      onConfirm={() => appStore.removeFolder(folderId)}
    />
  )
}

export function DeleteSpaceDialog({ id, spaceId }) {
  const synced = useAppState((state) => state.doc.synced)
  const space = live(synced.spaces).find((s) => s.id === spaceId)
  if (!space) return null
  const folderIds = new Set(
    live(synced.folders)
      .filter((folder) => folder.spaceId === spaceId)
      .map((folder) => folder.id),
  )
  const links = live(synced.links).filter((link) => folderIds.has(link.folderId)).length
  return (
    <ConfirmDelete
      id={id}
      title={`Delete “${space.name}”?`}
      message={`${plural(folderIds.size, 'folder')} and ${plural(links, 'link')} will be deleted too, on every device.`}
      label="Delete space"
      onConfirm={() => appStore.removeSpace(spaceId)}
    />
  )
}

/** Cancel has the focus, so pressing Enter by mistake deletes nothing. */
function ConfirmDelete({ id, title, message, label, onConfirm }) {
  return (
    <Dialog id={id} title={title}>
      <p class="text-sm text-zinc-600 dark:text-zinc-400">{message}</p>
      <div class="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={() => ui.closeDialog(id)} autofocus>
          Cancel
        </Button>
        <Button
          variant="danger"
          onClick={() => {
            onConfirm()
            ui.closeDialog(id)
          }}
        >
          {label}
        </Button>
      </div>
    </Dialog>
  )
}
