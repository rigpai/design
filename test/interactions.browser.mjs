// Render static markup. Only the test driver can run JavaScript on these pages.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { html, render } from '../scripts/sample.mjs';
import { bundles } from './setup.mjs';

const browser = await chromium.launch({ channel: 'chrome' });
after(() => browser.close());

const variants = {
	primary: ['action-bg', 'action-bg-hover', 'action-bg-active'],
	ghost: ['transparent', 'action-ghost-bg-hover', 'action-ghost-bg-active'],
	subtle: ['transparent', 'action-ghost-bg-hover', 'action-ghost-bg-active'],
	danger: ['danger-bg', 'danger-bg-hover', 'danger-bg-active'],
};

// Resolve the expected role on the same surface, including OKLCH colours and dark themes.
async function colour(target, property, role) {
	const [actual, expected] = await target.evaluate((el, { property, role }) => {
		const probe = document.createElement('span');
		probe.style.color = role === 'transparent' ? role : `var(--${role})`;
		el.after(probe);
		const result = [getComputedStyle(el)[property], getComputedStyle(probe).color];
		probe.remove();
		return result;
	}, { property, role });
	assert.equal(actual, expected, `${target} ${property} should use ${role}`);
}

for (const [name, dir] of Object.entries(bundles())) {
	const markup = render(dir, `
		import React from 'react';
		import { Button, Breadcrumb, Card, Tag, Tooltip, ${name === 'yidam' ? 'NodeCard' : ''} } from './index.js';
		const noop = () => {};
		export const Page = () => <main style={{padding: 60}}>
			{${JSON.stringify(Object.keys(variants))}.map(v => <div key={v}>
				<Button variant={v}>{v}</Button><Button variant={v} href="#">{v}</Button>
			</div>)}
			<Button disabled>Off</Button><Button href="#" disabled>Off</Button>
			<Card>Static</Card><Card onClick={noop}>Interactive</Card>
			${name === 'yidam' ? '<NodeCard title="Node" path="a" onClick={noop} />' : ''}
			<Tag onRemove={noop}>Tag</Tag>
			<Breadcrumb items={[{label:'Root'}, {label:'Here'}]} />
			<Tooltip content="Hint" delay={50}><button>Help</button></Tooltip>
		</main>`);
	const file = join(dir, 'interactions.html');
	writeFileSync(file, html(markup, './tokens.css'));

	test(`${name}: static HTML responds to hover, press and focus without page scripts`, async (t) => {
		const page = await browser.newPage({ javaScriptEnabled: false, reducedMotion: 'reduce' });
		t.after(() => page.close());
		await page.goto(pathToFileURL(file).href);
		for (const colorScheme of ['light', 'dark']) {
			await page.emulateMedia({ colorScheme });
			for (const [variant, states] of Object.entries(variants)) {
				for (const kind of ['button', 'link']) {
					const el = page.getByRole(kind, { name: variant, exact: true });
					await page.mouse.move(0, 0);
					for (const [i, role] of states.entries()) {
						if (i === 1) await el.hover();
						if (i === 2) await page.mouse.down();
						await colour(el, 'backgroundColor', role);
						if (variant === 'primary') await colour(el, 'borderTopColor', role);
					}
					await page.mouse.up();
					await colour(el, 'backgroundColor', states[1]);
				}
			}
			for (const kind of ['button', 'link']) {
				const el = page.getByRole(kind, { name: 'Off' });
				await el.hover();
				await page.mouse.down();
				await colour(el, 'backgroundColor', 'action-bg');
				await page.mouse.up();
			}
			const primary = page.getByRole('button', { name: 'primary' });
			await primary.focus();
			await page.keyboard.down('Space');
			await colour(primary, 'backgroundColor', 'action-bg-active');
			await page.keyboard.up('Space');
			await colour(primary, 'backgroundColor', 'action-bg');
			for (const label of ['Static', 'Interactive', ...(name === 'yidam' ? ['Node'] : [])]) {
				const card = label === 'Node' ? page.getByText(label).locator('..') : page.getByText(label);
				await card.hover();
				await colour(card, 'borderTopColor', label === 'Static' ? 'border-ui' : 'border-strong');
			}
			const remove = page.getByRole('button', { name: 'Remove' });
			await remove.hover();
			await colour(remove, 'backgroundColor', 'border-ui');
			const link = page.getByText('Root');
			await link.hover();
			await colour(link, 'color', 'text-secondary');
			const hint = page.getByRole('tooltip', { includeHidden: true });
			await hint.waitFor({ state: 'hidden' });
			await page.getByText('Help').hover();
			assert.equal(await hint.evaluate(el => getComputedStyle(el).transitionDelay), '0.05s');
			await hint.waitFor({ state: 'visible', timeout: 1500 });
			await page.mouse.move(0, 0);
			await hint.waitFor({ state: 'hidden' });
			await page.getByText('Help').focus();
			await hint.waitFor({ state: 'visible', timeout: 1500 });
			await link.focus();
			await hint.waitFor({ state: 'hidden' });
		}
	});
}
