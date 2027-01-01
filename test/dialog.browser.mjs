// Mount the public bundle in Chrome so React effects and native Tab navigation both run.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { requireReact } from '../scripts/lib/react.ts';
import { html } from '../scripts/sample.ts';
import { bundles } from './setup.mjs';

const browser = await chromium.launch({ channel: 'chrome' });
after(() => browser.close());

const fixture = `
	import React, { useState } from 'react';
	import { createRoot } from 'react-dom/client';
	import { Button, Dialog, Select, Toast, Tooltip } from './index.js';

	function Page() {
		const [open, setOpen] = useState(false);
		const [custom, setCustom] = useState(false);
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
			<button onClick={() => setCustom(true)}>Custom</button>
			<Dialog open={custom} title="Continue" initialFocusId="keep" onClose={() => setCustom(false)}>
				<span id="context">Unsaved changes</span>
				<Tooltip content="Ctrl K" delay={location.search === '?delay' ? 5000 : 0}>
					<Button id="keep" aria-describedby="context">Keep writing</Button>
				</Tooltip>
			</Dialog>
			<form>
				<Toast type="error" message="Save failed" detail="Try again" onDismiss={() => {}} />
			</form>
			<Select size="sm" label="Format" options={['Body', 'Title']} />
			<Button size="sm" variant="ghost" aria-pressed="true">Bold</Button>
			<div className="ds-selected"><mark className="ds-match">River</mark></div>
			<a className="ds-current" aria-current="page" href="#river">Notes</a>
		</>;
	}
	createRoot(document.getElementById('root')).render(<Page />);
`;

for (const [name, dir] of Object.entries(bundles())) {
	async function mount(t, query = '') {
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
		await page.goto(pathToFileURL(file).href + query);
		return page;
	}

	test(`${name}: feedback and compact controls`, async (t) => {
		const page = await mount(t);
		const toast = page.getByRole('alert');
		await toast.waitFor();
		const dismiss = page.getByRole('button', { name: 'Dismiss notification' });
		assert.equal(await dismiss.getAttribute('type'), 'button');
		for (const el of [dismiss, page.getByText('Try again')])
			assert.equal(await el.evaluate(e => getComputedStyle(e).opacity), '1');
		const select = page.getByRole('combobox');
		assert.equal(await select.evaluate(e => e.size), 0);
		assert.equal(await select.evaluate(e => e.offsetHeight), 32);
	});

	test(`${name}: interaction cues survive theme changes`, async (t) => {
		const page = await mount(t);
		for (const colorScheme of ['light', 'dark']) {
			await page.emulateMedia({ colorScheme });
			const cues = await page.evaluate(() => {
				const style = selector => getComputedStyle(document.querySelector(selector));
				return [style('[aria-pressed]').boxShadow.includes('inset'), style('.ds-selected').borderInlineStartStyle,
					style('.ds-current').textDecorationLine, style('.ds-match').textDecorationStyle];
			});
			assert.deepEqual(cues, [true, 'solid', 'underline', 'double']);
		}
	});

	test(`${name}: a pending hint does not intercept Escape`, async (t) => {
		const page = await mount(t, '?delay');
		await page.getByText('Custom').click();
		await page.locator('#keep:focus').waitFor();
		assert.equal(await page.getByRole('tooltip', { includeHidden: true }).isVisible(), false);
		await page.keyboard.press('Escape');
		await page.getByText('Custom').and(page.locator(':focus')).waitFor();
	});

	if (name === 'yidam') test('nested accent themes colour the interaction states', async (t) => {
		const page = await mount(t);
		await page.getByText('Bold').waitFor();
		for (const theme of ['tara', 'kal', 'manny']) {
			const matches = await page.evaluate(theme => {
				document.body.dataset.theme = theme;
				const value = key => getComputedStyle(document.body).getPropertyValue('--' + key).trim();
				return ['pressed-fg', 'selected-edge', 'current-line'].every(key => value(key) === value('text-accent'))
					&& ['pressed-bg', 'selected-bg'].every(key => value(key) === value('surface-accent'));
			}, theme);
			assert.ok(matches, theme);
		}
	});

	test(`${name}: the pointer can cross to a hint and Escape dismisses it without focus`, async (t) => {
		const page = await mount(t);
		await page.getByText('Custom').click();
		const keep = page.locator('#keep');
		await page.locator('#keep:focus').waitFor();
		await page.keyboard.press('Shift+Tab');
		await keep.hover();
		const hint = page.getByRole('tooltip', { includeHidden: true });
		await hint.waitFor();
		const box = await hint.boundingBox();
		await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 12 });
		assert.ok(await hint.isVisible());
		await page.keyboard.press('Escape');
		await hint.waitFor({ state: 'hidden' });
		assert.ok(await page.getByRole('dialog').isVisible());
	});

	test(`${name}: tooltip preserves descriptions and receives Escape before its dialog`, async (t) => {
		const page = await mount(t);
		await page.getByText('Custom').click();
		const keep = page.locator('#keep');
		await page.locator('#keep:focus').waitFor();
		const hint = page.getByRole('tooltip', { includeHidden: true });
		await hint.waitFor();
		assert.equal(await keep.getAttribute('aria-describedby'), 'context ' + await hint.getAttribute('id'));
		await page.keyboard.press('Escape');
		await hint.waitFor({ state: 'hidden' });
		assert.equal(await keep.evaluate(e => e === document.activeElement), true);
		await page.keyboard.press('Escape');
		await page.getByText('Custom').and(page.locator(':focus')).waitFor();
	});

	test(`${name}: Dialog semantics and keyboard focus in React ${requireReact('react').version}`, async (t) => {
		const page = await mount(t);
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
