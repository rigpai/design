// Mount the public bundle in Chrome so React effects and native Tab navigation both run.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { requireReact } from '../scripts/lib/react.mjs';
import { html } from '../scripts/sample.mjs';
import { bundles } from './setup.mjs';

const browser = await chromium.launch({ channel: 'chrome' });
after(() => browser.close());

const fixture = `
	import React, { useState } from 'react';
	import { createRoot } from 'react-dom/client';
	import { Dialog } from './index.js';

	function Page() {
		const [open, setOpen] = useState(false);
		const [waiting, setWaiting] = useState(false);
		return <>
			<button onClick={() => setOpen(true)}>Edit</button>
			<Dialog open={open} title="Edit note" onClose={() => setOpen(false)}
				footer={<><button>Save</button><button disabled>Delete</button></>}>
				Enter a title.
				<input aria-label="Title" />
			</Dialog>
			<button onClick={() => setWaiting(true)}>Start</button>
			<Dialog open={waiting} title="Working">Please wait.</Dialog>
		</>;
	}
	createRoot(document.getElementById('root')).render(<Page />);
`;

for (const [name, dir] of Object.entries(bundles())) {
	test(`${name}: Dialog semantics and keyboard focus in React ${requireReact('react').version}`, async (t) => {
		const file = join(dir, 'dialog.html');
		writeFileSync(file, html('<div id="root"></div><script src="./dialog.js"></script>', './tokens.css'));
		await build({
			stdin: { contents: fixture, loader: 'jsx', resolveDir: dir },
			alias: { react: requireReact.resolve('react'), 'react-dom/client': requireReact.resolve('react-dom/client') },
			bundle: true,
			outfile: join(dir, 'dialog.js'),
		});
		const page = await browser.newPage();
		t.after(() => page.close());
		page.setDefaultTimeout(5000);
		await page.goto(pathToFileURL(file).href);
		const button = (name) => page.getByRole('button', { name, exact: true });
		const dialog = page.getByRole('dialog');
		const focused = (target) => target.and(page.locator(':focus')).waitFor();
		const press = async (key, target) => {
			await page.keyboard.press(key);
			await focused(target);
		};

		await button('Edit').waitFor();
		assert.equal(await dialog.count(), 0);
		await press('Tab', button('Edit'));
		await press('Enter', button('Close'));

		// Read what Chrome exposes to assistive technology, including the resolved ID references.
		const session = await page.context().newCDPSession(page);
		const { nodes } = await session.send('Accessibility.getFullAXTree');
		const modal = nodes.find(node => node.role?.value === 'dialog');
		assert.equal(modal?.name?.value, 'Edit note');
		assert.match(modal.description?.value, /^Enter a title\./);
		assert.equal(modal.properties.find(p => p.name === 'modal')?.value.value, true);

		const input = page.getByRole('textbox', { name: 'Title' });
		await press('Shift+Tab', button('Save'));
		await press('Tab', button('Close'));
		await press('Tab', input);
		await press('Tab', button('Save'));
		await press('Shift+Tab', input);
		await press('Escape', button('Edit'));
		assert.equal(await dialog.count(), 0);

		// Reopen, activate the close control and check that Tab leaves the opener again.
		await press('Enter', button('Close'));
		await press('Enter', button('Edit'));
		assert.equal(await dialog.count(), 0);
		await press('Tab', button('Start'));

		// Without a close handler or interactive children, the panel itself holds focus.
		const waiting = page.getByRole('dialog', { name: 'Working' });
		await press('Enter', waiting);
		await press('Tab', waiting);
		await press('Shift+Tab', waiting);
	});
}
