// Chapter 4: requests flow through the system, then fail at the provider. Each quick fix changes the
// failure instead of removing it: paid-with-no-charge, then a queue that backs up.
import { phase, easeInOut } from '../lib/geometry.js';
import { measureStrip } from '../lib/strip.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent?.appendChild(n); return n; };
const NODES = [['Gateway', 20], ['Checkout API', 215], ['Order service', 410], ['Queue', 605], ['Payments', 800], ['Provider', 995]];
const NW = 180, NH = 100, NY = 130, LANE = NY + 72;

export default function incident(sec, { reduced }) {
  const stage = sec.querySelector('.stage'), svg = sec.querySelector('.inc__sys'), rate = sec.querySelector('[data-rate]');
  const clock = sec.querySelector('.inc__clock');
  const slot = document.createElement('span'); slot.className = 'inc__slot'; slot.style.cssText = 'display:inline-block;width:.32em;height:.5em;margin-left:.08em'; clock.lastElementChild.appendChild(slot);
  const links = NODES.slice(1).map(([, x], i) => el('line', { class: 'link', x1: NODES[i][1] + NW, y1: LANE, x2: x, y2: LANE }, svg));
  const nodes = NODES.map(([name, x], i) => {
    const g = el('g', { class: `node${i === 5 ? ' ext' : ''}` }, svg);
    el('rect', { x, y: NY, width: NW, height: NH }, g);
    const t = el('text', { x: x + 16, y: NY + 34 }, g); t.textContent = name;
    return g;
  });
  const x1 = el('path', { class: 'x', d: `M${NODES[5][1] - 14} ${LANE - 7} l14 14 m0 -14 l-14 14`, opacity: 0 }, svg);
  const pile = Array.from({ length: 10 }, (_, k) => el('rect', { class: 'pile', x: NODES[3][1] + 20 + (k % 5) * 30, y: NY - 30 - Math.floor(k / 5) * 22, width: 22, height: 16, opacity: 0 }, svg));
  const DOTS = 14;
  const dots = Array.from({ length: DOTS }, () => el('circle', { class: 'dot', r: 7, cx: -20, cy: LANE }, svg));

  let p = 0, raf = 0, visible = false, strip = null;
  // leaving: the words step back and only the system is left, with the cursor over the break
  const words = [clock, rate, sec.querySelector('.fixes'), sec.querySelector('.inc__truth')];
  addEventListener('resize', () => { strip = null; });
  const draw = now => {
    const t = reduced ? 0.3 : now / 1000;
    const failing = phase(p, 0.08, 0.14) > 0.5;
    const ghost = p > 0.3 && p < 0.46;   // after res?.id: requests "succeed" with no charge
    const backed = p >= 0.46;            // after the restart: the queue backs up
    const endX = NODES[5][1] + NW / 2;
    dots.forEach((d, i) => {
      const u = (t * 0.22 + i / DOTS) % 1;
      let x = 40 + u * (endX - 40);
      let cls = 'dot';
      if (failing && x > NODES[4][1] + NW) { cls = ghost ? 'dot ghost' : 'dot fail'; if (!ghost) x = NODES[4][1] + NW + 14 + ((u * 37) % 1) * 20; }
      if (backed && x > NODES[3][1] + NW / 2) { x = NODES[3][1] + NW / 2 + ((i * 13) % 40) - 20; cls = 'dot fail'; }
      d.setAttribute('cx', x.toFixed(1)); d.setAttribute('class', cls);
    });
  };
  const loop = now => { draw(now); raf = visible && !reduced ? requestAnimationFrame(loop) : 0; };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop); }).observe(sec);

  return {
    progress(v) {
      p = v;
      const fail = phase(v, 0.08, 0.14);
      rate.textContent = `${Math.round(38 * fail + (v > 0.46 ? 23 * phase(v, 0.46, 0.6) : 0))}%`;
      links[4].classList.toggle('bad', fail > 0.5);
      nodes[4].classList.toggle('bad', fail > 0.5);
      nodes[3].classList.toggle('bad', v > 0.46);
      x1.setAttribute('opacity', fail.toFixed(2));
      pile.forEach((r, k) => r.setAttribute('opacity', phase(v, 0.48 + k * 0.012, 0.5 + k * 0.012).toFixed(2)));
      const flash = phase(v, 0.07, 0.09) - phase(v, 0.09, 0.15) + 0.6 * (phase(v, 0.46, 0.47) - phase(v, 0.47, 0.52));
      stage.style.setProperty('--flash', (reduced ? 0 : flash * 0.5).toFixed(3));
      const out = phase(v, 0.93, 0.99);
      words.forEach(el => { if (el) el.style.opacity = out > 0 ? (1 - out).toFixed(3) : ''; });
      if (reduced || !raf) draw(performance.now());
    },
    actor() {
      const r = slot.getBoundingClientRect(), k = 0.5 - 0.5 * Math.cos(Math.PI * phase(p, 0.78, 0.99));
      if (k <= 0) return { x: r.left, y: r.top, w: r.width, h: r.height };
      if (!strip || p < 0.79) strip = measureStrip();
      const st = sec.querySelector('.stage').getBoundingClientRect(), t = strip.slot;
      return { x: r.left + (st.left + t.x - r.left) * k, y: r.top + (st.top + t.y - r.top) * k, w: r.width + (t.w - r.width) * k, h: r.height + (t.h - r.height) * k };
    },
  };
}
