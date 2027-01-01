Load `browse.css` once. It includes the shared tokens and styles. Pass the validated records from
`index.json` to the list under a page heading.

```jsx
<CorpusIndex corpora={index.corpora} />
```

Titles lead to the reading address or the source repository. Native details keep revision, license and
release information available in static HTML. Mount the component in React for search and sorting.
