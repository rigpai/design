import React, { useState, useSyncExternalStore } from 'react';
import { Button, Input, Select } from '../../index.js';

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

function Entry({ corpus }) {
  const { title, description, notes, committed_at, repository, commit, license, license_note, release, address } = corpus;
  const name = repository.replace(/^https:\/\/github\.com\//, '');
  return (
    <li className="tp-entry">
      <div className="tp-main">
        <div className="tp-identity">
          <h2><a href={address || repository}>{title}</a></h2>
          <span>{name}</span>
        </div>
        <p>{description}</p>
      </div>
      <span className="tp-count">{notes.toLocaleString('en-US')} <span className="tp-unit">{notes === 1 ? 'note' : 'notes'}</span></span>
      <time dateTime={committed_at}>{date.format(new Date(committed_at))}</time>
      <details>
        <summary>Details<span className="tp-sr"> for {title}</span></summary>
        <dl>
          <div><dt>Source</dt><dd><a href={repository}>{name}</a></dd></div>
          <div><dt>Revision</dt><dd><a href={repository + '/commit/' + commit}>{commit.slice(0, 7)}</a></dd></div>
          <div><dt>License</dt><dd>{license}{license_note && ' · ' + license_note}</dd></div>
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
  // Static readers can open every row. Only offer filtering once React is running.
  const ready = useSyncExternalStore(subscribe, inBrowser, onServer);
  const term = query.trim().toLowerCase();
  const rows = corpora.filter(c => [c.title, c.description, c.repository, c.address, c.license]
    .some(value => value?.toLowerCase().includes(term)));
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
        <Input type="search" aria-label="Search corpora" placeholder="Search by title, owner or license"
          value={query} onChange={e => setQuery(e.target.value)} />
        <Select aria-label="Sort by" options={orders} value={order} onChange={e => setOrder(e.target.value)} />
      </div>}
      <div className="tp-head">
        <span role="status">{rows.length} {rows.length === 1 ? 'corpus' : 'corpora'}</span>
        <span aria-hidden="true">Notes</span><span aria-hidden="true">Updated</span>
      </div>
      {rows.length ? <ul>{rows.map(c => <Entry key={c.id} corpus={c} />)}</ul> :
        <div className="ds-row">
          {term ? <>No matching corpora. <Button variant="ghost" size="sm" onClick={() => setQuery('')}>Clear search</Button></> : 'No corpora listed yet.'}
        </div>}
    </div>
  );
}
