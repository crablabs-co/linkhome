# Getting started

Linkhome is a static site. Each person publishes their own copy with GitHub
Pages, for free. The page is the same for everyone; your links live in your
browser, not in the repository.

## 1. Fork and publish

1. Click **Fork** at the top of the repository page. Keep the default options.
2. In your fork, open the **Actions** tab. GitHub turns workflows off in new
   forks; click the button that enables them.
3. Open **Settings → Pages**. Under **Build and deployment**, set **Source** to
   **GitHub Actions**.
4. Back in **Actions**, open **CI and deploy** and click **Run workflow**.
   Every later push to `main` publishes the page again.
5. When the run finishes, your page is at:

   ```text
   https://<your-user>.github.io/<repository>/
   ```

   The address is also shown in **Settings → Pages**.

Open it, name your first space, and start adding links. To bring in what you
already have, use **Import a backup or your browser bookmarks** on the welcome
screen, or **Customize → Your data → Import…** later (see
[Storage and backups](03-storage-and-backups.md)).

## 2. Make it your start page

Follow the steps for your browser in [Home page and new tab](02-new-tab.md).

## 3. Get to know it

| Do this                          | How                                                                                                                                                |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Add a link                       | The **+** button, the `N` key, or paste an address anywhere on the page                                                                            |
| Search                           | Type in the search box, or press `/` or `Ctrl K` (`⌘K` on a Mac)                                                                                   |
| Switch spaces                    | Click the tabs or press `1`–`9`                                                                                                                    |
| Reorder                          | Drag links, folders, pinned links and space tabs. With the keyboard, focus an item, press `Space`, move it with the arrows and press `Space` again |
| Pin a link                       | Edit the link and turn on **Pin to the top of its space**                                                                                          |
| Show a link only on some devices | Edit the link and choose an option under **Show on**. Set this device's tags in **Customize → This device**                                        |
| Change a link's icon             | Edit the link and choose **Icon → Emoji** or **Image** (an image address, or upload one). Use it when a site's own icon does not load              |
| Change the look                  | **Customize** (the sliders icon, top right)                                                                                                        |
| See every shortcut               | Press `?`                                                                                                                                          |

## Run it on your computer

You need [Node.js](https://nodejs.org) 24 or later and
[pnpm](https://pnpm.io/installation).

```sh
pnpm install
pnpm dev        # http://localhost:5173
pnpm test       # unit tests
pnpm build      # production build in dist/
```

Data saved while running locally belongs to `localhost`. It is separate from
your published page, because each address has its own storage.

## Customize your fork

Most things are set from the **Customize** panel and saved with your data, so
you don't need to change any code. Some defaults live in code:

| File                 | What you can change                                                                           |
| -------------------- | --------------------------------------------------------------------------------------------- |
| `src/app/config.js`  | The app name shown on the welcome screen and in the tab title, and where the help links point |
| `public/favicon.svg` | The icon of the browser tab                                                                   |
| `index.html`         | The page title and description before the app loads                                           |

Keep your fork up to date with **Sync fork** on the repository page. Your
links are not in the repository, so syncing never touches them.
