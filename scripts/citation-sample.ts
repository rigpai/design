// A deliberately asynchronous local fixture. The host owns matching, cancellation and writes.
export const citation = `
const firstPassage = {
  id: 'gauge-12', node: 'North bank gauge', quote: 'At first light the water covered the lower landing.',
  source: 'Gauge register · 12 May, p. 6', standing: 'verified',
};
const peakInterval = {
  id: 'peak-interval', node: 'May observations', quote: 'The second peak came eight days after the first.',
  source: 'Field notebook · 21 May', standing: 'inference',
};
const library = [
  firstPassage,
  { id: 'log-12', node: 'Ferry log', quote: '05:40. Lower landing submerged.\\nWe moved the boat to the upper steps.',
    source: 'Ferry log · 12 May, p. 18', standing: 'verified' },
  { id: 'gauge-20', node: 'North bank gauge', quote: 'The river rose again on 20 May.',
    source: 'Gauge register · 20 May, p. 8' },
  peakInterval,
];
function AddedAnchors({ anchors, onRemove }) {
  return anchors.map(item => (
    <div className="ds-stack ts-anchor ts-evidence-part" key={item.id}>
      <div className="ds-row"><strong>{item.node}</strong><StandingMarker standing={item.standing} /></div>
      <EvidenceQuote>{item.quote}</EvidenceQuote>
      <EvidenceSource>{item.source}</EvidenceSource>
      {onRemove && <Button size="sm" variant="ghost" aria-label={'Remove anchor from ' + item.node + ', ' + item.source}
        onClick={() => onRemove(item)}>Remove anchor</Button>}
    </div>
  ));
}

const idle = { state: 'idle', message: 'Try “landing”, “gauge” or “May”.' };

function Citation({ sentence, existing, anchors, setAnchors, onBack }) {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState(idle);
  const [choice, choose] = useState(null);
  const [fail, setFail] = useState(false);
  const timer = useRef();
  const input = useRef(null);
  const selected = useRef(null);
  function returnToResults() {
    (selected.current ?? input.current)?.focus();
  }
  useEffect(() => {
    input.current.focus();
    return () => clearTimeout(timer.current);
  }, []);

  function edit(value) {
    clearTimeout(timer.current);
    setQuery(value);
    setResult(idle);
    choose(null);
  }

  function search(term) {
    clearTimeout(timer.current);
    choose(null);
    setResult({ state: 'loading', message: 'Searching…' });
    timer.current = setTimeout(() => {
      if (fail) {
        setResult({ state: 'error', message: 'The corpus could not be read.' });
        return;
      }
      const pattern = MatchText.pattern(term);
      const matches = library.filter(item =>
        [item.node, item.source, item.quote].some(text => pattern.test(text)));
      setResult(matches.length
        ? { state: 'ready', matches, term, message: matches.length + (matches.length === 1 ? ' passage' : ' passages') }
        : { state: 'empty', message: 'No matching passages.' });
    }, 500);
  }

  const added = choice && [...existing, ...anchors].some(item => item.id === choice.id);
  function confirm() {
    if (!choice || added) return;
    returnToResults();
    setAnchors([...anchors, choice]);
    choose(null);
  }

  return <div className="ds-page">
    <header className="ds-masthead">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcSet="../tsom/design/assets/logo-dark.svg" />
        <img src="../tsom/design/assets/logo.svg" alt="tsom" />
      </picture>
      <Button variant="ghost" size="sm" onClick={onBack}>Back to sentence</Button>
    </header>
    <main className="ts-cite">
      <h1 className="ds-title">Find a passage</h1>
      <section className="ts-cite-target">
        <h2 className="ds-heading">Selected sentence</h2>
        <p className="ds-prose">{sentence}</p>
      </section>
      <section className="ds-stack" aria-label="Passage search">
        <SearchField inputRef={input} clearLabel="Clear search" label="Search the corpus" hideLabel placeholder="Words, node or source"
          value={query} onChange={edit} onSearch={search} busy={result.state === 'loading'} />
        <SearchResults returnFocusRef={input} state={result.state} message={result.message} onRetry={() => search(query.trim())}>
          {result.matches && <PassagePicker label="Choose a passage" passages={result.matches} match={result.term}
            selectedRef={selected} selectedId={choice?.id ?? null} onSelect={choose} />}
        </SearchResults>
        <div className="ds-row ds-actions">
          {choice && <Button variant="ghost" onClick={() => { returnToResults(); choose(null); }}>Clear selection</Button>}
          <Button disabled={!choice || added} onClick={confirm}>{added ? 'Already anchored' : 'Add anchor'}</Button>
        </div>
      </section>
      <EvidencePanel>
        <span role="status">{anchors.length ? anchors.length + (anchors.length === 1 ? ' new anchor' : ' new anchors') : 'No new anchors yet.'}</span>
        <AddedAnchors anchors={anchors} onRemove={item => {
          returnToResults();
          setAnchors(anchors.filter(anchor => anchor.id !== item.id));
        }} />
      </EvidencePanel>
    </main>
    <footer className="ds-row ts-cite-preview">
      <span>Fictional corpus · Changes last until reload</span>
      <label><input type="checkbox" checked={fail} onChange={e => setFail(e.target.checked)} /> Simulate a failed search</label>
    </footer>
  </div>;
};
`;
