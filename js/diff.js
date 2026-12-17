// The review/diff component, shared by the story's last chapter and the Bug Hunt page.
// Never reveals the answer until the visitor picks a line or asks for it.
import { checkAnswer } from './lib/bughunt.js';

export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const codeify = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');

export function mountDiff(root, ch, { resultEl, onAnswer, skipHref, skipLabel = 'Skip', nextLabel } = {}) {
  let done = false;
  root.innerHTML = `
    <div class="diff__head" data-theme="blue"><span>${esc(ch.file)}</span><span>AI-written change · awaiting your review</span></div>
    <p class="diff__prompt">${esc(ch.prompt)}</p>
    <ol class="diff__lines" aria-label="Changed lines. Choose the one that should not ship."></ol>
    <div class="diff__foot">
      <button class="btn btn--ghost" type="button" data-show><span>Show me the answer</span></button>
      ${skipHref ? `<a class="btn btn--ghost" href="${esc(skipHref)}"><span>${esc(skipLabel)}</span></a>` : ''}
      <span class="muted">Only green lines are new. Pick one.</span>
    </div>`;
  const list = root.querySelector('.diff__lines');
  const buttons = ch.lines.map(l => {
    const li = document.createElement('li');
    const b = document.createElement(l.kind === 'add' ? 'button' : 'div');
    b.className = `diff__line diff__line--${l.kind}`;
    if (l.kind === 'add') { b.type = 'button'; b.setAttribute('aria-label', `Line ${l.n}: ${l.code.trim()}`); }
    b.innerHTML = `<span class="n">${l.n}</span><span class="s"><span>${l.kind === 'add' ? '+' : ' '}</span></span><span class="c">${esc(l.code)}</span>`;
    b.dataset.n = l.n; b.style.setProperty("--i", l.n);
    li.appendChild(b); list.appendChild(li);
    return b;
  });

  const reveal = picked => {
    if (done) return; done = true;
    const r = checkAnswer(ch, picked);
    buttons.forEach(b => { if (b.tagName === 'BUTTON') b.disabled = true; if (+b.dataset.n === r.answer) b.classList.add('is-answer'); if (+b.dataset.n === picked) b.classList.add('is-picked'); });
    root.querySelector('[data-show]').disabled = true;
    const title = picked == null ? `It's line ${r.answer}.` : r.correct ? `Line ${r.answer}. Caught it.` : `Close. It's line ${r.answer}.`;
    const html = `<div class="verdict">
      <p class="verdict__title ${picked == null ? '' : r.correct ? 'good' : 'miss'}">${title}</p>
      <dl><div><dt>Why it breaks</dt><dd>${codeify(r.explanation.why)}</dd></div>
      <div><dt>How to spot it</dt><dd>${codeify(r.explanation.spot)}</dd></div>
      <div><dt>The fix</dt><dd>${codeify(r.explanation.fix)}</dd></div></dl>
      ${nextLabel ? `<p><button class="btn btn--ink" type="button" data-next>${esc(nextLabel)}</button></p>` : ''}
    </div>`;
    (resultEl || root).insertAdjacentHTML('beforeend', html);
    onAnswer?.({ ...r, picked });
  };
  buttons.forEach(b => b.tagName === 'BUTTON' && b.addEventListener('click', () => reveal(+b.dataset.n)));
  root.querySelector('[data-show]').addEventListener('click', () => reveal(null));
  return { pick: n => reveal(n) };
}
