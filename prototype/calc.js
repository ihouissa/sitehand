// Jobs, invoices, claims and measures. Sizes are kept in metres. The price rules are in family/price.js, the same for every app.
import { round as cents, line, lines, totals as quote, ratesOf, keepRates as keep, setPrice, send as sendQuote, takeBack as reopenQuote } from './family/price.js';
export { cents, line, lines, quote, ratesOf, setPrice, sendQuote, reopenQuote };
export const FEET = { m2: 10.76391, m: 3.28084, each: 1, hour: 1 };
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);

/** The job from an accepted quote: the same lines, prices and rates. */
export function jobFrom(q, settings, { id, no, name = (l) => l.name, out = [] }) {
  const t = quote(q, settings), home = q.kind === 'home';
  const j = {
    id, no, clientId: q.clientId, title: q.title, kind: q.kind, po: q.po ?? '', state: 'plan', retention: home ? 0 : q.retention ?? 0, quoteId: q.id, rates: keep(t.rates), total: t.total, net: t.net, deposit: home ? t.deposit : 0, out,
    lines: lines(q).filter((l) => !l.option || q.picks.includes(l.id)).map((l) => { const c = line(l, t.rates); return { id: l.id, name: name(l), value: c.sell, hours: c.known ? c.hours : null, done: false }; }),
    changes: [], claims: [], time: [], costs: [], invoices: [],
  };
  if (q.adjust) j.lines.push({ id: `${id}-price`, name: 'Price change agreed in the quote', value: q.adjust, hours: null, done: true });
  return j;
}
/** What is left to invoice on a job, with tax, and the deposit when that comes first. `old` is a draft that is open to change, so it does not count. */
export function toInvoice(job, settings, old = null) {
  const set = ratesOf(job, settings), all = cents((job.net + sum(job.changes.filter((c) => c.state === 'yes'), (c) => c.amount)) * (1 + set.tax));
  const others = job.invoices.filter((v) => v !== old), left = cents(all - sum(others, (v) => v.total));
  return { set, all, left, first: !others.length, deposit: !others.length && job.deposit > 0 && job.deposit < left ? job.deposit : 0 };
}
/** The name, total and lines of an invoice for this amount. A draft that keeps its amount stays as it is. */
export function invoiceFor(job, amount, settings, old = null) {
  const { set, left, first, deposit } = toInvoice(job, settings, old), total = cents(amount);
  if (old?.total === total) return { name: old.name, total, rows: old.rows };
  const net = cents(total / (1 + set.tax)), name = deposit && total === deposit ? 'Deposit' : total === left ? (first ? 'Invoice' : 'Final invoice') : 'Part payment';
  return { name, total, rows: [[`${name}: ${job.title}`, net], ...(set.tax ? [[`${set.taxName} ${Math.round(set.tax * 1000) / 10}%`, cents(total - net)]] : [])] };
}

/** Why an agreed change must stay as it is: a sent 'claim' has it, or the job would be worth less than its sent 'invoice' or its 'draft' invoice. Empty when it is free. */
export function changeHeld(job, c, settings) {
  if (c.state !== 'yes') return '';
  if (job.claims.some((k) => k.state !== 'draft' && k.pct[c.id] > 0)) return 'claim';
  if (job.kind !== 'home' || !(c.amount > 0)) return '';
  const short = (invoices) => toInvoice({ ...job, invoices, changes: job.changes.filter((x) => x !== c) }, settings).left < 0;
  return short(job.invoices.filter((v) => v.state !== 'draft')) ? 'invoice' : short(job.invoices) ? 'draft' : '';
}
/** Corrects a change. The client said yes to one price, so a new price waits for a new yes. Gives true when it waits again. */
export function editChange(c, { name, amount }) {
  const again = c.state === 'yes' && c.amount !== amount; Object.assign(c, { name, amount }, again ? { state: 'wait', who: '' } : {}); return again;
}
/** Deletes a change, and its percent in a claim that is not sent. */
export function dropChange(job, c) {
  job.changes = job.changes.filter((x) => x !== c); for (const k of job.claims) if (k.state === 'draft') delete k.pct[c.id];
}

/** Points from a walk-through that nobody has dealt with yet. */
export const open = (walk) => walk.points.filter((p) => p.state === 'open');

/** Monthly claim number i: done to date, less money held, less what was claimed before. */
export function claim(job, i, settings) {
  if (job.claims[i].saved) return job.claims[i].saved;
  const set = ratesOf(job, settings);
  const at = (c) => {
    const rows = [...job.lines.map((l) => ({ id: l.id, name: l.name, value: l.value })), ...job.changes.filter((x) => x.state === 'yes').map((x) => ({ id: x.id, name: x.name, value: x.amount, change: true }))]
      .map((r) => ({ ...r, pct: c.pct[r.id] ?? 0, done: cents((r.value * (c.pct[r.id] ?? 0)) / 100) }));
    const done = cents(sum(rows, (r) => r.done)), held = cents(done * job.retention);
    return { rows, done, held, net: cents(done - held) };
  };
  const now = at(job.claims[i]), was = i ? at(job.claims[i - 1]) : { rows: [], net: 0, held: 0 }, before = was.net;
  const due = cents(now.net - before), tax = cents(due * set.tax);
  const rows = now.rows.map((r) => { const o = was.rows.find((x) => x.id === r.id); return { ...r, was: o?.pct ?? 0, month: cents(r.done - (o?.done ?? 0)) }; });
  const month = (change) => cents(sum(rows.filter((r) => !!r.change === change), (r) => r.month));
  // This month: work + changes - kept = due
  return { ...now, rows, taxRate: set.tax, taxName: set.taxName, waiting: job.changes.filter((x) => x.state === 'wait').map(({ id, name, amount }) => ({ id, name, amount })), before, due, tax, total: cents(due + tax), contract: cents(sum(rows, (r) => r.value)), work: month(false), changes: month(true), kept: cents(now.held - was.held) };
}

/** The 7 days, Monday first, of the week that `day` is in. `shift` moves by whole weeks. A day is text, like 2026-12-28. */
export function weekDays(day, shift = 0) {
  const one = 864e5, t = Date.parse(`${day}T00:00Z`), monday = t + (shift * 7 - ((new Date(t).getUTCDay() + 6) % 7)) * one;
  return Array.from({ length: 7 }, (_, i) => new Date(monday + i * one).toISOString().slice(0, 10));
}

/** A sent claim is kept whole, with its tax and the changes of that day. */
export function sendClaim(job, i, settings) { const c = job.claims[i]; c.saved = structuredClone(claim(job, i, settings)); c.state = 'sent'; }

/** Data from before quotes kept their own rates: give each sent thing the rates of now, once. */
export function freeze(state) {
  state.notes ??= [];
  for (const q of state.quotes) if (q.state !== 'draft') q.rates ??= keep(state.set);
  for (const j of state.jobs) {
    if (j.net != null) j.rates ??= keep(ratesOf(state.quotes.find((q) => q.id === j.quoteId), state.set));
    j.claims.forEach((c, i) => { if (c.state !== 'draft') c.saved ??= structuredClone(claim(j, i, state.set)); });
  }
  return state;
}

/** Reads a typed number. Gives { value } or { problem }: a word for the person, never a silent change. `above`: it must be more than 0. `minus`: or less than 0, for work that is taken out. */
export function readNumber(text, { percent = false, max = Infinity, above = false, minus = false, word = percent ? 'Type a percent, like 20.' : 'Type an amount, like 75.' } = {}) {
  const t = String(text ?? '').trim(), bare = (percent ? t.replace(/\s*%$/, '') : t.replace(/^\$\s*/, '')).trim();
  const less = minus && /^(\$?)\s*[-−–]\s*(.*)$/.exec(t);
  if (less) { const r = readNumber(less[1] + less[2], { above, word }); return r.problem ? r : { value: -r.value }; }
  if (!t) return { problem: above ? word : 'Type a number. Use 0 for none.' };
  if (/^\d+,(\d{1,2}|\d{4,})$/.test(bare)) return { problem: 'Use a point, not a comma, like 33.5.' };
  if (/^[-−–]\s*[\d.]/.test(bare)) return { problem: above ? 'Use more than 0.' : 'Use 0 or more.' };
  if (!/^(\d+|\d{1,3}(,\d{3})+)?(\.\d*)?$/.test(bare) || !/\d/.test(bare)) return { problem: word };
  const value = Number(bare.replace(/,/g, ''));
  if (above && !(cents(value) > 0)) return { problem: 'Use more than 0.' };
  return value > max ? { problem: `The most is ${max}.` } : { value };
}

/** Stops the clock and keeps its hours. Gives the new row, or null when no clock runs. */
export function stopClock(job, now, id) {
  const t = job.timer; if (!t) return null;
  const row = { id, who: t.who, what: t.what, hours: Math.max(0.01, cents((now - t.from) / 36e5)) };
  job.time.push(row); job.timer = null; return row;
}
/** A finished job has no clock that runs: its hours decide what each hour earned. Gives the hours that were still on the clock. */
export function finishJob(job, now, id) { job.state = 'done'; return stopClock(job, now, id); }
/** Ticks one piece of work, or takes the tick away. A finished job with work left is open again: then this gives true. */
export function tickWork(job, id, done) {
  job.lines.find((l) => l.id === id).done = done;
  if (done || job.state !== 'done') return false;
  job.state = 'on'; return true;
}

/** After the job: (price - materials) / hours = what each hour earned. */
export function earned(job) {
  const price = cents(sum(job.lines, (l) => l.value) + sum(job.changes.filter((x) => x.state === 'yes'), (x) => x.amount));
  const hours = sum(job.time, (t) => t.hours), spent = cents(sum(job.costs, (c) => c.amount));
  return { price, hours, spent, perHour: hours ? cents((price - spent) / hours) : null };
}

/** Painter's measure: small doors and windows are NOT taken off because cutting in around them takes time. */
export const room = ({ l, w, h }) => ({ walls: 2 * (l + w) * h, ceiling: l * w, edge: 2 * (l + w) });
