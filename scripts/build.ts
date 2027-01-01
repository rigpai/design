// Builds the bundles into dist/: `rigpai`, the parent alone, and one per tool, which is the
// parent and the tool's layer combined. A tool is any folder with a layer.json.
//
// usage: node scripts/build.ts [out-dir]
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compute, declarations, load, merge, rules, themeNames } from './lib/css.ts';
import { walk } from './lib/files.ts';
import { specimens } from './lib/specimens.ts';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const PARENT = 'rigpai';

interface Layer {
	dir: string;
	name: string;
	title: string;
	replaces: string[];
	vocabulary: string[];
}

export type Tokens = Record<string, string | Record<string, string>>;

export const tools = (root = ROOT): Layer[] =>
	readdirSync(root, { withFileTypes: true })
		.filter((d) => d.isDirectory() && existsSync(join(root, d.name, 'layer.json')))
		.map((d) => ({ dir: d.name, ...JSON.parse(readFileSync(join(root, d.name, 'layer.json'), 'utf8')) }));

const reader = (dir: string) => (file: string) => readFileSync(join(dir, file), 'utf8');

/** `index.js`, listing every component in the bundle. */
function barrel(dir: string) {
	const files = walk(join(dir, 'components')).filter((f) => f.endsWith('.jsx'));
	const groups = Map.groupBy(files.sort(), (f) => f.split('/')[0]);
	const lines = [...groups.values()].map((group) =>
		group.map((f) => `export { ${basename(f, '.jsx')} } from './components/${f}';`).join('\n'),
	);
	return `// Import components from here, never from components/<group>/. \`_adherence.oxlintrc.json\`
// makes a deep import an error. Generated from the files under components/.

${lines.join('\n\n')}\n`;
}

/** Final token values for consumers that cannot read CSS. */
function tokenValues(dir: string) {
	const loaded = load(reader(dir), 'tokens.css');
	const modes = {
		light: compute(loaded, { themes: ['light'] }),
		...Object.fromEntries(themeNames(loaded).map((t) => [t, compute(loaded, { themes: [t] })])),
	};
	const tokens: Tokens = {};
	for (const [key, light] of modes.light) {
		if (!key.startsWith('--')) continue;
		const values: Record<string, string> = {};
		for (const [mode, map] of Object.entries(modes)) {
			const value = map.get(key);
			if (value === undefined) throw new Error(`${key} has no value in ${mode}`);
			values[mode] = value;
		}
		tokens[key.slice(2)] = new Set(Object.values(values)).size === 1 ? light : values;
	}
	return { modes: Object.keys(modes), tokens };
}

function tokensJson(values: ReturnType<typeof tokenValues>, name: string, version: string) {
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
const parentOnly = (tool: Layer) => ['assets', 'guidelines', ...(tool.replaces.includes('tokens/fonts.css') ? ['tokens/fonts'] : [])];

const LAYER_ONLY = ['layer.json', 'icons'];

function build(root: string, out: string, tool?: Layer) {
	const { version }: { version: string } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
	const name = tool?.name ?? PARENT;
	const base = join(out, name);
	const dir = join(base, 'design');
	mkdirSync(dir, { recursive: true });
	cpSync(join(root, PARENT), dir, { recursive: true });
	if (tool) for (const f of parentOnly(tool)) rmSync(join(dir, f), { recursive: true, force: true });

	if (tool) {
		const layer = join(root, tool.dir);
		const files = walk(layer).filter((f) => !LAYER_ONLY.includes(f.split('/')[0]!));
		const tokenFile = (f: string) => /^tokens\/[^/]+\.css$/.test(f);

		// Every name the tool declares, by rule, whichever of its files it is in.
		const taken = new Map<string, Set<string>>();
		for (const f of files.filter(tokenFile)) {
			const css = readFileSync(join(layer, f), 'utf8');
			for (const r of rules(css)) {
				const names = taken.get(r.key) ?? new Set<string>();
				for (const [n] of declarations(css.slice(r.start, r.end))) names.add(n);
				taken.set(r.key, names);
			}
		}
		for (const f of new Set([...walk(join(root, PARENT)).filter(tokenFile), ...files])) {
			const mine = files.includes(f) ? readFileSync(join(layer, f)) : undefined;
			const inherits = tokenFile(f) && existsSync(join(root, PARENT, f)) && !tool.replaces?.includes(f);
			const text = inherits ? merge(readFileSync(join(root, PARENT, f), 'utf8'), mine?.toString(), taken) : mine;
			if (text === undefined) throw new Error(`Missing ${f} in ${name}`);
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
	const sum = (f: string) => createHash('sha256').update(readFileSync(join(base, f))).digest('hex');
	const listed = walk(base).filter((f) => f !== 'SHA256SUMS');
	writeFileSync(join(base, 'SHA256SUMS'), `${listed.map((f) => `${sum(f)}  ${f}`).join('\n')}\n`);
	return dir;
}

/** Build every bundle. Returns the design folder of each, by name. */
export function buildAll(out: string, root = ROOT) {
	const at = resolve(out);
	if (at === root || !relative(at, root).startsWith('..') || at === resolve('/')) throw new Error(`refusing to empty ${at}`);
	const made: Record<string, string> = {};
	for (const tool of [undefined, ...tools(root)]) {
		rmSync(join(at, tool?.name ?? PARENT), { recursive: true, force: true });
		made[tool?.name ?? PARENT] = build(root, at, tool);
	}
	return made;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	for (const [name, dir] of Object.entries(buildAll(process.argv[2] ?? join(ROOT, 'dist')))) console.log(`${name}: ${dir}`);
}
