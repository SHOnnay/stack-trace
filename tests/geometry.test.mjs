import { test } from 'node:test';
import assert from 'node:assert/strict';
import { piecesAt, phase } from '../js/lib/geometry.js';

const from = { x: 100, y: 50, w: 400 };
const to = [
  { x1: 0, y1: 0, x2: 100, y2: 0 }, { x1: 100, y1: 0, x2: 100, y2: 60 },
  { x1: 100, y1: 60, x2: 0, y2: 60 }, { x1: 0, y1: 60, x2: 0, y2: 0 },
];
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);

test('phase clamps and maps', () => {
  assert.equal(phase(0, 0.2, 0.4), 0); assert.equal(phase(1, 0.2, 0.4), 1); close(phase(0.3, 0.2, 0.4), 0.5);
});

test('t=0 pieces lie end to end on the trace line', () => {
  const p = piecesAt(from, to, 0);
  assert.equal(p.length, 4);
  close(p[0].x1, 100); close(p[3].x2, 500);
  for (const s of p) { close(s.y1, 50); close(s.y2, 50); }
  close(p[0].x2, p[1].x1);
});

test('t=1 pieces equal the blueprint segments', () => {
  const p = piecesAt(from, to, 1);
  p.forEach((s, i) => { close(s.x1, to[i].x1); close(s.y1, to[i].y1); close(s.x2, to[i].x2); close(s.y2, to[i].y2); });
});

test('reverse is exact: state depends only on t', () => {
  piecesAt(from, to, 0.6);
  const a = piecesAt(from, to, 0.3);
  const b = piecesAt(from, to, 0.3);
  assert.deepEqual(a, b);
});

test('motion is continuous: small dt gives small change', () => {
  for (let t = 0; t < 1; t += 0.01) {
    const a = piecesAt(from, to, t), b = piecesAt(from, to, t + 0.001);
    a.forEach((s, i) => assert.ok(Math.abs(s.x1 - b[i].x1) + Math.abs(s.y1 - b[i].y1) < 15, `jump at ${t}`));
  }
});
