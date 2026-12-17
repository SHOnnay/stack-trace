// Shared page behaviour: nav ink follows the section under it, phone menu, "Continue at Lx".
if (new URLSearchParams(location.search).has('still')) document.documentElement.classList.add('still');
import { createProgress } from './lib/progress.js';
import { LEVELS } from './data/roadmap.js';

const nav = document.getElementById('nav');
if (document.querySelector('[data-theme]')) {
  // The innermost themed block under the nav bar decides its ink (a section, or a dark band inside one).
  let raf = 0, held = document.body.dataset.nav; // past the last section the nav keeps that section's ink
  const pick = () => {
    raf = 0;
    const hit = [...document.querySelectorAll('[data-theme]')].findLast(s => { const r = s.getBoundingClientRect(); return r.top <= 30 && r.bottom > 30; });
    if (hit?.tagName === 'SECTION') held = hit.dataset.theme;
    const t = hit?.dataset.theme ?? held;
    if (t) document.body.dataset.nav = t; else delete document.body.dataset.nav;
  };
  addEventListener('scroll', () => { raf ||= requestAnimationFrame(pick); }, { passive: true });
  addEventListener('resize', pick); pick();
}
const menu = nav?.querySelector('.nav__menu');
menu?.addEventListener('click', () => { const open = nav.classList.toggle('is-open'); menu.setAttribute('aria-expanded', open); menu.textContent = open ? 'Close' : 'Menu'; });

const store = createProgress(localStorage, Object.fromEntries(LEVELS.map(l => [l.id, l.ready.length])));
const any = Object.values(store.get().checks).some(c => Object.values(c).some(Boolean));
document.querySelectorAll('[data-continue]').forEach(a => {
  if (!any) return;
  const lv = LEVELS[store.level()];
  a.textContent = `Continue at ${lv.id}`;
  a.href = `roadmap.html#${lv.id}`;
});
