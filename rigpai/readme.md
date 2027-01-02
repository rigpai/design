# RigpAI design system

The parent system. Its tools inherit from it. Built from [rigpai/design](https://github.com/rigpai/design), whose README
explains the layers.

- Read `guidelines/brand.html` for the logo, colours and type. The logo files are in `assets/`, with an app icon
  and an image for shared links. Choose the [light icon](assets/app-icon.svg) or [dark icon](assets/app-icon-dark.svg)
  in 180, 192 or 512 px. Use [social.png](assets/social.png) or [social-dark.png](assets/social-dark.png) for link previews.
  For a full-width preview with “Tools for people and agents who work together.”, use
  [social-description.png](assets/social-description.png) or [social-description-dark.png](assets/social-description-dark.png).
- Copy [the presentation template](guidelines/slides.html) beside the original and edit its sections. Use the arrow
  keys to present, press T to switch themes and print to PDF for one slide per page.
- Read `guidelines/system.html` for what every tool shares: the palette, the type scale, space, corners, shadows and
  motion. Each specimen on it is a `guidelines/*.card.html` file.
- Load `tokens.css`, and use the roles in `tokens/semantic.css`. Do not use a palette colour from `tokens/colors.css` directly.
- Import components from `index.js`. Each has a usage note beside it, in `components/<group>/<Name>.prompt.md`. The page that
  uses them provides React.
- The stylesheet handles hover, press and tooltip visibility in static HTML. React callbacks still need JavaScript.
- Dark mode follows the reader's system. `data-theme="dark"` or `data-theme="light"` on `<html>` forces one.
- Use `--control-border` for text fields and selects, `--field-error-text` for validation and `--notice-error-*` for failed operations.
- `--danger-*` marks only an action that cannot be undone. `--run-*` reports only the outcome of a run.
- `--tone-1-*` and `--tone-2-*` are the brand's first and second hue, for a `Badge` or a `Tag`. A tone sets one label
  apart from another, and means nothing by itself.
- `tokens.json` has every token's final value, for tools that cannot read CSS.

## Composing a page

Wrap the page in `ds-page` and put the logo and context in a `ds-masthead` header.
Use `ds-stack ds-sections` on the main content to separate sections. The layer sets the content
width with `--page-width` and the shared `--page-gutter` keeps text away from the viewport edges.

Use `ds-title` on the page heading and `ds-heading` on section headings. Both use the display face.
Group a heading and a short `ds-description` in one wrapper to keep the explanation close to its heading.
For longer passages use the serif face and relaxed leading.

- `ds-stack` separates related fields by `--stack-gap`. Add `ds-sections` for the larger gap between sections.
- `ds-grid` lays out equal columns when each can fit 15rem. At narrower widths it stacks them in reading order.
- `ds-row` centres items vertically and wraps actions, badges or avatars with `--row-gap` between them.

Use `ds-row ds-actions` for a divided footer. Put the primary action last.

The [Card example](components/core/Card.prompt.md) brings these together. The classes work on native elements too.

## Interaction states

Keep the meaning in the control or text. The following cues are independent of validation and outcomes.

| Meaning | Use | Visual cue |
| --- | --- | --- |
| A setting is on | `Button` with `aria-pressed={true}` | Inset edge and tint |
| An item is selected | `.ds-selected` with a checked input or an appropriate selection attribute | Leading rule and tint |
| A location is current | `.ds-current` and `aria-current="page"` on a navigation link | Heavier text and a single underline |
| Text matches a search | `<mark className="ds-match">` around the words | Highlight and double underline in plain text, one underline in links |
| Keyboard focus | A focusable control inside `.ds-page` | Separate outer outline |

A selected row can contain a match. Keep the leading rule on the row and the mark on the matching words.
For an inline text editor use the `--selected-*` and `--match-*` roles with its own range decorations.
Use `.ds-sr-only` for an accessible label that should not take up visible space.

## Layers and reading

Use `.ds-sticky` for a sticky row. Set `--sticky-offset` on that row to the measured height of preceding
sticky content, starting at zero. Set `scroll-padding-block-start` on the scroll container to the total
occupied height. Recalculate when rows wrap or resize. The layer order is `--layer-sticky`,
`--layer-tooltip`, then `--layer-dialog` within a stacking context. Mount dialogs outside sticky rows.

Use `.ds-prose` on a reading or editing surface to style headings, quotations, rules, code, superscripts
and endnotes. The host chooses the measure and body size, provides semantic markup and owns editing.

## Evidence

Use only the parts that carry information for the reader. The application decides the order,
headings, navigation and actions. Keep each standing beside the passage it describes.

```jsx
<section className="ds-stack">
  <h3>North bank gauge</h3>
  <EvidenceQuote>Local maxima on 12 May and 20 May.</EvidenceQuote>
  <FactList items={[
    { label: 'Standing', value: <StandingMarker standing={standing} /> },
    { label: 'Source', value: <EvidenceSource>Gauge register, page 6</EvidenceSource> },
  ]} />
</section>
```

- `EvidenceQuote` preserves whitespace. `EvidenceSource` accepts a locator, link or list and
  an optional `passage` for context. The caller can mark exact words inside a longer passage.
- `FactList` pairs terms and values in a description list. Omit unavailable rows or supply
  the appropriate explanation. Keep a destination decision distinct from standing.
- `StandingMarker` displays a reported value. `verified`, `inference` and `open` have named
  `--status-*` roles and visible labels. Other terms stay neutral. Missing values render nothing.
- `EvidenceFinding` takes the supplied label, message and optional check identifier.
  `EvidenceRefusal` quotes the objection. `EvidenceAnswer` presents the writer’s own words.
  A reply carries no automatic change of standing.

## Search and passage selection

Use `SearchField` alone to filter rows already in memory. Pass `onSearch` when retrieval needs an
explicit request. The application owns the query, matching, ranking, request lifecycle and writes.

```jsx
<SearchField label="Search passages" inputRef={input} clearLabel="Clear search" value={query} onChange={edit}
  onSearch={search} busy={state === 'loading'} />
<SearchResults state={state} message={message} onRetry={retry} returnFocusRef={input}>
  <PassagePicker label="Choose a passage" passages={matches} match={submittedQuery}
    selectedId={candidate?.id ?? null} onSelect={setCandidate} />
</SearchResults>
<Button disabled={!candidate} onClick={() => confirm(candidate)}>Add anchor</Button>
```

Use one clear action. For a dense list, set `clearLabel` on the field. For a filter with an
empty-state action, set `onClear` and `clearLabel` on `SearchResults` instead. Keep the count and
empty message in one status region. An empty collection needs no reset. Keep sorting and open
details intact when clearing a query.

Create `input` with `useRef(null)`. Clear and retry return to that field. To return from an
action on a passage, focus the picker's `selectedRef` before clearing the selection. Fall back
to the field if the passage disappeared. Let the reader move on while waiting for a response.

For local filtering, `MatchText.pattern(query)` returns a case-insensitive literal expression or
`null` for blank input. Test each field separately. Render `<MatchText text={title} query={query} />`
inside its existing heading or link. If only hidden metadata matches, surface that field beside
the result until the reader opens it.

Keep the status region mounted. Discard stale responses and clear the candidate on every edit
or new search. Only ready results can be picked. Use a stable ID per span, including for multiple
spans in the same node. The optional match highlights literal words in the display. Use the original
record returned by the picker for confirmation, preserving whitespace, attribution and standing.
