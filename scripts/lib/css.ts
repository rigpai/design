// Reads the token stylesheets: finds rules, merges two layers, and works out what a token's
// final value is. It covers the CSS the token files use, not all of CSS.

interface Rule {
	media: string;
	selector: string;
	key: string;
	start: number;
	end: number;
}

interface TokenRule extends Rule {
	file: string;
	declarations: [string, string][];
}

interface Environment {
	dark?: boolean;
	still?: boolean;
	themes?: (string | undefined)[];
}

const blank = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
const squash = (s: string) => s.replace(/\s+/g, ' ').trim();

/** Every innermost rule: `{ media, selector, key, start, end }`, where start and end bound its body. */
export function rules(css: string) {
	const code = blank(css);
	const out: Rule[] = [];
	const walk = (from: number, to: number, media: string) => {
		let i = from;
		while (i < to) {
			const open = code.indexOf('{', i);
			if (open < 0 || open >= to) break;
			let end = open + 1;
			for (let depth = 1; depth && end < to; end++) {
				if (code[end] === '{') depth++;
				else if (code[end] === '}') depth--;
			}
			// What comes before a rule may be an `@import ...;`, which is not part of its selector.
			const prelude = squash(code.slice(i, open).split(';').pop() ?? '');
			if (prelude.startsWith('@media')) walk(open + 1, end - 1, prelude);
			else out.push({ media, selector: prelude, key: `${media}|${prelude}`, start: open + 1, end: end - 1 });
			i = end;
		}
	};
	walk(0, code.length, '');
	return out;
}

/** The declarations in one rule's body, as `[name, value]`. */
export const declarations = (body: string): [string, string][] =>
	[...blank(body).matchAll(/(?:^|[;{\s])([\w-]+)\s*:\s*([^;]+)(?:;|$)/g)].map((m) => [m[1]!, squash(m[2]!)]);

/** Relative imports, in order. */
export const imports = (css: string) => [...blank(css).matchAll(/@import\s+(["'])(\.\/[^"']+)\1/g)].map((m) => m[2]!);

/** Every token rule a stylesheet loads, imports followed, in the order the browser applies them. */
export function load(read: (file: string) => string, entry: string): TokenRule[] {
	const css = read(entry);
	const own = rules(css)
		.filter((r) => r.selector !== '@font-face')
		.map((r) => ({ ...r, file: entry, declarations: declarations(css.slice(r.start, r.end)) }))
		// Component selectors affect rendered elements, not the exported token map.
		.filter((r) => r.declarations.some(([name]) => name.startsWith('--')) || r.selector.startsWith('[data-theme='));
	return [...imports(css).flatMap((i) => load(read, i.replace('./', ''))), ...own];
}

/** The body without the named declarations, and without a comment that then describes nothing. */
function without(body: string, names: Set<string>) {
	const code = blank(body);
	const parts = [];
	let at = 0;
	for (const m of code.matchAll(/([\w-]+)\s*:\s*[^;]+;/g)) {
		// A comment on the same line belongs to the declaration before it.
		const tail = body.slice(m.index + m[0].length).match(/^[ \t]*(?:\/\*[^\n]*?\*\/[ \t]*)*/)?.[0].length ?? 0;
		const end = m.index + m[0].length + tail;
		parts.push({ before: body.slice(at, m.index), text: body.slice(m.index, end), name: m[1]! });
		at = end;
	}
	let out = '';
	let pending = '';
	let kept = false;
	for (const p of parts) {
		if (names.has(p.name)) {
			// Drop its lead-in only if it starts a new section; the next declaration brings its own.
			pending = /\/\*/.test(p.before) ? p.before : pending;
			continue;
		}
		out += (/\/\*/.test(p.before) ? '' : pending) + p.before + p.text;
		pending = '';
		kept = true;
	}
	return kept ? out : '';
}

/**
 * A tool's stylesheet with the parent's inherited declarations put in front of its own.
 * `taken` maps a rule's key to every name the tool declares there, in any of its files.
 */
export function merge(parent: string, tool = '', taken: Map<string, Set<string>>) {
	const inserts: [number, string][] = [];
	let tail = '';
	const own = new Map(rules(tool).map((r) => [r.key, r]));
	for (const r of rules(parent)) {
		const body = without(parent.slice(r.start, r.end), taken.get(r.key) ?? new Set());
		// `color-scheme` alone is not worth a rule, and neither is an empty one.
		if (!body.trim()) continue;
		const target = own.get(r.key);
		if (target) inserts.push([target.start, `\n  /* From the parent */${body}\n`]);
		else tail += r.media ? `\n${r.media} {\n  ${r.selector} {${body}\n  }\n}\n` : `\n${r.selector} {${body}\n}\n`;
	}
	let out = tool;
	for (const [at, text] of inserts.sort((a, b) => b[0] - a[0])) out = out.slice(0, at) + text + out.slice(at);
	return out + tail;
}

// ── final values ─────────────────────────────────────────────────────────────

const weight = (selector: string) => (selector.match(/\[|:root/g) ?? []).length;

function matches(selector: string, element: { theme: string | undefined; root: boolean }) {
	const theme = selector.match(/^\[data-theme=["']?([\w-]+)["']?\]$/)?.[1];
	if (theme) return element.theme === theme;
	if (selector === ':root') return element.root;
	if (selector === ':root:not([data-theme])') return element.root && !element.theme;
	throw new Error(`the token files use a selector this reader does not know: ${selector}`);
}
function applies(media: string, env: { dark: boolean; still: boolean }) {
	if (!media) return true;
	if (media === '@media (prefers-color-scheme: dark)') return env.dark;
	if (media === '@media (prefers-reduced-motion: reduce)') return env.still;
	throw new Error(`the token files use a media query this reader does not know: ${media}`);
}

/** Replace each `var(--x)`; `lookup` gives a name's final value, or undefined if there is none. */
export const substitute = (value: string, lookup: (name: string) => string | undefined) =>
	value.replace(/var\(--([\w-]+)\)/g, (_, name: string) => {
		const found = lookup(name);
		if (found === undefined) throw new Error(`--${name} has no value`);
		return found;
	});

/**
 * Every property's final value on the innermost of some nested elements, as a browser computes
 * it: a `var()` is replaced on the element that declares it, and children inherit the result.
 * `env` is `{ dark, still, themes }`; themes[0] is <html>, and undefined means no attribute.
 */
export function compute(loaded: TokenRule[], { dark = false, still = false, themes = [undefined] }: Environment = {}) {
	let inherited = new Map<string, string>();
	themes.forEach((theme, depth) => {
		const element = { theme, root: depth === 0 };
		const declared = new Map<string, { value: string; w: number }>();
		for (const rule of loaded) {
			if (!applies(rule.media, { dark, still }) || !matches(rule.selector, element)) continue;
			for (const [name, value] of rule.declarations) {
				const w = weight(rule.selector);
				if (w >= (declared.get(name)?.w ?? 0)) declared.set(name, { value, w });
			}
		}
		const final = new Map(inherited);
		const open = new Set<string>();
		const resolve = (name: string): string | undefined => {
			const key = `--${name}`;
			const declaration = declared.get(key);
			if (!declaration) return inherited.get(key);
			if (open.has(key)) throw new Error(`${key} refers to itself`);
			open.add(key);
			const value = substitute(declaration.value, resolve);
			open.delete(key);
			return value;
		};
		for (const [name, { value }] of declared) final.set(name, substitute(value, resolve));
		inherited = final;
	});
	return inherited;
}

/** The names a page may put in data-theme, found in the stylesheets. */
export const themeNames = (loaded: TokenRule[]) => [
	...new Set(loaded.map((r) => r.selector.match(/^\[data-theme=["']?([\w-]+)/)?.[1]).filter(name => name !== undefined)),
];
