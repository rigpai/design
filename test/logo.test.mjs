import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { walk } from '../scripts/lib/files.ts';
import { decode } from '../scripts/lib/png.mjs';
import { compute } from '../scripts/lib/css.ts';
import { PARENT, ROOT, TOOLS, isColour, loadTokens, read } from './setup.mjs';

const node = (...args) => execFileSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8' });
const sha = (data) => createHash('sha256').update(data).digest('hex');
const manifest = JSON.parse(node('scripts/mark-generate.mjs', '--manifest'));
const rasters = JSON.parse(node('scripts/mark-generate.mjs', '--rasters'));

const out = mkdtempSync(join(tmpdir(), 'logo-'));
after(() => rmSync(out, { recursive: true, force: true }));
node('scripts/mark-generate.mjs', '--out', out);

test('every logo file is what the generator makes', () => {
	assert.ok(manifest.length > 10);
	for (const { path } of manifest) assert.equal(read(ROOT)(path), read(out)(path), `${path}: run mise run mark-generate`);
});

test('all three tools use the approved Cuttings artwork', () => {
	const approved = read(ROOT)('test/reference/cuttings.sha256').trim().split('\n');
	assert.equal(approved.length, 27);
	for (const entry of approved) {
		const [digest, path] = entry.split('  ');
		assert.equal(sha(readFileSync(join(out, path))), digest, path);
	}
});

test('yidam docs and editor use the same Cuttings mark', () => {
	for (const file of ['logo-mark.svg', 'logo-mark-dark.svg', 'favicon.svg']) {
		assert.equal(read(out)(`yidam/icons/docs/${file}`), read(out)(`yidam/assets/${file}`), file);
	}
	const pathData = (file) => read(out)(`yidam/${file}`).match(/ d="([^"]+)"/)[1];
	for (const file of ['yidam.svg', 'icon.svg']) {
		assert.equal(pathData(`icons/vscode/${file}`), pathData('assets/logo-mark.svg'), file);
	}
	assert.match(read(out)('yidam/icons/vscode/yidam.svg'), /fill="currentColor"/);
});

test('no logo file that the generator does not make', () => {
	const known = new Set([...manifest.map((a) => a.path), ...rasters.map((r) => r.path)]);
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

test('dark icons and social images keep the light artwork and use the dark palette at every size', () => {
	const css = loadTokens(join(ROOT, PARENT));
	const light = compute(css, { themes: ['light'] });
	const dark = compute(css, { themes: ['dark'] });
	for (const name of [PARENT, 'tonpa', 'tsom']) {
		for (const stem of ['app-icon', 'social', 'social-description']) {
			const base = `${name}/assets/${stem}`;
			const source = `${base}-dark.svg`;
			const expected = read(out)(`${base}.svg`)
				.replaceAll(light.get('--surface-base'), dark.get('--surface-base'))
				.replaceAll(light.get('--brand-600'), dark.get('--brand-200'))
				.replaceAll(light.get('--neutral-900'), dark.get('--neutral-50'));
			assert.equal(read(out)(source), expected, source);
			const sizes = stem === 'app-icon' ? [180, 192, 512] : [1200];
			for (const width of sizes) {
				const path = stem === 'app-icon' ? `${base}-dark-${width}.png` : `${base}-dark.png`;
				const height = stem === 'app-icon' ? width : 630;
				assert.ok(rasters.some(r => r.path === path && r.from === source && r.width === width && r.height === height), path);
			}
		}
	}
});

test('descriptive social images add a centred caption below the original logo', () => {
	for (const [name, label] of [
		[PARENT, 'RigpAI. Tools for people and agents who work together.'],
		['tonpa', 'tonpa. The public index of yidam corpora.'],
		['tsom', 'tsom. Write with the evidence in view.'],
	]) {
		for (const suffix of ['', '-dark']) {
			const base = `${name}/assets/social-description${suffix}`;
			const svg = read(out)(base + '.svg');
			assert.ok(svg.includes(`aria-label="${label}"`), base);
			const { data, width, height } = decode(readFileSync(join(ROOT, base + '.png')));
			assert.deepEqual([width, height], [1200, 630]);
			// The lower band should contain a line of ink with equal margins on both sides.
			let left = width, right = -1;
			for (let y = 370; y < height; y++) {
				for (let x = 0; x < width; x++) {
					if (Math.abs(data[4 * (y * width + x)] - data[0]) < 32) continue;
					left = Math.min(left, x);
					right = Math.max(right, x);
				}
			}
			assert.ok(right - left > 600 && left >= 80 && Math.abs(left + right + 1 - width) <= 2, base);
		}
	}
});

test('every PNG matches its SVG, with opaque home screen icons and cards', () => {
	assert.ok(rasters.length > 3);
	for (const { path, from, width, height, rounded } of rasters) {
		assert.ok(manifest.some((a) => a.path === from), `${from}: the generator does not make it`);
		const kept = decode(readFileSync(join(ROOT, path)));
		const drawn = decode(execFileSync('rsvg-convert', ['-w', String(width), '-h', String(height), join(ROOT, from)], { maxBuffer: 1 << 26 }));
		assert.deepEqual([kept.width, kept.height, drawn.width, drawn.height], [width, height, width, height], path);
		// Another version of the renderer may shade an edge a little differently, so this allows a few pixels to
		// differ a lot, and all of them to differ a little. A changed shape or colour moves far more than that.
		let [far, sum] = [0, 0];
		for (let i = 0; i < kept.data.length; i += 4) {
			if (!rounded) assert.equal(kept.data[i + 3], 255, `${path}: a see-through pixel, which a phone shows as black`);
			const apart = [0, 1, 2, 3].map((c) => Math.abs(kept.data[i + c] - drawn.data[i + c]));
			if (apart.some((d) => d > 32)) far++;
			sum += apart[0] + apart[1] + apart[2];
		}
		const mean = sum / (width * height * 3);
		assert.ok(far <= (width * height) / 2000 && mean <= 0.5, `${path}: ${far} pixels differ from ${from}, and the mean is ${mean.toFixed(2)} of 255 apart. Run mise run mark-generate`);
	}
});

// A bridge between leaves can leave the counter count unchanged. Count
// separate ink shapes too, treating a diagonal contact as a join.
function inkShapes({ data, width, height }) {
	function visit(x, y) {
		if (x < 0 || x >= width || y < 0 || y >= height) return 0;
		const alpha = 4 * (y * width + x) + 3;
		if (data[alpha] < 128) return 0;
		data[alpha] = 0;
		for (let dy = -1; dy <= 1; dy++) {
			for (let dx = -1; dx <= 1; dx++) visit(x + dx, y + dy);
		}
		return 1;
	}
	let parts = 0;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) parts += visit(x, y);
	}
	return parts;
}

test('Cuttings keeps each mark’s shapes distinct at icon sizes', () => {
	const sizes = { favicon: [16, 20], 'logo-mark-small': [16, 20], 'logo-mark': [24, 32] };
	for (const [name, expected] of [['yidam', 2], ['tonpa', 3], ['tsom', 3]]) {
		for (const [icon, widths] of Object.entries(sizes)) {
			const path = join(ROOT, name, 'assets', icon + '.svg');
			for (const width of widths) {
				const png = execFileSync('rsvg-convert', ['-w', String(width), path]);
				assert.equal(inkShapes(decode(png)), expected, `${name} ${icon} at ${width}px`);
			}
		}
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
