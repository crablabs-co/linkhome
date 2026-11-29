# Roadmap

Linkhome works today as a start page in one browser: spaces, folders, links,
tags, pinned links, search, drag and drop, per-device links, themes and
backgrounds, bookmark import and backups. This page lists what is missing and
where you can help. If something here interests you, comment on its issue or
open one, so we can agree on the approach before you start.

## 1. Looking for a designer: visual identity and UX/UI

This is the most important gap. Linkhome was built by developers, and it shows:
it has no logo, no identity of its own, and its screens have never been
reviewed by a designer. We are looking for one or more designers who want to
shape an open source project from the beginning.

**Visual identity**

- A name treatment, logo and icon. The icon must still read at 16 × 16 px in a
  browser tab, in light and dark versions.
- A palette and free fonts, with accessible contrast in both themes.
- A social preview image (1280 × 640 px) and screenshots for the README.

**UX/UI**

- A review of the main flows: the first visit, adding and organizing links,
  searching, customizing, and backing up. What is confusing, and what is
  missing.
- The mobile layout, which has had little attention so far.
- Empty states, and how per-device links are explained.
- A screen for choosing where data is saved, needed for sync (see below).

Any tool is fine: Figma, Penpot, paper sketches. Start with an issue using the
**Visual identity or UX/UI proposal** template. Design contributions are
credited in the README. The license for design files is still being decided;
the proposal is CC BY 4.0. More details in [branding/README.md](branding/README.md).

## 2. Sync between devices and browsers

Today each browser keeps its own copy, and the only way to move links is to
download a backup and import it. The data model was designed for sync from the
start, so most of the hard part is ready:

- The document is split into `synced` (spaces, folders, links, settings) and
  `deviceLocal` (theme, device name and tags), which never leaves the browser.
- Every change sets `updatedAt`, and deleting only marks `deletedAt`.
- `src/lib/merge` already merges two copies item by item, most recent change
  wins, with tests. Importing a backup with "Add to what I have" uses it.
- `src/lib/storage/types.js` defines the `StorageAdapter` contract (`load`,
  `save`, `subscribe`, `test`), and `src/lib/storage/index.js` loads adapters
  only when used, so their SDKs stay out of the basic page.

What is needed:

1. **A "Storage" section in Customize** to choose an adapter, paste its
   credentials, test the connection, and see the sync status (last sync,
   errors).
2. **The sync loop in the store:** this browser stays the main copy, so the page
   never waits on the network. It pulls, merges and pushes in the background.
3. **A first adapter: GitHub Gist.** The user pastes a token that only has the
   `gist` permission, and it stays in their browser.
4. **More adapters:** Supabase, Firebase, WebDAV, S3, each in its own file with
   a guide in `docs/` that has the exact setup steps and security rules.
5. **Optional encryption** of the synced data with a password (Web Crypto,
   AES-GCM), so the storage provider cannot read the links.

Open questions: how to store credentials safely in the browser, and how to
show a conflict when someone wants to know what was overwritten.

## 3. Not losing data

- **Undo and a trash.** Deleted items are already only marked, so they could be
  restored for a while before being removed for good.
- **A backup reminder**, for people who never download one.
- The page already asks the browser for persistent storage once there are
  links.

## 4. Browser extension

A web page cannot replace the new tab page in Chrome, Edge or Firefox, so today
people use a [redirect extension](docs/02-new-tab.md). An extension of our own,
made from the same build, would open faster and put the focus on the page
instead of the address bar. Its data would live under the extension's own
address, so it needs a `chrome.storage` adapter and a way to bring in the data
from the web page.

## 5. Other ways to help

| Area           | What is needed                                                                         |
| -------------- | -------------------------------------------------------------------------------------- |
| Translations   | Set up translations for the interface and the docs, starting with Spanish              |
| Browser guides | Check the [new tab steps](docs/02-new-tab.md) in each browser, including mobile        |
| Testing        | Chrome, Firefox, Safari, Edge, Brave, and phones and tablets                           |
| Accessibility  | Keyboard, screen reader and contrast reviews                                           |
| Ideas          | Recent and most used links, a broken link checker, sharing a space as a read-only file |

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.
