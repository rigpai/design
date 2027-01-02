# tonpa

tonpa is the public index of yidam corpora. It inherits RigpAI’s styles, fonts and components.

## Browsing the index

Import `browse.css` once for an index page. It includes `tokens.css`. Use the public entry point
and pass the validated `corpora` array from `index.json`.

```jsx
import './design/browse.css';
import { CorpusIndex } from './design/index.js';

export function IndexPage({ index }) {
  return (
    <main className="ds-stack">
      <h1 className="ds-title">Corpora</h1>
      <CorpusIndex corpora={index.corpora} />
    </main>
  );
}
```

The index uses Source Serif 4 for titles, Atkinson Hyperlegible Next for descriptions and counts,
and IBM Plex Mono for repository names, revisions and commands. Keep the shared warm surfaces,
pine controls and clay links. Use a single list with thin rules between entries.

- At 42rem of available width, note totals and dates form columns. Below that they follow the description.
- Details show the source, revision and license. Only entries with a release show an install command.
- The list works as static HTML. React adds search and sorting by title, note count or revision date.
- Run `mise run sample` in the design repository and open `dist/sample/browse.html` for the interactive example.
  Its repositories and releases are fictional.

## Artwork

**Cuttings** is the official [tonpa logo](assets/logo.svg). Its split canopy and curved foot form a lowercase **t**.
Use the full logo at 24 px high or larger. The [wordmark](assets/wordmark.svg) uses custom serif outlines.

- Use the [small mark](assets/logo-mark-small.svg) at 16–20 px and the [standard mark](assets/logo-mark.svg) above 20 px.
- Use the corresponding `-dark.svg` files on dark backgrounds. The [favicon](assets/favicon.svg) follows the system theme.
- Use [app-icon-180.png](assets/app-icon-180.png) or [app-icon-dark-180.png](assets/app-icon-dark-180.png) for Apple touch icons.
  Both come in 192 and 512 px sizes for app manifests.
- Use [social.png](assets/social.png) or [social-dark.png](assets/social-dark.png) for link previews. Both include their background.
- For a full-width preview with “The public index of yidam corpora.”, use
  [social-description.png](assets/social-description.png) or [social-description-dark.png](assets/social-description-dark.png).

The generator in `rigpai/design` draws the artwork. Run `mise run mark-generate` there to regenerate it.

The index uses the shared `SearchField` for immediate filtering of the loaded records. The index
keeps its sort and expanded details when the search is cleared. A match found only in a
collapsed field appears beside the result until the reader opens it. Without JavaScript every entry remains available.
