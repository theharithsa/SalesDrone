// Run only against the isolated pre-production demo. No saved login or provider URLs.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { preproduction } from '../functions/src/preproduction.js';

const sha = process.argv[2];
assert.match(sha ?? '', /^[a-f0-9]{40}$/);
const origin = preproduction.origin;
const current = async () => {
  const meta = await fetch(origin + '/version.json?verify=' + sha, { redirect: 'error' }).then(r => r.json());
  assert.equal(meta.commit, sha);
  assert.equal(meta.environment, 'pre-production');
};
await current();
// Optional local test tool. Use an existing Playwright installation with both engines.
const { chromium, webkit } = createRequire(import.meta.url)('playwright-core');
const output = 'test-results/calendar-' + sha.slice(0, 8);
await mkdir(output, { recursive: true });
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch(engine === chromium && process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH } : {});
  try {
    for (const [width, height] of [[390,844],[844,390],[1440,900],[320,620]]) {
      const touch = width < 1000;
      const page = await browser.newPage({ viewport: {width, height}, hasTouch: touch, isMobile: touch,
        serviceWorkers: 'block', colorScheme: width === 320 ? 'dark' : 'light' });
      const errors = [];
      page.on('pageerror', e => errors.push(e.name));
      const button = name => page.getByRole('button', { name, exact: true }).first();
      try {
        await page.goto(origin, { waitUntil: 'domcontentloaded' });
        await page.locator('.demo-button').first().click();
        await page.locator('.demo-banner').first().waitFor();
        const menu = page.locator('[aria-label="Open navigation"]').first();
        if (await menu.isVisible()) await menu.click();
        await page.locator('.sidebar .nav-item[aria-label="Calendar"]:visible').first().click();
        const tab = page.locator('.calendar-view-buttons');
        await tab.waitFor();
        assert.equal(await button('Download .ics').isDisabled(), true);
        const view = async name => {
          const control = tab.getByRole('button', { name, exact:true });
          await control.press('Enter');
          await page.locator('.calendar-content:not(:has(.loading))').first().waitFor();
          assert.equal(await control.getAttribute('aria-pressed'), 'true');
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
          assert.equal(await page.locator('.calendar-notice [role=alert], div.calendar-notice').count(), 0);
        };
        await view('Agenda');
        const event = page.locator('.calendar-event').first();
        await event.waitFor();
        await event.press('Enter');
        const taskDialog = page.getByRole('dialog').first();
        await taskDialog.waitFor();
        await page.keyboard.press('Escape');
        await taskDialog.waitFor({ state: 'hidden' });
        await page.waitForFunction(() => document.activeElement?.classList.contains('calendar-event'));
        await view('Month');
        const selected = page.locator('.calendar-month button[aria-pressed=true]');
        const day = (await selected.getAttribute('aria-label')).split(/, \d+ tasks loaded/)[0];
        for (const mode of ['Day','Week','Agenda','Month']) await view(mode);
        assert.equal((await selected.getAttribute('aria-label')).split(/, \d+ tasks loaded/)[0], day);
        await button('Subscribe').press('Enter');
        const dialog = page.getByRole('dialog').filter({ hasText: 'Preview only' });
        await dialog.waitFor();
        assert.equal(await dialog.getByText('Create private link', { exact: true }).count(), 0);
        // Wait for the entrance transition before measuring or capturing the sheet.
        await dialog.evaluate(async el => {
          await document.fonts.ready;
          await Promise.allSettled(el.getAnimations({ subtree: true })
            .filter(a => a.effect?.getComputedTiming().endTime !== Infinity)
            .map(a => a.finished));
        });
        await page.screenshot({ animations: 'disabled', path: output + '/' + engine.name() + '-' + width + '.png' });
        const close = dialog.locator('.form-footer button').first();
        await close.scrollIntoViewIfNeeded();
        await close.click({ trial: true });
        const box = await close.boundingBox();
        assert.ok(box && box.y >= -1 && box.x >= -1 && box.y + box.height <= height + 1
          && box.x + box.width <= width + 1, 'Close control is clipped');
        await page.keyboard.press('Escape');
        await dialog.waitFor({ state:'hidden' });
        await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Subscribe');
        assert.deepEqual(errors, []);
        console.log(engine.name(), width, height, 'passed');
      } finally { await page.close(); }
    }
  } finally { await browser.close(); }
}
await current();
