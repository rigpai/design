import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contrast } from '../scripts/lib/contrast.mjs';
import { compute, themeNames } from '../scripts/lib/css.mjs';
import { PARENT, bundles, isColour, loadTokens } from './setup.mjs';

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
	'field-error-text': SURFACES,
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
	for (const mode of ['light', ...themeNames(loaded)]) {
		test(`${name}, ${mode}: text has a contrast of at least ${NEEDED}:1`, () => {
			const final = compute(loaded, { themes: [mode] });
			const names = [...final.keys()].map((k) => k.slice(2));
			const value = (n) => final.get(`--${n}`);
			if (name === PARENT) assert.ok(contrast(value('control-border'), value('surface-raised')) >= 3, 'control border');
			const text = names.filter((n) => n.startsWith('text-') && isColour(value(n)));
			assert.deepEqual(text.filter((n) => !GROUNDS[n] && !EXEMPT.includes(n)), [], 'text roles with no ground listed');

			const pairs = Object.entries(GROUNDS).flatMap(([t, grounds]) => grounds.map((g) => [t, g]));
			// `x-fg` is read on `x-bg`, and on its hover and active versions.
			for (const fg of names.filter((n) => n.endsWith('-fg') && n !== 'action-ghost-fg')) {
				const bg = fg.replace(/-fg$/, '-bg');
				pairs.push(...[bg, `${bg}-hover`, `${bg}-active`].filter((g) => names.includes(g)).map((g) => [fg, g]));
			}
			assert.ok(pairs.length > 35, `only ${pairs.length} pairs`);

			for (const [t, g] of pairs) {
				const ratio = contrast(value(t), value(g));
				assert.ok(ratio >= NEEDED, `${t} on ${g} has contrast ${ratio.toFixed(3)}:1`);
			}
		});
	}
}
