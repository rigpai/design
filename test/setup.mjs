// Builds the bundles once per test file, into a temporary folder.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after } from 'node:test';
import { PARENT, ROOT, buildAll, tools } from '../scripts/build.mjs';
import { load } from '../scripts/lib/css.mjs';

export { PARENT, ROOT };
export const TOOLS = tools();

export function bundles() {
	const out = mkdtempSync(join(tmpdir(), 'design-'));
	after(() => rmSync(out, { recursive: true, force: true }));
	return buildAll(out);
}

export const read = (dir) => (file) => readFileSync(join(dir, file), 'utf8');
export const loadTokens = (dir, entry = 'tokens.css') => load(read(dir), entry);
/** The names a rule set declares under `key`, as a map of name to value. The last one wins. */
export const declared = (loaded, key) => new Map(loaded.filter((r) => r.key === key).flatMap((r) => r.declarations));
export const isColour = (v) => /^(#|rgba?\(|hsla?\(|oklch\(|transparent$)/.test(v);
export const LIGHT = '|:root';
export const DARK = '|[data-theme="dark"]';
export const DARK_BY_PREFERENCE = '@media (prefers-color-scheme: dark)|:root:not([data-theme])';
export const withoutComments = (s) => s.replace(/\/\*[\s\S]*?\*\/|(?<![:'"\w])\/\/[^\n]*/g, (c) => c.replace(/[^\n]/g, ' '));
