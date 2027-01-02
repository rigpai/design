// Exercise static markup first. The index also has a mounted search and sort test.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { requireReact } from '../scripts/lib/react.ts';
import { chromium } from 'playwright-core';
import { html, render, writeSamples } from '../scripts/sample.ts';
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

const made = bundles();
for (const [name, dir] of Object.entries(made)) {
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
				const card = page.locator('[data-ds-card]').filter({ hasText: label });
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

	test(`${name}: controls align and card content reflows with the type scale`, async (t) => {
		const content = render(dir, `
			import React from 'react';
			import { Badge, Button, Card, Input, Select, Tag } from './index.js';
			export const Page = () => <Card className="ds-stack">
				<h2 className="ds-heading">Review notes</h2>
				<div className="ds-row" id="labels"><Badge>Draft</Badge><Tag>Field work</Tag></div>
				<div className="ds-grid">
					<Input label="Title" helper="Shown in the list" />
					<Select label="Role" options={['Editor']} />
				</div>
				<div className="ds-row"><Button>Save changes</Button><Button href="#">Read notes</Button></div>
				<div className="ds-row"><Input size="sm" aria-label="Query" /><Button size="sm">Find</Button></div>
			</Card>`);
		const file = join(dir, 'composition.html');
		writeFileSync(file, html(content, './tokens.css'));
		const page = await browser.newPage();
		t.after(() => page.close());
		await page.goto(pathToFileURL(file).href);
		for (const width of [960, 320]) {
			await page.setViewportSize({ width, height: 900 });
			for (const rem of [16, 20]) {
				await page.evaluate(size => { document.documentElement.style.fontSize = size + 'px'; }, rem);
				await page.evaluate(() => document.fonts.ready);
				const labels = await page.locator('#labels > span').evaluateAll(els => els.map(el => el.offsetHeight));
				assert.equal(labels.length, 2);
				assert.equal(labels[0], labels[1], 'Badge and Tag should align');
				const sizes = await page.locator('input, select, button, a').evaluateAll(els => els.map(el => el.offsetHeight));
				assert.deepEqual(sizes, [2.5, 2.5, 2.5, 2.5, 2, 2].map(n => n * rem));
				const [title, role] = await page.locator('input, select').evaluateAll(els => els.map(el => el.getBoundingClientRect().top));
				assert.equal(title === role, width === 960);
				assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
				assert.equal(await page.locator('h2').evaluate(el => getComputedStyle(el).fontWeight), '600');
			}
		}
	});

	if (name === 'yidam') test('yidam: long references wrap and neighbouring nodes align their edge counts', async (t) => {
		const content = render(dir, `
			import React from 'react';
			import { BranchRef, ClaimMarker, NodeCard, PhaseTag } from './index.js';
			export const Page = () => <main className="ds-stack">
				<div className="ds-row">
					<BranchRef branch="rigpa/watershed-boundaries-and-seasonal-sediment-transport" commit="abc123456" />
					<PhaseTag phase="Investigation" />
				</div>
				<ClaimMarker type="inference" annotation="Based on measurements collected over twenty years at the north bank gauge." />
				<div className="ds-grid">
					<NodeCard title="North bank" outgoing={4} />
					<NodeCard path=".yidam/corpus/hydrology/watershed-boundaries-and-seasonal-sediment-transport.md"
						title="How does snowmelt affect streamflow?" excerpt="The gauge records peak flow in June."
						markers={['verified','inference','open']} lineCount={123} lastModified="two weeks ago" />
				</div>
			</main>`);
		const file = join(dir, 'nodes.html');
		writeFileSync(file, html(content, './tokens.css'));
		const page = await browser.newPage();
		t.after(() => page.close());
		await page.goto(pathToFileURL(file).href);
		for (const width of [320, 960]) {
			await page.setViewportSize({ width, height: 900 });
			for (const rem of [16, 20]) {
				await page.evaluate(size => { document.documentElement.style.fontSize = size + 'px'; }, rem);
				await page.evaluate(() => document.fonts.ready);
				assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
				const edges = await page.locator('[title="Outgoing edges"]').evaluateAll(els => els.map(el => el.getBoundingClientRect().top));
				assert.equal(edges.length, 2);
				assert.equal(edges[0] === edges[1], width === 960);
			}
		}
	});

	if (name === 'tonpa') test('tonpa: browse and inspect corpora with or without client scripts', async t => {
		const page = await browser.newPage();
		t.after(() => page.close());
		page.setDefaultTimeout(3000);
		const file = join(dir, 'browse.html');
		const sample = `
			import React from 'react';
			import { CorpusIndex } from './index.js';
			const common = { description: 'Survey', commit: 'a09bcde0', license: 'MIT', address: null,
				repository: 'https://github.com/example/' + 'long-name-'.repeat(8) };
			export const Page = () => <CorpusIndex corpora={[
				{...common, id:'b', title:'Birch', notes:1000, committed_at:'2026-04-12', release:{tag:'v1'}},
				{...common, id:'a', title:'Alder', notes:1, committed_at:'2026-05-10', release:null},
			]} />;`;
		writeFileSync(file, html('<div id="index">' + render(dir, sample, true) + '</div>', './browse.css'));
		await page.goto(pathToFileURL(file).href);
		const names = page.locator('h2');
		assert.deepEqual(await names.allTextContents(), ['Alder', 'Birch']);
		assert.equal(await page.getByRole('searchbox').count(), 0);
		await page.locator('summary').last().focus();
		await page.keyboard.press('Enter');
		await page.locator('code').waitFor();
		assert.equal(await page.locator('code').count(), 1);
		for (const width of [320, 1024]) {
			await page.setViewportSize({ width, height: 800 });
			await page.evaluate(() => document.fonts.ready);
			assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
			const [heading, count] = await page.locator('li:first-child .tp-count, li:first-child h2')
				.evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().top));
			assert.equal(Math.abs(count - heading) < 10, width === 1024);
		}

		await build({
			stdin: { contents: sample + `
				import { hydrateRoot } from 'react-dom/client';
				hydrateRoot(document.getElementById('index'), <Page />);`,
				loader: 'jsx', resolveDir: dir },
			alias: { react: requireReact.resolve('react'), 'react-dom/client': requireReact.resolve('react-dom/client') },
			bundle: true, outfile: join(dir, 'test-index.js'),
		});
		const errors = [];
		page.on('pageerror', e => errors.push(e.message));
		await page.reload();
		await page.addScriptTag({ path: join(dir, 'test-index.js') });
		const search = page.getByRole('searchbox');
		await search.fill('BIR');
		assert.deepEqual(errors, []);
		assert.deepEqual(await names.allTextContents(), ['Birch']);
		const titleMatch = page.locator('h2 mark');
		assert.deepEqual(await titleMatch.allTextContents(), ['Bir']);
		assert.equal(await titleMatch.evaluate(el => getComputedStyle(el).textDecorationLine), 'underline');
		await titleMatch.hover();
		assert.equal(await titleMatch.evaluate(el => getComputedStyle(el).textDecorationLine), 'none');
		await search.fill(' mit ');
		assert.equal(await page.locator('.tp-main mark:visible').count(), 2);
		await page.locator('summary').first().click();
		assert.equal(await page.locator('.tp-main mark:visible').count(), 1);
		await search.fill('missing');
		assert.equal(await page.getByRole('status').textContent(), 'No matching corpora.');
		assert.equal(await page.locator('.tp-head [aria-hidden]').count(), 0);
		await page.getByRole('button', { name: 'Clear search' }).click();
		assert.ok(await search.evaluate(el => el === document.activeElement));
		assert.equal(await page.locator('details[open]').count(), 1);
		await page.getByRole('combobox').selectOption('notes');
		assert.deepEqual(await names.allTextContents(), ['Birch', 'Alder']);
		await page.getByRole('combobox').selectOption('recent');
		assert.deepEqual(await names.allTextContents(), ['Alder', 'Birch']);
	});
}

test('family comparison keeps the theme across both views and fits a phone', async t => {
	const out = join(made.rigpai, '../../sample');
	writeSamples(made, out);
	const page = await browser.newPage({ offline: true, colorScheme: 'light' });
	t.after(() => page.close());
	page.setDefaultTimeout(4000);
	await page.goto(pathToFileURL(join(out, 'family.html')).href);
	const brands = ['rigpai', 'yidam', 'tonpa', 'tsom'];
	const frames = brands.map(id => page.frameLocator('#' + id));
	async function verifyLogo(frame, brand, file) {
		const logo = frame.getByRole('img', { name: brand === 'rigpai' ? 'RigpAI' : brand, exact: true });
		const source = await logo.evaluate(async img => {
			await img.decode();
			return img.currentSrc;
		});
		assert.equal(source, pathToFileURL(join(made[brand], 'assets', file)).href);
	}
	await page.getByLabel('Dark', { exact: true }).check();
	for (const view of ['Same task', 'Pages']) {
		await page.getByLabel(view, { exact: true }).check();
		for (const width of [1440, 1280, 320]) {
			await page.setViewportSize({ width, height: 800 });
			if (width >= 1280) assert.ok(await page.locator('main').evaluate(el => el.scrollWidth <= el.clientWidth));
			const tops = [];
			for (const [i, frame] of frames.entries()) {
				const title = view === 'Same task' ? 'North bank field notes' : ['North bank field notes', 'The spring flood', 'Corpora', 'The spring flood'][i];
				await frame.getByRole('heading', { name: title, exact: true }).waitFor();
				await frame.locator('html[data-theme="dark"]').waitFor();
				await verifyLogo(frame, brands[i], 'logo-dark.svg');
				const metrics = await frame.locator('h1').evaluate(async h => {
					await document.fonts.ready;
					return [h.getBoundingClientRect().top, document.documentElement.scrollWidth - innerWidth];
				});
				tops.push(metrics[0]);
				assert.equal(metrics[1], 0);
			}
			assert.equal(new Set(tops).size, 1);
		}
	}
	await page.getByLabel('Light', { exact: true }).check();
	for (const [i, frame] of frames.entries()) {
		await frame.locator('html[data-theme="light"]').waitFor();
		await verifyLogo(frame, brands[i], 'logo.svg');
	}
});

test('tsom: manuscript headings and reading order adapt to the workspace', async t => {
	const out = join(made.tsom, '../../reading');
	writeSamples(made, out);
	const page = await browser.newPage({ offline: true });
	t.after(() => page.close());
	await page.goto(pathToFileURL(join(out, 'manuscript.html')).href);
	await page.evaluate(() => document.fonts.ready);
	for (const width of [1056, 768, 360, 320]) {
		await page.setViewportSize({ width, height: 800 });
		const [article, evidence, outline] = await page.locator('.ts-workspace').evaluate(workspace =>
			['article', 'aside', 'nav'].map(tag => {
				const item = workspace.querySelector(tag);
				const { top, right, bottom, left } = item.getBoundingClientRect();
				const heading = parseFloat(getComputedStyle(item.querySelector('h2')).fontSize);
				return { top, right, bottom, left, heading };
			}));
		assert.ok(article.heading > evidence.heading && article.heading > outline.heading);
		assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
		if (width === 1056) assert.ok(outline.right < article.left && article.right < evidence.left);
		if (width === 768) assert.ok(outline.bottom < article.top && article.right < evidence.left);
		if (width < 768) {
			assert.ok(article.bottom < evidence.top && evidence.bottom < outline.top);
			const rows = await page.locator('.ts-outline a').evaluateAll(links =>
				links.map(link => link.getBoundingClientRect().top));
			assert.equal(new Set(rows).size, 1, `outline links wrap at ${width}px`);
		}
	}
});

test('tsom: the writer must accept a suggestion and can dismiss it without changing another sentence', async t => {
	const out = join(made.tsom, '../../writing');
	writeSamples(made, out);
	const page = await browser.newPage({ offline: true });
	t.after(() => page.close());
	page.setDefaultTimeout(4000);
	await page.goto(pathToFileURL(join(out, 'manuscript.html')).href);
	const panel = page.getByRole('complementary', { name: 'Evidence' });
	const button = name => page.getByRole('button', { name });
	await panel.getByText('Suggested passage').waitFor();
	const quote = await panel.locator('blockquote').first().textContent();
	await button('Accept').click();
	await panel.getByText('Anchored passage').waitFor();
	assert.equal(await panel.locator('blockquote').first().textContent(), quote);
	assert.equal(await button('Accept').count(), 0);
	await button('Find a passage').click();
	const search = page.getByRole('searchbox');
	await search.fill('first light');
	await search.press('Enter');
	await page.getByRole('radio').check();
	assert.equal(await button('Already anchored').count(), 1);
	await page.reload();
	await button('Dismiss').click();
	await panel.getByText('No anchor for this sentence.').waitFor();
	await button(/Eight days/).click();
	await panel.getByText('Anchored passage').waitFor();
	await button(/By dawn/).click();
	await panel.getByText('No anchor for this sentence.').waitFor();
});

test('tsom: review several anchors, a finding and an answer without accepting a suggestion', async t => {
	const out = join(made.tsom, '../../evidence');
	writeSamples(made, out);
	const page = await browser.newPage({ offline: true });
	t.after(() => page.close());
	await page.goto(pathToFileURL(join(out, 'manuscript.html')).href);
	const panel = page.getByRole('complementary', { name: 'Evidence' });
	await page.getByRole('button', { name: /Eight days/ }).click();
	assert.deepEqual(await panel.locator('[data-standing]').allTextContents(), ['verified', 'inference']);
	assert.equal(await panel.getByRole('button', { name: 'Accept' }).count(), 0);
	assert.equal(await panel.locator('.ds-finding').count(), 1);
	assert.equal(await panel.locator('.ds-refusal blockquote').count(), 1);
	assert.equal(await panel.locator('.ds-answer').count(), 1);
	for (const colorScheme of ['light', 'dark']) {
		await page.emulateMedia({ colorScheme });
		for (const width of [320, 768, 1056, 1280]) {
			await page.setViewportSize({ width, height: 820 });
			assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
			assert.ok(await panel.evaluate(el => el.scrollWidth <= el.clientWidth));
		}
	}
	await page.getByRole('button', { name: /By dawn/ }).click();
	await panel.getByText('Suggested passage').waitFor();
});

test('search: the writer requests a search, compares exact passages and confirms a single anchor', async t => {
	const out = join(made.tsom, '../../citing');
	writeSamples(made, out);
	const page = await browser.newPage({ offline: true });
	t.after(() => page.close());
	page.setDefaultTimeout(4000);
	await page.goto(pathToFileURL(join(out, 'cite.html')).href);
	const field = page.getByRole('searchbox');
	const options = page.getByRole('radio');
	const add = page.getByRole('button', { name: 'Add anchor' });
	await field.fill('landing');
	assert.equal(await options.count(), 0);
	assert.ok(await add.isDisabled());
	await field.press('Enter');
	await page.getByText('Searching…').waitFor();
	await options.first().waitFor();
	assert.equal(await options.count(), 2);
	assert.deepEqual(await page.locator('.ds-passage-text mark').allTextContents(), ['landing', 'landing']);
	assert.ok(await add.isDisabled());
	await options.first().focus();
	await page.keyboard.press('Space');
	await page.keyboard.press('ArrowDown');
	assert.ok(await options.last().isChecked());
	assert.equal(await page.locator('.ts-evidence blockquote').count(), 0);
	for (const colorScheme of ['light', 'dark']) {
		await page.emulateMedia({ colorScheme });
		for (const width of [320, 768, 1280]) {
			await page.setViewportSize({ width, height: 800 });
			assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
		}
	}
	await page.setViewportSize({ width: 320, height: 800 });
	const target = await page.getByText('By dawn, the lower landing was under water.').boundingBox();
	assert.ok(target.y < (await field.boundingBox()).y);
	const quote = await page.locator('.ds-passage-text').last().textContent();
	await add.click();
	assert.ok(await options.last().evaluate(el => el === document.activeElement));
	assert.equal(await page.locator('.ts-evidence blockquote').first().textContent(), quote);
	assert.ok(await add.isDisabled());
	await field.fill('absent');
	assert.equal(await options.count(), 0);
	await page.getByRole('button', { name: 'Search', exact: true }).click();
	assert.ok(await field.evaluate(el => el === document.activeElement));
	await page.getByText('No matching passages.').waitFor();
	await page.getByRole('button', { name: 'Clear search' }).click();
	assert.ok(await field.evaluate(el => el === document.activeElement));
	assert.equal(await field.inputValue(), '');
	await field.fill('river');
	await field.press('Enter');
	await page.getByRole('button', { name: 'Clear search' }).click();
	assert.equal(await field.inputValue(), '');
	await field.fill('landing');
	await page.waitForTimeout(700);
	assert.equal(await options.count(), 0);
	assert.equal(await page.locator('.ts-evidence blockquote').first().textContent(), quote);
	await page.getByLabel('Simulate a failed search').check();
	await field.press('Enter');
	await page.getByRole('alert').waitFor();
	await page.getByLabel('Simulate a failed search').uncheck();
	await page.getByRole('button', { name: 'Try again' }).click();
	assert.ok(await field.evaluate(el => el === document.activeElement));
	await field.press('Tab');
	await options.first().waitFor();
	assert.ok(await page.getByRole('button', { name: 'Clear search' }).evaluate(el => el === document.activeElement));
	assert.ok(await add.isDisabled());
	await options.last().check();
	assert.ok(await page.getByRole('button', { name: 'Already anchored' }).isDisabled());
	await page.getByRole('button', { name: /Remove anchor/ }).click();
	assert.equal(await page.locator('.ts-evidence blockquote').count(), 0);
	assert.ok(await add.isEnabled());
});

test('yidam: filter the related nodes in place without losing the evidence', async t => {
	const out = join(made.yidam, '../../filtering');
	writeSamples(made, out);
	const page = await browser.newPage({ offline: true, viewport: { width: 320, height: 800 } });
	t.after(() => page.close());
	page.setDefaultTimeout(3000);
	await page.goto(pathToFileURL(join(out, 'corpus.html')).href);
	const filter = page.getByRole('searchbox', { name: 'Filter related nodes' });
	await filter.fill('QUESTIONS/');
	assert.equal(await page.locator('[data-ds-card]').count(), 1);
	assert.deepEqual(await page.locator('[data-ds-card] mark').allTextContents(), ['questions/']);
	assert.equal(await filter.evaluate(el => getComputedStyle(el).fontSize), '16px');
	await filter.fill(' .MD ');
	assert.deepEqual(await page.locator('[data-ds-card] mark').allTextContents(), ['.md', '.md']);
	await filter.fill('[');
	assert.equal(await page.locator('[data-ds-card]').count(), 0);
	await filter.fill('absent');
	await page.getByText('No matching nodes.').waitFor();
	await page.getByText('Evidence from the north bank').waitFor();
	await page.getByRole('button', { name: 'Clear filter' }).click();
	assert.ok(await filter.evaluate(el => el === document.activeElement));
	assert.equal(await filter.inputValue(), '');
	assert.equal(await page.locator('[data-ds-card]').count(), 2);
	assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});

test('tsom: return to the chosen sentence with a new anchor and keep the other sentence intact', async t => {
	const out = join(made.tsom, '../../return-from-citation');
	writeSamples(made, out);
	const page = await browser.newPage({ offline: true });
	t.after(() => page.close());
	page.setDefaultTimeout(3000);
	await page.goto(pathToFileURL(join(out, 'manuscript.html')).href);
	await page.getByRole('button', { name: /Eight days/ }).click();
	await page.getByText('Find a passage').click();
	assert.equal(await page.locator('.ts-cite-target p').textContent(), 'Eight days separated the two peaks.');
	const search = page.getByRole('searchbox');
	await search.fill('eight days');
	await search.press('Enter');
	await page.getByRole('radio').check();
	assert.equal(await page.getByRole('button', { name: 'Already anchored' }).count(), 1);
	await search.fill('river');
	await search.press('Enter');
	await page.getByRole('radio').check();
	await page.getByRole('button', { name: 'Add anchor' }).click();
	await page.getByRole('button', { name: 'Back to sentence' }).click();
	assert.equal(await page.locator(':focus').textContent(), 'Eight days separated the two peaks.');
	await page.getByText('The river rose again on 20 May.').waitFor();
	await page.getByRole('button', { name: /By dawn/ }).click();
	await page.getByText('Suggested passage').waitFor();
	assert.equal(await page.getByText('The river rose again on 20 May.').count(), 0);
});
