import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { walk } from '../scripts/lib/files.mjs';
import { html, render } from '../scripts/sample.mjs';
import { LIGHT, PARENT, bundles, declared, loadTokens, read, withoutComments } from './setup.mjs';

const made = bundles();

for (const [name, dir] of Object.entries(made)) {
	const files = walk(dir).filter((f) => /^components\/.*\.jsx$/.test(f));
	const code = Object.fromEntries(files.map((f) => [f, withoutComments(read(dir)(f))]));
	const flag = (pattern, allowed = () => false) =>
		files.flatMap((f) => [...code[f].matchAll(pattern)].filter((m) => !allowed(f, m[0])).map((m) => `${f}: ${m[0]}`));

	test(`${name}: index.js and the files name the same components`, () => {
		const listed = [...read(dir)('index.js').matchAll(/export \{ (\w+) \} from '\.\/(components\/\w+\/(\w+)\.jsx)';/g)];
		assert.deepEqual(listed.map((m) => m[2]).sort(), files);
		for (const [, exported, file, stem] of listed) {
			assert.equal(exported, stem);
			assert.match(code[file], new RegExp(`export function ${exported}\\b`));
		}
	});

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
		// The dimming layer behind a dialog is the same on both grounds, and no role names it.
		const scrim = (f, m) => f.endsWith('/Dialog.jsx') && m === 'rgba(13, 12, 11, 0.48)';
		assert.deepEqual(flag(/#[0-9a-f]{3,8}\b|(?:rgba?|hsla?|oklch)\([^)]*\)/gi, scrim), []);
	});

	test(`${name}: no component reads a palette colour`, () => {
		const palette = new Set(declared(loadTokens(dir, 'tokens/colors.css'), LIGHT).keys());
		assert.ok(palette.size > 30, 'no palette found');
		assert.deepEqual(flag(/--[\w-]+/g, (_, m) => !palette.has(m)), []);
	});

	test(`${name}: no component types out a duration`, () => {
		assert.deepEqual(flag(/\b\d*\.?\d+m?s\b/g), []);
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
