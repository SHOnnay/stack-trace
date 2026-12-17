// Chapter 7: the final review uses the Bug Hunt engine with the story's own bug.
// The actor waits at the end of the instruction, then sits beside the line you pick.
import { mountDiff } from '../diff.js';
import { STORY_BUG } from '../data/bugs.js';

export default function review(sec) {
  const ask = sec.querySelector('.review__head p');
  const slot = document.createElement('span'); slot.style.cssText = 'display:inline-block;width:.55em;height:.9em;margin-left:.15em;vertical-align:-0.1em'; ask.appendChild(slot);
  let picked = null;
  const d = mountDiff(sec.querySelector('.diff'), STORY_BUG, { resultEl: sec.querySelector('.review__result'), skipHref: '#close', skipLabel: 'Skip', onAnswer: r => { picked = sec.querySelector(`.diff__line[data-n="${r.picked ?? r.answer}"]`); } });
  window.__review = d;
  return {
    actor() {
      const t = picked ? picked.querySelector('.n') : slot;
      const r = t.getBoundingClientRect();
      return picked ? { x: r.left - 4, y: r.top + 2, w: 8, h: r.height - 4 } : { x: r.left, y: r.top, w: r.width, h: r.height };
    },
  };
}
