// One page that uses the general components, rendered once per bundle. The pages differ only in
// which stylesheet they load, so what differs on screen is the brand and nothing else.
//
// usage: node scripts/sample.ts    writes dist/sample/<bundle>.html
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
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

/** A page as HTML, using the components of the bundle in `dir`. `page` is a module that exports `Page`. */
export function render(dir: string, page = PAGE): string {
	const code = execFileSync(join(ROOT, 'node_modules/.bin/esbuild'), ['--bundle', '--format=cjs', '--loader=jsx', '--external:react', `--sourcefile=sample.jsx`], { input: page, cwd: dir, encoding: 'utf8' });
	const module: { exports: { Page?: unknown } } = { exports: {} };
	new Function('require', 'module', 'exports', code)(require, module, module.exports);
	if (typeof module.exports.Page !== 'function') throw new Error('The sample must export a Page component');
	return require('react-dom/server').renderToStaticMarkup(require('react').createElement(module.exports.Page));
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

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const made = buildAll(join(ROOT, 'dist'));
	const out = join(ROOT, 'dist/sample');
	rmSync(out, { recursive: true, force: true });
	mkdirSync(out, { recursive: true });
	// The parent's components, under every stylesheet.
	const body = render(made[PARENT]!);
	for (const name of Object.keys(made)) {
		writeFileSync(join(out, `${name}.html`), html(body, `../${name}/design/tokens.css`));
		console.log(`dist/sample/${name}.html`);
	}
}
