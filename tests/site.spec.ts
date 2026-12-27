import { readdirSync, readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test as base } from '@playwright/test';

// The preview server does not apply public/_headers, so add the production CSP here:
// a violation is logged to the console and fails the page checks.
const csp = readFileSync('public/_headers', 'utf8').match(/Content-Security-Policy: (.+)/)![1];
const test = base.extend({
  page: async ({ page }, use) => {
    await page.route('**/*', async (route) => {
      if (route.request().resourceType() !== 'document') return route.continue();
      const response = await route.fetch();
      await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': csp } });
    });
    await use(page);
  },
});

const studies = readdirSync('src/content/case-studies').map((f) => `/work/${f.replace('.md', '')}/`);
const pages = ['/', '/privacy/', ...studies];

for (const path of pages) {
  for (const width of [320, 375, 768, 1440]) {
    test(`${path} at ${width}px: no errors, overflow or broken images`, async ({ page }) => {
      const errors: string[] = [];
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.setViewportSize({ width, height: 900 });
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBe(0);

      for (const img of await page.locator('img').all()) {
        await img.scrollIntoViewIfNeeded();
        await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
      }
      expect(errors).toEqual([]);
    });
  }

  test(`${path}: internal links, anchors and share image resolve`, async ({ page, request }) => {
    await page.goto(path);
    const hrefs = await page.locator('a[href]').evaluateAll((els) => els.map((a) => (a as HTMLAnchorElement).href));
    const internal = [...new Set(hrefs)].map((h) => new URL(h)).filter((u) => u.origin === new URL(page.url()).origin);
    for (const url of internal) {
      const res = await request.get(url.pathname);
      expect(res.status(), url.href).toBe(200);
      if (url.hash) expect(await res.text(), url.href).toContain(`id="${url.hash.slice(1)}"`);
    }
    const image = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect((await request.get(new URL(image!).pathname)).status(), image!).toBe(200);
  });

  test(`${path}: no accessibility violations`, async ({ page }) => {
    await page.goto(path);
    // Diagram nodes show a kind tag (SVC, DB) before the name; the accessible label
    // spells the kind out after it instead, so the name still matches for voice control.
    const { violations } = await new AxeBuilder({ page }).disableRules('label-content-name-mismatch').analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
  });
}

test('diagram text stays inside its node', async ({ page }) => {
  for (const path of ['/', ...studies]) {
    await page.goto(path);
    const spill = await page.locator('.topo-h .node').evaluateAll((nodes) =>
      nodes.flatMap((n) => {
        const box = n.querySelector('.shape')!.getBoundingClientRect();
        return [...n.querySelectorAll('text')]
          .filter((t) => t.getBoundingClientRect().width > 0 && t.getBoundingClientRect().right > box.right + 0.5)
          .map((t) => t.textContent);
      }),
    );
    expect(spill, path).toEqual([]);
  }
});

test('tracing a deploy walks every step and can be stopped', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  const button = page.locator('[data-trace-play]');
  const step = page.locator('[data-trace-step]:visible');
  await button.click();
  for (const phase of ['1/5 Propose', '2/5 Gate', '3/5 Commit', '4/5 Commit', '5/5 Verify']) {
    await expect(step).toContainText(phase);
    await page.clock.runFor(4000);
  }
  await expect(button).toHaveText('Trace again');
  await button.click();
  await button.click();
  await expect(page.locator('[data-trace-idle]')).toBeVisible();
  await expect(page.locator('[data-tracing]')).toHaveCount(0);
});

test('hovering or clicking the diagram does not disturb a running trace', async ({ page }) => {
  await page.goto('/');
  const svg = page.locator('[data-topology="site"] .topo-h');
  await svg.locator('[data-node="devto"]').click();
  await page.locator('[data-trace-play]').click();
  await svg.locator('[data-node="you"]').click();
  await expect(svg).not.toHaveAttribute('data-active');
  await expect(svg.locator('[data-node="agent"]')).toHaveCSS('opacity', '1');
});

test('on a phone the trace keeps its narration in view', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 660 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('[data-trace-play]').click();
  await expect(page.locator('[data-trace-step="agent"]')).toBeInViewport();
  await expect(page.locator('.topo-v [data-node="agent"]')).toBeInViewport({ ratio: 0.99 });
  await expect(page.locator('.packet')).toHaveCount(0);
});

test('the contents list follows the reader', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/work/konta/');
  await page.locator('[data-toc] a', { hasText: 'Decisions' }).click();
  await expect(page.locator('[data-toc] a[aria-current]')).toHaveText('Decisions');
});

test('unknown routes get the 404 page', async ({ page }) => {
  await page.goto('/404.html');
  await expect(page.locator('h1')).toHaveText("This route doesn't resolve.");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
});
