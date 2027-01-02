import React, { useState, useSyncExternalStore } from 'react';
import { MatchText, SearchField, Select } from '../../index.js';

const subscribe = () => () => {};
const inBrowser = () => true;
const onServer = () => false;

const orders = [
  { value: 'title', label: 'Title A–Z' },
  { value: 'recent', label: 'Recently updated' },
  { value: 'notes', label: 'Most notes' },
];

const date = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
});

function Entry({ corpus, query, pattern, open, onToggle }) {
  const { title, description, notes, committed_at, repository, commit, license, license_note, release, address } = corpus;
  const name = repository.replace(/^https:\/\/github\.com\//, '');
  const highlight = text => <MatchText text={text} query={query} />;
  const visible = !pattern || [title, name, description].some(text => pattern.test(text));
  const source = pattern?.test(repository) && !pattern.test(name) ? repository : name;
  return (
    <li className="tp-entry">
      <div className="tp-main">
        <div className="tp-identity">
          <h2><a href={address || repository}>{highlight(title)}</a></h2>
          <span>{highlight(name)}</span>
        </div>
        <p>{highlight(description)}</p>
        {!visible && (address && pattern.test(address)
          ? <p>Address · {highlight(address)}</p>
          : <p className="tp-hint">{pattern.test(license)
            ? <>License · {highlight(license)}</>
            : <>Source · {highlight(source)}</>}</p>)}
      </div>
      <span className="tp-count">{notes.toLocaleString('en-US')} <span className="tp-unit">{notes === 1 ? 'note' : 'notes'}</span></span>
      <time dateTime={committed_at}>{date.format(new Date(committed_at))}</time>
      <details open={open}>
        <summary onClick={event => {
          // Native toggle events can arrive after filtering has removed this row.
          event.preventDefault();
          onToggle(corpus.id);
        }}>Details<span className="tp-sr"> for {title}</span></summary>
        <dl>
          <div><dt>Source</dt><dd><a href={repository}>{highlight(source)}</a></dd></div>
          <div><dt>Revision</dt><dd><a href={repository + '/commit/' + commit}>{commit.slice(0, 7)}</a></dd></div>
          <div><dt>License</dt><dd>{highlight(license)}{license_note && ' · ' + license_note}</dd></div>
          {release && <>
            <div><dt>Release</dt><dd>{release.tag}</dd></div>
            <div><dt>Install</dt><dd><code>yidam tonpa add {name}</code></dd></div>
          </>}
        </dl>
      </details>
    </li>
  );
}

export function CorpusIndex({ corpora }) {
  const [query, setQuery] = useState('');
  const [order, setOrder] = useState('title');
  // Filtering can temporarily unmount an expanded row.
  const [expanded, setExpanded] = useState(() => new Set());
  function toggle(id) {
    setExpanded(previous => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  // Static readers can open every row. Only offer filtering once React is running.
  const ready = useSyncExternalStore(subscribe, inBrowser, onServer);
  const pattern = MatchText.pattern(query);
  const rows = corpora.filter(c => !pattern || [c.title, c.description, c.repository, c.address, c.license]
    .some(value => value && pattern.test(value)));
  rows.sort((a, b) => {
    if (order === 'notes' && a.notes !== b.notes) return b.notes - a.notes;
    if (order === 'recent') {
      const delta = Date.parse(b.committed_at) - Date.parse(a.committed_at);
      if (delta) return delta;
    }
    return a.title.localeCompare(b.title, 'en');
  });

  return (
    <div className="tp-index">
      {ready && <div className="tp-tools" role="search" aria-label="Corpora">
        <SearchField clearLabel="Clear search" hideLabel label="Search corpora" placeholder="Search by title, owner or license"
          value={query} onChange={setQuery} />
        <Select aria-label="Sort by" options={orders} value={order} onChange={e => setOrder(e.target.value)} />
      </div>}
      <div className="tp-head">
        <span role="status" aria-atomic="true">{rows.length
          ? rows.length + (rows.length === 1 ? ' corpus' : ' corpora')
          : corpora.length ? 'No matching corpora.' : 'No corpora listed yet.'}</span>
        {rows.length > 0 && <><span aria-hidden="true">Notes</span><span aria-hidden="true">Updated</span></>}
      </div>
      {rows.length > 0 && <ul>{rows.map(c => (
        <Entry key={c.id} corpus={c} query={query} pattern={pattern} open={expanded.has(c.id)} onToggle={toggle} />
      ))}</ul>}
    </div>
  );
}
