// Chapter 1: the visitor types and runs their first line. Nothing happens without them, except "Type it for me".
// It begins where the opening shot lands (the hero draws an exact replica of this editor), and stays invisible
// until its stage pins, so the swap cannot be seen. Leaving, machine cursors appear and type your line again
// and again, faster than you can read: the flood begins.
import { phase } from '../lib/geometry.js';

const TARGET = 'print("hello, world")';

export default function hello(sec, { reduced }) {
  const $ = s => sec.querySelector(s);
  const typed = $('.typed'), ghost = $('.ghost'), run = $('[data-run]'), auto = $('[data-auto]');
  const out = $('.editor__out'), editor = $('.editor'), hint = $('.editor__hint'), caret = $('.caret'), title = $('.hello__title');
  const stage = $('.stage'), mc = $('.hello__mc'), g = mc.getContext('2d');
  let i = 0, ran = false, timer = null, p = 0;

  const render = () => {
    typed.textContent = TARGET.slice(0, i);
    ghost.textContent = TARGET.slice(i);
    run.disabled = i < TARGET.length || ran;
    if (!ran) hint.textContent = i < TARGET.length ? (matchMedia('(pointer: coarse)').matches ? 'tap the code to type' : 'press any key to type') : 'press Enter to run';
  };
  const typeNext = n => { if (ran) return; i = Math.min(TARGET.length, i + n); render(); if (i === TARGET.length) run.focus({ preventScroll: true }); };
  const doRun = () => {
    if (i < TARGET.length || ran) return;
    ran = true; clearInterval(timer);
    out.hidden = false; requestAnimationFrame(() => out.classList.add('is-in'));
    editor.classList.add('is-done'); hint.textContent = 'it ran. you did that.';
    render();
  };
  const inView = () => { const r = sec.querySelector('.stage').getBoundingClientRect(); return r.top < innerHeight * 0.4 && r.bottom > innerHeight * 0.6; };

  addEventListener('keydown', e => {
    if (ran || !inView() || e.metaKey || e.ctrlKey || e.altKey) return;
    if (document.activeElement?.matches('a, button:not(.editor__code)') && (e.key === 'Enter' || e.key === ' ')) return;
    if (e.key === 'Enter') { if (i === TARGET.length) { e.preventDefault(); doRun(); } return; }
    if (e.key.length === 1 && i < TARGET.length) { e.preventDefault(); typeNext(1); }
  });
  $('.editor__code').addEventListener('click', () => typeNext(3));
  run.addEventListener('click', doRun);
  auto.addEventListener('click', () => { clearInterval(timer); timer = setInterval(() => { typeNext(1); if (i >= TARGET.length) clearInterval(timer); }, 55); });
  render();

  // pinned or not: the hero shows the replica until this stage is stuck to the top
  const watch = () => { sec.classList.toggle('is-stuck', sec.getBoundingClientRect().top <= 0.5); requestAnimationFrame(watch); };
  requestAnimationFrame(watch);

  // machine copies of your line: one, then two, four, eight… each generation doubles, on a grid that grows out
  // from your editor until the screen is nothing but the line, typed by something else.
  let W = 0, H = 0, dpr = 1, cells = [];
  const size = () => {
    dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; mc.width = W * dpr; mc.height = H * dpr;
    const fs = W < 700 ? 11 : 14; g.font = `400 ${fs}px "JetBrains Mono"`;
    const cw = g.measureText(TARGET).width + fs * 1.6, ch = fs * 2;
    const er = editor.getBoundingClientRect(), tr = title.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    const ex = er.left - sr.left + er.width / 2, ey = er.top - sr.top + er.height / 2;
    const cols = Math.ceil(W / cw) + 1, rows = Math.ceil(H / ch) + 1, ox = (ex % cw) - cw / 2, oy = (ey % ch) - ch / 2;
    cells = [];
    for (let r = -1; r < rows; r++) for (let c = -1; c < cols; c++) {
      const x = ox + c * cw, y = oy + r * ch;
      const inEd = x + cw > er.left - sr.left && x < er.right - sr.left && y + ch > tr.top - sr.top && y < er.bottom - sr.top;
      cells.push({ x, y, fs, d: Math.hypot(x + cw / 2 - ex, (y + ch / 2 - ey) * 1.6) + (inEd ? 1e5 : 0), violet: (r * 7 + c * 3) % 11 === 0 });
    }
    cells.sort((u, v) => u.d - v.d);
    cells.forEach((cl, k) => { cl.gen = Math.floor(Math.log2(k + 1)); cl.k = k; });
  };
  const ready = document.fonts?.load ? document.fonts.load('14px "JetBrains Mono"') : Promise.resolve();
  ready.then(size); addEventListener('resize', size);
  const drawBots = v => {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const e = reduced ? 0 : phase(v, 0.46, 0.98); if (e <= 0 || !cells.length) return;
    const G = Math.log2(cells.length + 1), span = 0.12; // each generation takes span to type its line
    g.textBaseline = 'top';
    for (const cl of cells) {
      const at = (cl.gen / G) * (1 - span), k = phase(e, at, at + span); if (k <= 0) break;
      const n = Math.ceil(k * TARGET.length);
      g.font = `400 ${cl.fs}px "JetBrains Mono"`;
      g.globalAlpha = 0.4 + 0.45 * k; g.fillStyle = cl.violet ? '#9b6bff' : '#2ef2ff';
      g.fillText(TARGET.slice(0, n), cl.x, cl.y);
      if (k < 1) { const w = g.measureText(TARGET.slice(0, n)).width; g.globalAlpha = 0.9; g.fillRect(cl.x + w + 1, cl.y, cl.fs * 0.55, cl.fs * 1.1); }
    }
  };

  return {
    progress(v) {
      p = v;
      // your editor recedes as the copies take over
      const out = phase(v, 0.62, 0.86);
      title.style.opacity = editor.style.opacity = (1 - out).toFixed(3);
      title.style.transform = `translateY(${(-24 * out).toFixed(1)}px)`;
      editor.style.transform = `scale(${(1 - 0.06 * out).toFixed(4)})`;
      drawBots(v);
    },
    actor() {
      const r = caret.getBoundingClientRect();
      const k = phase(p, 0.74, 0.9);
      const st = sec.querySelector('.stage').getBoundingClientRect();
      const cx = st.left + st.width / 2 - 10, cy = st.top + st.height / 2 - 17;
      return { x: r.left + (cx - r.left) * k, y: r.top + (cy - r.top) * k, w: r.width + (20 - r.width) * k, h: r.height + (34 - r.height) * k };
    },
    play() { i = TARGET.length; render(); doRun(); },
    typeTo(n) { i = n; render(); },
    reset() { i = 0; ran = false; out.hidden = true; out.classList.remove('is-in'); editor.classList.remove('is-done'); render(); },
  };
}
