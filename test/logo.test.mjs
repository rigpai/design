import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { walk } from '../scripts/lib/files.mjs';
import { decode } from '../scripts/lib/png.mjs';
import { PARENT, ROOT, TOOLS, isColour, read } from './setup.mjs';

const node = (...args) => execFileSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8' });
const sha = (data) => createHash('sha256').update(data).digest('hex');
const manifest = JSON.parse(node('scripts/mark-generate.mjs', '--manifest'));
// Made from icon.svg by the mise task, because a renderer's version can change its bytes.
const RASTER = 'yidam/icons/vscode/icon.png';
// The pictures that a home screen or another site takes as PNG, and the file each is drawn from.
const rasters = JSON.parse(node('scripts/mark-generate.mjs', '--rasters'));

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
	const known = new Set([...manifest.map((a) => a.path), RASTER, ...rasters.map((r) => r.path)]);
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

test('every PNG is its file drawn again, with no see-through pixel', () => {
	assert.ok(rasters.length > 3);
	for (const { path, from, width, height } of rasters) {
		assert.ok(manifest.some((a) => a.path === from), `${from}: the generator does not make it`);
		const kept = decode(readFileSync(join(ROOT, path)));
		const drawn = decode(execFileSync('rsvg-convert', ['-w', String(width), '-h', String(height), join(ROOT, from)], { maxBuffer: 1 << 26 }));
		assert.deepEqual([kept.width, kept.height, drawn.width, drawn.height], [width, height, width, height], path);
		// Another version of the renderer may shade an edge a little differently, so this allows a few pixels to
		// differ a lot, and all of them to differ a little. A changed shape or colour moves far more than that.
		let [far, sum] = [0, 0];
		for (let i = 0; i < kept.data.length; i += 4) {
			assert.equal(kept.data[i + 3], 255, `${path}: a see-through pixel, which a phone shows as black`);
			const apart = [0, 1, 2].map((c) => Math.abs(kept.data[i + c] - drawn.data[i + c]));
			if (apart.some((d) => d > 32)) far++;
			sum += apart[0] + apart[1] + apart[2];
		}
		const mean = sum / (width * height * 3);
		assert.ok(far <= (width * height) / 2000 && mean <= 0.5, `${path}: ${far} pixels differ from ${from}, and the mean is ${mean.toFixed(2)} of 255 apart. Run mise run mark-generate`);
	}
});

// What each kind has to keep at its smallest sizes. A mark has to survive a browser tab. A lockup
// and a wordmark carry letters, whose counters close below their minimum size.
const KINDS = {
	mark: { floor: 60, fit: 'box', sizes: '16,20,24,32,128', square: true, maxElements: 5, counters: true },
	lockup: { floor: 50, fit: 'height', sizes: '20,24,32,64' },
	// The stacked name is smaller relative to the full design. Use it at 48px and up.
	stacked: { floor: 50, fit: 'height', sizes: '48,64,128' },
	wordmark: { floor: 45, fit: 'height', sizes: '16,20,24,64' },
	// These two carry their own ground. An icon is never as small as a browser tab's.
	icon: { floor: 60, fit: 'box', sizes: '48,180,192,512', square: true, maxElements: 5, counters: true, ground: true },
	card: { floor: 50, fit: 'height', sizes: '315,630', ground: true },
};
for (const [kind, rule] of Object.entries(KINDS)) {
	test(`every ${kind} is legible at the sizes it is used at`, () => {
		// Needs rsvg-convert. Without it this fails, because a check that skips itself looks like a pass.
		const files = manifest.filter((a) => a.kind === kind).map((a) => a.path);
		assert.ok(files.length, `no ${kind} assets`);
		const scores = JSON.parse(node('scripts/mark-score.mjs', ...files, `--sizes=${rule.sizes}`, `--fit=${rule.fit}`, '--json'));
		assert.equal(scores.length, files.length);
		for (const s of scores) {
			assert.equal(s.markers, 0, `${s.path}: arrowheads`);
			assert.equal(s.textNodes, 0, `${s.path}: live text`);
			assert.ok(s.distinctStrokeWidths <= 1, `${s.path}: more than one stroke width`);
			if (rule.square) assert.equal(s.viewBox.w, s.viewBox.h, `${s.path}: not square`);
			if (rule.ground) assert.ok(s.plate, `${s.path}: no ground of its own`);
			if (rule.maxElements) assert.ok(s.elements - (s.plate ? 1 : 0) <= rule.maxElements, `${s.path}: too many shapes`);
			const largest = s.renders.at(-1);
			for (const r of s.renders) {
				assert.ok(r.legibility * 100 >= rule.floor, `${s.path}: ${(r.legibility * 100).toFixed(1)}% legible at ${r.box}px, needs ${rule.floor}%`);
				if (rule.counters) assert.equal(r.counters, largest.counters, `${s.path}: a gap closes at ${r.box}px`);
			}
		}
	});
}
