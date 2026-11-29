// Page-wide keyboard shortcuts and "paste an address anywhere".

import { useEffect } from 'preact/hooks'
import { asUrl } from '../lib/search/index.js'
import { appStore } from '../store/index.js'
import { selectSpaces } from '../lib/model/index.js'
import { isDialogOpen, isEditable } from './dom.js'
import { ui } from './ui.js'

export function useGlobalKeys() {
  useEffect(() => {
    function onKeyDown(event) {
      const mod = event.metaKey || event.ctrlKey
      if (mod && event.key.toLowerCase() === 'k') {
        if (isDialogOpen()) return
        event.preventDefault()
        ui.requestSearch()
        return
      }
      if (mod || event.altKey || isEditable(event.target) || isDialogOpen()) return
      if (document.querySelector(':popover-open')) return

      if (event.key === '/') {
        event.preventDefault()
        ui.requestSearch()
      } else if (event.key === '?') {
        event.preventDefault()
        ui.openDialog('shortcuts')
      } else if (event.key === 'n' || event.key === 'N') {
        event.preventDefault()
        ui.openDialog('link')
      } else if (/^[1-9]$/.test(event.key)) {
        const { doc } = appStore.getState()
        const space = doc && selectSpaces(doc.synced)[Number(event.key) - 1]
        if (space) {
          event.preventDefault()
          appStore.setActiveSpace(space.id)
        }
      }
    }

    function onPaste(event) {
      if (isEditable(event.target) || isDialogOpen()) return
      const text = event.clipboardData?.getData('text/plain')?.trim() ?? ''
      const url = asUrl(text)
      if (!url) return
      event.preventDefault()
      ui.openDialog('link', { url })
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('paste', onPaste)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('paste', onPaste)
    }
  }, [])
}
