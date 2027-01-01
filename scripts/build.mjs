// Builds the bundles into dist/: `rigpai`, the parent alone, and one per tool, which is the
// parent and the tool's layer combined. A tool is any folder with a layer.json.
//
// usage: node scripts/build.mjs [out-dir]
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compute, declarations, load, merge, rules, themeNames } from './lib/css.mjs';
import { walk } from './lib/files.mjs';
import { specimens } from './lib/specimens.mjs';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const PARENT = 'rigpai';

export const tools = (root = ROOT) =>
	readdirSync(root, { withFileTypes: true })
		.filter((d) => d.isDirectory() && existsSync(join(root, d.name, 'layer.json')))
		.map((d) => ({ dir: d.name, ...JSON.parse(readFileSync(join(root, d.name, 'layer.json'), 'utf8')) }));

const reader = (dir) => (file) => readFileSync(join(dir, file), 'utf8');

/** `index.js`, listing every component in the bundle. */
function barrel(dir) {
	const files = walk(join(dir, 'components')).filter((f) => f.endsWith('.jsx'));
	const groups = Map.groupBy(files.sort(), (f) => f.split('/')[0]);
	const lines = [...groups.values()].map((group) =>
		group.map((f) => `export { ${f.split('/')[1].replace('.jsx', '')} } from './components/${f}';`).join('\n'),
	);
	return `// Import components from here, never from components/<group>/. \`_adherence.oxlintrc.json\`
// makes a deep import an error. Generated from the files under components/.

${lines.join('\n\n')}\n`;
}

/** Final token values for consumers that cannot read CSS. */
function tokenValues(dir) {
	const loaded = load(reader(dir), 'tokens.css');
	const modes = {
		light: compute(loaded, { themes: ['light'] }),
		...Object.fromEntries(themeNames(loaded).map((t) => [t, compute(loaded, { themes: [t] })])),
	};
	const tokens = {};
	for (const key of modes.light.keys()) {
		if (!key.startsWith('--')) continue;
		const values = Object.fromEntries(Object.entries(modes).map(([m, v]) => [m, v.get(key)]));
		const one = new Set(Object.values(values)).size === 1;
		tokens[key.slice(2)] = one ? values.light : values;
	}
	return { modes: Object.keys(modes), tokens };
}

function tokensJson(values, name, version) {
	return `${JSON.stringify(
		{
			$comment: 'Generated from tokens.css. A token with one value for every mode is a string. The rest have one value per mode.',
			name,
			version,
			...values,
		},
		null,
		2,
	)}\n`;
}

// The parent's own brand. A tool has its own logo and guidelines, and fonts too if it replaces them.
const parentOnly = (tool) => ['assets', 'guidelines', ...(tool?.replaces?.includes('tokens/fonts.css') ? ['tokens/fonts'] : [])];

const LAYER_ONLY = ['layer.json', 'icons'];

function build(root, out, tool) {
	const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
	const name = tool?.name ?? PARENT;
	const base = join(out, name);
	const dir = join(base, 'design');
	mkdirSync(dir, { recursive: true });
	cpSync(join(root, PARENT), dir, { recursive: true });
	if (tool) for (const f of parentOnly(tool)) rmSync(join(dir, f), { recursive: true, force: true });

	if (tool) {
		const layer = join(root, tool.dir);
		const files = walk(layer).filter((f) => !LAYER_ONLY.includes(f.split('/')[0]));
		const tokenFile = (f) => /^tokens\/[^/]+\.css$/.test(f);

		// Every name the tool declares, by rule, whichever of its files it is in.
		const taken = new Map();
		for (const f of files.filter(tokenFile)) {
			const css = readFileSync(join(layer, f), 'utf8');
			for (const r of rules(css)) {
				if (!taken.has(r.key)) taken.set(r.key, new Set());
				for (const [n] of declarations(css.slice(r.start, r.end))) taken.get(r.key).add(n);
			}
		}
		for (const f of new Set([...walk(join(root, PARENT)).filter(tokenFile), ...files])) {
			const mine = files.includes(f) ? readFileSync(join(layer, f)) : undefined;
			const inherits = tokenFile(f) && existsSync(join(root, PARENT, f)) && !tool.replaces?.includes(f);
			const text = inherits ? merge(readFileSync(join(root, PARENT, f), 'utf8'), mine?.toString(), taken) : mine;
			mkdirSync(dirname(join(dir, f)), { recursive: true });
			writeFileSync(join(dir, f), text);
		}
		if (existsSync(join(layer, 'icons'))) cpSync(join(layer, 'icons'), join(base, 'icons'), { recursive: true });
	}

	writeFileSync(join(dir, 'index.js'), barrel(dir));
	const values = tokenValues(dir);
	writeFileSync(join(dir, 'tokens.json'), tokensJson(values, name, version));
	for (const [key, html] of Object.entries(specimens(values.tokens, tool))) {
		writeFileSync(join(dir, 'guidelines', `${key}.card.html`), html);
	}
	cpSync(join(root, 'LICENSE'), join(base, 'LICENSE'));
	writeFileSync(join(base, 'VERSION'), `${version}\n`);
	// For a consumer that commits a copy: a hand edit no longer matches its line here.
	const sum = (f) => createHash('sha256').update(readFileSync(join(base, f))).digest('hex');
	const listed = walk(base).filter((f) => f !== 'SHA256SUMS');
	writeFileSync(join(base, 'SHA256SUMS'), `${listed.map((f) => `${sum(f)}  ${f}`).join('\n')}\n`);
	return dir;
}

/** Build every bundle. Returns the design folder of each, by name. */
export function buildAll(out, root = ROOT) {
	const at = resolve(out);
	if (at === root || !relative(at, root).startsWith('..') || at === resolve('/')) throw new Error(`refusing to empty ${at}`);
	const made = {};
	for (const tool of [undefined, ...tools(root)]) {
		rmSync(join(at, tool?.name ?? PARENT), { recursive: true, force: true });
		made[tool?.name ?? PARENT] = build(root, at, tool);
	}
	return made;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	for (const [name, dir] of Object.entries(buildAll(process.argv[2] ?? join(ROOT, 'dist')))) console.log(`${name}: ${dir}`);
}
