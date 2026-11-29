# Contributing

Thanks for helping. Bug reports, browser guides, translations, design and code
are all welcome. For anything bigger than a small fix, open an issue first, so
we can agree on the approach before you spend time on it.

See the [roadmap](ROADMAP.md) for what is missing. Everyone taking part follows
the [Code of Conduct](CODE_OF_CONDUCT.md). By contributing, you agree that your
contribution is licensed under the project's license,
[GPL-3.0-or-later](LICENSE).

## Setup

You need [Node.js](https://nodejs.org) 24 or later and
[pnpm](https://pnpm.io/installation).

```sh
pnpm install
pnpm dev            # development server at http://localhost:5173
pnpm test           # unit tests (Vitest)
pnpm lint           # ESLint
pnpm format         # Prettier
pnpm build          # production build in dist/
```

The CI runs `lint`, `format:check`, `test` and `build` on every pull request.

## How the code is organized

```text
src/
  app/          App shell, global keys, UI-only state, file import/export glue
  components/   Preact components; dialogs/ holds every dialog and panel
  lib/
    model/      Data shape, defaults, validation, migrations and selectors
    merge/      Merging two copies of the data (last change wins, deletion marks)
    storage/    Storage adapters (only `local` for now)
    search/     Link search
    favicon/    Site icons and letter fallbacks
    transfer/   Backups and browser bookmark import
  store/        Global state: every change to the data goes through here
docs/           User guides
branding/       Logo, colors and other visual identity files
```

Some rules the code follows:

- **The data lives in one document.** `synced` holds what is shared across
  devices: spaces, folders, links and settings, in flat lists that point to
  each other by id. `deviceLocal` holds what belongs to one browser and never
  leaves it.
- **Nothing is removed, only marked.** Deleting sets `deletedAt`, and every
  change sets `updatedAt`. When two copies are merged, the most recent change
  wins. This is what will let future sync adapters work without conflicts.
- **`lib/` has no UI.** It runs in Node, and that is where most tests live. If
  you change the data shape, add a migration in `lib/model/migrations.js` and
  raise `CURRENT_VERSION`.
- **Components change data only through `appStore`** (`src/store`).
- **Privacy.** The page must not send user data anywhere. The only requests to
  other sites are site icons and the user's own background image. Never
  commit secrets; credentials for future adapters are pasted by each user and
  stay in their browser.

## Conventions

- JavaScript with JSDoc types. There is no TypeScript.
- Tailwind CSS for styles.
- Prettier formats everything (no semicolons, single quotes). Run `pnpm format`.
- English for code, comments, the interface and the docs. Write plain, short
  sentences; the interface talks to people, not developers.
- [README.es.md](README.es.md) is the Spanish version of the README. When you
  change one, update the other.
- Accessibility is part of done. Everything must work with the keyboard, focus
  must be visible, and controls need labels a screen reader can read.
- Small components, and tests for anything in `lib/` and `store/`.
- Commit messages follow
  [Conventional Commits](https://www.conventionalcommits.org): `feat:`,
  `fix:`, `docs:`, `refactor:`, `test:`, `chore:`.

## Pull requests

1. Fork the repository and create a branch from `main`.
2. Make your change, with tests when it touches `lib/` or `store/`.
3. Run `pnpm lint && pnpm format:check && pnpm test && pnpm build`.
4. Open the pull request. Say what changed and why, and add a screenshot for
   visual changes.

## Browser guides

The steps in [docs/02-new-tab.md](docs/02-new-tab.md) go out of date as
browsers change. If you check them in a browser, update the guide. Mention the
browser version you used in the pull request, and add a link to the
browser's official help page when one exists.

## Visual identity

Linkhome has no logo yet. To propose one, or a palette, fonts or a social
preview image, read [branding/README.md](branding/README.md).

## Reporting bugs

Use the **Bug report** issue template. It asks for:

- your browser and its version
- what you did, what you expected and what happened
- any error shown on the page or in the browser console

Never attach your backup file if it contains private links. Describe the
problem, or share a small example made with sample links instead.

Security problems are reported privately: see [SECURITY.md](SECURITY.md).
