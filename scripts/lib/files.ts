import { readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

/** Every file under a folder, as sorted relative paths. Skips what the operating system leaves behind. */
export const walk = (dir: string) =>
	readdirSync(dir, { recursive: true, withFileTypes: true })
		.filter((e) => e.isFile() && e.name !== '.DS_Store')
		.map((e) => relative(dir, join(e.parentPath, e.name)).replaceAll('\\', '/'))
		.sort();
