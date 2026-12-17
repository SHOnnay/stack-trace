// Chapter 8: the line you caught in the review arrives here with the cursor that caught it, and is deleted;
// the machine types its half in its place; your half lands word by word; then the cursor grows until it is
// the whole screen, and the screen becomes the way forward.
import { phase, easeInOut } from '../lib/geometry.js';
import { STORY_BUG } from '../data/bugs.js';

const LINE = 'The machine writes the code.';
const quart = k => (k < 0.5 ? 8 * k ** 4 : 1 - Math.pow(-2 * k + 2, 4) / 2);
const CAUGHT = STORY_BUG.lines.find(l => l.n === STORY_BUG.answer)?.code.trim() ?? '';

export default function close(sec, { reduced } = {}) {
  const typed = sec.querySelector('.close__typed'), words = [...sec.querySelectorAll('.close__b .w')];
  const slot = sec.querySelector('.close__slot'), go = sec.querySelector('.close__go'), stage = sec.querySelector('.stage'), fill = sec.querySelector('.close__fill');
  const caret = Object.assign(document.createElement('span'), { className: 'close__caret' }); caret.setAttribute('aria-hidden', 'true');
  typed.after(caret);
  // the signature: "Begin" is typed in ink on the amber the cursor became, letter by letter, in the same
  // weight-and-width motion as the title at the very start, and the ink cursor from the poster parks after it
  const word = sec.querySelector('.close__word'), label = word.textContent.trim();
  word.setAttribute('aria-label', label); word.textContent = '';
  const letters = [...label].map(c => { const sp = document.createElement('span'); sp.textContent = c; sp.setAttribute('aria-hidden', 'true'); word.appendChild(sp); return sp; });
  const ink = Object.assign(document.createElement('i'), { className: 'close__ink' }); ink.setAttribute('aria-hidden', 'true'); word.appendChild(ink);
  let p = 0, ownNav = false;
  return {
    progress(v) {
      p = v;
      // the stage pins at about .23: until .3 the caught line, .3–.38 deleted back to nothing, .38–.52 the machine's line
      const del = phase(v, 0.3, 0.38), ty = phase(v, 0.38, 0.52);
      const caught = !reduced && v < 0.38 && CAUGHT;
      typed.textContent = caught ? CAUGHT.slice(0, Math.round(CAUGHT.length * (1 - del))) : LINE.slice(0, Math.round(LINE.length * (reduced ? phase(v, 0.25, 0.4) : ty)));
      typed.classList.toggle('is-caught', !!caught);
      words.forEach((w, i) => w.style.setProperty('--wk', easeInOut(phase(v, 0.52 + i * 0.04, 0.6 + i * 0.04)).toFixed(3)));
      const g = phase(v, 0.86, 0.885), ty2 = reduced ? 1 : phase(v, 0.87, 0.97);
      go.style.setProperty('--go', g.toFixed(3)); sec.style.setProperty('--go', g.toFixed(3));
      go.classList.toggle('live', g > 0.5);
      go.tabIndex = g > 0.5 ? 0 : -1;
      letters.forEach((el, i) => {
        const a = (i / letters.length) * 0.75, k = reduced ? 1 : phase(ty2, a, a + 0.25), e = easeInOut(k);
        el.style.setProperty('--on', k > 0 ? 1 : 0);
        el.style.setProperty('--wg', (200 + 600 * e).toFixed(0)); el.style.setProperty('--wd', (75 + 25 * e).toFixed(1));
      });
      const typedN = letters.filter(el => el.style.getPropertyValue('--on') === '1').length;
      const lastOn = letters[Math.max(0, typedN - 1)]; if (ink.previousSibling !== lastOn) lastOn.after(ink);
      ink.style.opacity = g > 0.5 ? 1 : 0;
      ink.classList.toggle('blink', ty2 >= 1);
      frame();
    },
    actor() { return frame(); },
  };
  // the fill and the nav are painted here, from both progress (so a jump away clears them) and the actor loop
  function frame() {
    const a = caret.getBoundingClientRect(), r = slot.getBoundingClientRect(), st = stage.getBoundingClientRect();
    // the caret of the typed line, then it moves to the end of your sentence
    const m = easeInOut(phase(p, 0.56, 0.72));
    const c = { x: a.left + (r.left - a.left) * m, y: a.top + (r.top - a.top) * m, w: a.width + (r.width - a.width) * m, h: a.height + (r.height - a.height) * m };
    const k = reduced ? easeInOut(phase(p, 0.74, 0.88)) : quart(phase(p, 0.72, 0.87)); // the opening's iris, in reverse
    // the growth happens inside the stage (behind the words); the actor hands over to it
    const kk = reduced ? (k > 0 ? 1 : 0) : k;
    const x = (c.x - st.left) * (1 - kk), y = (c.y - st.top) * (1 - kk);
    const w = c.w + (st.width - c.w) * kk, h = c.h + (st.height - c.h) * kk;
    fill.style.opacity = reduced ? k.toFixed(3) : k > 0.001 ? 1 : 0; // reduced motion: the amber fades in whole, nothing grows
    fill.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    fill.style.width = `${w.toFixed(1)}px`; fill.style.height = `${h.toFixed(1)}px`;
    sec.classList.toggle('is-filled', k > 0.6);
    // the nav reads as ink on the amber, the same way it does on the opening poster
    const bd = document.body.dataset, sr = sec.getBoundingClientRect(), over = sr.top <= 30 && sr.bottom > 30, want = over && k > 0.96;
    if (want && bd.navL !== 'amber') { bd.navL = 'amber'; bd.navR = 'amber'; ownNav = true; }
    else if (!want && ownNav) { delete bd.navL; delete bd.navR; ownNav = false; }
    return { ...c, o: k > 0.001 ? 0 : 1, still: p > 0.25 && p < 0.56 };
  }
}
