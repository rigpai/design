import { buildSync } from 'esbuild';
import { join } from 'node:path';
import { requireReact } from './react.ts';

export function hydrateSample(dir: string, out: string, id: string, sample: string) {
	const entry = sample + `
		import { hydrateRoot } from 'react-dom/client';
		hydrateRoot(document.getElementById('${id}'), <Page />);
	`;
	buildSync({
		stdin: { contents: entry, loader: 'jsx', resolveDir: dir },
		alias: { react: requireReact.resolve('react'), 'react-dom/client': requireReact.resolve('react-dom/client') },
		bundle: true, minify: true, outfile: join(out, id + '.js'),
	});
}
