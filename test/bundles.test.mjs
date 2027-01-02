import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { pack } from '../scripts/release.ts';
import { walk } from '../scripts/lib/files.ts';
import { PARENT, ROOT, bundles, read, withoutComments } from './setup.mjs';

const [made, again] = [bundles(), bundles()];
const sha = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');
const sums = (text) => new Map(text.trim().split('\n').map((l) => l.split('  ')).map(([sum, file]) => [file, sum]));

for (const [name, dir] of Object.entries(made)) {
	test(`${name}: requests no remote file`, () => {
		const remote = /(?:url\(\s*["']?|@import\s+["']|(?:src|href|srcset|poster|data)\s*=\s*\{?["']|from\s+["']|(?:import|fetch)\(\s*["'])\s*((?:https?:)?\/\/[^"')\s]+)/gi;
		const found = [];
		// Everything a browser or a bundler loads. The readme's examples are text, and are not loaded.
		for (const file of walk(dirname(dir)).filter((f) => /\.(css|jsx?|html|svg)$/.test(f)))
			for (const m of withoutComments(read(dirname(dir))(file)).matchAll(remote)) found.push(`${file}: ${m[1]}`);
		assert.deepEqual(found, []);
	});

	test(`${name}: every font file is there, with its license`, () => {
		const css = read(dir)('tokens/fonts.css');
		const used = [...css.matchAll(/url\('([^']+)'\)/g)].map((m) => m[1]);
		for (const file of used) assert.ok(existsSync(join(dir, 'tokens', file)), file);
		const fonts = join(dir, 'tokens/fonts');
		if (!existsSync(fonts)) return assert.deepEqual(used, []);
		for (const family of readdirSync(fonts)) assert.match(read(fonts)(`${family}/LICENSE`), /SIL OPEN FONT LICENSE/i, family);
		assert.deepEqual(walk(fonts).filter((f) => f.endsWith('.woff2')).map((f) => `fonts/${f}`), [...used].sort());
	});

	test(`${name}: SHA256SUMS lists every file, and a second build gives the same archive`, () => {
		const base = dirname(dir);
		const listed = sums(read(base)('SHA256SUMS'));
		assert.deepEqual([...listed.keys()], walk(base).filter((f) => f !== 'SHA256SUMS'));
		for (const [file, sum] of listed) assert.equal(sha(join(base, file)), sum, file);
		assert.ok(pack(base, name).equals(pack(dirname(again[name]), name)));
	});
}

test("yidam: only the expected files extend the original layout", () => {
	const before = [...sums(read(ROOT)('test/reference/SHA256SUMS')).keys()].filter((f) => f.startsWith('yidam/design/')).map((f) => f.replace('yidam/design/', ''));
	assert.ok(before.length > 150);
	const now = walk(made.yidam);
	assert.deepEqual(before.filter((f) => !now.includes(f)), [], 'missing');
	assert.deepEqual(now.filter((f) => !before.includes(f)), [
		'assets/favicon.svg', 'assets/logo-mark-small-dark.svg', 'assets/logo-mark-small.svg',
		...['EvidenceAnswer', 'EvidenceFinding', 'EvidenceQuote', 'EvidenceRefusal', 'EvidenceSource', 'FactList', 'MatchText', 'PassagePicker', 'SearchResults', 'StandingMarker']
			.flatMap(component => ['d.ts', 'jsx', 'prompt.md'].map(ext => `components/core/${component}.${ext}`)),
		'components/core/extraLabelStyles.js', 'components/core/labelStyles.js',
		...['d.ts', 'jsx', 'prompt.md'].map(ext => `components/forms/SearchField.${ext}`),
		'components/measurement/measurementText.js', 'tokens.json',
	], 'new');
});

test('shared specimen cards are current in the parent preview and generated only for the intended bundles', () => {
	for (const key of ['spacing', 'borders', 'shadows', 'motion']) {
		const file = `guidelines/${key}.card.html`;
		assert.equal(read(join(ROOT, PARENT))(file), read(made[PARENT])(file), `${file}: run mise run specimens`);
		assert.ok(!existsSync(join(ROOT, 'yidam', file)), `${file} is generated`);
		assert.ok(existsSync(join(made.yidam, file)), file);
		assert.ok(!existsSync(join(made.tonpa, file)), file);
	}
});

test('yidam: fonts and specimen cards match the approved checksums', () => {
	const before = sums(read(ROOT)('test/reference/SHA256SUMS'));
	const same = [...before].filter(([f]) => /^yidam\/design\/(guidelines|tokens\/fonts)\//.test(f));
	assert.ok(same.length > 60);
	for (const [file, sum] of same) assert.equal(sha(join(made.yidam, file.replace('yidam/design/', ''))), sum, file);
});

for (const name of ['yidam', 'tonpa', 'tsom']) {
	test(`${name}: the bundle carries its own Cuttings assets`, () => {
		const source = join(ROOT, name, 'assets');
		const bundled = join(made[name], 'assets');
		assert.deepEqual(walk(bundled), walk(source));
		for (const file of walk(source)) assert.equal(sha(join(bundled, file)), sha(join(source, file)), file);
		assert.ok(existsSync(join(bundled, 'logo-mark-small.svg')));
	});
}
