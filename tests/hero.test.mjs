// Hero B+, the opening shot: its pure geometry (timeline, window, corridor of code frames, glyph picker)
// and its integration into the page (markup, the hand-off to Hello World, the nav on amber, links).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  SHOT, fullScale, zoomScale, windowRect, cameraZ, CORRIDOR_DEPTH, frames, REST_Z, REST_K, FRAME_GAP, SIDE,
  project, pickNearest, arc,
} from '../js/lib/shot.js';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const index = read('index.html');
const TARGET = 'print("hello, world")';

test('the shot timeline is ordered and lands before the hello chapter takes over', () => {
  for (const [k, v] of Object.entries(SHOT)) if (Array.isArray(v)) assert.ok(v[0] < v[1] && v[0] >= 0 && v[1] <= 1, k);
  assert.ok(SHOT.zoom[1] <= SHOT.travel[1], 'the window fills the screen before the camera stops');
  assert.ok(SHOT.travel[1] <= SHOT.pick[1], 'glyphs are chosen once the camera has (nearly) stopped');
  assert.ok(SHOT.pick[0] < SHOT.fly[0] && SHOT.fly[1] <= SHOT.land, 'every glyph has landed by the land beat');
  assert.ok(SHOT.land < 1, 'the real characters replace the flown ones inside the hero');
});

test('the window grows from the ink cursor until it covers the screen, at a steady exponential rate', () => {
  const ink = { w: 20, h: 40 }, W = 1440, H = 900;
  for (const O of [{ x: 1300, y: 300 }, { x: 100, y: 850 }, { x: 720, y: 450 }]) {
    const s = fullScale(ink, O, W, H), r = windowRect(ink, O, s);
    assert.ok(r.x <= 0 && r.y <= 0 && r.x + r.w >= W && r.y + r.h >= H, `covers the screen from ${O.x},${O.y}`);
    const c = windowRect(ink, O, 3);
    assert.ok(Math.abs(c.x + c.w / 2 - O.x) < 1e-9 && Math.abs(c.y + c.h / 2 - O.y) < 1e-9, 'centred on the cursor');
  }
  assert.equal(zoomScale(0, 80), 1);
  assert.ok(Math.abs(zoomScale(SHOT.zoom[1], 80) - 80) < 1e-9);
  assert.ok(Math.abs(zoomScale(1, 80) - 80) < 1e-9);
  let last = 0;
  for (let p = 0; p <= 1; p += 0.01) { const s = zoomScale(p, 80); assert.ok(s >= last - 1e-9); last = s; }
});

test('the camera decelerates to a stop and never moves backwards', () => {
  assert.equal(cameraZ(0), 0);
  assert.equal(cameraZ(SHOT.travel[1]), CORRIDOR_DEPTH);
  assert.equal(cameraZ(1), CORRIDOR_DEPTH);
  let last = -1, lastStep = Infinity;
  for (let p = SHOT.travel[0]; p <= SHOT.travel[1] + 1e-9; p += 0.02) {
    const z = cameraZ(p); assert.ok(z >= last); const step = z - last;
    if (last >= 0) { assert.ok(step <= lastStep + 1e-9, 'slows down'); lastStep = step; }
    last = z;
  }
});

test('the corridor is evenly spaced frames, one of them exactly where the camera stops', () => {
  const prog = Array.from({ length: 30 }, (_, i) => `line ${i}`), rest = Array.from({ length: 2 + 2 * SIDE }, (_, i) => `rest ${i}`);
  const f = frames(prog, rest);
  assert.deepEqual(f, frames(prog, rest), 'deterministic');
  for (let i = 1; i < f.length; i++) assert.ok(Math.abs(f[i].z - f[i - 1].z - FRAME_GAP) < 1e-9, 'even beat');
  const r = f.filter(x => x.rest);
  assert.equal(r.length, 1);
  assert.ok(Math.abs(r[0].z - REST_Z) < 1e-9);
  assert.ok(Math.abs(1 / (REST_Z - cameraZ(1)) - REST_K) < 1e-9, 'rest frame has the planned scale');
  assert.deepEqual(r[0].lines.map(l => l.text), rest.slice(0, 1).concat(rest.slice(1, 1 + SIDE), rest.slice(1 + SIDE, 1 + 2 * SIDE), rest.slice(-1)));
  assert.ok(f[0].z > 1, 'no frame starts on top of the camera');
  // the program is read in order across frames
  const seen = f.filter(x => !x.rest).flatMap(x => x.lines.map(l => l.text));
  assert.equal(seen[0], 'line 0'); assert.equal(seen[8], 'line 8');
});

test('the rest frame of the live hero holds every glyph of the first line', async () => {
  const src = read('js/story/hero.js');
  const rest = eval(src.match(/const REST = (\[[\s\S]*?\]);/)[1]);
  const pool = rest.join('');
  for (const ch of TARGET) if (ch !== ' ') assert.ok(pool.includes(ch), `rest frame lacks ${ch}`);
  const counts = {};
  for (const ch of TARGET) if (ch !== ' ') counts[ch] = (counts[ch] || 0) + 1;
  for (const [ch, n] of Object.entries(counts)) assert.ok(pool.split(ch).length - 1 >= n, `rest frame needs ${n}× ${ch}`);
});

test('glyph picker: every non-space character gets its own cell, the nearest one to its slot', () => {
  const cells = [];
  'print("hello, world") print("hello, world")'.split('').forEach((ch, i) => { if (ch !== ' ') cells.push({ ch, id: i, x: i * 10, y: i < 21 ? 0 : 500 }); });
  const slots = [...TARGET].map((_, j) => ({ x: j * 10, y: 10 }));
  const picks = pickNearest(TARGET, cells, slots);
  assert.equal(picks.length, TARGET.replace(/ /g, '').length);
  assert.equal(new Set(picks.map(p => p.cell.id)).size, picks.length, 'no cell used twice');
  for (const p of picks) assert.equal(p.cell.ch, p.ch);
  assert.ok(picks.every(p => p.cell.y === 0), 'nearest copy chosen');
  assert.ok(!picks.some(p => TARGET[p.j] === ' '));
});

test('projection and arcs behave', () => {
  assert.equal(project({ z: 1, x: 0, y: 0 }, 1, { x: 0, y: 0 }, 100), null, 'behind the camera is culled');
  const a = project({ z: 3, x: 1, y: 0 }, 1, { x: 50, y: 50 }, 100);
  assert.equal(a.k, 0.5); assert.equal(a.x, 100);
  const p0 = { x: 0, y: 0 }, p1 = { x: 10, y: 0 };
  assert.deepEqual(arc(p0, p1, { x: 5, y: -10 }, 0), p0);
  assert.deepEqual(arc(p0, p1, { x: 5, y: -10 }, 1), p1);
  assert.ok(arc(p0, p1, { x: 5, y: -10 }, 0.5).y < 0, 'bows toward the control point');
});

// ── integration ─────────────────────────────────────────────────────────────
test('hero markup: one h1, the poster, the canvas and the replica of the first editor', () => {
  const hero = index.slice(index.indexOf('data-ch="hero"'), index.indexOf('data-ch="hello"'));
  assert.equal((index.match(/<h1/g) || []).length, 1);
  assert.match(hero, /<h1 class="hx__w hx__w1" aria-label="Stack trace">/);
  for (const c of ['hx__iris', 'hx__poster', 'hx__cv', 'hx__hello', 'hx__lede']) assert.ok(hero.includes(c), c);
  assert.match(hero, /class="btn hx__go" href="#hello">Begin/);
  assert.match(hero, /data-theme="amber"/);
  assert.match(hero, /data-start="top top"/);
});

test('the hello chapter pins exactly when the hero ends (overlap), and keeps its editor and Skip', () => {
  const css = read('css/hero.css');
  assert.match(css, /\.ch--hello\s*\{[^}]*margin-top:\s*-100vh/);
  assert.match(css, /\.ch--hello \.stage\s*\{[^}]*visibility:\s*hidden/);
  assert.match(css, /\.ch--hello\.is-stuck \.stage\s*\{[^}]*visibility:\s*visible/);
  const hello = index.slice(index.indexOf('data-ch="hello"'), index.indexOf('data-ch="flood"'));
  assert.match(hello, /data-start="top top"/);
  assert.match(hello, /class="hello__mc"/);
  assert.match(hello, /class="editor__skip" href="#flood"/);
});

test('nav stays legible on amber: logo and links each switch to ink over the poster', () => {
  const css = read('css/hero.css'), js = read('js/story/hero.js');
  assert.match(css, /body\[data-nav-l="amber"\] \.nav__mark\s*\{[^}]*color:\s*#0d0a02/);
  assert.match(css, /body\[data-nav-r="amber"\] \.nav__links/);
  assert.match(js, /navL/); assert.match(js, /navR/);
});

test('no placeholder links anywhere on the site', () => {
  for (const f of ['index.html', 'roadmap.html', 'bughunt.html', 'guide.html', 'manifesto.html']) {
    assert.ok(!/href="#"/.test(read(f)), `${f} has href="#"`);
    for (const m of read(f).matchAll(/href="#([\w-]+)"/g)) assert.ok(read(f).includes(`id="${m[1]}"`), `${f}: #${m[1]} has no target`);
  }
});

test('the final line of the trace is "The error was a map."', () => {
  assert.ok(index.includes('The error was a map.'));
  assert.ok(!index.includes('It was never an error'));
});
