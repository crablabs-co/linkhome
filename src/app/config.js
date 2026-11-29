// Defaults a fork may want to change. Everything else is set from the
// Customize panel and saved with the user's data.

/** Name shown on the welcome screen and as the default tab title. */
export const APP_NAME = 'Linkhome'

/** Folder with the guides; the help links point to files in it. */
export const DOCS_URL = 'https://github.com/crablabs-co/linkhome/blob/main/docs'

/** Link to one guide, for example `docsUrl('02-new-tab.md')`. */
export const docsUrl = (file) => `${DOCS_URL}/${file}`
