// Browser checks for Hero B+ and its integration, in real Chrome (muted). Needs the site served on :8810.
//   npm run test:browser
import { launch } from '../../scripts/pw.mjs';
import assert from 'node:assert/strict';

const BASE = process.env.BASE || 'http://localhost:8810/';
const results = [];
const check = async (name, fn) => {
  try { await fn(); results.push(['ok', name]); } catch (e) { results.push(['FAIL', name, e.message]); }
};

const b = await launch();
const errors = [];
const page = async (opts = {}) => {
  const ctx = await b.newContext({ viewport: opts.viewport || { width: 1440, height: 900 }, reducedMotion: opts.reduced ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push(`${opts.label || 'page'}: ${e.message}`));
  return p;
};
const rect = (p, sel) => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, sel);
const near = (a, b2, tol, what) => {
  for (const k of ['x', 'y', 'w', 'h']) assert.ok(Math.abs(a[k] - b2[k]) <= tol, `${what}: ${k} ${a[k].toFixed(2)} vs ${b2[k].toFixed(2)}`);
};

for (const [label, viewport] of [['desktop', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844 }]]) {
  const p = await page({ viewport, label });
  await p.goto(BASE + 'index.html', { waitUntil: 'networkidle' });
  await p.waitForTimeout(5200); // the intro plays: blink, open, type

  await check(`${label}: after the intro, the nav reads as ink on the amber poster`, async () => {
    const nav = await p.evaluate(() => ({ l: document.body.dataset.navL, color: getComputedStyle(document.querySelector('.nav__mark')).color }));
    assert.equal(nav.l, 'amber'); assert.equal(nav.color, 'rgb(13, 10, 2)');
  });

  await check(`${label}: the replica editor and caret match the real ones to the pixel when hello pins`, async () => {
    await p.evaluate(() => scrollTo(0, document.getElementById('hello').offsetTop));
    await p.waitForTimeout(600);
    near(await rect(p, '.hx__hello .editor'), await rect(p, '#hello .editor'), 1, 'editor');
    near(await rect(p, '.hx__hello .caret'), await rect(p, '#hello .caret'), 1, 'caret');
    near(await rect(p, '.hx__hello .hello__title'), await rect(p, '#hello .hello__title'), 1, 'title');
    const stuck = await p.evaluate(() => document.getElementById('hello').classList.contains('is-stuck'));
    assert.ok(stuck, 'hello stage is visible once pinned');
  });

  await check(`${label}: the amber actor sits on the caret at the hand-off`, async () => {
    const a = await rect(p, '#actor'), c = await rect(p, '#hello .caret');
    assert.ok(Math.abs(a.x - c.x) <= 2 && Math.abs(a.y - c.y) <= 2, `actor ${a.x},${a.y} caret ${c.x},${c.y}`);
  });

  await check(`${label}: typing works after scrolling through the shot`, async () => {
    if (label === 'mobile') await p.click('#hello .editor__code'); else for (const k of 'pri') await p.keyboard.press(k);
    await p.waitForTimeout(100);
    const t = await p.evaluate(() => document.querySelector('#hello .typed').textContent);
    assert.equal(t, 'pri');
    await p.waitForTimeout(200);
    const mirrored = await p.evaluate(() => { scrollTo(0, document.getElementById('hello').offsetTop - 5); return new Promise(r => setTimeout(() => r(document.querySelector('.hx__hello .typed').textContent), 300)); });
    assert.equal(mirrored, 'pri', 'scrolling back up shows what you typed');
  });
  await p.context().close();
}

await check('Begin plays the shot to the editor', async () => {
  const p = await page({ label: 'begin' });
  await p.goto(BASE + 'index.html', { waitUntil: 'networkidle' });
  await p.waitForTimeout(4200);
  await p.click('.hx__go');
  await p.waitForTimeout(5000);
  const { y, top } = await p.evaluate(() => ({ y: scrollY, top: document.getElementById('hello').offsetTop }));
  assert.ok(Math.abs(y - top) < 4, `scrolled to ${y}, hello at ${top}`);
  await p.context().close();
});

await check('reduced motion: no zoom, the poster fades, the editor is there', async () => {
  const p = await page({ reduced: true, label: 'reduced' });
  await p.goto(BASE + 'index.html', { waitUntil: 'networkidle' });
  await p.waitForTimeout(800);
  const at0 = await p.evaluate(() => ({ letters: [...document.querySelectorAll('.hx__w span')].every(s => getComputedStyle(s).opacity !== '0'), lede: +getComputedStyle(document.querySelector('.hx__lede')).opacity }));
  assert.ok(at0.letters, 'title fully set at once'); assert.equal(at0.lede, 1);
  await p.evaluate(() => scrollTo(0, document.getElementById('top').offsetHeight * 0.45));
  await p.waitForTimeout(400);
  const mid = await p.evaluate(() => ({ tf: document.querySelector('.hx__poster').style.transform, op: +document.querySelector('.hx__poster').style.opacity }));
  assert.equal(mid.tf, '', 'poster never scales'); assert.ok(mid.op < 1, 'poster fades instead');
  await p.context().close();
});

await check('a full scroll of the story raises no page errors', async () => {
  const p = await page({ label: 'scroll' });
  await p.goto(BASE + 'index.html', { waitUntil: 'networkidle' });
  await p.evaluate(async () => { const H = document.documentElement.scrollHeight; for (let y = 0; y < H; y += 300) { scrollTo(0, y); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); } });
  await p.waitForTimeout(300);
  await p.context().close();
  assert.deepEqual(errors, []);
});

await b.close();
for (const r of results) console.log(r[0].padEnd(4), r[1], r[2] ? `\n     ${r[2]}` : '');
const failed = results.filter(r => r[0] === 'FAIL').length;
console.log(`\n${results.length - failed}/${results.length} browser checks pass`);
process.exit(failed ? 1 : 0);
