// Renders the open dialog, if any. Dialogs are opened with `ui.openDialog`.

import { useUi } from '../app/ui.js'
import { CustomizePanel } from './dialogs/CustomizePanel.jsx'
import { DeleteFolderDialog, DeleteSpaceDialog } from './dialogs/DeleteDialogs.jsx'
import { FolderDialog } from './dialogs/FolderDialog.jsx'
import { ImportDialog } from './dialogs/ImportDialog.jsx'
import { LinkDialog } from './dialogs/LinkDialog.jsx'
import { ShortcutsDialog } from './dialogs/ShortcutsDialog.jsx'
import { SpaceDialog } from './dialogs/SpaceDialog.jsx'

const DIALOGS = {
  link: LinkDialog,
  folder: FolderDialog,
  space: SpaceDialog,
  deleteFolder: DeleteFolderDialog,
  deleteSpace: DeleteSpaceDialog,
  shortcuts: ShortcutsDialog,
  customize: CustomizePanel,
  import: ImportDialog,
}

export function DialogHost() {
  const dialog = useUi((state) => state.dialog)
  if (!dialog) return null
  const Component = DIALOGS[dialog.type]
  // The key remounts the dialog when another one replaces it.
  return Component ? <Component key={dialog.id} id={dialog.id} {...dialog.props} /> : null
}
