// Registers each story chapter with ScrollTrigger and runs the actor: the one amber cursor that
// travels through every chapter. A chapter is driven only by its progress p (0..1), so scrolling
// backwards is exact and the dev preview can scrub it directly.
import { phase, lerpRect, easeInOut } from '../lib/geometry.js';
import hero from './hero.js';
import hello from './hello.js';
import flood from './flood.js';
import lean from './lean.js';
import incident from './incident.js';
import trace from './trace.js';
import climb from './climb.js';
import close from './close.js';
import review from './review.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const modules = { hero, hello, flood, lean, incident, trace, climb, close };
const chapters = {};
const providers = []; // in page order: { el, actor() -> {x,y,w,h,o} | null }

document.querySelectorAll('main > section').forEach(sec => {
  const name = sec.dataset.ch;
  if (!name) { // non-pinned section with its own actor target (the review)
    if (sec.id === 'review') providers.push({ el: sec, ...review(sec) });
    return;
  }
  const mod = modules[name]?.(sec, { reduced }) || {};
  const rvs = [...sec.querySelectorAll('[data-in]')].map(el => ({
    el, a: el.dataset.in.split(',').map(Number), o: el.dataset.out?.split(',').map(Number),
  }));
  let last = -1;
  const ch = { ...mod, el: sec, p: 0 };
  ch.progress = p => {
    ch.p = p;
    if (p === last) return; last = p;
    for (const r of rvs) {
      r.el.style.setProperty('--k', phase(p, r.a[0], r.a[1]).toFixed(4));
      if (r.o) r.el.style.setProperty('--o', phase(p, r.o[0], r.o[1]).toFixed(4));
    }
    mod.progress?.(p);
  };
  chapters[name] = ch;
  providers.push({ el: sec, actor: () => mod.actor?.(ch.p) ?? null });
  ch.progress(0);
});

gsap.registerPlugin(ScrollTrigger);
for (const c of Object.values(chapters)) {
  ScrollTrigger.create({
    trigger: c.el, start: c.el.dataset.start || 'top 60%', end: 'bottom bottom',
    onUpdate: s => c.progress(s.progress), onRefresh: s => c.progress(s.progress),
  });
}
document.fonts?.ready.then(() => ScrollTrigger.refresh());

// ── The actor ──────────────────────────────────────────────────────────────
// Between two chapters it blends from the leaving chapter's target to the entering one's,
// so the cursor visibly travels from scene to scene.
const actorEl = document.getElementById('actor');
let lastScroll = 0, lastMove = performance.now(), prev = '';
function actorFrame(now) {
  const H = innerHeight;
  let rect = null;
  // A = last provider whose section has reached the top; B = the next one
  let ai = -1;
  for (let i = 0; i < providers.length; i++) if (providers[i].el.getBoundingClientRect().top <= 1) ai = i;
  const A = providers[Math.max(0, ai)], B = providers[ai + 1];
  const ra = A.actor();
  const bottomA = A.el.getBoundingClientRect().bottom;
  if (ai >= 0 && B && bottomA < H) {
    const rb = B.actor();
    const k = easeInOut(phase(H - bottomA, 0, H * 0.9));
    rect = ra && rb ? lerpRect(ra, rb, k) : (k < 0.5 ? ra : rb);
  } else rect = ra;

  if (rect && rect.w > 0.5) {
    const s = `translate3d(${rect.x.toFixed(1)}px,${rect.y.toFixed(1)}px,0)`;
    const key = `${s}|${rect.w.toFixed(1)}|${rect.h.toFixed(1)}|${(rect.o ?? 1).toFixed(2)}`;
    if (key !== prev) {
      actorEl.style.transform = s;
      actorEl.style.width = `${rect.w}px`;
      actorEl.style.height = `${rect.h}px`;
      actorEl.style.opacity = rect.o ?? 1;
      prev = key;
    }
  } else if (prev !== 'off') { actorEl.style.opacity = 0; prev = 'off'; }

  if (scrollY !== lastScroll) { lastScroll = scrollY; lastMove = now; }
  actorEl.classList.toggle('is-idle', !reduced && now - lastMove > 500 && !rect?.still);
  requestAnimationFrame(actorFrame);
}
requestAnimationFrame(actorFrame);

// Dev hooks: jump to a chapter position, e.g. ?at=flood:0.5
function goTo(name, p) {
  const st = ScrollTrigger.getAll().find(s => s.trigger === chapters[name]?.el);
  if (!st) { document.getElementById(name)?.scrollIntoView(); return; }
  window.scrollTo(0, st.start + (st.end - st.start) * p);
  ScrollTrigger.update();
  chapters[name].progress(p);
}
window.__chapters = chapters;
window.__goTo = goTo;
const at = new URLSearchParams(location.search).get('at');
(document.fonts?.ready || Promise.resolve()).then(() => requestAnimationFrame(() => {
  ScrollTrigger.refresh();
  if (at) { const [n, p] = at.split(':'); chapters.hero?.skipIntro?.(); goTo(n, Number(p) || 0); }
  setTimeout(() => { document.documentElement.dataset.ready = '1'; }, at ? 100 : 0);
}));
