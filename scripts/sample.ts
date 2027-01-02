// Generate the family comparison, product examples and shared component inventory.
// Run node scripts/sample.ts and open dist/sample/family.html.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { interactions } from './interaction-sample.ts';
import { manuscript } from './manuscript-sample.ts';
import { hydrateSample } from './lib/hydrate-sample.ts';
import { indexSample } from './index-sample.ts';
import { PARENT, ROOT, buildAll } from './build.ts';
import { requireReact as require } from './lib/react.ts';

const PAGE = `
import React from 'react';
import { Avatar, Badge, Breadcrumb, Button, Card, Checkbox, CoverageBar, Input, Radio, Select, Sparkline, StatusMeter, Switch, Tabs, Tag, Textarea, Toast } from './index.js';
const noop = () => {};
const Row = ({ children }) => <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)', alignItems: 'center' }}>{children}</div>;
const Col = ({ children }) => <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>{children}</div>;
export const Page = () => (
  <main style={{ maxWidth: '880px', margin: '0 auto', padding: 'var(--space-12) var(--space-6)', display: 'grid', gap: 'var(--space-8)' }}>
    <header>
      <Breadcrumb items={[{ label: 'Projects', href: '#' }, { label: 'Field notes', href: '#' }, { label: 'Review' }]} />
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-5xl)', fontWeight: 500, lineHeight: 'var(--leading-tight)', margin: 'var(--space-4) 0' }}>People and agents, one set of notes</h1>
      <p style={{ fontFamily: 'var(--font-serif)', fontSize: 'var(--text-lg)', lineHeight: 'var(--leading-relaxed)', color: 'var(--text-secondary)', margin: 0, maxWidth: '38em' }}>Two people and an agent changed this page today. Read <a href="#" style={{ color: 'var(--text-link)' }}>what they changed</a>, then approve it or send it back.</p>
    </header>
    <Tabs tabs={[{ id: 'a', label: 'Changes', count: 12 }, { id: 'b', label: 'Checks', count: 3 }, { id: 'c', label: 'History' }]} activeTab="a" onChange={noop} />
    <Row><Button>Approve</Button><Button variant="ghost">Send back</Button><Button variant="subtle">Details</Button><Button variant="danger">Delete notes</Button><Button disabled>Merge</Button><Button variant="ghost" href="#">Read the notes</Button></Row>
    <Row><Avatar name="alice chen" /><Avatar name="agent-01" variant="agent" /><Badge>draft</Badge><Badge variant="inverse" dot>live</Badge><Tag onRemove={noop}>field work</Tag><Tag>read-only</Tag></Row>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'var(--space-6)' }}>
      <Card><Col><Input label="Title" placeholder="e.g. river survey" helper="Shown in the list" /><Input label="Reference" value="a3f2" onChange={noop} error="Use seven characters" /><Select label="Role" value="Editor" onChange={noop} options={['Owner', 'Editor', 'Viewer']} /><Textarea label="Summary" rows={3} placeholder="What changed, and why?" /></Col></Card>
      <Card><Col><Checkbox label="Notify reviewers" checked onChange={noop} /><Checkbox label="Include generated files" checked={false} onChange={noop} /><Radio name="r" label="Everyone" checked onChange={noop} /><Radio name="r" label="Reviewers only" checked={false} onChange={noop} /><Switch label="Watch this page" checked onChange={noop} /><StatusMeter label="Survey uploads" asserted={41} failed={2} skipped={5} /><CoverageBar label="Survey coverage" covered={41} uncovered={7} unmeasured={12} features={['North bank', 'South bank']} /><Sparkline label="Surveys received" points={[31, 34, 33, 41, 48]} /></Col></Card>
    </div>
    <Row><Toast type="success" message="Changes saved" detail="3 files updated" onDismiss={noop} /><Toast type="warning" message="One check was skipped" /><Toast type="error" message="Could not save" /><Toast message="Refreshing" /></Row>
  </main>
);`;

// A complete task alongside the component inventory. Keep its layout in the shared CSS.
const compositionPage = (brand: string, name: string) => `
import React from 'react';
import { Avatar, Badge, Breadcrumb, Button, Card, Checkbox, Input, Select, Textarea } from './index.js';
export const Page = () => (
  <div className="ds-page">
    <header className="ds-masthead">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcSet="../${brand}/design/assets/logo-dark.svg" />
        <img src="../${brand}/design/assets/logo.svg" alt="${name}" />
      </picture>
      <Breadcrumb items={[{ label: 'River survey', href: '#' }, { label: 'Review' }]} />
    </header>
    <main className="ds-stack ds-sections">
      <div>
        <h1 className="ds-title">North bank field notes</h1>
        <p className="ds-description">Choose who will review the notes before they go into the survey report.</p>
      </div>
      <Card className="ds-stack" as="section">
        <div>
          <div className="ds-row"><h2 className="ds-heading">Review request</h2><Badge variant="tone-1">Draft</Badge></div>
          <p className="ds-description">The reviewer will see this message alongside the latest changes.</p>
        </div>
        <div className="ds-grid">
          <Input label="Reviewer" value="Alice Chen" onChange={() => {}} helper="Project editor" />
          <Select label="Access" value="Comment" options={['Comment', 'Edit']} onChange={() => {}} />
        </div>
        <Textarea label="Message" rows={3} onChange={() => {}} value="Please check the two revised water levels against the survey log." />
        <Checkbox label="Notify me when the review is complete" checked onChange={() => {}} />
        <div className="ds-row ds-actions">
          <Button variant="ghost">Save draft</Button>
          <Button>Request review</Button>
        </div>
      </Card>
      <section className="ds-stack">
        <h2 className="ds-heading">Contributors</h2>
        <div className="ds-grid">
          <div className="ds-row"><Avatar name="Morgan Lee" />Morgan Lee<Badge>Author</Badge></div>
          <div className="ds-row"><Avatar name="Survey assistant" variant="agent" />Survey assistant<Badge>Agent</Badge></div>
        </div>
      </section>
    </main>
  </div>
)`;

const CORPUS = `
import React, { useRef, useState, useSyncExternalStore } from 'react';
import { BranchRef, Button, ClaimMarker, EvidenceQuote, EvidenceSource, FactList, StandingMarker, MatchText, SearchField, SearchResults, Input, NodeCard, PhaseTag, Select } from './index.js';
const nodes = [
  { path: 'observations/north-bank.md', title: 'North bank gauge',
    excerpt: 'The water rose twice in May. Eight days separated the two peaks.',
    markers: ['verified'], outgoing: 3, incoming: 7, lineCount: 28, lastModified: '2 days ago' },
  { path: 'questions/second-peak.md', title: 'What caused the second peak?', isOpenQuestion: true,
    excerpt: 'A tributary upstream may have carried runoff from the eastern slopes.',
    markers: ['inference', 'open'], outgoing: 2, incoming: 1, lineCount: 14, lastModified: 'Yesterday' },
];
const subscribe = () => () => {};
function RelatedNodes() {
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const [filter, setFilter] = useState('');
  const input = useRef(null);
  const pattern = MatchText.pattern(filter);
  const rows = nodes.filter(node => !pattern || [node.title, node.path, node.excerpt].some(text => pattern.test(text)));
  return <>
    {ready && <SearchField size="sm" label="Filter related nodes" hideLabel placeholder="Filter by title, path or text"
      inputRef={input} value={filter} onChange={setFilter} />}
    <SearchResults state={rows.length ? 'ready' : 'empty'}
      returnFocusRef={input} onClear={() => setFilter('')} clearLabel="Clear filter"
      message={rows.length ? rows.length + ' of ' + nodes.length + ' nodes' : 'No matching nodes.'}>
      <div className="ds-grid" style={{gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 20rem), 1fr))'}}>
        {rows.map(node => <NodeCard key={node.path} match={filter} {...node} />)}
      </div>
    </SearchResults>
  </>;
}
export const Page = () => (
  <div className="ds-page">
    <header className="ds-masthead">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcSet="../yidam/design/assets/logo-dark.svg" />
        <img src="../yidam/design/assets/logo.svg" alt="yidam" />
      </picture>
      <BranchRef branch="rigpa/watershed" commit="84e26a9" />
    </header>
    <main className="ds-stack ds-sections">
      <section className="ds-stack" style={{gap: 'var(--space-2)'}}>
        <h1 className="ds-title">The spring flood</h1>
        <p style={{margin: 0, maxWidth: 'var(--node-measure)', color: 'var(--text-secondary)', font: 'var(--text-lg)/var(--leading-relaxed) var(--font-serif)'}}>
          The river peaked in May&nbsp;<ClaimMarker type="verified" />. Snowmelt may explain the first rise&nbsp;<ClaimMarker type="inference" />, but the second peak remains unexplained.
        </p>
      </section>
      <section className="ds-stack">
        <div className="ds-row"><h2 className="ds-heading">Related nodes</h2><PhaseTag phase="Synthesis" /></div>
        <RelatedNodes />
      </section>
      <section className="ds-stack">
        <h2 className="ds-heading">Evidence from the north bank</h2>
        <EvidenceQuote>Local maxima on 12 May and 20 May.</EvidenceQuote>
        <FactList items={[
          { label: 'Standing', value: <StandingMarker standing="verified" /> },
          { label: 'Source', value: <EvidenceSource>Gauge register · May, p. 6</EvidenceSource> },
          { label: 'Cause of the second peak', value: <StandingMarker standing="open" /> },
        ]} />
      </section>
      <section className="ds-stack" style={{borderTop: '1px solid var(--border-ui)', paddingTop: 'var(--space-6)'}}>
        <div className="ds-row" style={{justifyContent: 'space-between'}}>
          <h2 className="ds-heading">Propose an edge</h2>
          <BranchRef branch="ma/alice" />
        </div>
        <div className="ds-grid">
          <Input label="From" value="North bank gauge" onChange={() => {}} />
          <Select label="To" value="What caused the second peak?" onChange={() => {}} options={['What caused the second peak?', 'The spring flood']} />
        </div>
        <div className="ds-row ds-actions"><Button variant="ghost">Cancel</Button><Button>Propose edge</Button></div>
      </section>
    </main>
  </div>
)`;

/** A page as HTML, using the components of the bundle in `dir`. `page` is a module that exports `Page`. */
export function render(dir: string, page = PAGE, hydrate = false): string {
	const code = execFileSync(join(ROOT, 'node_modules/.bin/esbuild'), ['--bundle', '--format=cjs', '--loader=jsx', '--external:react', `--sourcefile=sample.jsx`], { input: page, cwd: dir, encoding: 'utf8' });
	const module: { exports: { Page?: unknown } } = { exports: {} };
	new Function('require', 'module', 'exports', code)(require, module, module.exports);
	if (typeof module.exports.Page !== 'function') throw new Error('The sample must export a Page component');
	const server = require('react-dom/server');
	const element = require('react').createElement(module.exports.Page);
	return hydrate ? server.renderToString(element) : server.renderToStaticMarkup(element);
}

export const html = (body: string, stylesheet: string) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sample page</title>
<link rel="stylesheet" href="${stylesheet}">
<style>body { margin: 0; background: var(--surface-base); color: var(--text-primary); font-family: var(--font-ui); }</style>
</head>
<body>${body}</body>
</html>
`;

const familyPage = (body: string, stylesheet: string) =>
	html(body, stylesheet).replace('</head>', '<script defer src="./family-theme.js"></script></head>');

export function writeSamples(made: ReturnType<typeof buildAll>, out: string) {
	mkdirSync(out, { recursive: true });
	hydrateSample(made[PARENT]!, out, 'interactions', interactions);
	writeFileSync(join(out, 'interactions.html'), html(
		`<div id="interactions">${render(made[PARENT]!, interactions, true)}</div><script defer src="./interactions.js"></script>`,
		'../rigpai/design/tokens.css',
	));
	indexSample(made.tonpa!, out, (dir, page) => render(dir, page, true));
	for (const id of ['manuscript', 'cite']) {
		const writing = manuscript(id === 'cite');
		hydrateSample(made.tsom!, out, id, writing);
		writeFileSync(join(out, id + '.html'), familyPage(
			`<div id="${id}">${render(made.tsom!, writing, true)}</div><script defer src="./${id}.js"></script>`,
			'../tsom/design/manuscript.css'));
	}
	hydrateSample(made.yidam!, out, 'corpus', CORPUS);
	writeFileSync(join(out, 'corpus.html'), familyPage(
		`<div id="corpus">${render(made.yidam!, CORPUS, true)}</div><script defer src="./corpus.js"></script>`, '../yidam/design/tokens.css'));
	for (const name of [PARENT, 'yidam', 'tonpa', 'tsom']) {
		const file = name === PARENT ? 'composition.html' : name + '-review.html';
		const composition = render(made[name]!, compositionPage(name, name === PARENT ? 'RigpAI' : name));
		writeFileSync(join(out, file), familyPage(composition, `../${name}/design/tokens.css`));
	}
	for (const file of ['family.html', 'family-theme.js']) copyFileSync(join(ROOT, 'scripts', file), join(out, file));
	// The parent's components, under every stylesheet.
	const body = render(made[PARENT]!);
	for (const name of Object.keys(made)) {
		writeFileSync(join(out, `${name}.html`), html(body, `../${name}/design/tokens.css`));
	}
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const made = buildAll(join(ROOT, 'dist'));
	const out = join(ROOT, 'dist/sample');
	rmSync(out, { recursive: true, force: true });
	writeSamples(made, out);
	console.log('Open dist/sample/family.html to compare the four designs.');
}
