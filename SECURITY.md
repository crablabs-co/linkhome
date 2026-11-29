# Security

Linkhome runs entirely in the browser and keeps its data there, so most
security problems are about what a page, a link or an imported file can do.

## Reporting a problem

Please report it privately, not in a public issue:
[open a private security advisory](https://github.com/crablabs-co/linkhome/security/advisories/new).
Include the steps to reproduce it and the browser you used. We will reply as
soon as we can, and credit you in the fix unless you prefer otherwise.

## What counts

- Running code from an imported backup, a bookmarks file, a link or a setting
  (for example a `javascript:` address getting through).
- Linkhome sending your data, or any request that reveals your links, to
  another site. The only expected requests are the site icons and your own
  background image.
- A way for another site to read or change your Linkhome data.

## What does not count

- Anything that needs access to your unlocked computer or browser profile.
- Other pages published under the same `your-user.github.io` address reading
  the shared storage. This is how browsers work, and it is explained in
  [Storage and backups](docs/03-storage-and-backups.md).

## Supported versions

Only the latest version on the `main` branch gets fixes.
