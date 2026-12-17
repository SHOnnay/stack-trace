// Chapter 0, the opening shot (Hero B+). One continuous move:
//   the amber cursor blinks alone, the camera falls into it, and the title is typed in ink at poster scale ->
//   the black ink cursor after "trace" comes alive: a window into the machine's code ->
//   scrolling pushes the camera through that window while the poster's letters leave the frame ->
//   inside, a corridor of code passes and slows; the glyphs of print("hello, world") light up in it and fly
//   into the editor -> the editor is exactly where the Hello World chapter's real editor will be, so the
//   hand-off is invisible.
// The amber cursor is the site-wide actor: the first blink, the point at the end of the corridor, the caret.
import { phase, easeInOut } from '../lib/geometry.js';
import { SHOT, fullScale, zoomScale, windowRect, cameraZ, frames, pickNearest, arc, REST_K, REST_Z, FRAME_GAP, SIDE } from '../lib/shot.js';

const TARGET = 'print("hello, world")';
// one small program, read in order as the frames pass: a shop that charges orders
const PROGRAM = ['import json', 'from db import orders', 'TAX = 0.15', 'def load(path):', '    with open(path) as f:',
  '        return json.load(f)', 'def total(items):', '    t = 0', '    for it in items:', '        t += it.price * it.qty',
  '    return round(t * (1 + TAX), 2)', 'def charge(order):', '    if not order.items:', '        raise ValueError("empty")',
  '    amount = total(order.items)', '    res = pay(order.card, amount)', '    if res.ok:', '        order.paid = True',
  '    log("charged", order.id)', '    return res', 'def main():', '    for o in orders.pending():', '        try:',
  '            charge(o)', '        except ValueError as e:', '            warn(o.id, e)', 'if __name__ == "__main__":', '    main()'];
// the frame the camera stops in: every glyph of the first line is somewhere in it
const REST = ['def hello(world):', 'print(total)', 'with open(path) as f:', 'return items', 'log("done", id)',
  'if not user: return', 'for row in rows:', 'print("ok", world)'];
const ease = easeInOut;
const expo = k => (k <= 0 ? 0 : k >= 1 ? 1 : k < 0.5 ? Math.pow(2, 20 * k - 10) / 2 : (2 - Math.pow(2, -20 * k + 10)) / 2);
const lerp = (a, b, k) => a + (b - a) * k;
const mixR = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k) });

export default function hero(sec, { reduced }) {
  const $ = s => sec.querySelector(s);
  const stage = $('.stage'), iris = $('.hx__iris'), poster = $('.hx__poster'), w1 = $('.hx__w1'), w2 = $('.hx__w2');
  const lede = $('.hx__lede'), go = $('.hx__go'), cv = $('.hx__cv'), cx = cv.getContext('2d'), rep = $('.hx__hello');
  const letters = [...w1.children, ...w2.children];
  // the flying glyphs get their own layer above the replica editor, so its frame never hides them
  const fly = Object.assign(document.createElement('canvas'), { className: 'hx__cv hx__fly' }); fly.setAttribute('aria-hidden', 'true');
  stage.appendChild(fly); const fx = fly.getContext('2d');
  const ink = Object.assign(document.createElement('i'), { className: 'hx__ink' }); ink.setAttribute('aria-hidden', 'true'); w2.appendChild(ink);
  const helloSec = document.getElementById('hello');

  // the replica of the first editor: the hello chapter's own markup, inert, so layout matches to the pixel
  rep.innerHTML = '';
  for (const el of helloSec.querySelectorAll('.hello__title, .editor')) rep.appendChild(el.cloneNode(true));
  rep.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
  rep.querySelectorAll('.rv').forEach(el => el.classList.remove('rv'));
  rep.inert = true;
  const rTitle = rep.querySelector('.hello__title'), rEd = rep.querySelector('.editor');
  const rTyped = rep.querySelector('.typed'), rGhost = rep.querySelector('.ghost'), rCaret = rep.querySelector('.caret');
  const sync = () => { // mirror the real editor, so scrolling back up shows what you typed
    const t = helloSec.querySelector('.typed').textContent, g = helloSec.querySelector('.ghost').textContent;
    if (rTyped.textContent !== t) rTyped.textContent = t;
    if (rGhost.textContent !== g) rGhost.textContent = g;
    const h = helloSec.querySelector('.editor__hint')?.textContent; const rh = rep.querySelector('.editor__hint');
    if (rh && h && rh.textContent !== h) rh.textContent = h;
  };

  // intro clock: blink 0.4–1.15 s, open 1.15–2.0 s, type 1.9–3.0 s, line 3.0–3.6 s, the window wakes from 3.8 s
  const q = new URLSearchParams(location.search);
  const freeze = q.has('intro') ? +q.get('intro') : null;
  let t0 = performance.now(), intro = freeze != null || (!reduced && scrollY < 10 && !q.has('at'));
  const END = 6;
  const clock = now => (freeze != null ? freeze : intro ? (now - t0) / 1000 : END + (now - t0) / 1000);
  const finish = () => { if (freeze == null) intro = false; };
  addEventListener('scroll', () => { if (intro && scrollY > 20) finish(); }, { passive: true });

  let W, H, dpr, L = {}, items = [], picks = [], glyph = {}, p = 0;
  const lineImg = new Map();
  const img = (text, color) => { // each corridor line pre-rendered once per colour
    const key = text + color; if (lineImg.has(key)) return lineImg.get(key);
    const c = document.createElement('canvas'), g = c.getContext('2d'), fs = 40;
    g.font = `400 ${fs}px "JetBrains Mono"`; const w = Math.ceil(g.measureText(text).width) + 4;
    c.width = w; c.height = fs * 1.3; g.font = `400 ${fs}px "JetBrains Mono"`; g.fillStyle = color; g.textBaseline = 'top'; g.fillText(text, 2, fs * 0.12);
    const o = { c, w, h: c.height, fs, cw: (w - 4) / text.length }; lineImg.set(key, o); return o;
  };

  function layout() {
    dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    cv.width = fly.width = W * dpr; cv.height = fly.height = H * dpr;
    const m = W < 700, M = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--margin')) || 24;
    poster.style.transform = '';
    const fit = (el, share) => { el.style.fontSize = '100px'; el.style.fontSize = `${(100 * W * share) / el.getBoundingClientRect().width}px`; };
    w1.classList.toggle('rot', m); w2.classList.toggle('rot', m);
    if (m) { // phone: the words turn on their side and become two columns
      const s = (W - 2 * M) / 1.62; w1.style.fontSize = w2.style.fontSize = `${s}px`;
      Object.assign(w1.style, { left: `${M - s * 0.02}px`, top: `${H * 0.78}px` });
      Object.assign(w2.style, { left: `${M + s * 0.8}px`, top: `${H * 0.78}px` });
    } else {
      fit(w1, 0.64); fit(w2, 0.6); const s = parseFloat(w1.style.fontSize);
      Object.assign(w1.style, { left: `${M - s * 0.05}px`, top: `${H * 0.1}px` });
      Object.assign(w2.style, { left: `${W - w2.getBoundingClientRect().width - M - s * 0.36}px`, top: `${H * 0.1 + s * 0.74}px` });
    }
    // the window starts as the ink cursor parked after "trace"
    const prev = ink.previousSibling; w2.appendChild(ink);
    const r = ink.getBoundingClientRect(), st = stage.getBoundingClientRect();
    if (prev) prev.after(ink);
    L = { m, ink: { x: r.left - st.left, y: r.top - st.top, w: r.width, h: r.height } };
    L.O = { x: L.ink.x + L.ink.w / 2, y: L.ink.y + L.ink.h / 2 };
    L.sFull = fullScale(L.ink, L.O, W, H);
    L.start = { x: W / 2 - (m ? 9 : 12), y: H / 2 - (m ? 16 : 21), w: m ? 18 : 24, h: m ? 32 : 42 };
    L.U = Math.max(W, H) * 0.5;
    const nc = el => { const b = el?.getBoundingClientRect(); return b && b.width ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : null; };
    L.navL = nc(document.querySelector('.nav__mark'));
    L.navR = nc(m ? document.querySelector('.nav__menu') : document.querySelector('.nav__links'));
    // landing slots: the replica's characters, in stage coordinates
    sync();
    const chars = [], nodes = [[rTyped.firstChild, rTyped.textContent.length], [rGhost.firstChild, rGhost.textContent.length]];
    for (const [node, len] of nodes) for (let k = 0; k < len; k++) {
      const rg = document.createRange(); rg.setStart(node, k); rg.setEnd(node, k + 1);
      const b = rg.getBoundingClientRect(); chars.push({ x: b.left - st.left, y: b.top - st.top, w: b.width, h: b.height });
    }
    L.slots = chars;
    const cr = rCaret.getBoundingClientRect(); L.caret = { x: cr.left - st.left, y: cr.top - st.top, w: cr.width, h: cr.height };
    L.fs = parseFloat(getComputedStyle(rep.querySelector('.editor__code code')).fontSize);
    L.ink2 = getComputedStyle(rGhost).color;
    // the frames: all one shape, sized so the rest frame's opening surrounds the editor with a margin
    const er = rEd.getBoundingClientRect(), pad = m ? 14 : 36;
    L.ed = { x: er.left - st.left, y: er.top - st.top, w: er.width, h: er.height };
    L.vpEnd = { x: L.ed.x + L.ed.w / 2, y: L.ed.y + L.ed.h / 2 };
    const kU = REST_K * L.U;
    L.X = (L.ed.w / 2 + pad) / kU; L.Y = (L.ed.h / 2 + pad) / kU;
    L.FS = (L.fs * (m ? 0.6 : 0.62)) / kU; L.LH = L.FS * 1.55; L.GAP = L.FS * 0.9;
    cx.font = '400 40px "JetBrains Mono"'; L.CW = cx.measureText('M').width / 40;
    items = frames(PROGRAM, REST);
    // cells of the rest frame, where the camera stops, for the glyph picker
    const rest = items.find(fr => fr.rest), cells = [];
    for (const ln of rest.lines) {
      const o = place(ln, kU, L.vpEnd, 0);
      [...ln.text].forEach((ch, c) => { if (ch !== ' ') cells.push({ ch, id: `${ln.side}${ln.row}:${c}`, x: o.x + c * o.cw, y: o.y, ln, c }); });
    }
    picks = pickNearest(TARGET, cells, L.slots);
    L.lifted = new Set(picks.map(pk => pk.cell.id));
  }

  // ── drawing the inside of the window ──────────────────────────────────────
  // where a frame line sits, at scale kU (= k·U) about the vanishing point vp. Returns its top-left and cell width.
  // Desktop: one line above and below the opening, a block outside each side. Phone: the side blocks stack
  // above and below, so nothing hangs off a narrow screen.
  function place(ln, kU, vp, f = 0) {
    const fs = L.FS * kU, cw = L.CW * fs, lh = L.LH * kU, w = ln.text.length * cw, gap = L.GAP * kU;
    const top = vp.y - L.Y * kU, bot = vp.y + L.Y * kU, left = vp.x - L.X * kU, right = vp.x + L.X * kU;
    let x, y;
    if (L.m && (ln.side === 'L' || ln.side === 'R')) {
      x = vp.x - w / 2;
      y = ln.side === 'L' ? top - gap - lh * (SIDE + 1 - ln.row) : bot + gap + lh * (ln.row + 1);
    } else if (ln.side === 'T') { x = vp.x - w / 2; y = top - gap - lh; }
    else if (ln.side === 'B') { x = vp.x - w / 2; y = bot + gap; }
    else { y = vp.y + (ln.row - (SIDE - 1) / 2 + (f % 2 ? 0.5 : -0.5) * (ln.side === 'L' ? 1 : -1)) * lh - lh / 2; x = ln.side === 'L' ? left - gap - w : right + gap; }
    return { x, y, fs, cw, w, lh };
  }
  function vanishing(pp) {
    const k = ease(phase(pp, 0.36, 0.6));
    return { x: lerp(L.O.x, L.vpEnd.x, k), y: lerp(L.O.y, L.vpEnd.y, k) };
  }
  let driftHeld = 0;
  function drawInside(win, t, pp, alive) {
    cx.save(); cx.beginPath(); cx.rect(win.x, win.y, win.w, win.h); cx.clip();
    cx.fillStyle = '#060608'; cx.fillRect(win.x, win.y, win.w, win.h);
    // before the first scroll the corridor idles forward one frame-gap in a loop; the first scroll takes it over
    if (pp <= 0.001) driftHeld = t > 3.8 ? ((t - 3.8) * 0.12) % FRAME_GAP : 0;
    const cz = cameraZ(pp, driftHeld * (1 - phase(pp, 0, 0.12)));
    const vp = vanishing(pp);
    const pk = phase(pp, SHOT.pick[0], SHOT.pick[1]);
    const gone = 1 - phase(pp, 0.74, 0.84);
    // light: the amber cursor at the far end lights the corridor, strongest where it waits
    const glowK = (0.35 + 0.65 * phase(pp, 0.05, 0.3)) * gone;
    const gr = cx.createRadialGradient(vp.x, vp.y, 0, vp.x, vp.y, L.U * 0.7);
    gr.addColorStop(0, `rgba(255,178,26,${0.17 * glowK})`); gr.addColorStop(0.5, `rgba(255,178,26,${0.04 * glowK})`); gr.addColorStop(1, 'rgba(255,178,26,0)');
    cx.fillStyle = gr; cx.fillRect(win.x, win.y, win.w, win.h);
    cx.textBaseline = 'top';
    // far to near: distant frames are small, cool and dim; near frames large, paper-white, then gone past you
    for (let n = items.length - 1; n >= 0; n--) {
      const fr = items[n], d = fr.z - cz; if (d <= 0.08) continue;
      const k = 1 / d, kU = k * L.U;
      const fog = phase(k, 0.17, 0.5), past = 1 - phase(k, 1.9, 3.0);
      // as the camera settles, frames past the rest frame clear its opening and the ones still in front step aside
      const beyond = fr.z > REST_Z + 0.01 ? 1 - phase(pp, 0.4, 0.54) : fr.z < REST_Z - 0.01 ? 1 - phase(pp, 0.46, 0.58) : 1;
      const restFade = fr.rest ? 1 : 1 - 0.8 * pk;
      let a = fog * past * beyond * restFade * alive * gone;
      if (a < 0.015) continue;
      const warm = phase(k, 0.45, 1.3); // cyan far, paper near
      for (const ln of fr.lines) {
        const o = place(ln, kU, vp, fr.rest ? 0 : fr.f);
        if (o.x > win.x + win.w || o.x + o.w < win.x || o.y > win.y + win.h || o.y + o.lh < win.y) continue;
        cx.font = `400 ${o.fs}px "JetBrains Mono"`;
        if (fr.rest && pk > 0) { // the rest frame steps back character by character; the chosen glyphs stay lit
          const keep = 1 - phase(pp, SHOT.pick[1], 0.72);
          [...ln.text].forEach((ch, c) => {
            const id = `${ln.side}${ln.row}:${c}`;
            if (L.lifted.has(id)) return; // drawn by the flight below
            cx.globalAlpha = a * (1 - 0.7 * pk) * keep; cx.fillStyle = '#2ef2ff'; cx.fillText(ch, o.x + c * o.cw, o.y);
          });
          continue;
        }
        // a plate of the void under each line: near frames hide far ones, so depth reads as layers, not a tangle
        cx.globalAlpha = Math.min(1, a * 1.3) * 0.8; cx.fillStyle = '#060608'; cx.fillRect(o.x - o.cw * 0.2, o.y - o.fs * 0.05, o.w + o.cw * 0.4, o.fs * 1.2);
        cx.globalAlpha = a * (1 - warm) * 0.85; cx.fillStyle = '#2ef2ff'; cx.fillText(ln.text, o.x, o.y);
        if (warm > 0) { cx.globalAlpha = a * warm * 0.8; cx.fillStyle = '#efeee9'; cx.fillText(ln.text, o.x, o.y); }
      }
    }
    // the first line, rebuilt from the machine's own characters: each lights in place, then swings in
    if (pk > 0 && pp < SHOT.land) {
      cx.restore(); cx.save(); // glyphs are drawn on the fly layer, unclipped
      fx.textBaseline = 'top';
      const kU = L.U / Math.max(0.05, REST_Z - cz), n = picks.length, dur = 0.12; // the rest frame, wherever the camera is
      const stag = n > 1 ? (SHOT.fly[1] - SHOT.fly[0] - dur) / (n - 1) : 0;
      picks.forEach((s, idx) => {
        const slot = L.slots[s.j];
        const o = place(s.cell.ln, kU, vp, 0), fs0 = o.fs, from = { x: o.x + s.cell.c * o.cw, y: o.y };
        const stt = SHOT.fly[0] + idx * stag, k = ease(phase(pp, stt, stt + dur));
        const to = { x: slot.x, y: slot.y + (slot.h - L.fs) / 2 };
        const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
        const pos = arc(from, to, { x: lerp(mid.x, L.vpEnd.x, 0.35), y: lerp(mid.y, L.vpEnd.y, 0.35) }, k);
        const lit = phase(pp, SHOT.pick[0] + (idx / n) * 0.04, SHOT.pick[0] + (idx / n) * 0.04 + 0.03);
        if (lit <= 0) { fx.globalAlpha = alive; fx.fillStyle = '#2ef2ff'; fx.font = `400 ${fs0}px "JetBrains Mono"`; fx.fillText(s.ch, from.x, from.y); return; }
        if (k < 0.05) { // a soft amber halo marks a chosen glyph before it moves
          fx.globalAlpha = 0.5 * lit * (1 - k * 20); fx.fillStyle = 'rgba(255,178,26,.35)';
          fx.fillRect(from.x - 2, from.y - 2, fs0 * L.CW + 4, fs0 * 1.15 + 4);
        }
        fx.globalAlpha = 1;
        fx.fillStyle = k > 0.6 ? L.ink2 : '#ffffff';
        fx.font = `400 ${lerp(fs0, L.fs, k)}px "JetBrains Mono"`;
        fx.fillText(s.ch, pos.x, pos.y);
      });
    }
    cx.restore();
    return vp;
  }

  let lastVp = null, heroNav = false;
  // off screen the shot holds its last frame; the loop idles until the hero scrolls back into view
  let onScreen = true;
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }, { rootMargin: '120px 0px' }).observe(sec);
  function frame(now) {
    if (!onScreen && !heroNav) { requestAnimationFrame(frame); return; }
    const t = clock(now);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    fx.setTransform(dpr, 0, 0, dpr, 0, 0); fx.clearRect(0, 0, W, H);
    const open = reduced ? 1 : expo(phase(t, 1.15, 2.0));
    const r = mixR(L.start, { x: 0, y: 0, w: W, h: H }, open);
    iris.style.clipPath = `inset(${r.y}px ${W - r.x - r.w}px ${H - r.y - r.h}px ${r.x}px)`;
    iris.style.visibility = t < 1.15 && !reduced ? 'hidden' : 'visible';
    letters.forEach((el, i) => {
      const a = 1.9 + i * 0.11, k = reduced ? 1 : phase(t, a, a + 0.42);
      el.style.setProperty('--on', t >= a || reduced ? 1 : 0);
      el.style.setProperty('--wg', (200 + 600 * ease(k)).toFixed(0)); el.style.setProperty('--wd', (75 + 25 * ease(k)).toFixed(1));
    });
    const typed = reduced ? letters.length : Math.max(0, Math.min(letters.length, Math.floor((t - 1.9) / 0.11) + 1));
    const after = letters[Math.max(0, typed - 1)]; if (ink.previousSibling !== after) after.after(ink);
    const lk = (reduced ? 1 : ease(phase(t, 3.0, 3.6))) * (1 - phase(p, SHOT.ledeOut[0], SHOT.ledeOut[1]));
    lede.style.opacity = lk; go.style.opacity = lk; go.style.pointerEvents = lk > 0.5 ? 'auto' : 'none';
    const alive = reduced ? 0 : typed >= letters.length ? Math.max(phase(t, 3.8, 5.0), phase(p, 0, 0.02)) : 0;
    const still = document.documentElement.classList.contains('still');
    ink.style.opacity = t < 1.9 && !reduced ? 0 : typed < letters.length || alive > 0 || still || t % 1.06 < 0.64 ? 1 : 0;
    // push through the window
    const s = reduced ? 1 : zoomScale(p, L.sFull);
    poster.style.transform = s > 1.0001 ? `translate(${L.O.x}px,${L.O.y}px) scale(${s}) translate(${-L.O.x}px,${-L.O.y}px)` : '';
    lastVp = null;
    if (alive > 0) lastVp = drawInside(windowRect(L.ink, L.O, s), t, p, alive);
    if (reduced) { poster.style.opacity = 1 - phase(p, 0.15, 0.45); iris.style.opacity = 1 - phase(p, 0.15, 0.45); } // gone before the editor arrives
    // the editor arrives
    const fk = reduced ? phase(p, 0.47, 0.72) : phase(p, SHOT.frame[0], SHOT.frame[1]);
    rep.style.visibility = (reduced ? fk > 0 : p > 0.6) ? 'visible' : 'hidden';
    if (p > 0.6 || reduced) sync();
    rTitle.style.opacity = reduced ? fk : phase(p, 0.8, 0.92);
    rTitle.style.transform = `translateY(${(1 - ease(reduced ? 1 : phase(p, 0.8, 0.92))) * 18}px)`;
    const ek = reduced ? fk : ease(phase(p, 0.74, 0.85)); // whole by the time the glyphs land
    rEd.style.clipPath = '';
    rEd.style.opacity = ek; rEd.style.transform = reduced ? '' : `scale(${(0.985 + 0.015 * ek).toFixed(4)})`;
    rep.querySelector('.editor__code code').style.opacity = reduced || p >= SHOT.land ? 1 : 0;
    rCaret.style.opacity = 0; // the actor is the caret
    // nav ink: each end of the bar asks what is under it, amber poster or the window into the machine
    const win = windowRect(L.ink, L.O, s), sr = sec.getBoundingClientRect(), over = sr.top <= 30 && sr.bottom > 30;
    const onAmber = pt => {
      if (!pt) return false;
      if (reduced) return p < 0.3;
      const inIris = pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h;
      const inWin = pt.x >= win.x && pt.x <= win.x + win.w && pt.y >= win.y && pt.y <= win.y + win.h;
      return open > 0.5 && inIris && !inWin;
    };
    const lA = onAmber(L.navL), rA = onAmber(L.navR), bd = document.body.dataset;
    const want = { navL: over && lA ? 'amber' : '', navR: over && rA ? 'amber' : '' };
    // only touch the nav while the hero is under it (or to clear what the hero set); other chapters own it otherwise
    if (over || heroNav) for (const k of ['navL', 'navR']) if ((bd[k] || '') !== want[k]) { if (want[k]) bd[k] = want[k]; else delete bd[k]; }
    heroNav = over && (lA || rA);
    const theme = lA ? 'amber' : 'void';
    if (sec.dataset.theme !== theme) sec.dataset.theme = theme;
    if (over && bd.nav !== 'void') bd.nav = 'void';
    requestAnimationFrame(frame);
  }

  // "Begin": play the shot to the editor
  go.addEventListener('click', e => {
    e.preventDefault();
    const a = scrollY, b = helloSec.offsetTop, ms = reduced ? 600 : 4200, ts = performance.now();
    const f = now => { const k = Math.min(1, (now - ts) / ms); scrollTo(0, a + (b - a) * ease(k)); if (k < 1) requestAnimationFrame(f); else helloSec.querySelector('.editor__code')?.focus({ preventScroll: true }); };
    requestAnimationFrame(f);
  });

  const ready = (document.fonts?.load ? Promise.all([document.fonts.load('800 100px "Bricolage Grotesque"'), document.fonts.load('40px "JetBrains Mono"')]) : Promise.resolve());
  ready.then(() => { layout(); requestAnimationFrame(frame); });
  addEventListener('resize', () => layout());

  return {
    skipIntro() { finish(); t0 = performance.now(); },
    progress(v) { p = v; },
    actor() {
      if (!L.O) return null;
      const t = clock(performance.now());
      if (t < 1.15 && !reduced) return { ...L.start, o: t < 0.4 ? 0 : 1 };
      if (reduced) return p > 0.6 ? { ...L.caret, o: phase(p, 0.6, 0.7) } : { ...L.start, o: 0 };
      // hidden while the amber poster is the cursor; then the point at the end of the corridor, then the caret
      const o = phase(p, 0.22, 0.34);
      if (o <= 0) return { ...L.start, o: 0 };
      const vp = lastVp || vanishing(p);
      const grow = phase(p, 0.22, 0.6), land = ease(phase(p, 0.64, SHOT.land));
      const pt = { x: vp.x - 2 - 4 * grow, y: vp.y - 3.5 - 7 * grow, w: 4 + 8 * grow, h: 7 + 14 * grow };
      const rr = mixR(pt, L.caret, land);
      const st = stage.getBoundingClientRect();
      return { x: rr.x + st.left, y: rr.y + st.top, w: rr.w, h: rr.h, o, still: p < SHOT.land };
    },
  };
}
