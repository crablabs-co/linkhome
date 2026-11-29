import { useMemo, useState } from 'preact/hooks'
import { ui } from '../../app/ui.js'
import { selectSpaces } from '../../lib/model/index.js'
import { appStore, useAppState } from '../../store/index.js'
import { errorMessage } from '../../app/format.js'
import { Dialog, DialogActions } from '../Dialog.jsx'
import { Button, ErrorText, Field, inputClass } from '../form.jsx'

/** Creates a folder in `spaceId`, or edits `folderId` (rename or move to another space). */
export function FolderDialog({ id, folderId, spaceId }) {
  const synced = useAppState((state) => state.doc.synced)
  const folder = folderId ? synced.folders.find((f) => f.id === folderId && !f.deletedAt) : null
  const spaces = useMemo(() => selectSpaces(synced), [synced])
  const [name, setName] = useState(folder?.name ?? '')
  const [targetSpaceId, setTargetSpaceId] = useState(folder?.spaceId ?? spaceId)
  const [error, setError] = useState('')

  function submit(event) {
    event.preventDefault()
    try {
      if (folder) appStore.updateFolder(folder.id, { name, spaceId: targetSpaceId })
      else appStore.addFolder({ spaceId: targetSpaceId, name })
      ui.closeDialog(id)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <Dialog id={id} title={folder ? 'Edit folder' : 'New folder'}>
      <form onSubmit={submit} class="space-y-4">
        <Field label="Name">
          <input
            class={inputClass}
            value={name}
            onInput={(event) => setName(event.currentTarget.value)}
            placeholder="Tools"
            autofocus
            required
          />
        </Field>
        {folder && spaces.length > 1 && (
          <Field label="Space">
            <select
              class={inputClass}
              value={targetSpaceId}
              onChange={(event) => setTargetSpaceId(event.currentTarget.value)}
            >
              {spaces.map((space) => (
                <option key={space.id} value={space.id}>
                  {space.icon ? `${space.icon} ` : ''}
                  {space.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        <ErrorText>{error}</ErrorText>
        <DialogActions id={id}>
          <Button variant="primary" type="submit">
            {folder ? 'Save' : 'Create folder'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
