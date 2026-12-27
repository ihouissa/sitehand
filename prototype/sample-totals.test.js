// The sample quotes, claims and painting jobs keep the totals that they had before the shared price rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as C from './calc.js';
import { sample, make } from './data.js';
import * as P from './painting/calc.js';
import { settings, sampleRooms } from './painting/data.js';
const was = JSON.parse(readFileSync(new URL('./sample-totals.json', import.meta.url), 'utf8')), some = (o, like) => Object.fromEntries(Object.keys(like).map((k) => [k, o[k]]));

for (const r of ['nz', 'us']) test(`quotes and claims, ${r}`, () => {
  const s = sample(r); let n = 0;
  // Quote 1042 is empty in the sample. Put every point of the visit in it, as the app does.
  for (const p of s.walks[0].points) for (const [k, qty] of p.give) s.quotes[0].sections[p.area === 'Hallway' ? 1 : 0].lines.push(make(`w${n++}`, k, qty, p.option ? { option: true } : {}));
  const all = (t) => ({ ...t, hours: Number(t.hours.toFixed(9)), unknown: t.unknown.length, lines: t.rows.map((x) => x.sell) });
  for (const q of s.quotes) {
    const a = was.quotes[`${r} ${q.no}`], b = was.quotes[`${r} ${q.no}, all extras, 50 off`];
    assert.deepEqual(some(all(C.quote(q, s.set, [])), a), a); assert.deepEqual(some(all(C.quote({ ...q, adjust: -50 }, s.set, C.lines(q).filter((l) => l.option).map((l) => l.id))), b), b);
  }
  for (const j of s.jobs) j.claims.forEach((_, i) => { const a = was.claims[`${r} ${j.no} claim ${i + 1}`]; assert.deepEqual(some(C.claim(j, i, s.set), a), a); });
});
for (const r of ['nz', 'us']) test(`the painting example, ${r}`, () => {
  const set = settings(r), rooms = sampleRooms(r); rooms.find((x) => x.id === 'hall').h = r === 'us' ? 9 : 2.7; rooms[0].items.find((x) => x.state === 'ask').state = 'on';
  const e = P.estimate(rooms, set);
  for (const own of [undefined, 2500, 1200.5]) { const a = was.painting[`${r}${own ? `, own price ${own}` : ''}`], { hours, ...p } = P.price(e, set, own); assert.deepEqual(some({ ...p, ...e, extras: e.extras.map((x) => x.price) }, a), a); }
});
