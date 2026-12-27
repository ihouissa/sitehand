import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readNotes } from './family/notes.js';
import { placesOf, keepNote, lineFrom, pointFrom, sweep } from './incoming.js';
import { quote, open, freeze } from './calc.js';
import { sample } from './data.js';
const file = JSON.parse(readFileSync(new URL('./family/notes-cases.json', import.meta.url), 'utf8')).cases[0].file, fresh = () => ({ st: sample('nz'), n: readNotes(JSON.stringify(file)).notes[0] });
let i = 0; const uid = (p) => `${p}${i++}`, ids = new Map([['p1', 'f1'], ['s1', 'f2']]);

test('a note becomes a line with no price, a link to the note, and no photo for the client', () => {
  const { st, n } = fresh(), k = keepNote(st, n, 'n1', ids), l = lineFrom(k, 'l1'), q = st.quotes[0]; q.sections[0].lines.push(l);
  assert.equal(l.name, 'The wall is wet'); assert.deepEqual(l.show, []); assert.deepEqual(l.from, { app: 'barrow', kind: 'note', id: 'n1', text: 'The wall is wet.\nBathroom wall has water damage.' }); assert.deepEqual(k.photos, ['f1']); assert.equal(k.voice.sound, 'f2');
  const t = quote(q, st.set); assert.deepEqual(t.unpriced, ['l1']); assert.equal(t.total, 0); assert.equal(t.complete, false, 'the quote cannot go out');
  l.rate = 100; assert.equal(quote(q, st.set).net, 100);
});
test('a note becomes an open point, in its own place', () => {
  const { st, n } = fresh(), w = st.walks[1], before = open(w).length, p = pointFrom(w, keepNote(st, { ...n, place: 'Laundry' }, 'n1', ids), uid);
  assert.equal(open(w).length, before + 1); assert.ok(w.areas.includes('Laundry')); assert.equal(p.said, 'Bathroom wall has water damage.'); assert.deepEqual(p.give, []); assert.ok(w.caps.some((c) => c.id === p.capId && c.kind === 'sent')); assert.ok(!w.caps.some((c) => c.kind === 'photo' && c.note), 'the photo is not a photo of the visit, so it is never the picture on top of the quote');
});
test('the same note is found again, in a quote and in a walk-through', () => {
  const { st, n } = fresh(); assert.deepEqual(placesOf(st, n), { quotes: [], walks: [] }); const k = keepNote(st, n, 'n1', ids); st.quotes[0].sections[0].lines.push(lineFrom(k, 'l1')); pointFrom(st.walks[0], k, uid);
  const p = placesOf(st, n); assert.deepEqual([p.quotes[0].no, p.walks[0].id], [1042, 'w1']); assert.equal(placesOf(st, { ...n, from: { ...n.from, id: 'other' } }).quotes.length, 0);
});
test('when nothing uses a note any more, it goes, with its files', () => {
  const { st, n } = fresh(), k = keepNote(st, n, 'n1', ids), s = st.quotes[0].sections[0]; s.lines.push(lineFrom(k, 'l1')); assert.deepEqual(sweep(st), []); assert.equal(st.notes.length, 1); s.lines = []; assert.deepEqual(sweep(st), ['f1', 'f2']); assert.equal(st.notes.length, 0);
});
test('data from before notes still opens', () => { const st = sample('nz'); delete st.notes; freeze(st); assert.deepEqual(st.notes, []); assert.deepEqual(sweep(st), []); });
