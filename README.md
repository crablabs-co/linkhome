# Linkhome

**English** · [Español](README.es.md)

A start page for your links. Group them into **spaces** (Work, Personal,
Study…), **folders** and **tags**, pin the ones you use most, and find any of
them with a quick search.

It is a static site: fork this repository, turn on GitHub Pages, and you have
your own copy. There is no account, no server and no tracking. Your links are
saved in your browser.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/screenshot-dark.webp" />
  <img
    src="docs/images/screenshot-light.webp"
    alt="Linkhome with a search box, pinned links, tabs for three spaces and four folders of links"
    width="1280"
  />
</picture>

## Features

- **Spaces, folders and links.** Switch spaces with tabs or the `1`–`9` keys.
- **Pinned links** in a grid at the top.
- **Search** your links by title, address or tag. If nothing matches, search
  the web with the engine you choose.
- **Per-device links.** Show a link everywhere, only on this device, or only
  on devices with certain tags (for example `work`).
- **Drag and drop** links, folders, pinned links and spaces, with the mouse or
  the keyboard.
- **Quick add.** Paste an address anywhere on the page to save it.
- **Make it yours:** light, dark or system theme, accent color, gradient,
  solid or custom color backgrounds, or your own image. You can also choose
  compact or comfortable density, the icon shape and the number of columns.
- **Import your browser's bookmarks** from Chrome, Edge, Firefox, Safari and
  others.
- **Backups:** download everything as a JSON file and import it here or in
  another browser.
- **Keyboard friendly.** Press `?` to see every shortcut.

## Privacy

- Your links stay in your browser (`localStorage`). The page never sends them
  anywhere.
- The only requests the page makes to other sites are for the site icons
  (favicons) and, if you choose one, your background image. In Customize →
  _Site icons_ you can load icons from each site (the default), from an icon
  service, or not at all. A link can also have its own image: uploaded images
  are saved in your browser and in backups, and image addresses are loaded
  from wherever they point.
- Device settings never leave this browser, and they are not included in
  backups. These are the theme, the device name and the device tags.

## Quick start

1. **Fork** this repository on GitHub.
2. In your fork, open **Settings → Pages** and set **Source** to **GitHub
   Actions**.
3. Open the **Actions** tab and run the **CI and deploy** workflow (or push
   any commit to `main`).
4. Your page is at `https://<your-user>.github.io/<repository>/`.
5. Set it as your home page or new tab page:
   [step-by-step guide for each browser](docs/02-new-tab.md).

The full guide, including running it on your computer, is in
[Getting started](docs/01-getting-started.md).

## Keep a backup

Everything is saved in the browser you are using. If you clear that browser's
data, your links are gone. Use **Customize → Your data → Download backup** from
time to time. [More about storage and backups](docs/03-storage-and-backups.md).

## Documentation

| Guide                                                 | What it covers                                                            |
| ----------------------------------------------------- | ------------------------------------------------------------------------- |
| [Getting started](docs/01-getting-started.md)         | Fork, GitHub Pages, running locally, customizing your fork                |
| [Home page and new tab](docs/02-new-tab.md)           | Steps for Chrome, Edge, Firefox, Safari, Brave, Vivaldi and Opera         |
| [Storage and backups](docs/03-storage-and-backups.md) | Where data lives, backups, importing bookmarks, moving to another browser |
| [Contributing](CONTRIBUTING.md)                       | Development setup, conventions and pull requests                          |
| [Roadmap](ROADMAP.md)                                 | What is missing and where help is needed                                  |

## How to help

Linkhome is young, and there is plenty to build. The [roadmap](ROADMAP.md)
explains each item:

- **Designers wanted.** The project has no logo, no visual identity, and its
  screens have never been reviewed by a designer. If you work on identity or
  UX/UI, this is the most valuable help right now. See
  [what is needed](ROADMAP.md#1-looking-for-a-designer-visual-identity-and-uxui).
- **Sync between devices and browsers.** The data model and the merge are
  ready. What is missing is the storage settings screen and the first
  adapters (GitHub Gist, Supabase, WebDAV…).
- **Not losing data:** undo, a trash and backup reminders.
- **A browser extension** for the new tab page.
- **Translations, browser guides, testing and accessibility.**

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Everyone
taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## Built with

[Preact](https://preactjs.com), [Vite](https://vite.dev),
[Tailwind CSS](https://tailwindcss.com) and [dnd kit](https://dndkit.com).

## License

Copyright © 2026 Linkhome contributors.

Linkhome is free software: you can redistribute it and/or modify it under the
terms of the [GNU General Public License](LICENSE), version 3 or (at your
option) any later version. Anyone who shares a modified version must share its
source code under the same license.
