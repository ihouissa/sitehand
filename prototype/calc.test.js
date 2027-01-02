import test from 'node:test';
import assert from 'node:assert/strict';
import { line, quote, claim, earned, room, open, sendQuote, reopenQuote, jobFrom, toInvoice, invoiceFor, sendClaim, freeze, weekDays, readNumber, stopClock, finishJob, tickWork, changeHeld, editChange, dropChange } from './calc.js';
import { sample, defaults, make, items } from './data.js';
const nz = defaults('nz');
const q = (lines, o = {}) => ({ sections: [{ lines }], ...o });

test('a line from hours and materials', () => {
  const c = line({ qty: 4, hours: 1.4, mat: 18 }, nz); // 5.6 h; 72 materials
  assert.equal(c.sell, 5.6 * 75 + 72 * 1.2); assert.equal(c.cost, 5.6 * 45 + 72);
});
test('a line with its own rate has no known cost', () => { const c = line(make('a', 'pdoor', 2), nz); assert.equal(c.sell, 260); assert.equal(c.known, false); });
test('a missing size gives no price and is reported', () => { const t = quote(q([make('a', 'pceil', null), make('b', 'tap', 1)]), nz); assert.deepEqual(t.missing, ['a']); assert.equal(t.worked, 75 + 140 * 1.2); });
test('extras count only when picked; tax and deposit follow', () => {
  const x = q([make('a', 'tap', 1), make('b', 'pdoor', 2, { option: true })], { deposit: 0.2 });
  assert.equal(quote(x, nz).net, 243); const t = quote(x, nz, ['b']); assert.equal(t.net, 503); assert.equal(t.tax, 75.45); assert.equal(t.total, 578.45); assert.equal(t.deposit, 115.69);
});
test('claim: done, less held, less claimed before, plus tax', () => {
  const j = sample('nz').jobs[0], a = claim(j, 0, nz), b = claim(j, 1, nz);
  assert.equal(a.done, 11340); assert.equal(a.held, 567); assert.equal(a.due, 10773);
  assert.equal(b.done, 18900 + 2850 + 1680 + 1850); assert.equal(b.held, 1264); assert.equal(b.due, 25280 - 1264 - 10773); assert.equal(b.total, Math.round(b.due * 115) / 100);
  assert.ok(!b.rows.some((r) => r.id === 'v2'), 'a change nobody approved is not claimed');
});
test('all claims together equal the contract less the money held', () => {
  const j = sample('nz').jobs[0]; j.claims.push({ pct: { x1: 100, x2: 100, x3: 100, x4: 100, v1: 100 } });
  const c = [0, 1, 2].map((i) => claim(j, i, nz)); const got = c.reduce((t, x) => t + x.due, 0);
  assert.ok(Math.abs(got - (c[2].contract - c[2].held)) < 0.01);
});
test('earned for each hour is price less materials, divided by hours', () => assert.equal(earned({ lines: [{ value: 12000 }], changes: [], costs: [{ amount: 3000 }], time: [{ hours: 120 }] }).perHour, 75));
test('room measure keeps doors and windows in', () => { const r = room({ l: 5, w: 4, h: 2.4 }); assert.ok(Math.abs(r.walls - 43.2) < 1e-9); assert.equal(r.ceiling, 20); });
test('a number box takes what a person means, and says what is wrong', () => {
  const pct = (t) => readNumber(t, { percent: true, max: 100 }), money = (t) => readNumber(t);
  for (const [t, v] of [['50', 50], ['50%', 50], [' 12.5 % ', 12.5], ['.5', 0.5], ['0', 0], ['100', 100]]) assert.deepEqual(pct(t), { value: v }, t);
  for (const [t, v] of [['$75', 75], ['1,250.50', 1250.5], ['75', 75]]) assert.deepEqual(money(t), { value: v }, t);
  for (const t of ['', 'half', '3010', '150', '-20', '33,5', '$500', '50%%', '1e2', '.', '1.2.3']) { const r = pct(t); assert.ok(r.problem, t); assert.equal(r.value, undefined, t); }
  for (const t of ['75,5', '75%', '-1', '12,34']) assert.ok(money(t).problem, t);
  assert.equal(pct('3010').problem, 'The most is 100.'); assert.equal(readNumber('150%', { percent: true }).value, 150, 'the part added to materials can be more than 100');
});
test('hours and costs must be more than 0, and a comma never makes them bigger', () => {
  const hours = (t) => readNumber(t, { above: true, word: 'Type the hours, like 7.5.' });
  for (const [t, v] of [['7.5', 7.5], ['.25', 0.25], ['1,250', 1250]]) assert.deepEqual(hours(t), { value: v }, t);
  for (const t of ['', '  ', 'seven', '7h']) assert.deepEqual(hours(t), { problem: 'Type the hours, like 7.5.' }, t);
  for (const t of ['0', '-3', '0.001']) assert.deepEqual(hours(t), { problem: 'Use more than 0.' }, t);
  for (const t of ['7,5', '75,50']) assert.match(hours(t).problem, /not a comma/, t);
});
test('sample data is sound', () => {
  const s = sample('us'), ids = new Set(items.map((x) => x.id)); assert.equal(open(s.walks[0]).length, 9);
  for (const p of s.walks[0].points) { assert.ok(s.walks[0].caps.some((c) => c.id === p.capId && c.text.includes(p.said)), p.id); for (const [k] of p.give) assert.ok(ids.has(k)); }
});
test('each row of hours and costs in the sample can be opened by its own id', () => {
  for (const k of ['nz', 'us']) for (const j of sample(k).jobs) { const ids = [...j.time, ...j.costs].map((x) => x.id); assert.ok(ids.every(Boolean)); assert.equal(new Set(ids).size, ids.length); }
});
test('sample visits fall on the right local days', () => { const s = sample('nz'), d = new Date(`${s.visits[0].day}T12:00`), now = new Date(); assert.equal(d.getDay(), 1); assert.equal(new Date(`${s.visits.at(-1).day}T12:00`).toDateString(), now.toDateString()); });
test('a week starts on Monday, and moves by whole weeks', () => {
  const week = ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'];
  for (const d of week) assert.deepEqual(weekDays(d), week, d);
  assert.deepEqual(weekDays('2026-12-27', 1), week, 'from a Sunday, over the new year'); assert.deepEqual(weekDays('2027-01-04', -1), week);
  assert.deepEqual(weekDays('2028-02-28').slice(0, 3), ['2028-02-28', '2028-02-29', '2028-03-01'], 'a leap year');
});
test('the US sample has no metres in it', () => { const s = JSON.stringify({ ...sample('us'), items: [], quotes: [] }); assert.ok(!/metre|\d m²|\d m\b/.test(s)); const g = sample('us').walks[0].points.find((p) => p.id === 'p6').give[0][1]; assert.ok(Math.abs(g * 10.76391 - 256) < 1e-6); });
test('this month: work and changes, less money kept back, is the claim', () => {
  const c = claim(sample('nz').jobs[0], 1, nz); assert.equal(c.work, 12090); assert.equal(c.changes, 1850); assert.equal(c.kept, 697);
  assert.equal(c.work + c.changes - c.kept, c.due); assert.equal(c.tax, 1986.45); assert.equal(c.total, 15229.45);
});
test('the sample jobs agree with their quotes and invoices', () => {
  for (const k of ['nz', 'us']) {
    const s = sample(k), q = s.quotes.find((x) => x.id === 'q3'), j = s.jobs.find((x) => x.id === 'j2'), t = quote(q, s.set);
    assert.equal(t.net, j.net); assert.equal(t.deposit, j.deposit); assert.equal(j.lines.reduce((a, l) => a + l.value, 0).toFixed(2), t.net.toFixed(2));
    for (const x of s.jobs) for (const v of x.invoices) assert.equal(v.rows.reduce((a, r) => a + r[1], 0).toFixed(2), v.total.toFixed(2));
    for (const w of s.walks) for (const p of w.points) assert.ok(w.caps.some((c) => c.id === p.capId && c.text.includes(p.said)), `${k} ${p.id}`);
  }
});

// ---- the end of a job ------------------------------------------------------------
test('finishing a job stops its clock, and the hours count in what each hour earned', () => {
  const j = sample('nz').jobs.find((x) => x.id === 'j2'), h = 36e5; j.timer = { who: 'Sam', what: 'Clean up', from: 1000 };
  const before = earned(j), row = finishJob(j, 1000 + 1.5 * h, 't9'); assert.deepEqual(row, { id: 't9', who: 'Sam', what: 'Clean up', hours: 1.5 });
  assert.equal(j.state, 'done'); assert.equal(j.timer, null); assert.equal(earned(j).hours, before.hours + 1.5); assert.ok(earned(j).perHour < before.perHour);
  assert.equal(stopClock(j, 9 * h, 't10'), null, 'the hours are kept one time only'); assert.equal(j.time.filter((t) => t.who === 'Sam').length, 1);
});
test('a job with no clock finishes with the same hours', () => { const j = sample('nz').jobs.find((x) => x.id === 'j2'), before = earned(j); assert.equal(finishJob(j, 5, 't9'), null); assert.equal(j.state, 'done'); assert.deepEqual(earned(j), before); });
test('a finished job with work left is open again, and a tick does not finish or open a job', () => {
  const [a, b, c] = sample('nz').jobs; assert.equal(tickWork(c, 'l8', false), true); assert.equal(c.state, 'on'); assert.equal(c.lines[0].done, false);
  assert.equal(tickWork(c, 'l8', true), false); assert.equal(c.state, 'on'); assert.equal(tickWork(b, 'l5', false), false); assert.equal(b.state, 'on');
  a.state = 'plan'; assert.equal(tickWork(a, 'x1', false), false); assert.equal(a.state, 'plan', 'a job with no day yet stays so');
  c.state = 'done'; assert.equal(tickWork(c, 'l8', true), false); assert.equal(c.state, 'done');
});

// ---- what was sent does not change --------------------------------------------
const newer = { ...nz, charge: 120, wage: 80, markup: 0.5, tax: 0.2, taxName: 'New tax' };
const offer = (o = {}) => q([make('a', 'tap', 1), make('b', 'lay', 4), make('c', 'pdoor', 1), make('x', 'fan', 1, { option: true })], { id: 'q', clientId: 'c', title: 'T', kind: 'home', state: 'draft', deposit: 0.2, adjust: -10, picks: [], ...o });
test('a new rate changes a draft, but not a sent quote, its lines or its extras', () => {
  const d = offer(), before = quote(d, nz, ['x']); assert.notEqual(quote(d, newer, ['x']).total, before.total);
  sendQuote(d, nz, '2026-12-01'); assert.deepEqual(quote(d, newer, ['x']), before); assert.equal(d.day, '2026-12-01');
  const s = quote(d, newer).rates; assert.equal(line(d.sections[0].lines[0], s).sell, 243); assert.equal(s.taxName, 'GST');
  reopenQuote(d); assert.equal(quote(d, newer, ['x']).total, quote(offer(), newer, ['x']).total);
});
test('a rate changed after sending or after accepting does not change the job, the deposit or the invoices', () => {
  const make1 = (atAccept, later) => { const d = offer(); sendQuote(d, nz, '2026-12-01'); d.picks = ['x']; const j = jobFrom(d, atAccept, { id: 'j', no: 1 }); j.changes.push({ id: 'v', name: 'More', amount: 100, state: 'yes' }); return { j, bill: toInvoice(j, later), t: quote(d, later) }; };
  const a = make1(nz, nz), b = make1(newer, newer), c = make1(nz, newer);
  for (const x of [b, c]) assert.deepEqual(x, a);
  assert.equal(a.j.total, a.t.total); assert.equal(a.j.deposit, a.t.deposit); assert.equal(a.bill.all, Math.round((a.t.net + 100) * 115) / 100);
  assert.equal(Math.round(a.j.lines.reduce((s, l) => s + l.value, 0) * 100) / 100, a.t.net);
});
test('a sent claim stays whole: new tax, and a change agreed later, are only in the next claim', () => {
  const j = sample('nz').jobs[0]; sendClaim(j, 1, nz); const sent = structuredClone(claim(j, 1, nz)); assert.equal(sent.total, 15229.45);
  j.changes.find((x) => x.id === 'v2').state = 'yes'; assert.deepEqual(claim(j, 1, newer), sent); assert.equal(sent.waiting.length, 1);
  j.claims.push({ id: 'k3', state: 'draft', pct: { ...j.claims[1].pct, v2: 100 } }); const c = claim(j, 2, newer); assert.equal(c.changes, 640); assert.equal(c.due, 608); assert.equal(c.tax, 121.6); assert.equal(c.waiting.length, 0);
});
test('a draft invoice can get another amount, and the rest is still right', () => {
  const j = jobFrom(offer(), nz, { id: 'j', no: 1 }), add = (n) => { const v = { state: 'draft', ...invoiceFor(j, n, nz) }; j.invoices.push(v); return v; }, all = toInvoice(j, nz).all;
  assert.equal(toInvoice(j, nz).deposit, j.deposit); const v = add(j.deposit + 100); assert.equal(v.name, 'Part payment');
  assert.equal(toInvoice(j, nz).left, Math.round((all - v.total) * 100) / 100); assert.equal(toInvoice(j, nz, v).left, all, 'the draft that is open does not count against itself');
  Object.assign(v, invoiceFor(j, j.deposit, nz, v)); assert.equal(v.name, 'Deposit'); assert.equal(v.total, j.deposit); assert.equal(Math.round(v.rows.reduce((a, r) => a + r[1], 0) * 100) / 100, v.total);
  const last = add(toInvoice(j, nz).left); assert.equal(last.name, 'Final invoice'); assert.equal(toInvoice(j, nz).left, 0);
  assert.equal(invoiceFor(j, v.total, nz, v).name, 'Deposit', 'the same amount keeps its name');
  j.invoices.splice(0, 2); assert.equal(toInvoice(j, nz).left, all); assert.equal(invoiceFor(j, all, nz).name, 'Invoice');
});
test('a claim on a job from a quote uses the tax of that quote', () => {
  const d = offer({ kind: 'builder', retention: 0.05 }); sendQuote(d, nz, '2026-12-01'); const j = jobFrom(d, newer, { id: 'j', no: 1 }); j.claims.push({ id: 'k', state: 'draft', pct: { a: 100 } }); assert.equal(claim(j, 0, newer).taxRate, 0.15); assert.equal(j.deposit, 0);
});
test('older saved data opens, and gets its rates once', () => {
  const s = sample('nz'), now = s.quotes.map((x) => quote(x, s.set).total);
  for (const x of s.quotes) delete x.rates; for (const j of s.jobs) { delete j.rates; for (const c of j.claims) delete c.saved; }
  freeze(s); assert.deepEqual(s.quotes.map((x) => quote(x, s.set).total), now); assert.equal(s.quotes[0].rates, undefined); assert.equal(claim(s.jobs[0], 0, newer).tax, 1615.95);
  s.set = newer; freeze(s); assert.equal(quote(s.quotes[1], s.set).total, now[1]);
});

// ---- changes on a job ------------------------------------------------------------
test('the price of a change can be below 0, and a comma is refused', () => {
  const read = (t) => readNumber(t, { above: true, minus: true, word: 'W' });
  for (const [t, n] of [['120.50', 120.5], ['1,250', 1250], ['-50', -50], ['−$50', -50], ['$-50.5', -50.5], ['- 1,250', -1250]]) assert.deepEqual(read(t), { value: n }, t);
  for (const t of ['120,50', '-120,50']) assert.match(read(t).problem, /comma/, t);
  for (const t of ['', '0', '-', '-0', '--5', 'abc']) assert.ok(read(t).problem, t);
  assert.ok(readNumber('-50').problem, 'other boxes still refuse it');
});
test('a new price on an agreed change needs a new yes, new words do not', () => {
  const c = { id: 'v', name: 'Outlet', amount: 12050, state: 'yes', who: 'Tom' };
  assert.equal(editChange(c, { name: 'Extra outlet', amount: 12050 }), false); assert.deepEqual(c, { id: 'v', name: 'Extra outlet', amount: 12050, state: 'yes', who: 'Tom' });
  assert.equal(editChange(c, { name: 'Extra outlet', amount: 120.5 }), true); assert.deepEqual(c, { id: 'v', name: 'Extra outlet', amount: 120.5, state: 'wait', who: '' });
  assert.equal(editChange(c, { name: 'Extra outlet', amount: 130 }), false, 'it waits already');
});
test('a change in a sent claim stays, and one in a draft claim can go', () => {
  const j = sample('nz').jobs[0], [c] = j.changes; assert.equal(changeHeld(j, c, nz), '', 'claim 2 is a draft');
  const other = structuredClone(j); dropChange(other, other.changes[0]); assert.equal(claim(other, 1, nz).changes, 0); assert.ok(!('v1' in other.claims[1].pct)); assert.equal(other.changes.length, 1);
  sendClaim(j, 1, nz); assert.equal(changeHeld(j, c, nz), 'claim'); j.claims[1].pct.v1 = 0; assert.equal(changeHeld(j, c, nz), '', 'nothing of it was claimed');
});
test('a change stays when the invoices need it', () => {
  const j = sample('nz').jobs.find((x) => x.id === 'j2'), c = { id: 'v', name: 'Outlet', amount: 100, state: 'yes', who: 'Tom' }, less = { ...c, id: 'w', amount: -50 }; j.changes.push(c);
  assert.equal(changeHeld(j, c, nz), '', 'only the deposit is invoiced');
  const { left } = toInvoice(j, nz), v = { id: 'n', state: 'draft', ...invoiceFor(j, left, nz) }; j.invoices.push(v); assert.equal(changeHeld(j, c, nz), 'draft');
  v.state = 'sent'; assert.equal(changeHeld(j, c, nz), 'invoice'); c.state = 'wait'; assert.equal(changeHeld(j, c, nz), '', 'nobody agreed to it');
  j.changes.push(less); assert.equal(changeHeld(j, less, nz), '', 'without it there is more to invoice, not less');
});
