import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { compute, imports, rules, themeNames } from '../scripts/lib/css.mjs';
import { walk } from '../scripts/lib/files.mjs';
import { DARK, DARK_BY_PREFERENCE, LIGHT, PARENT, ROOT, TOOLS, bundles, declared, isColour, loadTokens, read, withoutComments } from './setup.mjs';

const made = bundles();
const loaded = Object.fromEntries(Object.entries(made).map(([n, dir]) => [n, loadTokens(dir)]));
const parent = loaded[PARENT];
const light = compute(parent, { themes: ['light'] });
const parentRoles = [...declared(parent, LIGHT).keys()].filter((n) => !read(made[PARENT])('tokens/colors.css').includes(`${n}:`));
const colourRoles = parentRoles.filter((n) => isColour(light.get(n)));

test('brand previews keep their light and dark surfaces under either system preference', () => {
	const page = read(made[PARENT])('guidelines/brand.html');
	const theme = (tag) => tag.match(/data-theme="([^"]+)"/)?.[1];
	const root = theme(page.match(/<html[^>]*>/)[0]);
	const proofs = page.match(/<div class="ground proof"[^>]*>/g);
	assert.deepEqual(proofs.map(theme), ['light', 'dark']);
	for (const proof of proofs) {
		const expected = compute(parent, { themes: [theme(proof)] });
		for (const dark of [false, true]) {
			const actual = compute(parent, { dark, themes: [root, theme(proof)] });
			for (const role of ['--surface-raised', '--surface-base']) {
				assert.equal(actual.get(role), expected.get(role), `${theme(proof)} preview, dark preference ${dark}, ${role}`);
			}
		}
	}
});

test('yidam: every token matches the approved reference values', () => {
	const before = ['colors', 'typography', 'spacing', 'borders', 'shadows', 'motion', 'semantic'].flatMap((f) =>
		loadTokens(join(ROOT, 'test/reference/tokens'), `${f}.css`),
	);
	const names = [undefined, 'light', ...themeNames(before)];
	assert.deepEqual(names.slice(2).sort(), ['dark', 'kal', 'manny', 'sid', 'tara']);
	let compared = 0;
	for (const dark of [false, true])
		for (const still of [false, true])
			for (const outer of names)
				for (const inner of [null, ...names.slice(1)]) {
					const themes = inner === null ? [outer] : [outer, inner];
					const was = compute(before, { dark, still, themes });
					const is = compute(loaded.yidam, { dark, still, themes });
					for (const [role, previous] of Object.entries({
						'control-border': 'border-ui', 'field-error-text': 'danger-text',
						'notice-error-bg': 'danger-bg', 'notice-error-fg': 'danger-fg',
					})) assert.equal(is.get(`--${role}`), was.get(`--${previous}`), `${role} with ${JSON.stringify({ dark, still, themes })}`);
					for (const [name, value] of was) {
						assert.equal(is.get(name), value, `${name} with ${JSON.stringify({ dark, still, themes })}`);
						compared++;
					}
				}
	assert.ok(compared > 40000, `only ${compared} values compared`);
});

for (const [name, dir] of Object.entries(made)) {
	const own = loaded[name];

	test(`${name}: each token has one source file per selector and media query`, () => {
		const sources = new Map();
		for (const rule of own) {
			for (const [token] of rule.declarations) {
				if (!token.startsWith('--')) continue;
				const key = `${rule.key} ${token}`;
				if (!sources.has(key)) sources.set(key, rule.file);
				assert.equal(rule.file, sources.get(key), key);
			}
		}
	});

	test(`${name}: tokens.css imports files that exist, in the parent's order`, () => {
		const list = imports(read(dir)('tokens.css'));
		for (const file of list) assert.ok(existsSync(join(dir, file)), file);
		assert.deepEqual(list, imports(read(join(ROOT, PARENT))('tokens.css')));
		assert.deepEqual(imports(read(dir)('styles.css')), list.slice(0, -1));
	});

	test(`${name}: every token that is used is declared`, () => {
		const known = new Set(own.flatMap((r) => r.declarations.map(([n]) => n)));
		const missing = [];
		for (const file of walk(dir).filter((f) => /\.(css|jsx?|html)$/.test(f))) {
			const text = withoutComments(read(dir)(file));
			for (const [, n] of text.matchAll(/var\((--[\w-]+)/g)) if (!known.has(n) && !text.includes(`${n}:`)) missing.push(`${file}: ${n}`);
		}
		assert.deepEqual(missing, []);
	});

	test(`${name}: a token that a theme sets also has a default`, () => {
		const root = declared(own, LIGHT);
		const lost = own.filter((r) => r.key !== LIGHT).flatMap((r) => r.declarations.map(([n]) => n)).filter((n) => n.startsWith('--') && !root.has(n));
		assert.deepEqual(lost, []);
	});

	test(`${name}: the two dark sets are the same`, () => {
		const forced = declared(own, DARK);
		assert.ok(forced.size > 30, 'there is no dark set');
		assert.deepEqual(forced, declared(own, DARK_BY_PREFERENCE));
	});

	test(`${name}: every parent role has a light and a dark value`, () => {
		assert.ok(colourRoles.length >= 60, `only ${colourRoles.length} colour roles found`);
		const [day, night] = [declared(own, LIGHT), declared(own, DARK)];
		assert.deepEqual(parentRoles.filter((n) => !day.has(n)), [], 'no light value');
		// Only colours change with the ground. Sizes, fonts and motion have one value for both.
		assert.deepEqual(colourRoles.filter((n) => !night.has(n)), [], 'no dark value');
	});

	test(`${name}: every colour role of its own has a dark value`, () => {
		const night = declared(own, DARK);
		const roles = declared(own.filter((r) => /semantic|borders/.test(r.file)), LIGHT);
		const final = compute(own, { themes: ['light'] });
		assert.deepEqual([...roles.keys()].filter((n) => isColour(final.get(n)) && !night.has(n)), []);
	});

	test(`${name}: reduced motion stops every duration`, () => {
		const durations = [...declared(own, LIGHT).keys()].filter((n) => n.startsWith('--duration-'));
		assert.ok(durations.length > 0, 'no durations found');
		const still = compute(own, { still: true });
		assert.deepEqual(durations.filter((n) => still.get(n) !== '0ms'), []);
	});

	test(`${name}: tokens.json holds the final values`, () => {
		const json = JSON.parse(read(dir)('tokens.json'));
		assert.deepEqual(json.modes, ['light', ...themeNames(own)]);
		for (const mode of json.modes) {
			const final = compute(own, { themes: [mode] });
			for (const [key, value] of Object.entries(json.tokens)) assert.equal(typeof value === 'string' ? value : value[mode], final.get(`--${key}`), `${key} in ${mode}`);
		}
	});
}

for (const tool of TOOLS) {
	test(`${tool.name}: keeps every parent role`, () => {
		const has = declared(loaded[tool.name], LIGHT);
		assert.deepEqual(parentRoles.filter((n) => !has.has(n)), []);
	});
}

test('yidam: sets its own colours, fonts and shadows, so a new parent value cannot change it', () => {
	const layer = new Map();
	for (const file of walk(join(ROOT, 'yidam/tokens')).filter((f) => /^[^/]+\.css$/.test(f)))
		for (const r of loadTokens(join(ROOT, 'yidam/tokens'), file)) layer.set(r.key, new Set([...(layer.get(r.key) ?? []), ...r.declarations.map(([n]) => n)]));
	const brand = (n) => colourRoles.includes(n) || /^--(font|shadow)-/.test(n);
	for (const key of [LIGHT, DARK, DARK_BY_PREFERENCE]) {
		const open = [...declared(parent, key).keys()].filter((n) => parentRoles.includes(n) && brand(n) && !layer.get(key)?.has(n));
		assert.deepEqual(open, [], key);
	}
	assert.ok(rules(read(ROOT)('yidam/tokens/colors.css')).length > 0);
});
