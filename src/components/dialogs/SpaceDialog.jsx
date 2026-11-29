import { useState } from 'preact/hooks'
import { ui } from '../../app/ui.js'
import { ACCENTS } from '../../lib/model/index.js'
import { appStore, useAppState } from '../../store/index.js'
import { errorMessage } from '../../app/format.js'
import { Dialog, DialogActions } from '../Dialog.jsx'
import { Button, ErrorText, Field, Swatches, inputClass } from '../form.jsx'

/** Creates a space, or edits `spaceId`. */
export function SpaceDialog({ id, spaceId }) {
  const spaces = useAppState((state) => state.doc.synced.spaces)
  const space = spaceId ? spaces.find((s) => s.id === spaceId && !s.deletedAt) : null
  const [name, setName] = useState(space?.name ?? '')
  const [icon, setIcon] = useState(space?.icon ?? '')
  const [color, setColor] = useState(space?.color ?? null)
  const [error, setError] = useState('')

  function submit(event) {
    event.preventDefault()
    try {
      if (space) {
        appStore.updateSpace(space.id, { name, icon: icon.trim(), color })
      } else {
        const created = appStore.addSpace({ name, icon: icon.trim(), color })
        appStore.setActiveSpace(created.id)
      }
      ui.closeDialog(id)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <Dialog id={id} title={space ? 'Edit space' : 'New space'}>
      <form onSubmit={submit} class="space-y-4">
        <div class="grid grid-cols-[1fr_5rem] gap-3">
          <Field label="Name">
            <input
              class={inputClass}
              value={name}
              onInput={(event) => setName(event.currentTarget.value)}
              placeholder="Work"
              autofocus
              required
            />
          </Field>
          <Field label="Icon">
            <input
              class={inputClass}
              value={icon}
              onInput={(event) => setIcon(event.currentTarget.value)}
              placeholder="💼"
              maxLength={8}
            />
          </Field>
        </div>
        <Field label="Color" group>
          <Swatches
            label="Space color"
            value={color}
            colors={ACCENTS}
            onChange={setColor}
            allowNone
          />
        </Field>
        <ErrorText>{error}</ErrorText>
        <DialogActions id={id}>
          <Button variant="primary" type="submit">
            {space ? 'Save' : 'Create space'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
