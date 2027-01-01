import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

// Resolve the components and their server renderer from the same npm workspace.
const major = process.env.DESIGN_REACT_MAJOR ?? '19';
const manifest = major === '18' ? '../../test/react18/package.json' : '../../package.json';
export const requireReact = createRequire(new URL(manifest, import.meta.url));

// A missing workspace install would otherwise silently resolve to the root React.
for (const name of ['react', 'react-dom/server']) {
	const { version } = requireReact(name);
	assert.equal(version.split('.')[0], major, `Expected ${name} ${major}, loaded ${version}`);
}
