// Three rounds of the bug hunt; results persist so the score survives a reload.
import { BUGS } from '../data/bugs.js';
import { mountDiff, esc } from '../diff.js';
import { createProgress } from '../lib/progress.js';
import { scoreOf } from '../lib/bughunt.js';

const store = createProgress(localStorage);
const rounds = document.querySelector('.hunt__rounds'), title = document.querySelector('.hunt__title');
const diff = document.querySelector('.diff'), result = document.querySelector('.hunt__result'), score = document.querySelector('.hunt__score');
let cur = 0;

const paint = () => {
  const s = store.get().scores;
  rounds.innerHTML = BUGS.map((b, i) => {
    const r = s[b.id];
    const tag = r === undefined ? 'to do' : r ? '<span class="r-ok">caught</span>' : '<span class="r-miss">missed</span>';
    return `<button type="button" role="listitem" data-i="${i}" aria-current="${i === cur}"><span>${esc(b.title)}</span><em>${tag}</em></button>`;
  }).join('');
  const sc = scoreOf(Object.fromEntries(BUGS.map(b => [b.id, !!s[b.id]])));
  score.textContent = `${sc.right} / ${sc.total} caught`;
};
const show = i => {
  cur = i; result.innerHTML = ''; title.textContent = BUGS[i].title;
  window.__hunt = mountDiff(diff, BUGS[i], {
    resultEl: result, nextLabel: i < BUGS.length - 1 ? 'Next round' : null,
    onAnswer: r => { if (r.picked != null) store.setScore(BUGS[i].id, r.correct); paint(); result.querySelector('[data-next]')?.addEventListener('click', () => { show(i + 1); title.scrollIntoView({ behavior: 'smooth', block: 'start' }); }); },
  });
  paint();
};
rounds.addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) show(+b.dataset.i); });
show(0);
document.documentElement.dataset.ready = '1';
