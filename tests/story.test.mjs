// Guards for the visual refinement: the story stays short in words and in scroll, the one cursor
// exists, reveal ranges are valid, and answers are never in the markup before you answer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BUGS, STORY_BUG } from '../js/data/bugs.js';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const index = read('index.html');
const main = index.slice(index.indexOf('<main>'), index.indexOf('</main>'));

// Visible story words: main, minus drawings, code, the editor, the diff and decoration.
function storyWords(html) {
  const stripped = html
    .replace(/<svg[\s\S]*?<\/svg>/g, ' ')
    .replace(/<code[\s\S]*?<\/code>/g, ' ')
    .replace(/<div class="editor[\s\S]*?<canvas class="hello__mc"/, ' ')
    .replace(/<(\w+)[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&\w+;/g, ' ');
  return stripped.split(/\s+/).filter(w => /[A-Za-z0-9]/.test(w)).length;
}

test('story copy stays within budget (one headline, at most one short line per moment)', () => {
  const n = storyWords(main);
  assert.ok(n <= 130, `story has ${n} visible words; budget 130`);
});

test('story scroll stays within budget', () => {
  const lens = [...main.matchAll(/--len:\s*(\d+)vh/g)].map(m => +m[1]);
  assert.equal(lens.length, 8, 'eight pinned chapters');
  const total = lens.reduce((a, b) => a + b, 0);
  // raised from 1500 when the opening shot (hero) and the connected transitions arrived; the hello chapter
  // overlaps the hero by 100vh, so the real scroll is 100vh less than this sum; raised to 1900 in the final
  // polish: the trace now overlaps the incident by 100vh too (another 100vh less than the sum), the incident
  // gained 20vh for the strip's hand-off and the climb 55vh so its seven scales of zoom are not rushed
  assert.ok(total <= 1900, `pinned chapters total ${total}vh; budget 1900vh`);
  const hero = +main.match(/data-ch="hero"[^>]*--len:\s*(\d+)vh/)[1];
  assert.ok(hero <= 300, `the opening shot is ${hero}vh; keep it at most 300vh (three screens)`);
  const trace = +main.match(/id="trace"[^>]*--len:\s*(\d+)vh/)[1];
  assert.ok(trace >= 400, 'the signature transition keeps its length');
});

test('exactly one amber actor, and every chapter has a stage', () => {
  assert.equal((index.match(/id="actor"/g) || []).length, 1);
  const chapters = [...main.matchAll(/<section class="ch [^"]*" data-ch="(\w+)"/g)].map(m => m[1]);
  assert.deepEqual(chapters, ['hero', 'hello', 'flood', 'lean', 'incident', 'trace', 'climb', 'close']);
  for (const c of chapters) {
    const at = main.indexOf(`data-ch="${c}"`);
    assert.ok(main.slice(at, at + 400).includes('class="stage"'), `${c} has a stage`);
  }
});

test('reveal ranges are ordered and inside 0..1', () => {
  for (const m of main.matchAll(/data-(in|out)="([^"]+)"/g)) {
    const [a, b] = m[2].split(',').map(Number);
    assert.ok(a >= 0 && b <= 1 && a < b, `bad range ${m[0]}`);
  }
});

test('hands-on moments keep a Skip', () => {
  assert.match(main, /class="editor__skip" href="#flood">Skip</);
  assert.match(read('js/story/review.js'), /skipLabel: 'Skip'/);
});

test('no answer is in the markup before you answer', () => {
  for (const f of ['index.html', 'bughunt.html']) {
    const html = read(f);
    for (const b of [...BUGS, STORY_BUG]) assert.ok(!html.includes(b.explanation.why.slice(0, 40)), `${f} leaks the answer to ${b.id ?? b.title}`);
  }
});

test('secondary pages load the shared diff styles, not the story', () => {
  for (const f of ['roadmap.html', 'bughunt.html', 'guide.html', 'manifesto.html']) {
    const html = read(f);
    assert.match(html, /css\/pages\.css/);
    assert.ok(!html.includes('css/story.css'), `${f} should not load story.css`);
    assert.match(html, /<h1/, `${f} has a heading`);
  }
});

test('field guide explanations are progressive (inside details)', () => {
  const g = read('guide.html');
  const rules = (g.match(/class="rule[ "]/g) || []).length;
  assert.equal((g.match(/<details class="rule__more"/g) || []).length, rules);
  assert.ok(rules >= 6);
});

// ── technical accuracy (release review) ─────────────────────────────────────
test('the printed trace keeps one process per stack: other services appear only as spans of one trace ID', () => {
  const src = readFileSync(new URL('../js/story/trace.js', import.meta.url), 'utf8');
  const lines = eval(src.match(/const TRACE = (\[[\s\S]*?\]);/)[1].replace(/\/\/.*$/gm, ''));
  const frames = lines.filter(l => l.trim().startsWith('at ')), spans = lines.filter(l => l.startsWith('span '));
  assert.ok(frames.every(l => /src\/(payments|workers|lib)\//.test(l) || /Promise\.all/.test(l)), 'stack frames are the worker process only');
  assert.equal(spans.length, 3);
  assert.equal(new Set(spans.map(l => l.match(/trace (\w+)/)[1])).size, 1, 'one shared trace ID');
  assert.match(src, /'In the distributed trace'/);
});

test('payment examples never equate a timeout with a failed or missing charge', async () => {
  const { BUGS, STORY_BUG } = await import('../js/data/bugs.js');
  const all = JSON.stringify([...BUGS, STORY_BUG]);
  assert.ok(!/no charge behind it/.test(all));
  assert.match(STORY_BUG.explanation.fix, /unknown/);
  assert.match(BUGS.find(b => b.id === 'double-charge').explanation.fix, /unknown/);
  assert.ok(!index.includes('with no charge.'), 'incident copy: the charge is unknown, not absent');
});

test('the export streams pages to a writer instead of collecting every user in memory', async () => {
  const { BUGS } = await import('../js/data/bugs.js');
  const code = BUGS.find(b => b.id === 'skipped-page').lines.map(l => l.code).join('\n');
  assert.ok(!/out\.push|const out = \[\]|return out/.test(code));
  assert.match(code, /csv\.write\(row\)/);
  assert.ok(!/SELECT \*/.test(code), 'export names its columns');
  const bug = BUGS.find(b => b.id === 'skipped-page');
  assert.match(bug.lines.find(l => l.n === bug.answer).code, /\(page \+ 1\) \* pageSize/, 'the one wrong line is still the offset');
});

test('no third-party requests: fonts are self-hosted with their licences', () => {
  for (const f of ['index.html', 'roadmap.html', 'bughunt.html', 'guide.html', 'manifesto.html']) {
    const h = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    assert.ok(!/https?:\/\/(?!localhost)[^"']*\.(css|js|woff2?)|fonts\.googleapis|gstatic/.test(h), `${f} loads a third-party resource`);
  }
  for (const f of ['fonts/OFL-BricolageGrotesque.txt', 'fonts/OFL-JetBrainsMono.txt', 'css/fonts.css']) readFileSync(new URL(`../${f}`, import.meta.url));
});
