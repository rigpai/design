# design

The home of the RigpAI brand and design system. RigpAI (say "rig-pie") makes tools for people and agents who work together.
[yidam](https://github.com/goedelsoup/yidam), [tonpa](https://github.com/rigpai/tonpa-index) and
[tsom](https://github.com/rigpai/tsom) each have a design layer that builds on the parent.

The name is written **RigpAI** in text. Names in code, folders and addresses are lower case: `rigpai`. The brand is on one page,
[`rigpai/guidelines/brand.html`](rigpai/guidelines/brand.html), and what every tool shares is on another,
[`rigpai/guidelines/system.html`](rigpai/guidelines/system.html). Open them from a clone, because GitHub shows only their source.

Use [Aligned](rigpai/assets/logo.svg) for the primary logo and [Stacked](rigpai/assets/logo-stacked.svg) in square
placements. [Current](rigpai/assets/logo-mark.svg) is the standalone symbol and [favicon](rigpai/assets/favicon.svg).
The two logo layouts share the outlined Signature wordmark.

## Official logos for yidam, tonpa and tsom

**Cuttings** brings together a branching shoot, a trail sign and an open manuscript.

<img src="yidam/assets/logo.svg" height="56" alt="yidam"> &nbsp;&nbsp;&nbsp; <img src="tonpa/assets/logo.svg" height="56" alt="tonpa"> &nbsp;&nbsp;&nbsp; <img src="tsom/assets/logo.svg" height="56" alt="tsom">

The [yidam](yidam/assets) shoot sweeps down into a lowercase **y**. The [tonpa](tonpa/assets)
canopy sits above the curved foot of a **t**. The [tsom](tsom/assets) mark, **Folio**, lifts a page into a leaf.
All three use pine and custom serif lettering drawn as paths.

| Placement | Asset |
| --- | --- |
| Browser tab | `favicon.svg` follows the browser theme |
| Symbol at 16–20 px | `logo-mark-small.svg` keeps the shapes distinct at small sizes |
| Symbol above 20 px | `logo-mark.svg` uses the full-size curves |
| Header at 24 px and up | `logo.svg` combines the symbol and name |
| Name alone | `wordmark.svg` |

Use the `-dark.svg` versions on dark backgrounds. The yidam bundle also includes docs and VS Code icons.
RigpAI, tonpa and tsom each ship light and dark artwork with opaque backgrounds. Choose the file for the placement.

| Placement | Light | Dark |
| --- | --- | --- |
| Home screen | `app-icon-180.png` | `app-icon-dark-180.png` |
| Web app | `app-icon-192.png`, `app-icon-512.png` | `app-icon-dark-192.png`, `app-icon-dark-512.png` |
| Shared link, logo only | `social.png` | `social-dark.png` |
| Shared link, logo and description | `social-description.png` | `social-description-dark.png` |

All social images are 1200 × 630. Use the logo alone for a square crop and the description for a full-width preview.
The [RigpAI](rigpai/assets), [tonpa](tonpa/assets) and [tsom](tsom/assets) folders also include SVGs for both themes.
The generator outlines the descriptions in the bundled Atkinson Hyperlegible Next font, so the images need no external files.

Run `npm ci` to install the generator dependencies. Edit `scripts/mark-generate.mjs` and run `mise run mark-generate` to redraw the artwork. The checks compare all three
sets of nine SVGs against the approved artwork in `test/reference/cuttings.sha256`. Change those checksums
only when adopting new artwork.

### Design studies

The studies stay out of the bundles. The early circle and square pair is in `dist/studies/initials/` after generation.

To compare the six original pairs, run `node scripts/mark-generate.mjs --studies --out dist`.
Open `dist/studies/pairs.svg` for the symbols and lockups or `dist/studies/sizes.svg` at 100% for the
16, 24 and 32 px proofs. Each numbered folder holds both tools’ SVGs. The studies retain the original lettering.

The same command makes two more sets of proofs in `dist/studies/cuttings/` and `dist/studies/bearings/`.
Each sheet starts with the original pair (C0 or B0) and shows three variations. The folder for each row
contains the light and dark marks, lockups and adaptive favicons.

The tsom studies are in `dist/studies/tsom/`. Open `directions.svg` for the initial ideas and
`folio/comparison.svg` to compare the approved C3 lifted page with the earlier folds at icon sizes.

## Presentation templates

Open [the RigpAI slide deck](rigpai/guidelines/slides.html) from a clone or open `design/guidelines/slides.html` in
the RigpAI bundle. The fonts and images work offline.

To make a new deck, copy the HTML file beside the original. Duplicate, remove or reorder the `<section>` elements
and replace the example content. The eight layouts cover a title, agenda, section divider, comparison, reference
list, key figure, image with commentary and closing slide. Section dividers number themselves.

Set `data-theme` on `<html>` to `light` or `dark` for the default. Press **T** to switch during a talk.
Use the left and right arrows to move between slides, or Home and End to jump to the first or last.
Print to PDF with the default page size for one 16∶9 slide per page in the active theme.

## Compare the four systems

Run `mise run sample` and open `dist/sample/family.html`. **Pages** shows the review form, corpus, index and manuscript.
**Same task** renders the review form in each layer. Switch between light and dark to compare type, spacing and controls.
On smaller screens use the name links to move between previews. The review forms are visual examples. Search, sorting and
entry details work in the index, which uses fictional data. Open `dist/sample/manuscript.html` to inspect
the evidence for a sentence and try accepting or dismissing a suggestion. Reload to reset the preview.

Select **The second rise** in the manuscript to inspect a claim with two anchors, then compare
the same observation in `dist/sample/corpus.html`. Both compose the [shared evidence parts](rigpai/readme.md#evidence).
The corpus keeps inline claim markers. The manuscript groups each standing with its own passage and source.

Try [shared search](rigpai/readme.md#search-and-passage-selection) in `dist/sample/cite.html`.
Search for “landing”, compare the two passages and add an anchor. Return to the selected sentence
to see its evidence. The corpus and index previews filter local records as you type.

Open `dist/sample/interactions.html` to try the [shared interaction states](rigpai/readme.md#interaction-states)
under each stylesheet. Select a passage, toggle bold, inspect a match, simulate a failed save or open
the review dialog. The sample keeps changes in memory.

The shared page frame aligns the logos, rules and title positions. RigpAI gives a form 46rem of space.
The corpus uses 55rem for reading and adjacent nodes. The index uses 62rem for its columns and shorter gaps between groups.
The manuscript workspace has 76rem for the outline, page and evidence, with up to 58ch for prose.

## How the layers work

| Folder | What it holds |
| --- | --- |
| [`rigpai/`](rigpai) | The parent: the role names and their default values, spacing, radii, motion, the type scale, and general components |
| [`yidam/`](yidam) | What yidam changes and adds: its colours, fonts, accent themes, extra roles, extra components, logo and guidelines |
| [`tonpa/`](tonpa) | The index artwork, denser typography and spacing, and a searchable `CorpusIndex` built from the parent’s controls |
| [`tsom/`](tsom) | Folio artwork, manuscript layout, reading scale and `EvidencePanel` for reviewing a passage |

- **The parent defines the roles**, such as `--surface-base`, `--text-primary` and `--action-bg`. They are in
  [`rigpai/tokens/semantic.css`](rigpai/tokens/semantic.css), and each has a light and a dark value.
- **A tool may** give a role its own value, and add roles and components.
- **A tool may not** rename a role, remove one, or change what it means. `--danger-*` always marks an action that cannot be
  undone.
- **General components use only parent roles**, so they work under any tool.
- **The parent never refers to a tool.** A check looks for tool names and the words listed in each tool's `layer.json`.

A build combines the parent and a layer:

- **Tokens** are combined one declaration at a time. A value the tool sets replaces the parent's, and the rest is inherited.
- **Any other file** in the layer replaces the parent's file with the same path. For example, yidam supplies
  [extraLabelStyles.js](yidam/components/core/extraLabelStyles.js) and its own prop types and usage notes.
  Both `Badge` and `Tag` inherit the parent's JSX and share the extra tones `gold`, `rigpa` and `ma`.
  Only `Badge` adds the claim variants `verified`, `inference` and `open`.
  `CoverageBar` and `StatusMeter` share their JSX and calculations. The parent, tonpa and tsom describe coverage
  and outcomes in general terms. [yidam’s wording](yidam/components/measurement/measurementText.js) describes
  line coverage, build features and test assertions in both visible text and accessible labels.
- **Files listed in `replaces`**, in `layer.json`, are taken whole from the tool. yidam uses its own palette and fonts, so the
  parent's never reach it.
- **The parent's logo and guidelines** stay out of a tool's bundle. The build renders the four shared specimen cards
  separately for the parent and yidam, using each bundle's CSS values.

### What the parent and yidam have in common

The parent takes these from yidam. Both layers now share control heights, field spacing and responsive panel padding.

| Shared | How |
| --- | --- |
| The ground | The parent's `--neutral-*` steps have the values of yidam's warm neutral scale. Step 500 alone is a little darker, so that `--text-tertiary` has a contrast of 4.5:1 on every surface |
| Shadows and the dimming layer | Both are drawn in the darkest neutral. `Dialog` reads `--surface-scrim` |
| The monospace font | IBM Plex Mono is `--font-mono` in both |
| Tones | `--tone-1-*` and `--tone-2-*` colour a `Badge` or a `Tag`. They are pine and clay in the parent, and yidam sets them to its first two hues |
| Guidelines | Spacing, borders, shadows and motion share [one renderer](scripts/lib/specimens.ts). Each layer keeps its labels, viewport sizes and styling |

Edit the shared cards in the renderer and their token values in CSS. Run `mise run specimens` to refresh the four
HTML files in `rigpai/guidelines/` so the system page works directly from a clone. The build writes yidam’s cards
to `dist/yidam/design/guidelines/`. The other cards stay in their own layers.

The reference tests cover yidam’s inherited values and its own typography and spacing. Run `mise run sample` and open
`dist/sample/corpus.html` to see how node cards, claim markers, branch names and form fields fit together.

In yidam, `--rigpa-*` is a blue that means settled understanding. It is not the RigpAI brand colour. Brand colours are named
`--brand-*`, and a check refuses a parent token that starts with `--rigpa`.

## Add a tool

1. Make a folder with the tool's name, and a `layer.json` in it:

   ```json
   {
     "name": "example",
     "title": "Example",
     "replaces": [],
     "vocabulary": []
   }
   ```

   `vocabulary` lists the tool's own words, which the parent may not use. List `tokens/colors.css` or `tokens/fonts.css` in
   `replaces` only if the tool has a whole palette or set of fonts of its own.
2. Add its values, in files with the parent's names. To change one role, `tokens/semantic.css` needs only that role, in
   `:root` and in both dark blocks.
3. Put its logo in `assets/`, and add the files to `scripts/mark-generate.mjs`.
4. Run `mise run check`. The checks and the build find the folder by its `layer.json`.

## Work on it

Run `mise install` with [mise](https://mise.jdx.dev) to install the pinned versions of Node.js and librsvg, which provides `rsvg-convert`.
CI tests React 18 for yidam’s claude.ai artifact and React 19 for its web editor. Both versions are pinned in the npm lockfile.

Node.js 24 runs the TypeScript build tools directly. Use erasable types in `scripts/` and include the `.ts` extension
in local imports. [TypeScript](tsconfig.json) checks these files in strict mode without writing JavaScript.
The release bundles still ship JSX, JavaScript and `.d.ts` declarations. Consumers import from `design/index.js` as before.

| Command | What it does |
| --- | --- |
| `mise run check` | Installs dependencies, checks the build tools’ types and runs the tests that need no browser |
| `mise run typecheck` | After `check`, reruns just the TypeScript checks |
| `mise run check-react` | After `check` runs the component tests with React 19, repeats them with React 18 and renders yidam’s artifact previews locally with both versions |
| `mise run check-browser` | After `check`, tests static HTML in Chrome with JavaScript disabled, then checks Dialog keyboard navigation and accessibility semantics with React 18 and 19 |
| `mise run build` | Builds the bundles into `dist/` |
| `mise run specimens` | Rebuilds the bundles and refreshes the four shared cards in the parent's system page |
| `mise run sample` | Renders the component inventory for each bundle and the four designs in `dist/sample/family.html` |
| `mise run mark-generate` | Regenerates every logo file |
| `mise run release` | Packs the bundles and checksums into `dist/release/`, and publishes nothing |

## Use a release

The build produces four archives and a `SHA256SUMS` file.

- **`rigpai-v….tar.gz`**: the parent alone.
- **`yidam-v….tar.gz`**: the parent and yidam's layer, combined into the layout of `yidam/design`. Its consumers need no
  path changes.
- **`tonpa-v….tar.gz`** includes the shared styles and components, tonpa’s assets, `CorpusIndex` and `design/browse.css`.
- **`tsom-v….tar.gz`** includes the shared styles and components, tsom’s assets, `EvidencePanel` and `design/manuscript.css`.

In each archive:

| Path | What it is |
| --- | --- |
| `design/` | The system. Load `tokens.css`, and import components from `index.js`. React comes from the consumer |
| `design/tokens.json` | Every token's final value in every mode, for a consumer that cannot read CSS |
| `icons/` | yidam only: its docs, favicon and VS Code icons, which live outside `yidam/design` |
| `SHA256SUMS` | A checksum for each file, so that a consumer can notice a hand edit to its copy |

For static pages, render the components to HTML and load `design/tokens.css`. It imports `styles.css`,
which handles hover and press colours and shows tooltips on hover or keyboard focus. Keep the
`data-ds-*` attributes when processing the HTML. Links and form submissions work natively.
React callbacks such as `onClick` and `onRemove` still need JavaScript.

Commit a copy. Do not use a git submodule, and do not download anything during a build. Nothing is on npm yet.

## Make a release

Versions follow [semantic versioning](https://semver.org). Removing or renaming a role, a component or a prop is a breaking
change. So is changing what a role means.

1. Set `version` in `package.json`, run `npm install --package-lock-only`, and merge that.
2. On `main`, run `mise run check` and `mise run release`.
3. After the owner agrees, publish it with your version:

   ```sh
   gh release create v0.1.0 dist/release/* --title v0.1.0 --generate-notes
   ```

The same sources always give the same archives, on any computer with the pinned Node.

## yidam: what came over, and staying in step

yidam's layer was copied from [`goedelsoup/yidam`](https://github.com/goedelsoup/yidam) at commit
[`a93bf60b2be801787ae15467aed9ad3de1f2182e`](https://github.com/goedelsoup/yidam/tree/a93bf60b2be801787ae15467aed9ad3de1f2182e/yidam/design).
The older history is there. `test/reference/` started with that commit's token files and checksums. It now includes
the light-theme contrast changes and the updated button labels in the theme specimen. The contrast check requires
at least 4.5:1 for every tested text and background pair, including hover and active button states. Cuttings replaces the original logo files. The
bundle also adds `tokens.json`, the adaptive favicon, two small marks and private modules for label styles and measurement wording.

**yidam uses this bundle.** Since `goedelsoup/yidam#3295`, `yidam/design` in yidam is a copy of a release, and a check
there fails on a hand edit. So a change to yidam's design starts here:

1. Change `yidam/` here, or `rigpai/` if the change belongs to every tool.
2. If the change is meant to alter how yidam looks, copy the new token files into `test/reference/tokens/`. The checks
   compare yidam's bundle with them, and fail until both sides agree.
3. Make a release, as above.
4. In yidam, run `mise run design-update <version>`, and commit the result.

### The claude.ai artifact

yidam's [Design System artifact](https://claude.ai/artifact/HnyAyhDWgAFRTeVx6f2CPr) covers yidam only. It is made from here,
because yidam no longer has the script that made it:

1. Save `project/design-system.json` from the artifact, for example as `/tmp/live-index.json`. It holds the logo records.
   Each one names a file that was uploaded to the artifact. The script keeps the records and does not make them.
2. From a clean `main`, run `mise run design-sync /tmp/ds --index /tmp/live-index.json`. It fails if a preview does not render.
3. Compare the artifact's six logo records with their matching filenames in `yidam/assets/`. The script does not. If one differs, upload all six
   SVG files with the claude.ai artifact tools after the owner agrees. Then, in `/tmp/ds/project/design-system.json`,
   give each record the `blob` and `size` that its upload returned.
4. After the owner agrees, send the files in `/tmp/ds/project` that differ from the artifact's with the same tools,
   `project/design-system.json` last. Read the index from the artifact again just before, and stop if it has changed.

<a id="unfinished"></a>

## Backlog

### Outstanding tasks

- Search trademark registers for marks similar to the logo.
- Compare the [claude.ai artifact](#the-claudeai-artifact) with the current yidam bundle. Get owner approval before
  publishing any changes.

### Intentional design decisions

- The parent uses two tones, pine and clay. yidam keeps its three hues and tighter corner radii.
  The two layers also differ at neutral step 500. The parent uses `#766c5f` for text contrast.
- `Avatar` distinguishes people from agents with circles and rounded squares. A tool that only shows people can
  use the default `human` variant.
- Pine and clay identify the brand. Green reports a passed run and red marks danger. When either palette changes,
  check that these colours remain distinct, including a clay `Badge` beside a failed run.

### Completed work

- RigpAI has [reusable presentation layouts](#presentation-templates) in light and dark themes.
- RigpAI, tonpa and tsom have light and dark app icons and social images. Each social image comes with or without a description.
- The bundle builder, CSS token reader, specimen and sample renderers, and release packager use strict TypeScript.
- `Avatar`, `Toast` and form controls use shared roles for avatars, notices, borders, field errors and focus.
  yidam sets its own values to preserve its appearance.
- `Badge` and `Tag` share renderers, and the measurement components share calculations while keeping each
  layer’s wording. Spacing, borders, shadows and motion share one specimen renderer.
- CI checks light and dark text contrast, static hover and press states, React 18 and 19 rendering, and
  keyboard navigation and accessibility semantics for `Dialog` in Chrome.
- CI redraws the PNGs, including the rounded VS Code tile, and compares their pixels with the committed images.
  The check allows small differences at edges between renderer versions.

## License

[MIT](LICENSE). Each font family has its own license, the SIL Open Font License 1.1, beside its files in
[`rigpai/tokens/fonts/`](rigpai/tokens/fonts) and [`yidam/tokens/fonts/`](yidam/tokens/fonts).
