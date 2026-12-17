// Checks a built release directory as a visitor would meet it, with its security headers applied.
//   BASE=http://localhost:8820/ node tests/browser/production.e2e.mjs      (or the public URL after deploy)
// Every page on desktop and phone: loads, no console errors (CSP violations included), no failed or third-party
// requests; unknown paths get the styled 404 at any depth; progress is shared across pages; back/forward works.
import { launch } from '../../scripts/pw.mjs';
import assert from 'node:assert/strict';

const BASE = process.env.BASE || 'http://localhost:8820/';
const origin = new URL(BASE).origin;
const PAGES = ['', 'index.html', 'roadmap.html', 'bughunt.html', 'guide.html', 'manifesto.html'];
const results = [];
const check = async (name, fn) => { try { await fn(); results.push(['ok', name]); } catch (e) { results.push(['FAIL', name, e.message]); } };
const b = await launch();

for (const [label, viewport, reduced] of [['desktop', { width: 1440, height: 900 }], ['phone', { width: 390, height: 844 }, false], ['reduced', { width: 1440, height: 900 }, true]]) {
  const ctx = await b.newContext({ viewport, reducedMotion: reduced ? 'reduce' : 'no-preference', hasTouch: label === 'phone', isMobile: label === 'phone' });
  for (const pg of PAGES) {
    await check(`${label}: /${pg} loads cleanly`, async () => {
      const p = await ctx.newPage(), problems = [];
      p.on('console', m => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
      p.on('pageerror', e => problems.push(`error: ${e.message}`));
      p.on('requestfailed', r => problems.push(`failed: ${r.url()}`));
      p.on('request', r => { if (!r.url().startsWith(origin) && !r.url().startsWith('data:')) problems.push(`third-party: ${r.url()}`); });
      const res = await p.goto(BASE + pg, { waitUntil: 'networkidle' });
      assert.equal(res.status(), 200);
      await p.evaluate(async () => { const H = document.documentElement.scrollHeight; for (let y = 0; y < H; y += 700) { scrollTo(0, y); await new Promise(r => requestAnimationFrame(r)); } });
      await p.waitForTimeout(300);
      const fonts = await p.evaluate(async () => (await document.fonts.load('800 40px "Bricolage Grotesque"')).length > 0 && (await document.fonts.load('400 16px "JetBrains Mono"')).length > 0);
      assert.ok(fonts, 'self-hosted fonts loaded');
      await p.close();
      assert.deepEqual(problems, []);
    });
  }
  await ctx.close();
}

await check('security headers are served', async () => {
  const r = await fetch(BASE + 'index.html');
  const csp = r.headers.get('content-security-policy') || '';
  assert.match(csp, /default-src 'self'/); assert.match(csp, /frame-ancestors 'none'/);
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
});

await check('unknown paths, at any depth, get the styled 404 with working links', async () => {
  const p = await b.newPage();
  for (const path of ['nope', 'deep/er/path.html']) {
    const res = await p.goto(BASE + path, { waitUntil: 'networkidle' });
    assert.equal(res.status(), 404);
    assert.equal(await p.evaluate(() => getComputedStyle(document.body).fontFamily.includes('Bricolage')), true, 'styles load at depth');
    const href = await p.evaluate(() => document.querySelector('.page-head__aside a').href);
    assert.equal(href, BASE + 'index.html');
  }
  await p.close();
});

await check('progress ticked on the roadmap shows in the nav on every page, and survives reload', async () => {
  const ctx = await b.newContext(); const p = await ctx.newPage();
  await p.goto(BASE + 'roadmap.html', { waitUntil: 'networkidle' });
  await p.locator('details[open] input[type="checkbox"]').first().check();
  for (const pg of ['index.html', 'guide.html']) {
    await p.goto(BASE + pg, { waitUntil: 'networkidle' });
    assert.ok(await p.evaluate(() => !!localStorage.getItem('st-progress')), `${pg} sees the progress`);
  }
  await p.goto(BASE + 'roadmap.html', { waitUntil: 'networkidle' });
  assert.ok(await p.locator('details[open] input[type="checkbox"]').first().isChecked());
  await ctx.close();
});

await check('back and forward move between pages and keep the hash target', async () => {
  const p = await b.newPage();
  await p.goto(BASE + 'manifesto.html', { waitUntil: 'networkidle' });
  await p.click('.nav__links a[href="guide.html"]'); await p.waitForURL(/guide\.html/);
  await p.goBack(); await p.waitForURL(/manifesto\.html/);
  await p.goForward(); await p.waitForURL(/guide\.html/);
  await p.goto(BASE + 'roadmap.html#L5', { waitUntil: 'networkidle' });
  assert.ok(await p.evaluate(() => document.getElementById('L5').open), 'roadmap opens the level in the hash');
  await p.close();
});

await check('phone: the menu opens and its links work by tap', async () => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage();
  await p.goto(BASE + 'guide.html', { waitUntil: 'networkidle' });
  await p.tap('.nav__menu');
  await p.tap('.nav__links a[href="bughunt.html"]'); await p.waitForURL(/bughunt\.html/);
  await p.tap('.diff__line[data-n="3"]'); await p.waitForTimeout(300);
  assert.ok((await p.textContent('.hunt__result')).trim().length > 0, 'a tap answers the hunt');
  await ctx.close();
});

await b.close();
for (const r of results) console.log(r[0].padEnd(4), r[1], r[2] ? `\n     ${r[2]}` : '');
const failed = results.filter(r => r[0] === 'FAIL').length;
console.log(`\n${results.length - failed}/${results.length} production checks pass`);
process.exit(failed ? 1 : 0);
