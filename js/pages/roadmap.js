// The roadmap as a skill map: eight bars that climb, each filled by your ticked checks.
// Click a level to open it. Readiness checks persist in localStorage (shared with the nav and story).
import { LEVELS } from '../data/roadmap.js';
import { createProgress } from '../lib/progress.js';

const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const code = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
// one glyph per level, drawn from the story's own objects
const GLYPH = [
  '<rect x="18" y="10" width="12" height="22" fill="currentColor"/>',                                                         // L0 the cursor
  '<path d="M8 14l8 6-8 6" fill="none" stroke="currentColor" stroke-width="3"/><rect x="20" y="25" width="14" height="3" fill="currentColor"/>', // L1 prompt
  '<circle cx="20" cy="20" r="9" fill="none" stroke="currentColor" stroke-width="3"/><path d="M27 27l8 8" stroke="currentColor" stroke-width="3"/>', // L2 magnifier
  '<g fill="currentColor"><rect x="8" y="8" width="10" height="10"/><rect x="22" y="8" width="10" height="10"/><rect x="8" y="22" width="10" height="10"/><rect x="22" y="22" width="10" height="10" opacity=".35"/></g>', // L3 blocks
  '<g fill="currentColor"><rect x="8" y="12" width="9" height="16"/><rect x="23" y="12" width="9" height="16" opacity=".5"/></g>',   // L4 two cursors
  '<g fill="none" stroke="currentColor" stroke-width="3"><rect x="4" y="13" width="12" height="12"/><rect x="24" y="13" width="12" height="12"/><path d="M16 19h8"/></g>', // L5 boxes
  '<path d="M4 22h8l4-10 6 18 4-8h10" fill="none" stroke="currentColor" stroke-width="3"/>',                                  // L6 the alert pulse
  '<g fill="none" stroke="currentColor" stroke-width="2.5"><rect x="4" y="6" width="32" height="28"/><path d="M4 16h32M14 16v18M26 6v10"/></g>', // L7 blueprint
];
// L7: the story's checkout system as a floor plan. Rooms are services, doorways are the calls between them,
// the outer wall is your trust boundary, and the payment provider is a building across the street.
const PLAN = `<figure class="plan">
  <svg viewBox="0 0 720 300" role="img" aria-label="Floor plan of the checkout system: gateway at the entrance, checkout API, order service with the orders database as a vault, a queue as a corridor, the payments worker by the outer wall, and the payment provider outside, across the trust boundary.">
    <g class="plan__walls">
      <path d="M550 120V20H10v260h540V160"/>
      <path d="M10 150h40M90 150h40M130 20v100M130 180v100M260 20v70M260 130v150M260 190h140M400 20v170M400 230v50"/>
    </g>
    <path class="plan__route" d="M-10 165H70V150h100v-40h130v70h140v30h120v-60h80"/>
    <g class="plan__ext"><rect x="610" y="70" width="100" height="140"/></g>
    <rect class="plan__vault" x="280" y="210" width="100" height="56"/>
    <g class="plan__label">
      <text x="24" y="44">Gateway</text><text x="144" y="44">Checkout API</text><text x="274" y="44">Order service</text>
      <text x="290" y="244">orders DB</text><text x="414" y="44">Queue</text><text x="414" y="262">Payments worker</text>
      <text x="620" y="94">Provider</text><text x="620" y="112" class="plan__soft">not yours</text>
      <text x="556" y="270" class="plan__soft">trust boundary</text>
    </g>
  </svg>
  <figcaption>The same system as the story, drawn as a building: who enters where, which rooms talk, what sits outside your walls.</figcaption>
</figure>`;
const store = createProgress(localStorage, Object.fromEntries(LEVELS.map(l => [l.id, l.ready.length])));
const map = document.querySelector('.map'), host = document.querySelector('.levels');

host.innerHTML = LEVELS.map((l, i) => `
<details class="lv lv--${i}" id="${l.id}">
  <summary>
    <span class="lv__glyph"><svg viewBox="0 0 40 40" aria-hidden="true">${GLYPH[i]}</svg></span>
    <span class="lv__id">${l.id}</span>
    <span class="lv__name" role="heading" aria-level="2">${esc(l.name)}</span>
    <span class="lv__focus">${esc(l.focus)}</span>
    <span class="lv__count" data-count="${l.id}"></span>
  </summary>
  <div class="lv__body">
    ${i === 7 ? PLAN : ''}
    <div class="lv__you"><span>Only you can</span><p>${esc(l.you)}</p></div>
    <div class="lv__cols">
      <div><h3>Exercises</h3><ol>${l.exercises.map(x => `<li>${code(x)}</li>`).join('')}</ol></div>
      <div><h3>Learn</h3><ul>${l.learn.map(x => `<li>${code(x)}</li>`).join('')}</ul></div>
      <div><h3>Working with AI here</h3><p>${code(l.ai)}</p><p class="lv__time">Usually ${esc(l.time)}</p></div>
    </div>
    <div class="lv__ready"><h3>You're ready to move on when</h3>
      ${l.ready.map((r, j) => `<label class="check"><input type="checkbox" data-l="${l.id}" data-i="${j}"><span>${esc(r)}</span></label>`).join('')}
    </div>
  </div>
</details>`).join('');

const paint = () => {
  const st = store.get(), here = store.level();
  map.innerHTML = LEVELS.map((l, i) => {
    const n = l.ready.filter((_, j) => st.checks[l.id]?.[j]).length, f = n / l.ready.length;
    return `<a class="map__lv${i === here ? ' is-here' : ''}${f === 1 ? ' is-done' : ''}" href="#${l.id}" style="--h:${(i + 1) / LEVELS.length};--f:${f}" aria-label="${l.id} ${esc(l.name)}: ${n} of ${l.ready.length} checks${i === here ? ', you are here' : ''}">
      <span class="map__bar"><i></i></span>
      <span class="map__glyph"><svg viewBox="0 0 40 40" aria-hidden="true">${GLYPH[i]}</svg></span>
      <b>${l.id}</b><span class="map__name">${esc(l.name)}</span>
    </a>`;
  }).join('');
  host.querySelectorAll('input[data-l]').forEach(b => { b.checked = !!st.checks[b.dataset.l]?.[b.dataset.i]; });
  LEVELS.forEach(l => { const n = l.ready.filter((_, j) => st.checks[l.id]?.[j]).length; host.querySelector(`[data-count="${l.id}"]`).textContent = `${n}/${l.ready.length}`; });
};
host.addEventListener('change', e => { const b = e.target; if (b.dataset.l) { store.tick(b.dataset.l, +b.dataset.i, b.checked); paint(); } });
map.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  const d = document.getElementById(a.getAttribute('href').slice(1)); if (d) d.open = true;
});
paint();
const open = location.hash ? document.getElementById(location.hash.slice(1)) : host.children[store.level()];
if (open) { open.open = true; if (location.hash) open.scrollIntoView(); }
document.documentElement.dataset.ready = '1';
