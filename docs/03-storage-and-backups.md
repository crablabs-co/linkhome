# Storage and backups

## Where your links are saved

Everything is saved in the browser you are using, in its `localStorage`, under
the key `linkhome:document`. Nothing is sent to a server, and the repository
never contains your links.

That has some consequences:

- **One browser, one copy.** Chrome and Firefox on the same computer, or
  two browser profiles, each have their own copy. Moving links between them
  is covered below.
- **One address, one copy.** Storage belongs to the address. A fork published
  under another name, or the page opened from `localhost`, starts empty.
- **Clearing browser data deletes it.** This includes "Clear browsing data" with
  cookies and site data, and private windows when they close.
- **Safari may delete it** for sites you have not opened in a while (about 7
  days). This is not a problem for a page you open every day, but keep a
  backup.
- **Your other GitHub Pages sites share the storage.** All the pages under
  `your-user.github.io` share one storage space. Linkhome only uses its own
  key, but a page there could read it. Only publish pages you trust under
  that user.

Linkhome asks the browser to keep its data ("persistent storage") once you
have links. Some browsers grant this automatically and others ignore it. It
helps, but it does not replace a backup.

Open tabs of the page stay in sync with each other. A change in one tab
shows up in the others.

## What is saved where

|                                                                       | In backups | Shared with your other devices* |
| --------------------------------------------------------------------- | ---------- | ------------------------------- |
| Spaces, folders, links, tags, pins                                    | Yes        | Yes                             |
| Appearance and behavior (accent, background, density, search engine…) | Yes        | Yes                             |
| Theme (light, dark, system)                                           | No         | No                              |
| Device name and device tags                                           | No         | No                              |
| Active space                                                          | No         | No                              |

\* Through backups today, and through sync adapters once they exist.

## Download a backup

**Customize → Your data → Download backup** saves a file like
`linkhome-2026-11-28.json`. Keep it somewhere safe, such as a cloud drive.
Download a new one from time to time, and always before a big change.

The file is plain JSON with your spaces, folders, links and appearance
settings. It also keeps a mark for each item you deleted, so the item stays
deleted when you add the backup to another browser. Those marks still hold the
deleted link's address and title. The file has no device settings.

## Restore or import a backup

**Customize → Your data → Import…**, then choose the file. You can also do
this from the welcome screen. You can choose how:

- **Add to what I have.** Nothing is deleted. Items that are new are added. An
  item in both keeps the version that was changed last, so importing the same
  backup twice does not duplicate anything.
- **Replace everything.** Your links become exactly what the backup has.
  Spaces, folders and links that are not in it are deleted, and its
  appearance settings are applied. Your device settings stay as they are.
  Download a backup of what you have first if you might want it back.

## Import bookmarks from a browser

First export them from your browser as an HTML file:

| Browser                | Where                                                                               |
| ---------------------- | ----------------------------------------------------------------------------------- |
| Chrome, Brave, Vivaldi | Bookmark manager (`Ctrl Shift O` / `⌘⌥B`) → **⋮** → **Export bookmarks**            |
| Edge                   | **Favorites** (`Ctrl Shift O`) → **⋯** → **Export favorites**                       |
| Firefox                | **Bookmarks → Manage bookmarks** → **Import and Backup → Export Bookmarks to HTML** |
| Safari                 | **File → Export → Bookmarks**                                                       |

Then use **Import…** in Linkhome and choose that file.

- They go into a **new space** (you name it) or a space you already have. In
  an existing space, they are added to folders with the same name.
- Linkhome has one level of folders, so nested bookmark folders become one
  folder each, named by their path: `Dev / Tools`. The browser's own top
  folders, like "Bookmarks bar" or "Other bookmarks", are left out of the
  names.
- **Skip links I already have** is on by default, so you can import again
  without duplicates.
- Firefox tags are kept. Bookmarklets (`javascript:`) and saved history
  searches are left out, because they only work inside the browser.

## Move to another browser or computer

1. In the old browser: **Download backup**.
2. In the new browser: open your page and choose **Import a backup** on the
   welcome screen, or **Customize → Your data → Import…** if you already
   started.
3. Set the theme, device name and device tags again; they belong to each
   device.

If you keep using both, import with **Add to what I have**: each side keeps the
newest version of every link, and links you deleted stay deleted.

## If the saved data can't be read

If the saved data is damaged, the page says so instead of overwriting it. You
can **download the saved data** as it is, try again, or start over. Please
[open an issue](../CONTRIBUTING.md) with the error shown, but without your file
if it has private links.
