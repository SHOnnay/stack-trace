// Chapter 3: every square is 100 lines. Blue floods the wall; amber, what you could explain, barely moves.
// Leaving, one square you never read turns red and the failure spreads through the wall, square to square,
// until the ground itself is the colour of the incident that follows.
import { phase } from '../lib/geometry.js';

const SHIPPED = 48210, YOU = 1904, PER = 100;

export default function lean(sec, { reduced } = {}) {
  const wall = sec.querySelector('.wall');
  const nums = [...sec.querySelectorAll('[data-count]')];
  const total = Math.ceil(SHIPPED / PER), mine = Math.round(YOU / PER);
  // amber cells are scattered through the first rows: the few parts you understood
  const amberAt = new Set(Array.from({ length: mine }, (_, k) => Math.floor((k * 37) % 96)));
  while (amberAt.size < mine) amberAt.add(amberAt.size + 97);
  const cells = Array.from({ length: total }, (_, k) => { const i = document.createElement('i'); if (amberAt.has(k)) i.className = 'you'; wall.appendChild(i); return i; });
  const blue = cells.filter(c => !c.classList.contains('you')), amber = cells.filter(c => c.classList.contains('you'));
  const fmt = n => Math.round(n).toLocaleString('en-US');
  let p = 0, lastAmber = null, order = null;
  const stage = sec.querySelector('.stage'), fade = [sec.querySelector('.lean__title'), sec.querySelector('.lean__nums')];
  // contagion order: distance from one blue square low in the wall (a part nobody explained)
  const spread = () => {
    const cols = getComputedStyle(wall).gridTemplateColumns.split(' ').length;
    const rows = Math.ceil(cells.length / cols), o = Math.min(cells.length - 1, Math.floor(rows * 0.62) * cols + Math.floor(cols * 0.7));
    const oc = o % cols, or = Math.floor(o / cols);
    order = cells.map((c, k) => ({ c, d: Math.hypot((k % cols) - oc, Math.floor(k / cols) - or) + ((k * 7919) % 13) / 9 }));
    order.sort((a, b) => a.d - b.d);
  };
  addEventListener('resize', () => { order = null; });

  return {
    progress(v) {
      p = v;
      const e = phase(v, 0.08, 0.72), eb = 1 - Math.pow(1 - e, 2.2), ea = Math.pow(e, 1.8);
      const nb = Math.round(blue.length * eb), na = Math.round(amber.length * ea);
      blue.forEach((c, k) => c.classList.toggle('on', k < nb));
      amber.forEach((c, k) => c.classList.toggle('on', k < na));
      lastAmber = na > 0 ? amber[na - 1] : null;
      nums[0].textContent = fmt(SHIPPED * eb);
      nums[1].textContent = fmt(YOU * ea);
      // the failure spreads
      if (!order) spread();
      const rk = reduced ? 0 : phase(v, 0.76, 0.95), nr = Math.round(order.length * rk * rk);
      order.forEach((o, k) => o.c.classList.toggle('red', k < nr));
      const gk = reduced ? phase(v, 0.85, 0.98) : phase(v, 0.86, 0.99);
      stage.style.setProperty('--rk', gk.toFixed(3));
      const th = gk > 0.5 ? 'alarm' : 'clean'; if (sec.dataset.theme !== th) sec.dataset.theme = th;
      fade.forEach(el => { el.style.opacity = (1 - phase(v, 0.8, 0.9)).toFixed(3); });
      wall.style.opacity = (1 - (reduced ? gk : phase(v, 0.94, 1))).toFixed(3);
    },
    actor() {
      const t = lastAmber || amber[0];
      const r = t.getBoundingClientRect();
      return { x: r.left, y: r.top, w: r.width, h: r.height, still: !!lastAmber };
    },
  };
}
