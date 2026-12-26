import test from 'node:test';
import assert from 'node:assert/strict';
import { measure, line, cans, estimate, price } from './calc.js';
import { settings, sampleRooms } from './data.js';
const us = settings('us');
const room = (o = {}) => ({ id: 'a', l: 10, w: 10, h: 8, doors: 1, windows: 1, prep: 0, status: 'ok', items: [], ...o });
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);

test('walls lose doors and windows', () => {
  const m = measure(room(), us); // 320 - 3*7 - 3*4
  near(m.walls, 287); near(m.ceiling, 100); near(m.base, 37);
});
test('a missing height gives no number', () => {
  assert.equal(measure(room({ h: null }), us), null);
  const e = estimate([room({ h: null, items: [{ surface: 'walls', coats: 2, colour: 'x', state: 'on' }] })], us);
  assert.deepEqual(e.missing, ['a']); assert.equal(e.lines.length, 0);
});
test('hours are area x coats / rate; doors are hours each', () => {
  assert.equal(line(room(), { surface: 'walls', coats: 2, colour: 'x' }, us).hours, 3.6); // 574/160
  assert.equal(line(room({ doors: 2 }), { surface: 'doors', coats: 2, colour: 'x' }, us).hours, 2.8); // 2*2*0.7
});
test('paint is area x coats / coverage', () => near(line(room(), { surface: 'walls', coats: 2, colour: 'x' }, us).paint[0].amount, 574 / 400));
test('cans always hold enough, at the lowest cost', () => {
  const sizes = [{ size: 0.25, price: 20 }, { size: 1, price: 50 }, { size: 5, price: 200 }];
  for (let need = 0.05; need < 14; need += 0.13) {
    const c = cans(need, sizes);
    assert.ok(c.list.reduce((a, x) => a + x.size * x.count, 0) >= need - 1e-9);
    let brute = Infinity;
    for (let f = 0; f <= 4; f++) for (let g = 0; g <= 15; g++) { const q = Math.max(0, Math.ceil((need - f * 5 - g) / 0.25 - 1e-9)); brute = Math.min(brute, f * 200 + g * 50 + q * 20); }
    assert.equal(c.cost, brute);
  }
});
test('rejected rooms, open questions and extras are not in the price', () => {
  const w = (state) => ({ surface: 'walls', coats: 2, colour: 'x', state });
  const base = estimate([room({ items: [w('on')] })], us);
  const more = estimate([room({ items: [w('on'), { ...w('ask'), surface: 'windows' }, { ...w('extra'), surface: 'doors' }] }), room({ id: 'b', status: 'out', items: [w('on')] })], us);
  assert.equal(more.worked, base.worked); assert.equal(more.extras.length, 1); assert.ok(more.extras[0].price > 0);
});
test('price: tax, profit and own price', () => {
  const nz = settings('nz'), e = { hours: 10, materialsCost: 100, worked: 1000 };
  const p = price(e, nz); assert.equal(p.tax, 150); assert.equal(p.total, 1150); assert.equal(p.profit, 1000 - 100 - 10 * nz.cost);
  assert.equal(price(e, nz, 900).perHour, 80);
});
test('both sample houses give a sensible quote once the height is known', () => {
  for (const k of ['us', 'nz']) {
    const s = settings(k), rooms = sampleRooms(k); assert.deepEqual(estimate(rooms, s).missing, ['hall']);
    rooms.find((r) => r.id === 'hall').h = k === 'us' ? 9 : 2.7;
    const e = estimate(rooms, s); assert.ok(e.hours > 20 && e.hours < 80, `${k} ${e.hours}`); assert.ok(price(e, s).profit > 0);
    console.log(k, e.hours, 'h', e.worked, e.paint.map((p) => `${p.product} ${p.amount.toFixed(2)}`).join(', '));
  }
});
