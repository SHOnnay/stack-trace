// Each challenge has exactly one wrong line. `code` is shown verbatim.
const L = (kind, ...rows) => rows.map(code => ({ kind, code }));
const number = rows => rows.map((r, i) => ({ n: i + 1, ...r }));

export const BUGS = [
  {
    id: 'double-charge',
    title: 'Retry the payment if the provider is slow',
    file: 'src/payments/charge.js',
    prompt: 'The AI was asked: "Payments sometimes time out. Add retries."',
    lines: number([
      ...L('ctx', 'export async function chargeOrder(order) {'),
      ...L('add',
        '  const res = await withRetry({ attempts: 3, retryOnTimeout: true }, () =>',
        '    payments.charges.create({',
        '      amount: order.totalCents,',
        '      currency: order.currency,',
        '      customer: order.customerId,',
        '    })',
        '  );',
        "  await db.orders.update(order.id, { status: 'paid', chargeId: res.id });",
        '  return res;'),
      ...L('ctx', '}'),
    ]),
    answer: 2,
    explanation: {
      why: 'A timeout does not mean the charge failed. The provider may have taken the money and the reply got lost. Retrying a request that creates something can charge the customer two or three times.',
      spot: 'Any time a retry wraps a request that creates or changes something (a POST), ask: what if the first attempt actually worked?',
      fix: 'Send an idempotency key with the request, e.g. `{ idempotencyKey: `order-${order.id}` }`, so the provider treats every retry as the same charge. Only then is retrying on timeout safe. If the last attempt still times out, the outcome is unknown: keep the order pending and check it with the provider before marking it paid or failed.',
    },
  },
  {
    id: 'missing-await',
    title: 'Save a note and answer fast',
    file: 'src/routes/notes.js',
    prompt: 'The AI was asked: "Add an endpoint that saves a note."',
    lines: number([
      ...L('add',
        "app.post('/api/notes', async (req, res) => {",
        '  const note = validateNote(req.body);',
        '  db.notes.insert({ ...note, userId: req.user.id });',
        '  res.status(201).json({ ok: true });',
        '});'),
    ]),
    answer: 3,
    explanation: {
      why: '`db.notes.insert` returns a promise that is never awaited. The client gets "201 Created" before the write happens, and if the insert fails (full disk, constraint, lost connection), the note is gone and nobody is told.',
      spot: 'In an async function, look at every call that talks to a database, network or file. If its result is not awaited, returned or handled, errors from it disappear.',
      fix: 'Write `await db.notes.insert(...)` and let errors reach your error handler. Turn on the `no-floating-promises` lint rule (typescript-eslint) to catch this everywhere.',
    },
  },
  {
    id: 'skipped-page',
    title: 'Export every user, 100 at a time',
    file: 'src/jobs/export-users.js',
    prompt: 'The AI was asked: "Export all users to CSV without loading them all at once."',
    lines: number([
      ...L('ctx', 'export async function exportAllUsers(file) {', '  const pageSize = 100;', '  let page = 0;', '  const csv = openCsvWriter(file);', '  while (true) {'),
      ...L('add',
        '    const rows = await db.query(',
        "      'SELECT id, email, name FROM users ORDER BY id LIMIT $1 OFFSET $2',",
        '      [pageSize, (page + 1) * pageSize]',
        '    );',
        '    for (const row of rows) await csv.write(row);',
        '    if (rows.length < pageSize) break;',
        '    page++;'),
      ...L('ctx', '  }', '  await csv.close();', '}'),
    ]),
    answer: 8,
    explanation: {
      why: '`page` starts at 0, but the offset is `(page + 1) * pageSize`, so the first query starts at row 100. The first 100 users never reach the export, and nothing errors.',
      spot: 'Check the first iteration by hand: page = 0 gives OFFSET 100. Off-by-one bugs live in the first and last pass of a loop.',
      fix: 'Use `page * pageSize` as the offset. For big tables, prefer keyset pagination (`WHERE id > $lastId ORDER BY id LIMIT 100`), which is also faster than OFFSET.',
    },
  },
];

// The story's final review. It is the chapter 4 incident, made silent.
export const STORY_BUG = {
  id: 'silent-paid',
  title: 'Stop the 3 AM crash in chargeOrder',
  file: 'src/payments/charge.js',
  prompt: 'The AI was asked: "Fix TypeError: Cannot read properties of undefined (reading \'id\')."',
  lines: number([
    ...L('ctx', 'export async function chargeOrder(order) {'),
    ...L('add',
      '  const res = await safeCall(() =>',
      '    payments.charges.create(paramsFor(order), { idempotencyKey: `order-${order.id}` })',
      '  );',
      '  // safeCall returns undefined when the provider times out',
      "  await db.orders.update(order.id, { status: 'paid', chargeId: res?.id });",
      '  return res;'),
    ...L('ctx', '}'),
  ]),
  answer: 6,
  explanation: {
    why: '`res?.id` stops the crash, but when the provider times out the order is still marked paid, with no charge ID, and nobody knows whether the customer was charged. The error is gone. The bug is worse: now it is silent.',
    spot: 'You know this system now: a timeout means "we don\'t know yet", not "paid". The crash was the system telling you that.',
    fix: "If `res` is undefined, the charge status is unknown. Leave the order `pending` and reconcile it with the provider using the same idempotency key: `if (!res) return queueChargeCheck(order.id);`",
  },
};
