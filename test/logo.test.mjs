import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { walk } from '../scripts/lib/files.mjs';
import { PARENT, ROOT, TOOLS, isColour, read } from './setup.mjs';

const node = (...args) => execFileSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8' });
const sha = (data) => createHash('sha256').update(data).digest('hex');
const manifest = JSON.parse(node('scripts/mark-generate.mjs', '--manifest'));
// Made from icon.svg by the mise task, because a renderer's version can change its bytes.
const RASTER = 'yidam/icons/vscode/icon.png';

const out = mkdtempSync(join(tmpdir(), 'logo-'));
after(() => rmSync(out, { recursive: true, force: true }));
node('scripts/mark-generate.mjs', '--out', out);

test('every logo file is what the generator makes', () => {
	assert.ok(manifest.length > 10);
	for (const { path } of manifest) assert.equal(read(ROOT)(path), read(out)(path), `${path}: run mise run mark-generate`);
});

test("the generator's output is byte for byte yidam's files at the recorded commit", () => {
	// Where each file sits in yidam.
	const there = (path) =>
		({
			'yidam/icons/docs/favicon.svg': 'yidam/web/docs/public/favicon.svg',
			'yidam/icons/docs/logo-mark.svg': 'yidam/web/docs/src/assets/logo-mark.svg',
			'yidam/icons/docs/logo-mark-dark.svg': 'yidam/web/docs/src/assets/logo-mark-dark.svg',
		})[path] ?? path.replace('yidam/assets/', 'yidam/design/assets/').replace('yidam/icons/vscode/', 'yidam/editors/vscode/resources/');
	const before = new Map(read(ROOT)('test/reference/SHA256SUMS').trim().split('\n').map((l) => l.split('  ').reverse()));
	const yidam = manifest.filter((a) => a.path.startsWith('yidam/'));
	assert.ok(yidam.length > 10);
	for (const { path } of yidam) assert.equal(sha(readFileSync(join(out, path))), before.get(there(path)), path);
	assert.equal(sha(readFileSync(join(ROOT, RASTER))), before.get(there(RASTER)), RASTER);
});

test('no logo file that the generator does not make', () => {
	const known = new Set([...manifest.map((a) => a.path), RASTER]);
	const found = [PARENT, ...TOOLS.map((t) => t.dir)].flatMap((dir) => walk(join(ROOT, dir)).filter((f) => /^(assets|icons)\//.test(f)).map((f) => `${dir}/${f}`));
	assert.deepEqual(found.filter((f) => !known.has(f)), []);
});

test("the parent's logo uses only colours from its palette", () => {
	const palette = read(join(ROOT, PARENT))('tokens/colors.css');
	const files = manifest.filter((a) => a.path.startsWith(`${PARENT}/`));
	assert.ok(files.length > 5, 'the parent has no logo');
	const used = files.flatMap(({ path }) => [...read(ROOT)(path).matchAll(/#[0-9a-f]{3,8}\b/gi)].map((m) => m[0]));
	assert.ok(used.length > 5 && used.every(isColour));
	assert.deepEqual(used.filter((c) => !palette.includes(`${c};`)), []);
});

// What each kind has to keep at its smallest sizes. A mark has to survive a browser tab. A lockup
// and a wordmark carry letters, whose counters close below their minimum size.
const KINDS = {
	mark: { floor: 60, fit: 'box', sizes: '16,20,24,32,128', square: true, maxElements: 5, counters: true },
	lockup: { floor: 50, fit: 'height', sizes: '20,24,32,64' },
	wordmark: { floor: 45, fit: 'height', sizes: '16,20,24,64' },
};
for (const [kind, rule] of Object.entries(KINDS)) {
	test(`every ${kind} is legible at the sizes it is used at`, () => {
		// Needs rsvg-convert. Without it this fails, because a check that skips itself looks like a pass.
		const files = manifest.filter((a) => a.kind === kind).map((a) => a.path);
		const scores = JSON.parse(node('scripts/mark-score.mjs', ...files, `--sizes=${rule.sizes}`, `--fit=${rule.fit}`, '--json'));
		assert.equal(scores.length, files.length);
		for (const s of scores) {
			assert.equal(s.markers, 0, `${s.path}: arrowheads`);
			assert.equal(s.textNodes, 0, `${s.path}: live text`);
			assert.ok(s.distinctStrokeWidths <= 1, `${s.path}: more than one stroke width`);
			if (rule.square) assert.equal(s.viewBox.w, s.viewBox.h, `${s.path}: not square`);
			if (rule.maxElements) assert.ok(s.elements - (s.plate ? 1 : 0) <= rule.maxElements, `${s.path}: too many shapes`);
			const largest = s.renders.at(-1);
			for (const r of s.renders) {
				assert.ok(r.legibility * 100 >= rule.floor, `${s.path}: ${(r.legibility * 100).toFixed(1)}% legible at ${r.box}px, needs ${rule.floor}%`);
				if (rule.counters) assert.equal(r.counters, largest.counters, `${s.path}: a gap closes at ${r.box}px`);
			}
		}
	});
}
