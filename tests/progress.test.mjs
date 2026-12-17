import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createProgress, KEY } from '../js/lib/progress.js';

const mem = (init = {}) => { const s = { ...init }; return { getItem: k => (k in s ? s[k] : null), setItem: (k, v) => { s[k] = String(v); }, _s: s }; };

test('empty storage gives empty state and level 0', () => {
  const p = createProgress(mem());
  assert.deepEqual(p.get(), { checks: {}, scores: {} });
  assert.equal(p.level(), 0);
});

test('corrupt storage falls back to empty', () => {
  const p = createProgress(mem({ [KEY]: '{not json' }));
  assert.deepEqual(p.get(), { checks: {}, scores: {} });
  const q = createProgress(mem({ [KEY]: '[1,2]' }));
  assert.deepEqual(q.get(), { checks: {}, scores: {} });
});

test('tick persists and survives reload', () => {
  const s = mem();
  createProgress(s).tick('L0', 1, true);
  assert.equal(createProgress(s).get().checks.L0[1], true);
});

test('level is the first level with an unticked item', () => {
  const s = mem();
  const p = createProgress(s, { L0: 2, L1: 3 });
  p.tick('L0', 0, true); p.tick('L0', 1, true);
  assert.equal(p.level(), 1);
});

test('setScore stores round result', () => {
  const s = mem();
  createProgress(s).setScore('retry', true);
  assert.equal(createProgress(s).get().scores.retry, true);
});

test('storage that throws does not crash', () => {
  const bad = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
  const p = createProgress(bad);
  p.tick('L0', 0, true);
  assert.equal(p.get().checks.L0[0], true);
});
