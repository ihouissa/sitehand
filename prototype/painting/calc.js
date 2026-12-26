// All sums for a quote. No AI here. Works in the company's own units: ft, sq ft, gal or m, m2, L.
export const SURFACES = ['walls', 'ceiling', 'base', 'doors', 'windows'];
const r1 = (n) => Math.round((n + 1e-9) * 10) / 10;
export const cents = (n) => Math.round((n + 1e-9) * 100) / 100;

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

  const labour = cents(hours * s.charge);
  const materials = cents((paintCost + (hours > 0 ? s.sundries : 0)) * (1 + s.markup));
  const materialsCost = cents(paintCost + (hours > 0 ? s.sundries : 0));
  const worked = Math.round(labour + materials);
  const extraPrices = extras.map((x) => {
    const paintPart = x.paint.reduce((a, p) => { const c = s.products[p.product].cans; const u = c.find((k) => k.main) ?? c[0]; return a + p.amount * (1 + s.spare) * (u.price / u.size); }, 0);
    return { ...x, price: Math.round(x.hours * s.charge + paintPart * (1 + s.markup)) };
  });
  return { missing, lines, extraRoom, hours, paint, paintCost, labour, materials, materialsCost, worked, extras: extraPrices };
}

/** What the painter's final price means: tax, profit, and earnings for each hour. */
export function price(est, s, own) {
  const net = own ?? est.worked;
  const tax = cents(net * s.tax.rate);
  const profit = cents(net - est.materialsCost - est.hours * s.cost);
  return { net, tax, total: cents(net + tax), profit, perHour: est.hours ? cents((net - est.materialsCost) / est.hours) : 0, margin: net ? profit / net : 0 };
}
