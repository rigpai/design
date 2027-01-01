// Packs each bundle as <name>-v<version>.tar.gz with a SHA256SUMS file, in dist/release/. The same
// sources always give the same bytes. It publishes nothing; README.md has the steps.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { ROOT, buildAll } from './build.ts';
import { walk } from './lib/files.ts';

/** One file in tar's `ustar` format, with no owner and no time, so nothing varies between computers. */
function entry(path: string, data: Buffer) {
	const header = Buffer.alloc(512);
	let [name, prefix] = [path, ''];
	if (name.length > 100) {
		const cut = path.indexOf('/', path.length - 101);
		[prefix, name] = [path.slice(0, cut), path.slice(cut + 1)];
	}
	if (name.length > 100 || prefix.length > 155) throw new Error(`the path is too long for tar: ${path}`);
	const octal = (n: number, width: number) => `${n.toString(8).padStart(width - 1, '0')}\0`;
	header.write(name, 0);
	header.write(octal(0o644, 8), 100);
	header.write(octal(0, 8), 108);
	header.write(octal(0, 8), 116);
	header.write(octal(data.length, 12), 124);
	header.write(octal(0, 12), 136);
	header.write('        ', 148);
	header.write('0', 156);
	header.write('ustar\x0000', 257, 'latin1');
	header.write(prefix, 345);
	header.write(`${octal(header.reduce((a, b) => a + b, 0), 7)} `, 148);
	return Buffer.concat([header, data, Buffer.alloc((512 - (data.length % 512)) % 512)]);
}

export function pack(dir: string, name: string) {
	const files = walk(dir).map((f) => entry(`${name}/${f}`, readFileSync(join(dir, f))));
	const zipped = gzipSync(Buffer.concat([...files, Buffer.alloc(1024)]), { level: 9 });
	zipped[9] = 255; // The byte that names the operating system: "unknown".
	return zipped;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const { version }: { version: string } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
	const out = join(ROOT, 'dist/release');
	rmSync(out, { recursive: true, force: true });
	mkdirSync(out, { recursive: true });
	const sums = [];
	for (const [name, dir] of Object.entries(buildAll(join(ROOT, 'dist')))) {
		const file = `${name}-v${version}.tar.gz`;
		const data = pack(dirname(dir), name);
		writeFileSync(join(out, file), data);
		sums.push(`${createHash('sha256').update(data).digest('hex')}  ${file}`);
	}
	writeFileSync(join(out, 'SHA256SUMS'), `${sums.join('\n')}\n`);
	console.log(sums.join('\n'));
}
