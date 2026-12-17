import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkAnswer, scoreOf, validateChallenge } from '../js/lib/bughunt.js';
import { BUGS, STORY_BUG } from '../js/data/bugs.js';

const ch = { id: 'x', answer: 3, lines: [{ n: 1 }, { n: 2 }, { n: 3 }], explanation: { why: 'w', spot: 's', fix: 'f' } };

test('right line is correct', () => assert.equal(checkAnswer(ch, 3).correct, true));
test('wrong line is incorrect but returns the answer', () => {
  const r = checkAnswer(ch, 1);
  assert.equal(r.correct, false); assert.equal(r.answer, 3);
});
test('score counts rights', () => assert.deepEqual(scoreOf({ a: true, b: false, c: true }), { right: 2, total: 3 }));
test('every shipped challenge is valid with exactly one answer line', () => {
  for (const c of [...BUGS, STORY_BUG]) assert.deepEqual(validateChallenge(c), [], c.id);
  assert.equal(BUGS.length, 3);
});
