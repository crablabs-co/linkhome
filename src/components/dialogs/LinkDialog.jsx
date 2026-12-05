import { useEffect, useId, useMemo, useRef, useState } from 'preact/hooks'
import { errorMessage, splitList } from '../../app/format.js'
import { imageFileToIcon } from '../../app/image.js'
import { serviceIconUrl } from '../../lib/favicon/index.js'
import { ui } from '../../app/ui.js'
import {
  cleanIconUrl,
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
import {
  Button,
  ErrorText,
  Field,
  Segmented,
  Toggle,
  hintClass,
  inputClass,
  labelClass,
  linkClass,
} from '../form.jsx'
import { LinkIcon } from '../LinkIcon.jsx'

const NEW_FOLDER = '__new__'

const ICON_MODES = [
  { value: 'site', label: 'Site icon' },
  { value: 'emoji', label: 'Emoji' },
  { value: 'image', label: 'Image' },
]

const ICON_HINTS = {
  site: 'Loaded from the site. If you only see a letter, the site has no icon we can find: choose Emoji or Image.',
  emoji: 'An emoji or a couple of letters.',
  image:
    'Paste the address of an image, or upload one. Uploaded images are saved in this browser and in your backups.',
}

/** Returns `value` once it has stopped changing for `delay` ms. */
function useDebounced(value, delay) {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return settled
}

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
  const faviconSource = doc.synced.settings.faviconSource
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
      iconMode: link?.icon ? 'emoji' : link?.iconUrl ? 'image' : 'site',
      icon: link?.icon ?? '',
      iconUrl: link?.iconUrl ?? '',
      pinned: link?.pinned ?? pinned,
      ...visibilityFields(link?.visibleOn ?? 'all', deviceLocal.deviceId),
    }
  })
  const [error, setError] = useState('')
  const iconHintId = useId()
  const fileRef = useRef(/** @type {HTMLInputElement|null} */ (null))
  // Wait for a pause in typing, so the preview does not request an icon for
  // every partial address.
  const previewUrl = useDebounced(normalizeUrl(form.url) ?? '', 500)
  const typedImage = useDebounced(form.iconUrl, 500)
  const previewImage = form.iconUrl.startsWith('data:') ? form.iconUrl : typedImage

  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  /** onInput/onChange handler that copies the control's value into `form[key]`. */
  const bindValue = (key) => (event) => setField(key, event.currentTarget.value)

  const currentTags = splitList(form.tags)
  const suggestions = allTags.filter((tag) => !currentTags.includes(tag)).slice(0, 12)
  const placeholderTitle = hostnameOf(normalizeUrl(form.url) ?? '') || 'Page title'
  const uploaded = form.iconUrl.startsWith('data:')
  const googleIcon = serviceIconUrl(normalizeUrl(form.url) ?? '', 'google')
  const preview = {
    url: previewUrl,
    title: form.title,
    icon: form.iconMode === 'emoji' ? [...form.icon.trim()].slice(0, 4).join('') : '',
    iconUrl: form.iconMode === 'image' ? cleanIconUrl(previewImage) : '',
  }

  async function upload(event) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    try {
      setField('iconUrl', await imageFileToIcon(file))
      setError('')
    } catch (err) {
      setError(errorMessage(err))
    }
  }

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
    const iconUrl = form.iconMode === 'image' ? cleanIconUrl(form.iconUrl) : ''
    if (form.iconMode === 'image' && form.iconUrl.trim() && !iconUrl) {
      return setError('Enter an image address that starts with https://, or upload an image.')
    }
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
        icon: form.iconMode === 'emoji' ? form.icon : '',
        iconUrl,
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
        <Field label="Title">
          <input
            class={inputClass}
            value={form.title}
            onInput={bindValue('title')}
            placeholder={placeholderTitle}
            autofocus={Boolean(form.url) && !link}
          />
        </Field>

        <fieldset class="space-y-2" aria-describedby={iconHintId}>
          <legend class={cx(labelClass, 'mb-1.5')}>Icon</legend>
          <div class="flex items-center gap-3">
            <LinkIcon link={preview} source={faviconSource} size="lg" retry />
            <div class="flex-1">
              <Segmented
                label="Icon source"
                value={form.iconMode}
                options={ICON_MODES}
                onChange={(value) => setField('iconMode', value)}
              />
            </div>
          </div>
          {form.iconMode === 'emoji' && (
            <input
              class={inputClass}
              value={form.icon}
              onInput={bindValue('icon')}
              placeholder="🙂"
              aria-label="Emoji or letters"
              maxLength={8}
            />
          )}
          {form.iconMode === 'image' && (
            <div class="flex gap-2">
              {uploaded ? (
                <span class={cx(inputClass, 'flex-1 truncate text-zinc-500 dark:text-zinc-400')}>
                  Uploaded image
                </span>
              ) : (
                <input
                  class={cx(inputClass, 'flex-1')}
                  value={form.iconUrl}
                  onInput={bindValue('iconUrl')}
                  placeholder="https://example.com/logo.png"
                  aria-label="Image address"
                  inputmode="url"
                  autocomplete="off"
                  spellcheck={false}
                />
              )}
              {uploaded ? (
                <Button onClick={() => setField('iconUrl', '')}>Remove</Button>
              ) : (
                <Button onClick={() => fileRef.current?.click()}>Upload…</Button>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                class="hidden"
                tabIndex={-1}
                onChange={upload}
              />
            </div>
          )}
          <p id={iconHintId} class={hintClass}>
            {ICON_HINTS[form.iconMode]}
          </p>
          {form.iconMode === 'image' && googleIcon && form.iconUrl !== googleIcon && (
            <p class={hintClass}>
              <button
                type="button"
                class={linkClass}
                onClick={() => setField('iconUrl', googleIcon)}
              >
                Use Google's icon for this site
              </button>{' '}
              — it finds icons that sites only show on their own pages (Gmail, for example). Google
              will see this site's address each time the page loads.
            </p>
          )}
        </fieldset>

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
