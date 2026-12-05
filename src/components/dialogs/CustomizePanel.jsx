// Side panel with every setting. Appearance and behavior are shared by all
// your devices; the theme and the device section only affect this browser.

import { useState } from 'preact/hooks'
import { docsUrl } from '../../app/config.js'
import { splitList } from '../../app/format.js'
import { chooseImportFile, exportBackup } from '../../app/transfer.js'
import { useIsDark } from '../../app/useAppearance.js'
import { ACCENTS, FAVICON_SOURCES, MAX_COLUMNS, SEARCH_ENGINES } from '../../lib/model/index.js'
import { appStore, useAppState } from '../../store/index.js'
import { Dialog } from '../Dialog.jsx'
import {
  Button,
  Field,
  LazyInput,
  Segmented,
  Swatches,
  Toggle,
  hintClass,
  inputClass,
  linkClass,
} from '../form.jsx'
import { BackgroundSettings } from './BackgroundSettings.jsx'

const COLUMN_OPTIONS = [
  { value: '0', label: 'Auto' },
  ...Array.from({ length: MAX_COLUMNS - 1 }, (_, i) => ({
    value: String(i + 2),
    label: String(i + 2),
  })),
]

const FAVICON_HINTS = {
  site: 'Each icon is loaded from its own site; nobody else sees your list.',
  none: 'No icons are loaded.',
}
const SERVICE_FAVICON_HINT =
  'Faster and more complete, but that service sees the sites you have saved.'

const HELP_LINKS = [
  ['02-new-tab.md', 'Make it your home page or new tab'],
  ['03-storage-and-backups.md', 'Storage, backups and moving to another browser'],
  ['01-getting-started.md', 'Getting started'],
]

function Section({ title, note, children }) {
  return (
    <section class="space-y-4 border-t border-zinc-200 pt-5 first:border-t-0 first:pt-0 dark:border-zinc-800">
      <header>
        <h3 class="text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
          {title}
        </h3>
        {note && <p class={hintClass}>{note}</p>}
      </header>
      {children}
    </section>
  )
}

export function CustomizePanel({ id }) {
  const settings = useAppState((state) => state.doc.synced.settings)
  const deviceLocal = useAppState((state) => state.doc.deviceLocal)
  const dark = useIsDark(deviceLocal.theme)
  const set = (patch) => appStore.updateSettings(patch)
  const [searchUrlError, setSearchUrlError] = useState('')

  return (
    <Dialog id={id} title="Customize" side>
      <div class="space-y-6">
        <Section title="Theme" note="Only on this device.">
          <Segmented
            label="Theme"
            value={deviceLocal.theme}
            options={[
              { value: 'system', label: 'System' },
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
            onChange={(theme) => appStore.setTheme(theme)}
          />
        </Section>

        <Section title="Appearance" note="Shared by all your devices.">
          <Field label="Accent color" group>
            <Swatches
              label="Accent color"
              value={settings.accent}
              colors={ACCENTS}
              onChange={(accent) => set({ accent })}
            />
          </Field>
          <BackgroundSettings settings={settings} dark={dark} onChange={set} />
          <Field label="Tab title" hint="Leave it empty to use “Linkhome”.">
            <LazyInput
              value={settings.title}
              placeholder="Linkhome"
              onCommit={(title) => set({ title })}
            />
          </Field>
        </Section>

        <Section title="Layout">
          <Field label="Density" group>
            <Segmented
              label="Density"
              value={settings.density}
              options={[
                { value: 'comfortable', label: 'Comfortable' },
                { value: 'compact', label: 'Compact' },
              ]}
              onChange={(density) => set({ density })}
            />
          </Field>
          <Field label="Icon shape" group>
            <Segmented
              label="Icon shape"
              value={settings.iconShape}
              options={[
                { value: 'rounded', label: 'Rounded' },
                { value: 'circle', label: 'Circle' },
              ]}
              onChange={(iconShape) => set({ iconShape })}
            />
          </Field>
          <Field
            group
            label="Folder columns"
            hint="On wide screens. Auto fits as many as there is room for."
          >
            <Segmented
              label="Folder columns"
              value={String(settings.columns)}
              options={COLUMN_OPTIONS}
              onChange={(value) => set({ columns: Number(value) })}
            />
          </Field>
          <Toggle
            label="Show the search box"
            hint="It still opens with / or ⌘K when hidden."
            checked={settings.showSearch}
            onChange={(showSearch) => set({ showSearch })}
          />
          <Toggle
            label="Show pinned links"
            checked={settings.showPinned}
            onChange={(showPinned) => set({ showPinned })}
          />
        </Section>

        <Section title="Search and links">
          <Field label="Web search">
            <select
              class={inputClass}
              value={settings.searchEngine}
              onChange={(event) => set({ searchEngine: event.currentTarget.value })}
            >
              {Object.entries(SEARCH_ENGINES).map(([key, engine]) => (
                <option key={key} value={key}>
                  {engine.label}
                </option>
              ))}
            </select>
          </Field>
          {settings.searchEngine === 'custom' && (
            <Field
              label="Search address"
              hint={searchUrlError || 'Put %s where the search words go.'}
            >
              <LazyInput
                value={settings.searchUrl}
                placeholder="https://example.com/search?q=%s"
                inputmode="url"
                onCommit={(value) => {
                  const clean = value.trim()
                  const ok = !clean || (/^https?:\/\//i.test(clean) && clean.includes('%s'))
                  setSearchUrlError(ok ? '' : 'It must start with https:// and contain %s')
                  if (ok) set({ searchUrl: clean })
                }}
              />
            </Field>
          )}
          <Toggle
            label="Start typing in the search box"
            hint="When the page opens, the cursor is in the search box, so you can type an address or a search right away. Not on touch screens. Press Esc to use single-key shortcuts."
            checked={settings.focusSearch}
            onChange={(focusSearch) => set({ focusSearch })}
          />
          <Toggle
            label="Open links in a new tab"
            checked={settings.openInNewTab}
            onChange={(openInNewTab) => set({ openInNewTab })}
          />
          <Field
            label="Site icons"
            hint={FAVICON_HINTS[settings.faviconSource] ?? SERVICE_FAVICON_HINT}
          >
            <select
              class={inputClass}
              value={settings.faviconSource}
              onChange={(event) => set({ faviconSource: event.currentTarget.value })}
            >
              {Object.entries(FAVICON_SOURCES).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
        </Section>

        <Section
          title="This device"
          note="Device tags decide which links show here, for links set to “Devices with these tags”."
        >
          <Field label="Device name">
            <LazyInput
              value={deviceLocal.deviceName}
              placeholder="Work laptop"
              onCommit={(deviceName) => appStore.updateDevice({ deviceName })}
            />
          </Field>
          <Field label="Device tags" hint="Separate tags with commas.">
            <LazyInput
              value={deviceLocal.deviceTags.join(', ')}
              placeholder="work, laptop"
              onCommit={(value) => appStore.updateDevice({ deviceTags: splitList(value) })}
            />
          </Field>
        </Section>

        <Section
          title="Your data"
          note="Everything is saved in this browser only. Download a backup from time to time, or to move your links to another browser."
        >
          <div class="flex flex-wrap gap-2">
            <Button onClick={exportBackup}>Download backup</Button>
            <Button onClick={chooseImportFile}>Import…</Button>
          </div>
          <p class={hintClass}>
            Import a backup, or bookmarks exported from Chrome, Edge, Firefox, Safari or any other
            browser (an HTML file). The backup has no device settings.
          </p>
        </Section>

        <Section title="Help">
          <ul class="space-y-1.5 text-sm">
            {HELP_LINKS.map(([file, label]) => (
              <li key={file}>
                <a href={docsUrl(file)} target="_blank" rel="noopener noreferrer" class={linkClass}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </Dialog>
  )
}
