import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { test } from 'node:test';
import { PARENT, ROOT, TOOLS, bundles, read } from './setup.mjs';

const CONFIG = '_adherence.oxlintrc.json';
const oxlint = (...args) => spawnSync(join(ROOT, 'node_modules/.bin/oxlint'), args, { cwd: ROOT, encoding: 'utf8' });
const made = bundles();

for (const layer of [PARENT, ...TOOLS.map((t) => t.dir)]) {
	// A tool with no component overrides inherits the parent's lint rules.
	const file = join(made[layer], CONFIG);
	const config = JSON.parse(read(made[layer])(CONFIG));

	test(`${layer}: oxlint accepts the config, and knows every rule in it`, () => {
		const shown = oxlint('--config', file, '--print-config');
		assert.equal(shown.status, 0, shown.stdout + shown.stderr);
		const known = Object.keys(JSON.parse(shown.stdout).rules).map((r) => r.split('/').pop());
		for (const [rule, value] of Object.entries(config.rules)) {
			assert.ok(known.includes(rule), `oxlint does not know ${rule}`);
			assert.equal([value].flat()[0], 'error', `${rule} is only a warning`);
		}
		// Naming plugins replaces oxlint's default list, so dropping one loses its rules.
		assert.deepEqual(config.plugins, ['react', 'import']);
	});

	test(`${layer}: the config covers every component group`, () => {
		const groups = config.rules['no-restricted-imports'][1].patterns[0].group;
		const used = new Set([...read(made[layer])('index.js').matchAll(/components\/(\w+)\//g)].map((m) => `**/${m[1]}/**`));
		assert.deepEqual([...groups].sort(), [...used].sort());
	});

	test(`${layer}: the lint reports an import that skips index.js`, () => {
		const run = oxlint('--config', file, '--deny-warnings', '--format=default', 'test/fixtures/lint');
		assert.notEqual(run.status, 0);
		assert.match(run.stdout, /no-restricted-imports/);
	});

	test(`${layer}: its sources and bundled components pass the lint`, () => {
		const run = oxlint('--config', file, '--deny-warnings', '--format=default', layer, join(made[layer], 'components'));
		assert.equal(run.status, 0, run.stdout);
	});
}
