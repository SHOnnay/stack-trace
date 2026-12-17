// Browser checks for the whole story: transition continuity (forward, reverse, rapid), mobile readability,
// state preservation and nav contrast, in real Chrome (muted). Needs the site served on :8810.
//   npm run test:browser
import { launch } from '../../scripts/pw.mjs';
import assert from 'node:assert/strict';

const BASE = process.env.BASE || 'http://localhost:8810/';
const results = [];
const check = async (name, fn) => {
  try { await fn(); results.push(['ok', name]); } catch (e) { results.push(['FAIL', name, e.message]); }
};
const DESKTOP = { width: 1440, height: 900 }, MOBILE = { width: 390, height: 844 };
const b = await launch();
const errors = [];
const open = async (viewport = DESKTOP, label = 'page', url = 'index.html?at=hero:0') => {
  const ctx = await b.newContext({ viewport, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push(`${label}: ${e.message}`));
  await p.goto(BASE + url, { waitUntil: 'networkidle' });
  await p.waitForFunction(() => document.documentElement.dataset.ready === '1');
  await p.waitForTimeout(300);
  return p;
};
const frames = (p, n = 2) => p.evaluate(n => new Promise(r => { const f = k => k ? requestAnimationFrame(() => f(k - 1)) : r(); f(n); }), n);

// Walks the page in small steps and records where the amber actor is. A transition is continuous when the
// actor never teleports: between two steps of `step` px it may move at most `max` px (centre), unless hidden.
async function walk(p, from, to, step) {
  return p.evaluate(async ([from, to, step]) => {
    const out = [], dir = Math.sign(to - from), a = document.getElementById('actor');
    const raf = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    for (let y = from; dir > 0 ? y <= to : y >= to; y += dir * step) {
      scrollTo(0, y); await raf();
      const r = a.getBoundingClientRect(), o = +getComputedStyle(a).opacity;
      const ch = [...document.querySelectorAll('main > section')].filter(s => s.getBoundingClientRect().top <= 1).pop()?.id;
      out.push({ y, x: r.x + r.width / 2, cy: r.y + r.height / 2, w: r.width, h: r.height, o, ch });
    }
    return out;
  }, [from, to, step]);
}
const jumps = (trail, max) => {
  const bad = [];
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1], c = trail[i];
    if (a.o < 0.05 || c.o < 0.05) continue; // the actor may vanish into a scene and reappear elsewhere
    const d = Math.hypot(c.x - a.x, c.cy - a.cy);
    // a caret typing along a line (or returning to the start of the next) is meant to hop; anything else is a teleport
    const typing = Math.abs(c.cy - a.cy) <= 5 * Math.max(a.h, c.h) && Math.abs(c.w - a.w) < 2 && Math.abs(c.h - a.h) < 2;
    if (d > max && !typing) bad.push(`${a.ch}→${c.ch} at y=${c.y}: ${d.toFixed(0)}px`);
  }
  return bad;
};

for (const [label, vp, max] of [['desktop', DESKTOP, 260], ['mobile', MOBILE, 160]]) {
  const p = await open(vp, `walk-${label}`);
  const H = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  const step = Math.round(vp.height / 30);
  const fwd = await walk(p, 0, H, step);
  await check(`${label}: the actor travels continuously through every chapter, scrolling down`, () => {
    const bad = jumps(fwd, max); assert.deepEqual(bad, [], bad.slice(0, 6).join('; '));
  });
  const back = await walk(p, H, 0, step);
  await check(`${label}: ...and scrolling back up`, () => {
    const bad = jumps(back, max); assert.deepEqual(bad, [], bad.slice(0, 6).join('; '));
  });
  await check(`${label}: going down and coming back puts the actor in the same place`, () => {
    const at = new Map(fwd.map(s => [s.y, s]));
    const off = back.filter(s => at.has(s.y)).filter(s => { const f = at.get(s.y); return f.o > 0.05 && s.o > 0.05 && Math.hypot(f.x - s.x, f.cy - s.cy) > 3; });
    assert.ok(off.length <= Math.ceil(back.length * 0.01), `${off.length} positions differ, e.g. y=${off[0]?.y} (${off[0]?.ch})`);
  });
  await p.context().close();
}

// Scroll-pure chapters must look the same at a position however you got there: straight from a fresh load,
// after scrolling past and back, or after a rapid fling. Compared as pixels, with a small allowance for the
// living parts (idle caret blink, flood noise).
const diffPng = async (p, a, c) => p.evaluate(async ([a, c]) => {
  const img = async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); return i; };
  const [A, C] = await Promise.all([img(a), img(c)]);
  const cv = new OffscreenCanvas(A.width, A.height), x = cv.getContext('2d', { willReadFrequently: true });
  x.drawImage(A, 0, 0); const da = x.getImageData(0, 0, A.width, A.height).data;
  x.clearRect(0, 0, A.width, A.height); x.drawImage(C, 0, 0); const dc = x.getImageData(0, 0, A.width, A.height).data;
  let n = 0; for (let i = 0; i < da.length; i += 4) if (Math.abs(da[i] - dc[i]) + Math.abs(da[i + 1] - dc[i + 1]) + Math.abs(da[i + 2] - dc[i + 2]) > 48) n++;
  return n / (da.length / 4);
}, [a.toString('base64'), c.toString('base64')]);
const POS = [['lean', 0.5], ['incident', 0.95], ['trace', 0.03], ['trace', 0.5], ['climb', 0.42], ['climb', 0.8], ['close', 0.45], ['close', 0.95]];
{
  // ?still holds the clock-driven living details (the alarm's heartbeat), so only scroll state is compared
  const fresh = await open(DESKTOP, 'fresh', 'index.html?still&at=hero:0');
  const travelled = await open(DESKTOP, 'travelled', 'index.html?still&at=hero:0');
  const H = await travelled.evaluate(() => document.documentElement.scrollHeight);
  for (const [ch, at] of POS) {
    await fresh.evaluate(([c, a]) => window.__goTo(c, a), [ch, at]); await fresh.waitForTimeout(700);
    const y = await fresh.evaluate(() => scrollY);
    const shotA = await fresh.screenshot();
    // rapid: fling to the bottom and back without waiting for frames, then settle on the same position
    await travelled.evaluate(async ([y, H]) => {
      for (let i = 0; i < 6; i++) { scrollTo(0, H); await new Promise(r => setTimeout(r, 16)); scrollTo(0, 0); await new Promise(r => setTimeout(r, 16)); }
      for (let s = H; s > y; s -= 900) scrollTo(0, s); // reverse in large jumps
      scrollTo(0, y);
    }, [y, H]);
    await travelled.waitForTimeout(700);
    const shotB = await travelled.screenshot();
    const d = await diffPng(fresh, shotA, shotB);
    if (process.env.SHOTS && d >= 0.01) { const fs = await import('node:fs'); fs.writeFileSync(`${process.env.SHOTS}/${ch}-${at}-fresh.png`, shotA); fs.writeFileSync(`${process.env.SHOTS}/${ch}-${at}-travelled.png`, shotB); }
    await check(`${ch} ${at}: same picture after a fresh load and after rapid/reverse scrolling (${(d * 100).toFixed(2)}% differ)`, () => {
      assert.ok(d < 0.01, `${(d * 100).toFixed(2)}% of pixels differ`);
    });
  }
  await fresh.context().close(); await travelled.context().close();
}

// Mobile readability: no sideways scroll anywhere, visible DOM text at a readable size, tap targets that fit a thumb.
{
  const p = await open(MOBILE, 'mobile-read');
  const stops = [['hero', 0.02], ['hello', 0.4], ['flood', 0.6], ['lean', 0.6], ['incident', 0.7], ['trace', 0.6], ['climb', 0.6], ['close', 0.5], ['close', 0.98]];
  const small = [], wide = [];
  for (const [ch, at] of stops) {
    await p.evaluate(([c, a]) => window.__goTo(c, a), [ch, at]); await frames(p, 4);
    const r = await p.evaluate(() => {
      const w = document.documentElement.scrollWidth > innerWidth + 1;
      const tiny = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n; (n = walker.nextNode());) {
        if (!n.textContent.trim()) continue;
        const el = n.parentElement, cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || el.closest('[aria-hidden="true"]')) continue;
        const rc = el.getBoundingClientRect();
        if (rc.bottom < 0 || rc.top > innerHeight || rc.width === 0) continue;
        let o = 1; for (let e = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity;
        if (o < 0.5) continue;
        if (parseFloat(cs.fontSize) < 12) tiny.push(`${el.className || el.tagName}: ${cs.fontSize} "${n.textContent.trim().slice(0, 20)}"`);
      }
      return { w, tiny };
    });
    if (r.w) wide.push(`${ch} ${at}`);
    for (const t of r.tiny) small.push(`${ch} ${at} ${t}`);
  }
  await check('mobile: nothing scrolls sideways', () => assert.deepEqual(wide, []));
  await check('mobile: every visible line of text is at least 12px', () => assert.deepEqual([...new Set(small)], [], [...new Set(small)].slice(0, 6).join('; ')));
  await check('mobile: nav and primary controls are at least 24px tall and wide', async () => {
    await p.evaluate(() => scrollTo(0, 0)); await frames(p);
    const bad = await p.evaluate(() => [...document.querySelectorAll('.nav a, .nav button, .btn, .editor__skip')].filter(e => {
      const r = e.getBoundingClientRect(); return r.width && getComputedStyle(e).display !== 'none' && (r.width < 24 || r.height < 24);
    }).map(e => `${e.className || e.textContent}: ${e.getBoundingClientRect().width.toFixed(0)}×${e.getBoundingClientRect().height.toFixed(0)}`));
    assert.deepEqual(bad, []);
  });
  await p.context().close();
}

// State preservation
await check('review: your answer stays revealed after scrolling away and back', async () => {
  const p = await open(DESKTOP, 'review');
  await p.evaluate(() => document.getElementById('review').scrollIntoView()); await p.waitForTimeout(400);
  await p.click('#review .diff__line[data-n]:not(.diff__line--ctx)');
  await p.waitForTimeout(300);
  const before = await p.evaluate(() => document.querySelector('#review .review__result').textContent.trim());
  assert.ok(before.length > 0, 'a result is shown');
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300);
  await p.evaluate(() => document.getElementById('review').scrollIntoView()); await p.waitForTimeout(300);
  assert.equal(await p.evaluate(() => document.querySelector('#review .review__result').textContent.trim()), before);
  await p.context().close();
});
await check('roadmap: a ticked check survives a reload', async () => {
  const p = await open(DESKTOP, 'roadmap', 'roadmap.html');
  await p.evaluate(() => localStorage.clear()); await p.reload({ waitUntil: 'networkidle' });
  const box = p.locator('details[open] input[type="checkbox"]').first();
  await box.check();
  await p.reload({ waitUntil: 'networkidle' });
  assert.ok(await p.locator('details[open] input[type="checkbox"]').first().isChecked(), 'still ticked');
  await p.evaluate(() => localStorage.clear());
  await p.context().close();
});
await check('a fling to the end and back leaves no amber nav chips behind (close and hero own them only on screen)', async () => {
  const p = await open(DESKTOP, 'fling');
  await p.evaluate(() => window.__goTo('lean', 0.5)); await p.waitForTimeout(400);
  const y = await p.evaluate(() => scrollY);
  await p.evaluate(async y => { const H = document.documentElement.scrollHeight; for (const t of [H, 0, H]) { scrollTo(0, t); await new Promise(r => setTimeout(r, 16)); } scrollTo(0, y); }, y);
  await p.waitForTimeout(500);
  assert.deepEqual(await p.evaluate(() => [document.body.dataset.navL, document.body.dataset.navR]), [undefined, undefined]);
  await p.context().close();
});
await check('reloading mid-story restores the same scene (scroll-pure)', async () => {
  const p = await open(DESKTOP, 'reload', 'index.html');
  await p.evaluate(() => window.__goTo('trace', 0.6)); await p.waitForTimeout(500);
  const a = await p.evaluate(() => ({ y: scrollY, pr: window.__chapters.trace.p }));
  await p.reload({ waitUntil: 'networkidle' });
  await p.waitForFunction(() => document.documentElement.dataset.ready === '1'); await p.waitForTimeout(600);
  const c = await p.evaluate(() => ({ y: scrollY, pr: window.__chapters.trace.p }));
  assert.ok(Math.abs(a.y - c.y) < 4 && Math.abs(a.pr - c.pr) < 0.01, `${JSON.stringify(a)} vs ${JSON.stringify(c)}`);
  await p.context().close();
});

// Nav contrast: the nav ink against the pixels actually behind it, sampled through the story.
for (const [label, vp] of [['desktop', DESKTOP], ['mobile', MOBILE]]) {
  const p = await open(vp, `nav-${label}`);
  const H = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  const low = [];
  for (let y = 0; y <= H; y += Math.round(vp.height * 0.5)) {
    await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(120);
    const sel = vp === MOBILE ? '.nav__mark' : '.nav__mark';
    const box = await p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }, sel);
    const png = await p.screenshot({ clip: box });
    const ratio = await p.evaluate(async ([s, sel]) => {
      const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode();
      const cv = new OffscreenCanvas(i.width, i.height), x = cv.getContext('2d'); x.drawImage(i, 0, 0);
      const d = x.getImageData(0, 0, i.width, i.height).data, hist = new Map();
      for (let k = 0; k < d.length; k += 4) { const key = (d[k] >> 3) << 10 | (d[k + 1] >> 3) << 5 | d[k + 2] >> 3; hist.set(key, (hist.get(key) || 0) + 1); }
      const bg = [...hist].sort((a, b) => b[1] - a[1])[0][0];
      const rgb = [(bg >> 10 & 31) * 8 + 4, (bg >> 5 & 31) * 8 + 4, (bg & 31) * 8 + 4];
      const ink = getComputedStyle(document.querySelector(sel)).color.match(/\d+/g).map(Number);
      const L = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const [a, b] = [L(rgb), L(ink)].sort((m, n) => n - m);
      return (a + 0.05) / (b + 0.05);
    }, [png.toString('base64'), sel]);
    if (ratio < 3) low.push(`y=${y}: ${ratio.toFixed(2)}`);
  }
  await check(`${label}: the nav logo keeps at least 3:1 contrast with what is behind it, all the way down`, () => assert.deepEqual(low, [], low.join('; ')));
  await p.context().close();
}

await check('no page errors in any of the above', () => assert.deepEqual(errors, []));
await b.close();
for (const r of results) console.log(r[0].padEnd(4), r[1], r[2] ? `\n     ${r[2]}` : '');
const failed = results.filter(r => r[0] === 'FAIL').length;
console.log(`\n${results.length - failed}/${results.length} transition checks pass`);
process.exit(failed ? 1 : 0);
