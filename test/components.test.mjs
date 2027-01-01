import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { walk } from '../scripts/lib/files.ts';
import { html, render } from '../scripts/sample.ts';
import { LIGHT, PARENT, bundles, declared, loadTokens, read, withoutComments } from './setup.mjs';

const made = bundles();

for (const [name, dir] of Object.entries(made)) {
	const sources = walk(dir).filter((f) => /^components\/.*\.jsx?$/.test(f));
	const files = sources.filter((f) => f.endsWith('.jsx'));
	const code = Object.fromEntries(sources.map((f) => [f, withoutComments(read(dir)(f))]));
	const flag = (pattern, allowed = () => false) =>
		sources.flatMap((f) => [...code[f].matchAll(pattern)].filter((m) => !allowed(f, m[0])).map((m) => `${f}: ${m[0]}`));

	test(`${name}: index.js and the files name the same components`, () => {
		const listed = [...read(dir)('index.js').matchAll(/export \{ (\w+) \} from '\.\/(components\/\w+\/(\w+)\.jsx)';/g)];
		assert.deepEqual(listed.map((m) => m[2]).sort(), files);
		for (const [, exported, file, stem] of listed) {
			assert.equal(exported, stem);
			assert.match(code[file], new RegExp(`export function ${exported}\\b`));
		}
	});

	if (name === 'yidam') {
		test('yidam: the component index lists every component in its group', () => {
			const table = read(dir)('readme.md').split(/^\| Component \| Group \| Description \|$/m)[1]?.split('\n\n')[0];
			assert.ok(table, 'missing component index');
			const documented = [...table.matchAll(/^\| (\w+) \| (\w+) \|/gm)]
				.map(([, component, group]) => `components/${group}/${component}.jsx`);
			assert.deepEqual(documented.sort(), files);
		});
	}

	test(`${name}: every component has its props and a usage note`, () => {
		for (const f of files) {
			const stem = f.replace('.jsx', '');
			const component = stem.split('/').pop();
			assert.ok(existsSync(join(dir, `${stem}.d.ts`)), `${stem}.d.ts`);
			assert.match(read(dir)(`${stem}.d.ts`), new RegExp(`interface ${component}Props`));
			assert.ok(existsSync(join(dir, `${stem}.prompt.md`)), `${stem}.prompt.md`);
			assert.match(read(dir)(`${stem}.prompt.md`), new RegExp(`<${component}\\b`));
		}
	});

	test(`${name}: no component spells a colour`, () => {
		assert.deepEqual(flag(/#[0-9a-f]{3,8}\b|(?:rgba?|hsla?|oklch)\([^)]*\)/gi), []);
	});

	test(`${name}: no component reads a palette colour`, () => {
		const palette = new Set(declared(loadTokens(dir, 'tokens/colors.css'), LIGHT).keys());
		assert.ok(palette.size > 30, 'no palette found');
		assert.deepEqual(flag(/--[\w-]+/g, (_, m) => !palette.has(m)), []);
	});

	test(`${name}: no component types out a duration`, () => {
		assert.deepEqual(flag(/\b\d*\.?\d+m?s\b/g), []);
	});

	test(`${name}: Badge and Tag share the parent renderers and keep their variant roles`, () => {
		for (const component of ['Badge', 'Tag']) {
			const path = `components/core/${component}`;
			assert.equal(read(dir)(`${path}.jsx`), read(made[PARENT])(`${path}.jsx`));
			const badge = component === 'Badge';
			const roles = {
				default: ['surface-overlay', badge ? 'text-secondary' : 'text-primary', 'border-ui'],
			};
			if (badge) roles.inverse = ['surface-inverse', 'text-inverse', null];
			const tones = { 'tone-1': 'tone-1', 'tone-2': 'tone-2' };
			if (name === 'yidam') {
				Object.assign(tones, { gold: 'tone-gold', rigpa: 'tone-rigpa', ma: 'tone-ma' });
				if (badge) Object.assign(tones, { verified: 'status-verified', inference: 'status-inference', open: 'status-open' });
			}
			for (const [variant, prefix] of Object.entries(tones))
				roles[variant] = [`${prefix}-bg`, `${prefix}-fg`, `${prefix}-border`];

			const variants = Object.keys(roles).sort();
			const type = read(dir)(`${path}.d.ts`).match(/variant\?: ([^;]+);/)[1];
			assert.deepEqual([...type.matchAll(/'([^']+)'/g)].map((m) => m[1]).sort(), variants);
			const markup = render(dir, `import React from 'react'; import { ${component} } from './index.js';
				export const Page = () => <>{${JSON.stringify(variants)}.map(v => <${component} key={v} variant={v}>{v}</${component}>)}</>;`);
			for (const [variant, [bg, fg, border]] of Object.entries(roles)) {
				const style = `background:var(--${bg});color:var(--${fg});border:1px solid ${border ? `var(--${border})` : 'transparent'}`;
				assert.ok(markup.includes(`${style}">${variant}</span>`), `${component} ${variant}`);
			}
		}
	});

	test(`${name}: CoverageBar excludes unmeasured items and describes the scope in the layer's words`, () => {
		const markup = render(dir, `import React from 'react'; import { CoverageBar } from './index.js';
			export const Page = () => <>
				<CoverageBar covered={3} uncovered={1} unmeasured={4} features={['north', 'south']} />
				<CoverageBar covered={0} uncovered={0} unmeasured={2} features={[]} />
			</>;`);
		assert.match(markup, />75%<.*width:37.5%.*width:12.5%/);
		assert.match(markup, /aria-label="3 covered, 1 uncovered, 4 unmeasured"/);
		assert.match(markup, />not measured</);
		assert.match(markup, />north, south</);
		if (name === 'yidam') {
			assert.match(markup, /aria-label="no lines were measured"/);
			assert.match(markup, /Measured under .*an unstated feature set/);
			assert.match(markup, /Unmeasured lines were not compiled into this build and are not a claim that they are untested\./);
		} else {
			assert.match(markup, /aria-label="no items were measured"/);
			assert.equal(markup.match(/Measured for/g)?.length, 1);
			assert.match(markup, /The percentage excludes unmeasured items\./);
			assert.doesNotMatch(markup, /lines|feature set|compiled|build|untested/);
		}
	});

	test(`${name}: StatusMeter distinguishes mixed, empty and skipped outcomes in text and accessible labels`, () => {
		const markup = render(dir, `import React from 'react'; import { StatusMeter } from './index.js';
			export const Page = () => <>
				<StatusMeter asserted={2} failed={1} skipped={1} />
				<StatusMeter asserted={0} />
				<StatusMeter asserted={0} skipped={3} />
			</>;`);
		const [success, empty, skipped] = name === 'yidam'
			? ['asserted', 'Nothing ran', 'Ran and asserted nothing']
			: ['succeeded', 'No results', 'All items were skipped'];
		assert.ok(markup.includes(`aria-label="2 ${success}, 1 failed, 1 skipped"`));
		assert.ok(markup.includes(`>2 ${success}<`));
		assert.ok(markup.includes(`aria-label="${empty.toLowerCase()}"`));
		assert.ok(markup.includes(`>${empty}.<`));
		assert.ok(markup.includes(`>${skipped}.<`));
		assert.ok(markup.includes(`aria-label="0 ${success}, 0 failed, 3 skipped"`));
		assert.match(markup, /width:100%;background:var\(--run-skipped-fill\)/);
	});

	test(`${name}: Button with an address is a link that looks like the button`, () => {
		const markup = render(dir, `import React from 'react'; import { Button } from './index.js';
			export const Page = () => <><Button>Go</Button><Button href="/start/">Go</Button><Button href="/start/" disabled>Go</Button><Button disabled>Go</Button></>;`);
		const [button, link, linkOff, buttonOff] = [...markup.matchAll(/<(button|a)\b([^>]*)>Go<\/\1>/g)].map(([, tag, attributes]) => ({ tag, attributes, style: attributes.match(/style="([^"]*)"/)[1] }));
		assert.deepEqual([button.tag, link.tag, linkOff.tag, buttonOff.tag], ['button', 'a', 'a', 'button']);
		assert.match(link.attributes, /^ href="\/start\/" style=/);
		// Only what a button has by itself is added.
		const added = 'text-decoration:none;box-sizing:border-box;';
		assert.ok(link.style.includes(added));
		assert.equal(link.style.replace(added, ''), button.style);
		assert.equal(linkOff.style.replace(added, ''), buttonOff.style);
		// A link cannot be disabled, so it stops being one, and says so.
		assert.match(linkOff.attributes, /^ role="link" aria-disabled="true" style=/);
	});

	test(`${name}: Dialog is a modal dialog to a keyboard and a screen reader`, () => {
		const dialog = code['components/feedback/Dialog.jsx'];
		for (const part of ['role="dialog"', 'aria-modal="true"', 'aria-labelledby={titleId}', 'aria-describedby={bodyId}', 'aria-label="Close"', "e.key === 'Escape'", "e.key !== 'Tab'", 'e.shiftKey', 'opener.focus()', 'removeEventListener'])
			assert.ok(dialog.includes(part), part);
	});
}

test('one sample page renders under every bundle, with only the stylesheet changed', () => {
	const body = render(made[PARENT]);
	assert.ok(body.length > 5000, 'the page is nearly empty');
	const pages = Object.keys(made).map((n) => html(body, `../${n}/design/tokens.css`));
	assert.ok(pages.length > 1);
	for (const page of pages) assert.equal(page.replace(/href="\.\.\/\w+\/design\/tokens\.css"/, ''), pages[0].replace(/href="\.\.\/\w+\/design\/tokens\.css"/, ''));
	const used = new Set([...pages[0].matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]));
	for (const [name, dir] of Object.entries(made)) {
		const has = declared(loadTokens(dir), LIGHT);
		assert.deepEqual([...used].filter((n) => !has.has(n)), [], name);
	}
	// A tool's own version of a component also has to work on the page.
	for (const dir of Object.values(made)) assert.ok(render(dir).length > 5000);
});

test('repeated labels, descriptions and validation stay attached to their own controls', () => {
	for (const name of ['Input', 'Select', 'Textarea']) {
		const html = render(made[PARENT], `
			import React from 'react';
			import { ${name} as Field } from './index.js';
			export const Page = () => <>
				<Field label="Name" helper="First" aria-describedby="extra" />
				<Field label="Name" error="Required" helper="Hidden" />
				<Field id="explicit" label="Other" />
			</>;`);
		const ids = [...html.matchAll(/<label for="([^"]+)"/g)].map((m) => m[1]);
		assert.equal(new Set(ids).size, 3, name);
		assert.equal(ids[2], 'explicit');
		const controls = [...html.matchAll(/<(?:input|textarea|select)\b[^>]*>/g)].map((m) => m[0]);
		for (const [index, id] of ids.entries()) assert.ok(controls[index].includes(`id="${id}"`));
		assert.match(controls[1], /aria-invalid="true"/);
		assert.doesNotMatch(html, /Hidden/);
		for (const [index, message] of ['First', 'Required'].entries()) {
			const refs = controls[index].match(/aria-describedby="([^"]+)"/)[1].split(' ');
			if (!index) assert.ok(refs.includes('extra'));
			const id = refs.find((ref) => ref !== 'extra');
			assert.ok(html.includes(`id="${id}"`) && html.split(`id="${id}"`)[1].split('>')[1].startsWith(message));
		}
	}
});

for (const [name, dir] of Object.entries(made)) {
	test(`${name}: standing is supplied, never inferred from a missing or unfamiliar value`, () => {
		const markup = render(dir, `
			import React from 'react';
			import { StandingMarker } from './index.js';
			export const Page = () => <>{['verified', 'inference', 'open', 'unclassified', 'constructor', null].map((standing, i) =>
				<StandingMarker key={i} standing={standing} />)}</>;`);
		assert.deepEqual([...markup.matchAll(/data-standing="([^"]+)"/g)].map(m => m[1]), ['verified', 'inference', 'open']);
		assert.match(markup, />unclassified<\/span>/);
		assert.match(markup, />constructor<\/span>/);
		assert.equal(markup.match(/<span/g).length, 5);
	});

	test(`${name}: evidence retains exact words, attribution and the writer’s separate answer`, () => {
		const markup = render(dir, `
			import React from 'react';
			import { EvidenceQuote, EvidenceSource, EvidenceFinding, EvidenceRefusal, EvidenceAnswer, FactList } from './index.js';
			export const Page = () => <>
				<FactList items={[{ label: 'Tier', value: 0 }, { label: 'Destination', value: <em>Draft</em> }]} />
				<EvidenceFinding label="Warning" check="dates">Check both dates.</EvidenceFinding>
				<EvidenceQuote>{'North  bank\\n<low>'}</EvidenceQuote>
				<EvidenceSource label="Source" passage={<mark>05:40</mark>}>Log, p. 18</EvidenceSource>
				<EvidenceRefusal label="Refusal" node="Bank">No time given.</EvidenceRefusal>
				<EvidenceAnswer label="Writer">I added the log.</EvidenceAnswer>
			</>;`);
		assert.match(markup, /<dt>Tier<\/dt><dd>0<\/dd>/);
		assert.match(markup, /<dd><em>Draft<\/em><\/dd>/);
		assert.match(markup, /<code>dates<\/code>/);
		assert.ok(markup.includes('North  bank\n&lt;low&gt;'));
		assert.match(markup, /Log, p\. 18.*<mark>05:40<\/mark>.*Refusal.*Bank.*No time given\..*Writer.*I added the log\./s);
	});
}

test('tsom: multiple anchors keep separate standings and never acquire suggestion actions', () => {
	const markup = render(made.tsom, `
		import React from 'react';
		import { EvidencePanel, EvidenceQuote, StandingMarker } from './index.js';
		export const Page = () => <EvidencePanel>
			<EvidenceQuote>First</EvidenceQuote><StandingMarker standing="verified" />
			<EvidenceQuote>Second</EvidenceQuote><StandingMarker standing="open" />
		</EvidencePanel>;`);
	assert.match(markup, /First.*verified.*Second.*open/s);
	assert.doesNotMatch(markup, /No anchor|Accept|Dismiss/);
});

test('tsom: only an explicit empty evidence record reports a missing anchor', () => {
	const markup = render(made.tsom, `
		import React from 'react';
		import { EvidencePanel } from './index.js';
		export const Page = () => <>
			<EvidencePanel>{null}</EvidencePanel>
			<EvidencePanel evidence={null} />
		</>;`);
	assert.equal(markup.match(/No anchor for this sentence\./g)?.length, 1);
});

test('tsom: the original panel omits empty context and keeps the reported standing and refusal', () => {
	const markup = render(made.tsom, `
		import React from 'react';
		import { EvidencePanel } from './index.js';
		export const Page = () => <EvidencePanel evidence={{
			kind: 'anchor', node: 'North bank', quote: 'At dawn.', standing: 'open',
			source: 'Register', passage: '', refusal: 'No time given.'
		}} />;`);
	assert.doesNotMatch(markup, /<blockquote><\/blockquote>/);
	assert.match(markup, /At dawn\..*data-standing="open".*Register.*No time given\./s);
	assert.doesNotMatch(markup, /Accept|Dismiss/);
});
