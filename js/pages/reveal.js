// One-shot staggered entrances. Content is visible without script (the class is only hidden once JS runs).
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const sibs = [...e.target.parentElement.children];
  e.target.style.transitionDelay = `${Math.min(4, sibs.indexOf(e.target)) * 80}ms`;
  e.target.classList.add('is-in'); io.unobserve(e.target);
}), { rootMargin: '0px 0px -8% 0px' });
const scan = () => document.querySelectorAll('.rv-once:not(.is-in)').forEach(el => io.observe(el));
// Pages that render content later (roadmap, bug hunt) add their own .rv-once nodes first.
requestAnimationFrame(scan);
document.documentElement.dataset.ready = '1';
