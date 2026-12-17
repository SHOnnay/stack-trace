import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keyframesAt, stageAt, lerpRect } from '../js/lib/geometry.js';

test('keyframes hold outside range and hit keys exactly', () => {
  const k = [{ p: 0.2, v: [0, 0] }, { p: 0.6, v: [100, 50] }, { p: 1, v: [100, 0] }];
  assert.deepEqual(keyframesAt(k, 0), [0, 0]);
  assert.deepEqual(keyframesAt(k, 0.6), [100, 50]);
  assert.deepEqual(keyframesAt(k, 1.5), [100, 0]);
  const m = keyframesAt(k, 0.4);
  assert.ok(m[0] > 0 && m[0] < 100);
});

test('camera is continuous across keys', () => {
  const k = [{ p: 0, v: [0, 0, 1440, 900] }, { p: 0.5, v: [600, 200, 400, 250] }, { p: 1, v: [0, 0, 1440, 900] }];
  for (let p = 0; p < 1; p += 0.002) {
    const a = keyframesAt(k, p), b = keyframesAt(k, p + 0.002);
    a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) < 20, `jump at ${p}`));
  }
});

test('stageAt fades nodes in and out between stages', () => {
  const nodes = [{ at: [{ x: 0, y: 0, w: 10, h: 10 }, { x: 100, y: 0, w: 10, h: 10 }] }, { at: [null, { x: 5, y: 5, w: 5, h: 5 }] }];
  assert.equal(stageAt(nodes, 0)[1].o, 0);
  assert.equal(stageAt(nodes, 1)[1].o, 1);
  assert.equal(stageAt(nodes, 1)[0].x, 100);
});

test('lerpRect defaults opacity to 1', () => {
  assert.deepEqual(lerpRect({ x: 0, y: 0, w: 0, h: 0 }, { x: 10, y: 10, w: 10, h: 10 }, 0.5), { x: 5, y: 5, w: 5, h: 5, o: 1 });
});
