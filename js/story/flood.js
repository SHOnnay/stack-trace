// Chapter 2: the machine learns to type. It starts from Hello World's last frame (a few cyan cursors copying your
// line) and escalates into a character-cell field of thousands of machine cursors. The two lines are built out of
// that field: solid letters with the machine's code cut into them. The amber cursor, you, shrinks at the centre.
// On exit time stops, the glyphs drain to grey and snap to the grid of the next chapter.
import { phase } from '../lib/geometry.js';

const GLYPHS = '{}()[];=<>+-*/.:,_!?&|abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"\' ';
const HELLO = 'print("hello, world")';
const CODE = [
  'export async function handler(req, res) {', 'const user = await db.users.findUnique({ where: { id } });',
  'return items.filter(Boolean).map(toDTO);', 'if (!session) throw new UnauthorizedError();', 'await queue.publish("orders.created", payload);',
  'SELECT id, email FROM users WHERE created_at > $1', 'def train(model, loader, epochs=10):', 'for (const row of rows) yield transform(row);',
  'const cache = new LRU({ max: 500 });', 'fn main() -> Result<(), Box<dyn Error>> {', 'res.json({ ok: true, data });', 'go func() { defer wg.Done() }()',
  'await Promise.all(batch.map(sendEmail));', 'logger.info({ orderId, ms }, "charged");', 'git commit -m "feat: add checkout"', 'docker compose up -d --build',
];
const gi = c => { const i = GLYPHS.indexOf(c); return i < 0 ? GLYPHS.length - 1 : i; };
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const FLOOD = [7, 6, 26], CLEAN = [244, 245, 247], GREYCELL = [221, 225, 232];
const mixc = (a, b, k) => a.map((x, i) => Math.round(x + (b[i] - x) * k));

export default function flood(sec, { reduced }) {
  const canvas = sec.querySelector('canvas'), ctx = canvas.getContext('2d');
  const stage = sec.querySelector('.stage');
  const lines = [...sec.querySelectorAll('.flood__line')].map(h => h.textContent.trim());
  let W = 0, H = 0, dpr = 1, cw = 9, ch = 15, cols = 0, rows = 0, mobile = false;
  let chars, bright, atlas = {}, masks = [], cursors = [], R = rng(3);
  let p = 0, raf = 0, visible = false, last = performance.now(), clock = 0;

  function makeAtlas(color, size) {
    const c = document.createElement('canvas'); c.width = GLYPHS.length * cw * dpr; c.height = ch * dpr;
    const g = c.getContext('2d'); g.scale(dpr, dpr); g.fillStyle = color; g.font = `${size}px "JetBrains Mono", monospace`; g.textBaseline = 'middle';
    [...GLYPHS].forEach((x, i) => g.fillText(x, i * cw + cw * 0.12, ch * 0.55));
    return c;
  }

  // a line of the story as a per-cell mask, set in the display face and squashed so the letters keep their shape
  function makeMask(text, opts) {
    const mc = document.createElement('canvas'); mc.width = cols; mc.height = rows; const g = mc.getContext('2d');
    const sy = cw / ch;
    // explicit breaks per layout: the cell grid is coarse, so each line must be short enough to stay legible
    const wrapped = opts.lines;
    let size = 100; g.font = `800 ${size}px "Bricolage Grotesque"`;
    const want = cols * opts.width;
    for (let k = 0; k < 2; k++) { g.font = `800 ${size}px "Bricolage Grotesque"`; size *= want / Math.max(...wrapped.map(l => g.measureText(l).width)); }
    size = Math.min(size, (rows * opts.maxH / sy) / (wrapped.length * 0.9));
    g.font = `800 ${size}px "Bricolage Grotesque"`;
    const lh = size * 0.9, top = rows * opts.top / sy;
    g.save(); g.scale(1, sy); g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
    let x0 = Infinity, x1 = 0;
    wrapped.forEach((l, i) => {
      const w = g.measureText(l).width, x = opts.align === 'right' ? cols - opts.margin - w : opts.margin;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x + w);
      g.fillText(l, x, top + lh * (i + 0.8));
    });
    g.restore();
    const d = g.getImageData(0, 0, cols, rows).data, m = new Float32Array(cols * rows);
    for (let i = 0; i < cols * rows; i++) m[i] = d[i * 4 + 3] / 255;
    return { m, x0, x1 };
  }

  function layout() {
    dpr = Math.min(2, devicePixelRatio || 1); W = canvas.clientWidth; H = canvas.clientHeight;
    if (!W || !H) return;
    canvas.width = W * dpr; canvas.height = H * dpr;
    // a fine grid, so the letters built from it keep their shapes (a phone gets the finest)
    mobile = W < 700; cw = mobile ? 5.5 : 8; ch = mobile ? 9.5 : 13;
    const fs = mobile ? 8.2 : 11.5;
    cols = Math.ceil(W / cw); rows = Math.ceil(H / ch);
    R = rng(3);
    chars = new Uint8Array(cols * rows).map(() => (R() * (GLYPHS.length - 1)) | 0);
    bright = new Float32Array(cols * rows);
    atlas = { machine: makeAtlas('#2ef2ff', fs), violet: makeAtlas('#9b6bff', fs), ink: makeAtlas('#07061a', fs), grey: makeAtlas('#9aa1ad', fs) };
    const margin = Math.round((mobile ? 16 : 32) / cw);
    masks = mobile
      ? [makeMask(lines[0], { lines: ['Then the', 'machine', 'learned', 'to type.'], width: 0.9, maxH: 0.62, top: 0.1, margin, align: 'left' }), makeMask(lines[1], { lines: ['Why', 'learn', 'this now?'], width: 0.9, maxH: 0.5, top: 0.4, margin, align: 'right' })]
      : [makeMask(lines[0], { lines: ['Then the machine', 'learned to type.'], width: 0.74, maxH: 0.5, top: 0.11, margin, align: 'left' }), makeMask(lines[1], { lines: ['Why learn', 'this now?'], width: 0.56, maxH: 0.42, top: 0.46, margin, align: 'right' })];
    // Hello World's last frame: rows of copies of your line, still glowing
    for (let r = 0; r < rows; r++) {
      const lum = 0.8 + R() * 0.2, unit = HELLO + '   ';
      for (let c = 0; c < cols; c++) { const ch_ = unit[c % unit.length]; chars[r * cols + c] = gi(ch_); bright[r * cols + c] = ch_ === ' ' ? 0 : lum * (R() < 0.12 ? 0.4 : 1); }
    }
    cursors = [];
  }

  // machine cursors: at first a few copy your line; then thousands type code
  function cursorsFor(n) {
    while (cursors.length < n) {
      const k = cursors.length;
      cursors.push({ c: R() * cols, r: (R() * rows) | 0, v: 10 + R() * 46, src: k < 160 ? HELLO : CODE[(R() * CODE.length) | 0], pos: (R() * 8) | 0 });
    }
    if (cursors.length > n) cursors.length = n;
  }

  // the lean grid that waits in the next chapter: grey squares where its cells will light up
  function leanGrid() {
    const lean = document.getElementById('lean'); if (!lean) return null;
    const wall = lean.querySelector('.wall'), ls = lean.querySelector('.stage'); if (!wall || !wall.children.length) return null;
    // offset geometry: the cells are scaled down until the next chapter lights them, so ignore transforms
    const a = wall.children[0], b = wall.children[1];
    const n = wall.children.length, colsN = getComputedStyle(wall).gridTemplateColumns.split(' ').length;
    return { x: a.offsetLeft, y: a.offsetTop, size: a.offsetWidth, step: b ? b.offsetLeft - a.offsetLeft : a.offsetWidth + 3, n, cols: colsN };
  }

  function draw(now) {
    if (!cols) return;
    const exit = phase(p, 0.8, 0.95);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
    const speed = (0.6 + p * 2.8) * (1 - exit);
    clock += dt * speed;
    // density: a few copies of your line, then exponentially more machines
    const MAX = mobile ? 500 : 1500;
    const n = Math.round(Math.min(MAX, 60 * Math.pow(MAX / 60, phase(p, 0.02, 0.5))));
    cursorsFor(n);
    const decay = Math.pow(0.18 + 0.7 * (1 - phase(p, 0.04, 0.22)), dt * (1 - exit));
    for (let i = 0; i < bright.length; i++) bright[i] *= decay;
    for (const k of cursors) {
      const steps = reduced ? 0 : k.v * dt * speed;
      const from = k.c; k.c += steps;
      for (let c = Math.floor(from); c < Math.floor(k.c); c++) {
        const cc = ((c % cols) + cols) % cols, i = k.r * cols + cc;
        chars[i] = gi(k.src[k.pos % k.src.length]); k.pos++; bright[i] = 1;
      }
      if (k.c >= cols) { k.c = 0; k.r = (R() * rows) | 0; k.pos = 0; }
    }
    if (reduced) { // a still field at the density this point of the chapter has
      for (let i = 0; i < bright.length; i++) bright[i] = ((i * 2654435761) >>> 0) / 4294967296 < n / MAX * 0.5 ? 0.7 : 0;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1; ctx.fillStyle = `rgb(${mixc(FLOOD, CLEAN, exit)})`; ctx.fillRect(0, 0, W, H);
    const sw = cw * dpr, sh = ch * dpr;
    // the two lines: built from the field in a sweep, then dissolved
    const kA = phase(p, 0.12, 0.24), oA = phase(p, 0.42, 0.5), kB = phase(p, 0.56, 0.66), oB = phase(p, 0.8, 0.86);
    const grid = exit > 0 ? leanGrid() : null;
    // the grid is drawn where the next chapter's wall will be on screen, so it holds still while this stage leaves
    const lift = grid ? stage.getBoundingClientRect().top : 0;
    // the field steps back while a line is on screen, so the letters stand forward
    const hush = 1 - 0.72 * Math.max(kA * (1 - oA), kB * (1 - oB));
    const fieldA = (1 - phase(exit, 0, 0.7)) * hush;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c, x = c * cw, y = r * ch;
      const noise = ((i * 2654435761) >>> 0) / 4294967296;
      const mA = masks[0].m[i], mB = masks[1].m[i];
      const sweepA = noise * 0.15 + (c - masks[0].x0) / Math.max(1, masks[0].x1 - masks[0].x0) * 0.85;
      const sweepB = noise * 0.15 + (masks[1].x1 - c) / Math.max(1, masks[1].x1 - masks[1].x0) * 0.85;
      const inA = mA > 0.45 && sweepA < kA * 1.05 && noise > oA, inB = mB > 0.45 && sweepB < kB * 1.05 && noise > oB;
      if (!inA && !inB && c > 0 && r > 0 && (kA > 0 || kB > 0)) { // a cast shadow: the letters stand off the field
        const j = i - cols - 1, nj = ((j * 2654435761) >>> 0) / 4294967296;
        const sA = masks[0].m[j] > 0.45 && nj * 0.15 + (c - 1 - masks[0].x0) / Math.max(1, masks[0].x1 - masks[0].x0) * 0.85 < kA * 1.05 && nj > oA;
        const sB = masks[1].m[j] > 0.45 && nj * 0.15 + (masks[1].x1 - c + 1) / Math.max(1, masks[1].x1 - masks[1].x0) * 0.85 < kB * 1.05 && nj > oB;
        if (sA || sB) { ctx.globalAlpha = 0.92; ctx.fillStyle = '#020108'; ctx.fillRect(x, y, cw + 0.5, ch + 0.5); continue; }
      }
      if (inA || inB) {
        ctx.globalAlpha = 1; ctx.fillStyle = inA ? '#f4f2ea' : '#2ef2ff'; ctx.fillRect(x, y, cw + 0.5, ch + 0.5);
        ctx.globalAlpha = (mobile ? 0.22 : 0.34) + 0.3 * bright[i];
        ctx.drawImage(atlas.ink, chars[i] * sw, 0, sw, sh, x, y, cw, ch);
        continue;
      }
      const a = bright[i] * (0.62 + 0.3 * (1 - phase(p, 0, 0.15))) * fieldA;
      if (a < 0.03) continue;
      ctx.globalAlpha = a;
      ctx.drawImage(exit > 0.15 ? atlas.grey : noise < 0.07 ? atlas.violet : atlas.machine, chars[i] * sw, 0, sw, sh, x, y, cw, ch);
    }
    // machine cursors
    ctx.fillStyle = exit > 0.15 ? '#9aa1ad' : '#2ef2ff';
    ctx.globalAlpha = 0.75 * fieldA;
    if (fieldA > 0) for (const k of cursors) {
      const i = k.r * cols + Math.floor(k.c);
      if ((masks[0].m[i] > 0.45 && kA > 0 && oA < 1) || (masks[1].m[i] > 0.45 && kB > 0 && oB < 1)) continue;
      ctx.fillRect(Math.floor(k.c) * cw + 1, k.r * ch + ch * 0.15, cw - 2, ch * 0.7);
    }
    // exit: the field snaps into the grid of the next chapter
    if (grid) {
      const kg = phase(exit, 0.3, 1);
      ctx.fillStyle = `rgb(${GREYCELL})`;
      for (let j = 0; j < grid.n; j++) {
        const gx = grid.x + (j % grid.cols) * grid.step, gy = grid.y + Math.floor(j / grid.cols) * grid.step;
        const noise = ((j * 2246822519) >>> 0) / 4294967296;
        const k = phase(kg, noise * 0.5, noise * 0.5 + 0.5);
        if (k <= 0) continue;
        // each square starts as a glyph cell somewhere in the field and lands on its slot
        const sx = (noise * 7919 % 1) * W, sy = (noise * 104729 % 1) * H;
        const e = 1 - Math.pow(1 - k, 3);
        const size = cw + (grid.size - cw) * e;
        ctx.globalAlpha = k;
        ctx.fillRect(sx + (gx - sx) * e, sy + (gy - lift - sy) * e, size, size);
      }
    }
    ctx.globalAlpha = 1;
  }

  const loop = now => { draw(now); raf = visible && !reduced ? requestAnimationFrame(loop) : 0; };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf && !reduced) { last = performance.now(); raf = requestAnimationFrame(loop); } }).observe(sec);
  const fontsReady = (document.fonts?.load('800 100px "Bricolage Grotesque"') || Promise.resolve()).then(() => document.fonts?.load('13px "JetBrains Mono"'));
  new ResizeObserver(() => { fontsReady.then(() => { layout(); draw(performance.now()); }); }).observe(canvas);

  return {
    progress(v) { p = v; if (reduced || !raf) draw(performance.now()); },
    actor() {
      const st = stage.getBoundingClientRect();
      const k = phase(p, 0.05, 0.7), w = 20 - 14 * k, h = 34 - 24 * k;
      const o = 1 - phase(p, 0.86, 0.95) * 0.0;
      return { x: st.left + st.width / 2 - w / 2, y: st.top + st.height / 2 - h / 2, w, h, o };
    },
  };
}
