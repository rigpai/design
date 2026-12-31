import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { walk } from '../scripts/lib/files.mjs';
import { LIGHT, PARENT, ROOT, TOOLS, declared, loadTokens, read, withoutComments } from './setup.mjs';

const parentDir = join(ROOT, PARENT);
const TEXT = /\.(css|jsx?|d\.ts|md|json|html|svg)$/;

test('the parent refers to no tool', () => {
	assert.ok(TOOLS.length > 0, 'no tools found');
	const words = ['goedelsoup', ...TOOLS.flatMap((t) => [t.name, t.dir, ...t.vocabulary])];
	const pattern = new RegExp(`(?<![a-z])(${words.join('|')})(?![a-z])`, 'i');
	const found = [];
	for (const file of walk(parentDir)) {
		if (pattern.test(file)) found.push(`${file}: its name`);
		if (!TEXT.test(file)) continue;
		read(parentDir)(file).split('\n').forEach((line, i) => {
			const hit = line.match(pattern);
			if (hit) found.push(`${file}:${i + 1}: ${hit[1]}`);
		});
	}
	assert.deepEqual(found, []);
});

test("general components use only the parent's roles", () => {
	const palette = new Set(declared(loadTokens(parentDir, 'tokens/colors.css'), LIGHT).keys());
	const roles = declared(loadTokens(parentDir), LIGHT);
	const bad = [];
	for (const file of walk(parentDir).filter((f) => f === 'styles.css' || (f.startsWith('components/') && f.endsWith('.jsx'))))
		for (const [, name] of withoutComments(read(parentDir)(file)).matchAll(/var\((--[\w-]+)/g))
			if (!roles.has(name) || palette.has(name)) bad.push(`${file}: ${name}`);
	assert.deepEqual(bad, []);
});

test('no brand token is named after a tool term or the organization', () => {
	const names = [...declared(loadTokens(parentDir), LIGHT).keys()];
	assert.deepEqual(names.filter((n) => /^--rigpa/.test(n)), []);
});

test("the parent's system page shows every specimen card, at the card's own height", () => {
	const dir = join(parentDir, 'guidelines');
	const cards = walk(dir).filter((f) => f.endsWith('.card.html')).sort();
	assert.ok(cards.length > 10, `only ${cards.length} cards found`);
	const shown = new Map([...read(dir)('system.html').matchAll(/<iframe src="([^"]+)"[^>]* height="(\d+)"/g)].map((m) => [m[1], m[2]]));
	assert.deepEqual([...shown.keys()].sort(), cards);
	// A frame that is shorter than its card cuts the card off, and nothing reports it.
	for (const card of cards) assert.equal(shown.get(card), read(dir)(card).match(/viewport="\d+x(\d+)"/)?.[1], card);
});

/** `{ prop: 'type' }` from a component's .d.ts. */
function props(text, name) {
	const body = text.match(new RegExp(`interface ${name}Props \\{([\\s\\S]*?)\\n\\}`))?.[1];
	assert.ok(body, `${name}Props is not declared`);
	return Object.fromEntries([...body.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/^\s*(\w+\??):\s*([^;]+);/gm)].map((m) => [m[1], m[2].trim()]));
}

for (const tool of TOOLS) {
	const dir = join(ROOT, tool.dir);

	test(`${tool.name}: its version of a general component accepts everything the parent's does`, () => {
		const both = walk(dir).filter((f) => f.startsWith('components/') && f.endsWith('.d.ts') && existsSync(join(parentDir, f)));
		for (const file of both) {
			const name = file.match(/(\w+)\.d\.ts$/)[1];
			const [base, own] = [props(read(parentDir)(file), name), props(read(dir)(file), name)];
			for (const [prop, type] of Object.entries(base)) {
				assert.ok(prop in own, `${name} lost ${prop}`);
				const has = own[prop].split('|').map((s) => s.trim());
				for (const option of type.split('|').map((s) => s.trim())) assert.ok(has.includes(option), `${name}.${prop} lost ${option}`);
			}
		}
	});

	test(`${tool.name}: layer.json names files that exist`, () => {
		for (const file of tool.replaces) assert.ok(existsSync(join(dir, file)), file);
	});
}

test('the sources hold no output of a design tool', () => {
	const found = [];
	for (const layer of [PARENT, ...TOOLS.map((t) => t.dir)])
		for (const file of walk(join(ROOT, layer))) {
			if (/(^|\/)_ds_/.test(file)) found.push(`${layer}/${file}: its name`);
			else if (TEXT.test(file) && /@ds-bundle|sourceHashes|_ds_bundle/.test(read(join(ROOT, layer))(file))) found.push(`${layer}/${file}: a marker`);
		}
	assert.deepEqual(found, []);
});
