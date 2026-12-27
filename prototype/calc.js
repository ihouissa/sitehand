// All sums. No AI here. Sizes are kept in metres, money in dollars rounded to cents on every line.
export const cents = (n) => Math.round((n + Math.sign(n) * 1e-9) * 100) / 100;
export const FEET = { m2: 10.76391, m: 3.28084, each: 1, hour: 1 };
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);

/** What a sent quote, its job and its invoices keep. A later change in Settings does not touch them. */
const keep = ({ charge, wage, markup, tax, taxName }) => ({ charge, wage, markup, tax, taxName });
/** The rates of this quote or job: its own when it has them, else the ones in Settings. */
export const ratesOf = (x, set) => (x?.rates ? { ...set, ...x.rates } : set);

/** One line. A line has its own rate, or is built from hours and materials. */
export function line(l, set) {
  if (!(l.qty > 0)) return { ready: false, sell: 0, cost: 0, hours: 0, mat: 0, known: true };
  const known = l.hours != null, hours = l.qty * (l.hours ?? 0), mat = l.qty * (l.mat ?? 0);
  const sell = l.rate != null ? l.qty * l.rate : hours * set.charge + mat * (1 + set.markup);
  return { ready: true, known, hours, mat: cents(mat), sell: cents(sell), cost: known ? cents(hours * set.wage + mat) : 0 };
}
export const lines = (q) => q.sections.flatMap((s) => s.lines);

/** A whole quote. Extras count only when the client picked them. */
export function quote(q, settings, picks = q.picks ?? []) {
  const set = ratesOf(q, settings);
  const used = lines(q).filter((l) => !l.option || picks.includes(l.id)).map((l) => ({ l, c: line(l, set) }));
  const worked = cents(sum(used, (x) => x.c.sell)), net = cents(worked + (q.adjust ?? 0)), tax = cents(net * set.tax);
  const known = used.filter((x) => x.c.known), cost = cents(sum(known, (x) => x.c.cost));
  return {
    set, worked, net, tax, total: cents(net + tax), deposit: cents((net + tax) * (q.deposit ?? 0)), hours: sum(used, (x) => x.c.hours), cost,
    unknown: used.length - known.length, profit: cents(net - cost),
    missing: used.filter((x) => !x.c.ready).map((x) => x.l.id), count: used.length,
  };
}

export function sendQuote(q, set, day) { q.state = 'sent'; q.day = day; q.picks = []; q.rates = keep(set); }
/** Back to a draft: it takes the rates in Settings again. */
export function reopenQuote(q) { q.state = 'draft'; q.picks = []; delete q.rates; delete q.day; }

/** The job from an accepted quote: the same lines, prices and rates. */
export function jobFrom(q, settings, { id, no, name = (l) => l.name, out = [] }) {
  const t = quote(q, settings), home = q.kind === 'home';
  const j = {
    id, no, clientId: q.clientId, title: q.title, kind: q.kind, po: q.po ?? '', state: 'plan', retention: home ? 0 : q.retention ?? 0, quoteId: q.id, rates: keep(t.set), total: t.total, net: t.net, deposit: home ? t.deposit : 0, out,
    lines: lines(q).filter((l) => !l.option || q.picks.includes(l.id)).map((l) => { const c = line(l, t.set); return { id: l.id, name: name(l), value: c.sell, hours: c.known ? c.hours : null, done: false }; }),
    changes: [], claims: [], time: [], costs: [], invoices: [],
  };
  if (q.adjust) j.lines.push({ id: `${id}-price`, name: 'Price change agreed in the quote', value: q.adjust, hours: null, done: true });
  return j;
}
/** What is left to invoice on a job, with tax. */
export function toInvoice(job, settings) {
  const set = ratesOf(job, settings), all = cents((job.net + sum(job.changes.filter((c) => c.state === 'yes'), (c) => c.amount)) * (1 + set.tax));
  return { set, all, left: cents(all - sum(job.invoices, (v) => v.total)) };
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
  for (const q of state.quotes) if (q.state !== 'draft') q.rates ??= keep(state.set);
  for (const j of state.jobs) {
    if (j.net != null) j.rates ??= keep(ratesOf(state.quotes.find((q) => q.id === j.quoteId), state.set));
    j.claims.forEach((c, i) => { if (c.state !== 'draft') c.saved ??= structuredClone(claim(j, i, state.set)); });
  }
  return state;
}

/** After the job: (price - materials) / hours = what each hour earned. */
export function earned(job) {
  const price = cents(sum(job.lines, (l) => l.value) + sum(job.changes.filter((x) => x.state === 'yes'), (x) => x.amount));
  const hours = sum(job.time, (t) => t.hours), spent = cents(sum(job.costs, (c) => c.amount));
  return { price, hours, spent, perHour: hours ? cents((price - spent) / hours) : null };
}

/** Painter's measure: small doors and windows are NOT taken off because cutting in around them takes time. */
export const room = ({ l, w, h }) => ({ walls: 2 * (l + w) * h, ceiling: l * w, edge: 2 * (l + w) });
