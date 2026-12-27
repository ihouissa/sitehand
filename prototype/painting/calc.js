// A painter's measures: rooms, coats, hours and cans. No AI here. The price rules are in ../family/price.js. Works in the company's own units: ft, sq ft, gal or m, m2, L.
import { round as cents, totals } from '../family/price.js';
export const SURFACES = ['walls', 'ceiling', 'base', 'doors', 'windows'];
const r1 = (n) => Math.round((n + 1e-9) * 10) / 10;

/** What there is to paint in a room. Null when a size is missing. */
export function measure(room, s) {
  const { l, w, h, doors, windows } = room;
  if (![l, w, h].every((n) => n > 0)) return null;
  const round = 2 * (l + w);
  return {
    walls: Math.max(0, round * h - doors * s.door.w * s.door.h - windows * s.window.w * s.window.h),
    ceiling: l * w,
    base: Math.max(0, round - doors * s.door.w),
    doors, windows,
  };
}

/** Hours and paint for one surface of one room. */
export function line(room, item, s) {
  const m = measure(room, s);
  if (!m) return null;
  const qty = m[item.surface], rate = s.rates[item.surface];
  // Rates for doors and windows are hours for each one; the others are area or length for each hour.
  const each = item.surface === 'doors' || item.surface === 'windows';
  const hours = r1(each ? qty * item.coats * rate.value : (qty * item.coats) / rate.value);
  const area = { walls: m.walls, ceiling: m.ceiling, base: m.base * s.baseHeight, doors: m.doors * s.door.w * s.door.h * 2, windows: m.windows * s.windowFrameArea }[item.surface];
  const paint = [{ product: s.productFor[item.surface], colour: item.colour, amount: (area * item.coats) / s.coverage.value }];
  if (item.stain) paint.push({ product: 'stain', colour: 'White', amount: item.stain / s.coverage.value });
  return { room: room.id, item, qty, each, rate: rate.value, hours, paint };
}

/** Cheapest set of cans that holds at least `need`. */
export function cans(need, sizes) {
  const unit = Math.min(...sizes.map((c) => c.size));
  const n = Math.max(1, Math.ceil(need / unit - 1e-9));
  const best = [{ cost: 0, pick: [] }];
  for (let i = 1; i <= n; i++) {
    for (const c of sizes) {
      const from = best[Math.max(0, i - Math.round(c.size / unit))];
      const cost = from.cost + c.price;
      if (!best[i] || cost < best[i].cost - 1e-9) best[i] = { cost, pick: [...from.pick, c] };
    }
  }
  const count = new Map();
  for (const c of best[n].pick) count.set(c, (count.get(c) ?? 0) + 1);
  return { cost: cents(best[n].cost), list: [...count].map(([c, k]) => ({ ...c, count: k })).sort((a, b) => b.size - a.size) };
}

export function estimate(rooms, s) {
  const used = rooms.filter((r) => r.status !== 'out');
  const missing = used.filter((r) => !measure(r, s)).map((r) => r.id);
  const lines = [], extras = [];
  for (const r of used) for (const item of r.items) {
    if (item.state === 'off' || item.state === 'ask') continue;
    const x = line(r, item, s);
    if (x && x.qty > 0) (item.state === 'extra' ? extras : lines).push(x);
  }
  const extraRoom = used.map((r) => ({ room: r.id, prep: r1(r.prep), setup: r1(s.setupHours) }));
  const hours = r1(lines.reduce((a, x) => a + x.hours, 0) + extraRoom.reduce((a, x) => a + x.prep + x.setup, 0));

  const need = new Map();
  for (const x of lines) for (const p of x.paint) {
    const k = `${p.product}|${p.colour}`;
    need.set(k, { ...p, amount: (need.get(k)?.amount ?? 0) + p.amount * (1 + s.spare) });
  }
  const paint = [...need.values()].map((p) => ({ ...p, ...cans(p.amount, s.products[p.product].cans) }));
  const paintCost = cents(paint.reduce((a, p) => a + p.cost, 0));

  const materialsCost = cents(paintCost + (hours > 0 ? s.sundries : 0));
  // An extra pays for the paint that it uses, not for whole cans.
  const asked = extras.map((x) => ({ ...x, id: `${x.room}-${x.item.surface}`, mat: x.paint.reduce((a, p) => { const c = s.products[p.product].cans, u = c.find((k) => k.main) ?? c[0]; return a + p.amount * (1 + s.spare) * (u.price / u.size); }, 0) }));
  const e = { missing, lines, extraRoom, hours, paint, paintCost, materialsCost, extras: asked }, t = price(e, s);
  return { ...e, labour: t.rows[0].sell, materials: t.rows[1].sell, worked: t.worked, extras: asked.map((x) => ({ ...x, price: t.rows.find((r) => r.id === x.id).sell })) };
}

export const rates = (s) => ({ charge: s.charge, wage: s.cost, markup: s.markup, tax: s.tax.rate, taxName: s.tax.name });
/** The painter's numbers as lines for the shared price rules. The price goes to whole dollars. `own` is the price that the painter typed.
    `names` gives the words: { work, paint, extra(x) }. */
export function asEstimate(e, s, own = null, picks = [], names = {}) {
  const est = {
    step: 1, picks, adjust: 0, sections: [
      { id: 'work', name: 'Work', lines: [{ id: 'hours', name: names.work ?? 'Work', unit: 'each', qty: 1, hours: e.hours }, { id: 'paint', name: names.paint ?? 'Paint', unit: 'each', qty: 1, mat: e.materialsCost }] },
      ...(e.extras?.length ? [{ id: 'extras', name: 'Extras the client can add', lines: e.extras.map((x) => ({ id: x.id, name: names.extra?.(x) ?? x.id, unit: 'each', qty: 1, hours: x.hours, mat: x.mat, step: 1, option: true })) }] : []),
    ],
  };
  if (own != null) est.adjust = cents(own - totals(est, rates(s), []).worked);
  return est;
}
/** What the price means: tax, what is left, and earnings for each hour. */
export const price = (e, s, own, picks) => totals(asEstimate(e, s, own, picks), rates(s));
