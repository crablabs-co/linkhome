# Home page and new tab

Linkhome is a web page, so any browser can open it when it starts or from the
home button. Fewer browsers let a web page replace the **new tab** page
(`Ctrl T` / `⌘T`). For those that don't, a small extension does it.

Use the exact address of your page every time, for example
`https://your-user.github.io/linkhome/`. Each address keeps its own data. If
you open `http://` instead of `https://`, or a different path, the page will
look empty. Your links are still there, under the address you used before.

| Browser      | Home page / on startup | New tab without an extension                           |
| ------------ | ---------------------- | ------------------------------------------------------ |
| Safari (Mac) | Yes                    | Yes                                                    |
| Vivaldi      | Yes                    | Yes                                                    |
| Brave        | Yes                    | Yes, through the home page (not reliable for everyone) |
| Chrome       | Yes                    | No: use an extension                                   |
| Edge         | Yes                    | No: use an extension                                   |
| Firefox      | Yes                    | No: use an extension                                   |
| Opera        | Yes                    | No: use an extension                                   |

### New tab extensions at a glance

| Browser         | Extension                                                                                                      | Notes                                                                                                  |
| --------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Chrome          | [New Tab Redirect](https://chromewebstore.google.com/detail/new-tab-redirect/gjhaadblnhgegfaegeekjlhaciebchfk) | From the Chrome Web Store                                                                              |
| Edge            | [New Tab Redirect](https://chromewebstore.google.com/detail/new-tab-redirect/gjhaadblnhgegfaegeekjlhaciebchfk) | Edge installs Chrome Web Store extensions. If it turns it off, turn it back on in `edge://extensions/` |
| Opera           | [New Tab Redirect](https://chromewebstore.google.com/detail/new-tab-redirect/gjhaadblnhgegfaegeekjlhaciebchfk) | Opera installs Chrome Web Store extensions. Not tested                                                 |
| Firefox         | [New Tab Override](https://addons.mozilla.org/firefox/addon/new-tab-override/)                                 | From Firefox Add-ons                                                                                   |
| Brave           | [New Tab Redirect](https://chromewebstore.google.com/detail/new-tab-redirect/gjhaadblnhgegfaegeekjlhaciebchfk) | Only if the home page setting below doesn't work for you                                               |
| Safari, Vivaldi | None needed                                                                                                    | Set it in the browser's settings                                                                       |

After installing one, paste your page's address in its options. The sections
below have the steps for each browser.

Browser menus change often. If a step is out of date, please
[open an issue or a pull request](../CONTRIBUTING.md).

## Safari (Mac)

1. **Safari → Settings → General**.
2. In **Homepage**, paste your page's address.
3. Set **New windows open with** and **New tabs open with** to **Homepage**.

Source: [Apple Support](https://support.apple.com/guide/safari/set-your-homepage-ibrw1020/mac).

## Vivaldi

- **On startup:** **Settings → Startup → Startup with**, then choose
  **Homepage** or **Specific Pages**.
- **Home page:** **Settings → General → Homepage**.
- **New tab:** **Settings → Tabs → New Tab Page**, then choose your home page
  or a custom address.

Source: [Vivaldi Help](https://help.vivaldi.com/desktop/navigation/start-page/).

## Brave

1. **Settings → Appearance**: turn on **Show home button** and enter your
   page's address.
2. **Settings → New Tab Page** (`brave://settings/newTab`): set **New tab page
   shows** to **Homepage**.
3. For startup: **Settings → Get started → On startup → Open a specific page
   or set of pages**.

Some people report that new tabs still show Brave's own page. If that happens,
use one of the Chrome extensions below; they also work in Brave.

## Chrome

- **On startup:** **⋮ → Settings → On startup → Open a specific page or set of
  pages → Add a new page**.
- **Home button:** **Settings → Appearance → Show home button**, then enter
  your page's address.

Source: [Chrome Help](https://support.google.com/chrome/answer/95314).

Chrome has no setting for a custom new tab page. Use an extension from the
Chrome Web Store, for example
[New Tab Redirect](https://chromewebstore.google.com/detail/new-tab-redirect/gjhaadblnhgegfaegeekjlhaciebchfk)
([source code](https://github.com/josh-hemphill/redirect-newtab-ext)). Paste
your page's address in its options.

## Edge

- **On startup:** **⋯ → Settings → Start, home, and new tabs**
  (`edge://settings/startHomeNTP`) → **When Edge starts → Open these pages →
  Add a new page**.
- **Home button:** on the same settings page.

Source: [Microsoft](https://www.microsoft.com/en-us/edge/learning-center/how-to-manage-edge-startup-settings).

Edge has no setting for a custom new tab page. Chrome Web Store extensions
work in Edge, so the Chrome extension above works here too. If Edge turns the
extension off after installing it, turn it back on in `edge://extensions/`.

## Firefox

- **Home page and new windows:** **Settings → Home → Homepage and new windows
  → Custom URLs**, then paste your page's address.
- **New tabs:** Firefox only offers its own page or a blank page. Use the
  [New Tab Override](https://addons.mozilla.org/firefox/addon/new-tab-override/)
  add-on ([source code](https://github.com/cadeyrn/newtaboverride)) and set
  your page's address in its options. To type in Linkhome's search box when a
  new tab opens, also turn on **Focus → Set focus to the web page instead of
  the address bar**.

## Opera

- **On startup:** **Settings → On startup → Open a specific page or set of
  pages**.
- **New tab:** Opera has no setting to replace its Speed Dial. Opera can
  install Chrome Web Store extensions, so the Chrome extension above is an
  option, but we have not tested it.

## About new tab extensions

- **Check what they can access.** A redirect only needs to open your page.
  Before installing one, read what permissions it asks for.
- **Where typing goes.** No web page or redirect extension can choose to put
  the cursor in the browser's address bar. Linkhome puts it in its own search
  box instead, which also opens addresses and searches the web. If the
  browser keeps the cursor in the address bar, typing goes there as usual.
  In Firefox, New Tab Override has an option to focus the page instead of the
  address bar. To use single-key shortcuts such as `N` or `1`–`9`, press
  `Esc` first. You can turn this off in **Customize → Start typing in the
  search box**. On touch screens the search box is never focused, so the
  keyboard does not pop up.
- **Use the same address** as always, so the extension opens the copy that has
  your data.
