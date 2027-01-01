import { buildSync } from 'esbuild';
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
import { requireReact } from './lib/react.ts';

// Synthetic records keep the design preview independent of the live index.
const entries = [
	['Alluvial soils', 'Sediment depth and soil profiles along the lower river.', 146, '2026-11-18'],
	['Bridge inventory', 'A crossing-by-crossing record of materials, clearances and load limits.', 83, '2026-12-04'],
	['Canal traffic', 'Freight movements through the locks, grouped by season and cargo.', 1204, '2026-10-23'],
	['Estuary birds', 'Field observations from the tidal flats and salt marshes.', 317, '2026-11-26'],
	['Flood marks', 'High-water marks from town surveys, photographs and field notebooks.', 52, '2026-12-16'],
	['Groundwater', 'Aquifer recharge estimates and monthly readings from monitoring wells.', 238, '2026-09-11'],
	['Mill archives', 'Water rights, leases and inventories from six riverside mills.', 96, '2026-12-01'],
	['River ferries', 'Landing sites, crossing times and service changes since 1900.', 64, '2026-11-02'],
	['Wetland restoration', 'Planting records and follow-up surveys for restored reed beds.', 178, '2026-10-21'],
] as const;

const corpora = entries.map(([title, description, notes, committed_at], i) => {
	const id = 'example/' + title.toLowerCase().replaceAll(' ', '-');
	return {
		id, title, description, notes, committed_at,
		address: null, repository: 'https://github.com/' + id, commit: (0x1d3b710 + i * 157).toString(16),
		license: i % 2 ? 'MIT' : 'CC-BY-4.0', release: i % 3 ? null : { tag: 'v1.0.0' },
	};
});

export function indexSample(dir: string, out: string, render: (dir: string, page: string) => string) {
	const sample = `
		import React from 'react';
		import { CorpusIndex } from './index.js';
		export const Page = () => <CorpusIndex corpora={${JSON.stringify(corpora)}} />;
	`;
	const entry = sample + `
		import { hydrateRoot } from 'react-dom/client';
		hydrateRoot(document.querySelector('#index'), <Page />);
	`;
	buildSync({
		stdin: { contents: entry, loader: 'jsx', resolveDir: dir },
		alias: { react: requireReact.resolve('react'), 'react-dom/client': requireReact.resolve('react-dom/client') },
		bundle: true, minify: true, outfile: join(out, 'browse.js'),
	});
	writeFileSync(join(out, 'browse.html'), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Corpora · tonpa preview</title>
<link rel="stylesheet" href="../tonpa/design/browse.css">
<style>
body { margin: 0; background: var(--surface-base); }
</style>
<script defer src="./family-theme.js"></script>
<script defer src="./browse.js"></script>
</head>
<body>
<div class="ds-page">
<header class="ds-masthead">
  <picture><source media="(prefers-color-scheme: dark)" srcset="../tonpa/design/assets/logo-dark.svg">
    <img src="../tonpa/design/assets/logo.svg" height="28" alt="tonpa"></picture>
  <span>Fictional repositories</span>
</header>
<main class="ds-stack ds-sections">
  <div><h1 class="ds-title">Corpora</h1><p class="ds-description">Browse linked notes by subject, owner or license.</p></div>
  <div id="index">${render(dir, sample)}</div>
</main>
</div>
</body>
</html>`);
}
