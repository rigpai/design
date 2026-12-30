import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { contrast } from '../scripts/lib/contrast.mjs';
import { compute, themeNames } from '../scripts/lib/css.mjs';
import { PARENT, ROOT, bundles, isColour, loadTokens, read } from './setup.mjs';

const NEEDED = 4.5;
const SURFACES = ['surface-base', 'surface-raised', 'surface-overlay'];
// The grounds each text role is read on. A role that is not here fails the test below.
const GROUNDS = {
	'text-primary': SURFACES,
	'text-secondary': SURFACES,
	'text-tertiary': SURFACES,
	'text-accent': [...SURFACES, 'surface-accent'],
	'text-link': SURFACES,
	'text-link-hover': SURFACES,
	'text-inverse': ['surface-inverse', 'notice-success-bg', 'notice-warning-bg'],
	'danger-text': SURFACES,
	'action-ghost-fg': [...SURFACES, 'action-ghost-bg-hover', 'action-ghost-bg-active'],
};
// WCAG does not ask for contrast on a disabled control.
const EXEMPT = ['text-disabled'];

test('contrast() agrees with known values', () => {
	assert.equal(contrast('#000000', '#ffffff').toFixed(2), '21.00');
	assert.equal(contrast('#777777', '#ffffff').toFixed(2), '4.48');
	assert.equal(contrast('oklch(100% 0 0)', '#000000').toFixed(1), '21.0');
});

for (const [name, dir] of Object.entries(bundles())) {
	const loaded = loadTokens(dir);
	const file = join(name, 'contrast-exceptions.json');
	// Pairs that failed before the split. They are listed so that nothing changes how the tool
	// looks by accident. A new failure is an error, and so is an entry that is no longer true.
	const known = existsSync(join(ROOT, file)) ? JSON.parse(read(ROOT)(file)).pairs : [];
	const modes = ['light', ...themeNames(loaded)];

	test(`${name}: only its own layer may have contrast exceptions`, () => {
		if (name === PARENT) assert.deepEqual(known, []);
		assert.deepEqual(known.filter((k) => !modes.includes(k.mode)), []);
	});

	for (const mode of modes) {
		test(`${name}, ${mode}: text has a contrast of at least ${NEEDED}:1`, () => {
			const final = compute(loaded, { themes: [mode] });
			const names = [...final.keys()].map((k) => k.slice(2));
			const value = (n) => final.get(`--${n}`);
			if (name === PARENT) {
				assert.ok(contrast(value('control-border'), value('surface-raised')) >= 3, 'control border');
				for (const surface of SURFACES)
					assert.ok(contrast(value('field-error-text'), value(surface)) >= NEEDED, `validation on ${surface}`);
			}
			const text = names.filter((n) => n.startsWith('text-') && isColour(value(n)));
			assert.deepEqual(text.filter((n) => !GROUNDS[n] && !EXEMPT.includes(n)), [], 'text roles with no ground listed');

			const pairs = Object.entries(GROUNDS).flatMap(([t, grounds]) => grounds.map((g) => [t, g]));
			// `x-fg` is read on `x-bg`, and on its hover and active versions.
			for (const fg of names.filter((n) => n.endsWith('-fg') && n !== 'action-ghost-fg')) {
				const bg = fg.replace(/-fg$/, '-bg');
				pairs.push(...[bg, `${bg}-hover`, `${bg}-active`].filter((g) => names.includes(g)).map((g) => [fg, g]));
			}
			assert.ok(pairs.length > 35, `only ${pairs.length} pairs`);

			const failing = pairs
				.map(([t, g]) => ({ mode, text: t, ground: g, ratio: Number(contrast(value(t), value(g)).toFixed(2)) }))
				.filter((p) => p.ratio < NEEDED);
			const order = (list) => list.map((p) => JSON.stringify(p)).sort();
			assert.deepEqual(order(failing), order(known.filter((k) => k.mode === mode)));
		});
	}
}
