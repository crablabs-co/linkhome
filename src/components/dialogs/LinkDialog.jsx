import { useId, useMemo, useState } from 'preact/hooks'
import { errorMessage, splitList } from '../../app/format.js'
import { ui } from '../../app/ui.js'
import {
  deviceTag,
  hostnameOf,
  normalizeUrl,
  selectActiveSpaceId,
  selectAllTags,
  selectFolders,
  selectKnownDeviceTags,
  selectSpaces,
} from '../../lib/model/index.js'
import { appStore, useAppState } from '../../store/index.js'
import { cx } from '../cx.js'
import { Dialog } from '../Dialog.jsx'
import { Button, ErrorText, Field, Toggle, hintClass, inputClass, labelClass } from '../form.jsx'

const NEW_FOLDER = '__new__'

/**
 * Form fields for a link's `visibleOn`.
 * @param {'all' | string[]} visibleOn
 * @param {string} deviceId
 */
function visibilityFields(visibleOn, deviceId) {
  if (visibleOn === 'all') return { visibility: 'all', visibilityTags: '' }
  if (visibleOn.length === 1 && visibleOn[0] === deviceTag(deviceId)) {
    return { visibility: 'this-device', visibilityTags: '' }
  }
  return { visibility: 'tags', visibilityTags: visibleOn.join(', ') }
}

/** The reverse of `visibilityFields`. "This device" is turned into its tag by the store. */
function toVisibleOn({ visibility, visibilityTags }) {
  if (visibility !== 'tags') return visibility
  const tags = splitList(visibilityTags)
  return tags.length ? tags : 'all'
}

/**
 * Adds or edits a link.
 * @param {{ id: number, linkId?: string, folderId?: string, spaceId?: string, url?: string,
 *   title?: string, pinned?: boolean }} props
 */
export function LinkDialog({
  id,
  linkId,
  folderId,
  spaceId,
  url = '',
  title = '',
  pinned = false,
}) {
  const doc = useAppState((state) => state.doc)
  const link = linkId ? doc.synced.links.find((l) => l.id === linkId && !l.deletedAt) : null
  const deviceLocal = doc.deviceLocal
  const targetSpaceId = spaceId ?? selectActiveSpaceId(doc)

  const groups = useMemo(
    () =>
      selectSpaces(doc.synced)
        .map((space) => ({ space, folders: selectFolders(doc.synced, space.id) }))
        .filter((group) => group.folders.length),
    [doc.synced],
  )
  const allTags = useMemo(() => selectAllTags(doc.synced), [doc.synced])
  const deviceTags = useMemo(() => selectKnownDeviceTags(doc), [doc])

  const [form, setForm] = useState(() => {
    const firstInSpace = groups.find((group) => group.space.id === targetSpaceId)?.folders[0]?.id
    return {
      url: link?.url ?? url,
      title: link?.title ?? title,
      folderId: link?.folderId ?? folderId ?? firstInSpace ?? NEW_FOLDER,
      newFolder: 'Links',
      tags: link?.tags.join(', ') ?? '',
      icon: link?.icon ?? '',
      pinned: link?.pinned ?? pinned,
      ...visibilityFields(link?.visibleOn ?? 'all', deviceLocal.deviceId),
    }
  })
  const [error, setError] = useState('')
  const iconHintId = useId()

  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  /** onInput/onChange handler that copies the control's value into `form[key]`. */
  const bindValue = (key) => (event) => setField(key, event.currentTarget.value)

  const currentTags = splitList(form.tags)
  const suggestions = allTags.filter((tag) => !currentTags.includes(tag)).slice(0, 12)
  const placeholderTitle = hostnameOf(normalizeUrl(form.url) ?? '') || 'Page title'

  if (linkId && !link) {
    return (
      <Dialog id={id} title="Edit link">
        <p class="text-sm">This link no longer exists.</p>
      </Dialog>
    )
  }

  function submit(event) {
    event.preventDefault()
    const cleanUrl = normalizeUrl(form.url)
    if (!cleanUrl) return setError('Enter a valid address, for example example.com')
    try {
      let targetFolderId = form.folderId
      if (targetFolderId === NEW_FOLDER) {
        const folder = appStore.addFolder({
          spaceId: targetSpaceId,
          name: form.newFolder.trim() || 'Links',
        })
        targetFolderId = folder.id
      }
      const input = {
        folderId: targetFolderId,
        url: cleanUrl,
        title: form.title,
        icon: form.icon,
        tags: currentTags,
        pinned: form.pinned,
        visibleOn: toVisibleOn(form),
      }
      if (link) appStore.updateLink(link.id, input)
      else appStore.addLink(input)
      ui.closeDialog(id)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <Dialog id={id} title={link ? 'Edit link' : 'Add link'}>
      <form onSubmit={submit} class="space-y-4">
        <Field label="Address">
          <input
            class={inputClass}
            value={form.url}
            onInput={bindValue('url')}
            placeholder="example.com"
            inputmode="url"
            autocomplete="off"
            spellcheck={false}
            autofocus={!form.url}
            required
          />
        </Field>
        <div class="grid grid-cols-[1fr_5rem] gap-3">
          <Field label="Title">
            <input
              class={inputClass}
              value={form.title}
              onInput={bindValue('title')}
              placeholder={placeholderTitle}
              autofocus={Boolean(form.url) && !link}
            />
          </Field>
          <Field label="Icon">
            <input
              class={inputClass}
              value={form.icon}
              onInput={bindValue('icon')}
              placeholder="🙂"
              aria-describedby={iconHintId}
              maxLength={8}
            />
          </Field>
        </div>
        <p id={iconHintId} class={cx(hintClass, '-mt-2')}>
          The icon is optional: an emoji or a couple of letters, shown instead of the site icon.
        </p>

        <Field label="Folder">
          <select class={inputClass} value={form.folderId} onChange={bindValue('folderId')}>
            {groups.map(({ space, folders }) => (
              <optgroup key={space.id} label={space.name}>
                {folders.map((folder) => (
                  <option key={folder.id} value={folder.id}>
                    {folder.name}
                  </option>
                ))}
              </optgroup>
            ))}
            <option value={NEW_FOLDER}>New folder…</option>
          </select>
        </Field>
        {form.folderId === NEW_FOLDER && (
          <Field label="New folder name">
            <input class={inputClass} value={form.newFolder} onInput={bindValue('newFolder')} />
          </Field>
        )}

        <Field label="Tags" hint="Separate tags with commas. Search them with #tag.">
          <input
            class={inputClass}
            value={form.tags}
            onInput={bindValue('tags')}
            placeholder="work, docs"
            autocomplete="off"
          />
        </Field>
        {suggestions.length > 0 && (
          <div class="-mt-2 flex flex-wrap gap-1.5">
            {suggestions.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setField('tags', [...currentTags, tag].join(', '))}
                class="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 outline-accent hover:bg-zinc-200 focus-visible:outline-2 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
              >
                + {tag}
              </button>
            ))}
          </div>
        )}

        <Toggle
          label="Pin to the top of its space"
          checked={form.pinned}
          onChange={(checked) => setField('pinned', checked)}
        />

        <fieldset class="space-y-2">
          <legend class={cx(labelClass, 'mb-1.5')}>Show on</legend>
          {[
            ['all', 'Every device'],
            [
              'this-device',
              `Only this device${deviceLocal.deviceName ? ` (${deviceLocal.deviceName})` : ''}`,
            ],
            ['tags', 'Devices with these tags'],
          ].map(([value, label]) => (
            <label key={value} class="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="visibility"
                value={value}
                checked={form.visibility === value}
                onChange={() => setField('visibility', value)}
                class="accent-accent"
              />
              {label}
            </label>
          ))}
          {form.visibility === 'tags' && (
            <Field
              label="Device tags"
              class="pl-6"
              hint={
                deviceTags.length
                  ? `Known tags: ${deviceTags.join(', ')}. Set this device's tags in Customize.`
                  : "Set each device's tags in Customize, for example work or home."
              }
            >
              <input
                class={inputClass}
                value={form.visibilityTags}
                onInput={bindValue('visibilityTags')}
                placeholder="work"
              />
            </Field>
          )}
        </fieldset>

        <ErrorText>{error}</ErrorText>

        <div class="flex items-center gap-2 pt-1">
          {link && (
            <DeleteButton
              onDelete={() => {
                appStore.removeLink(link.id)
                ui.closeDialog(id)
              }}
            />
          )}
          <span class="flex-1" />
          <Button variant="ghost" onClick={() => ui.closeDialog(id)}>
            Cancel
          </Button>
          <Button variant="primary" type="submit">
            {link ? 'Save' : 'Add link'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

/** "Delete", then "Delete link" / "Keep" to confirm. */
function DeleteButton({ onDelete }) {
  const [confirming, setConfirming] = useState(false)
  if (!confirming) {
    return (
      <Button variant="dangerGhost" onClick={() => setConfirming(true)}>
        Delete
      </Button>
    )
  }
  return (
    <>
      <Button variant="danger" onClick={onDelete}>
        Delete link
      </Button>
      <Button variant="ghost" onClick={() => setConfirming(false)}>
        Keep
      </Button>
    </>
  )
}
