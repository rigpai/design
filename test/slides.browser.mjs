import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { bundles, PARENT } from './setup.mjs';

const deck = pathToFileURL(join(bundles()[PARENT], 'guidelines/slides.html'));

test('RigpAI slides work offline, fit the screen and print one per page', async (t) => {
	const browser = await chromium.launch({ channel: 'chrome' });
	t.after(() => browser.close());
	const page = await browser.newPage({ offline: true });
	const current = page.locator('section.current');
	for (const theme of ['light', 'dark']) {
		await page.goto(theme === 'dark' ? deck.href + '?theme=dark' : deck.href);
		await page.evaluate(() => document.fonts.ready);
		assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
		assert.equal(await page.locator('section').count(), 10);
		for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
			await page.setViewportSize(viewport);
			await page.keyboard.press('Home');
			for (let i = 1; i <= 10; i++) {
				assert.equal(await page.locator('output').textContent(), i + ' / 10');
				assert.equal(await page.locator('section:visible').count(), 1);
				const { width, height } = await current.boundingBox();
				assert.ok(width > 0 && width <= viewport.width && Math.abs(height - width * 9 / 16) < 1);
				const overflow = await current.evaluate((slide) =>
					slide.scrollHeight > slide.clientHeight || slide.scrollWidth > slide.clientWidth);
				assert.equal(overflow, false, 'overflow on slide ' + i);
				for (const image of await current.locator('img:visible').all()) {
					assert.equal(await image.getAttribute('class'), theme);
					assert.ok(await image.evaluate((img) => img.naturalWidth > 0));
				}
				await page.keyboard.press('ArrowRight');
			}
		}
		await page.keyboard.press('ArrowLeft');
		assert.equal(await current.locator('h2').textContent(), 'Link previews');
		const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
		assert.equal(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length, 10);
		await page.keyboard.press('t');
		assert.equal(await page.locator('html').getAttribute('data-theme'), theme === 'light' ? 'dark' : 'light');
	}
});
