// Bug hunt engine. A challenge: { id, title, file, lines: [{ n, code, kind: 'add'|'ctx' }], answer, explanation: { why, spot, fix } }
export function checkAnswer(ch, lineNo) {
  return { correct: lineNo === ch.answer, answer: ch.answer, explanation: ch.explanation };
}

export function scoreOf(results) {
  const v = Object.values(results);
  return { right: v.filter(Boolean).length, total: v.length };
}

export function validateChallenge(ch) {
  const errs = [];
  if (!ch.id) errs.push('missing id');
  const ns = ch.lines.map(l => l.n);
  if (new Set(ns).size !== ns.length) errs.push('duplicate line numbers');
  const ans = ch.lines.find(l => l.n === ch.answer);
  if (!ans) errs.push('answer not in lines');
  else if (ans.kind !== 'add') errs.push('answer must be an added line');
  for (const k of ['why', 'spot', 'fix']) if (!ch.explanation?.[k]) errs.push(`missing explanation.${k}`);
  return errs;
}
