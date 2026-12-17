// Edit decision lists for the showcase videos. Every shot is the real website, driven frame by frame.
//   intro  : the opening on its own clock (seconds of site time from..to)
//   scroll : page scrolled from one story position to another ('chapter:p', a y in px, or '#id'); `each` runs per frame (k 0..1),
//            `at` runs once at a given k
//   card   : the end card (scripts/showcase/endcard.html)
// `cut` is how the shot enters: 'cut' (hard) or a number of frames to cross-dissolve. `sfx` cues the sound design.

const teaser = [
  { kind: 'intro', from: 0.5, to: 3.4, secs: 2.3, sfx: ['type'] },
  { kind: 'scroll', from: 'hero:0.06', to: 'hero:0.86', secs: 2.6, ease: 'in', sfx: ['rise'] },
  { kind: 'scroll', from: 'flood:0.18', to: 'flood:0.8', secs: 1.7, ease: 'linear', cut: 'cut', sfx: ['hit', 'type'] },
  { kind: 'scroll', from: 'incident:0.05', to: 'incident:0.3', secs: 1.6, ease: 'out', cut: 'cut', sfx: ['impact', 'alarm'], vert: { from: 'incident:0.2', to: 'incident:0.5' } },
  { kind: 'scroll', from: 'trace:0.1', to: 'trace:0.42', secs: 2.0, ease: 'inout', cut: 'cut', sfx: ['rise'], vert: { from: 'trace:0.2', to: 'trace:0.5' } },
  { kind: 'scroll', from: 'trace:0.9', to: 'trace:0.99', secs: 1.3, ease: 'out', cut: 6, sfx: ['tone'] },
  { kind: 'card', secs: 3.0, short: true, cut: 'cut', sfx: ['type', 'resolve'] },
];

const trailer = [
  // beginning
  { kind: 'intro', from: 0.3, to: 4.2, secs: 3.2, sfx: ['bed', 'type'] },
  { kind: 'scroll', from: 'hero:0.06', to: 'hero:1', secs: 3.6, ease: 'inout', sfx: ['rise'] },
  { kind: 'scroll', from: 'hello:0.2', to: 'hello:0.2', secs: 1.5, cut: 'cut', each: 'k => __chapters.hello.typeTo(Math.round(Math.min(1, k * 1.25) * 21))', at: [[0.9, '() => __chapters.hello.play()']], sfx: ['type'] },
  // AI acceleration
  { kind: 'scroll', from: 'hello:0.5', to: 'flood:0.82', secs: 3.0, ease: 'in', cut: 'cut', sfx: ['hit', 'type'] },
  // false confidence
  { kind: 'scroll', from: 'lean:0.25', to: 'lean:0.9', secs: 2.6, ease: 'inout', cut: 'cut', sfx: ['tick'] },
  // failure
  { kind: 'scroll', from: 'incident:0.04', to: 'incident:0.62', secs: 3.0, ease: 'inout', cut: 'cut', sfx: ['impact', 'alarm'] },
  { kind: 'scroll', from: 'incident:0.8', to: 'incident:0.92', secs: 1.3, ease: 'out', cut: 6 },
  // understanding
  { kind: 'scroll', from: 'trace:0.02', to: 'trace:0.6', secs: 3.4, ease: 'inout', cut: 'cut', sfx: ['rise'], vert: { from: 'trace:0.16' } },
  { kind: 'scroll', from: 'trace:0.84', to: 'trace:0.99', secs: 1.8, ease: 'out', cut: 8, sfx: ['tone'] },
  { kind: 'scroll', from: 'climb:0.3', to: 'climb:0.82', secs: 2.8, ease: 'inout', cut: 'cut', sfx: ['rise'] },
  // the tools, briefly
  { kind: 'scroll', page: 'roadmap.html', from: 0, to: 260, secs: 1.4, ease: 'out', cut: 'cut', sfx: ['tick'] },
  { kind: 'scroll', page: 'bughunt.html', from: 0, to: 0, secs: 1.6, cut: 'cut', at: [[0.35, '() => __hunt.pick(2)']], sfx: ['tick'] },
  // human judgment
  { kind: 'scroll', from: 'close:0.86', to: 'close:0.97', secs: 1.8, ease: 'out', cut: 'cut', sfx: ['hit'], vert: { from: 'close:0.88' } },
  { kind: 'card', secs: 4.2, cut: 'cut', sfx: ['type', 'resolve'] },
];

// the full story at a reading pace, then a short tour of the four pages
const S = (from, to, secs, o = {}) => ({ kind: 'scroll', from, to, secs, ease: 'linear', cut: 'cut', ...o });
const walkthrough = [
  { kind: 'intro', from: 0, to: 5.0, secs: 5.0, sfx: ['bed', 'type'], nav: true },
  S('hero:0', 'hero:1', 8, { ease: 'inout', cut: 0, nav: true, sfx: ['rise'] }),
  S('hello:0.2', 'hello:0.2', 3.2, { cut: 0, nav: true, each: 'k => __chapters.hello.typeTo(Math.round(Math.min(1, k * 1.3) * 21))', at: [[0.82, '() => __chapters.hello.play()']], sfx: ['type'] }),
  S('hello:0.2', 'hello:1', 5, { cut: 0, nav: true, ease: 'in' }),
  S('flood:0', 'flood:1', 6, { cut: 0, nav: true, sfx: ['hit', 'type'] }),
  S('lean:0', 'lean:1', 6, { cut: 0, nav: true, sfx: ['tick'] }),
  S('incident:0', 'incident:1', 8, { cut: 0, nav: true, sfx: ['impact', 'alarm'] }),
  S('trace:0', 'trace:1', 16, { cut: 0, nav: true, ease: 'inout', sfx: ['rise', 'tone'] }),
  S('climb:0', 'climb:1', 9, { cut: 0, nav: true, ease: 'inout', sfx: ['rise'] }),
  S('#review', '#review', 3.4, { cut: 10, nav: true, at: [[0.4, '() => __review.pick(6)']], sfx: ['tick'] }),
  S('close:0.1', 'close:1', 9, { cut: 10, nav: true, ease: 'inout', sfx: ['type'] }),
  S(0, 900, 4, { page: 'roadmap.html', cut: 10, nav: true, ease: 'inout', at: [[0.55, "() => { const d = document.getElementById('L2'); d.open = true; d.scrollIntoView({ block: 'start' }); }"]] }),
  S(0, 0, 3.6, { page: 'bughunt.html', cut: 10, nav: true, at: [[0.4, '() => __hunt.pick(2)']], sfx: ['tick'] }),
  S(0, 1400, 4, { page: 'guide.html', cut: 10, nav: true, ease: 'inout', at: [[0.05, "() => document.querySelector('.rule details').open = true"]] }),
  S(0, 99999, 6, { page: 'manifesto.html', cut: 10, nav: true, ease: 'inout' }),
  { kind: 'card', secs: 5, cut: 10, sfx: ['type', 'resolve'] },
];

export const EDITS = {
  teaser: { shots: teaser },
  trailer: { shots: trailer },
  walkthrough: { shots: walkthrough },
};
