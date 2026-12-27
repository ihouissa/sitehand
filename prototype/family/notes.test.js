// The shared cases, and writing. Run: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readNotes, writeNotes, noteKey, noteName, look, fromBase64, toBase64, LIMITS } from './notes.js';
const book = JSON.parse(readFileSync(new URL('./notes-cases.json', import.meta.url), 'utf8'));

for (const c of book.cases) test(c.name, () => {
  const r = readNotes(JSON.stringify(c.file));
  if (c.refused) { assert.equal(r.problem?.code, c.refused); assert.ok(r.problem.text.length > 20); assert.equal(r.notes, undefined); return; }
  assert.equal(r.problem, undefined); assert.equal(r.notes.length, c.gives.notes); assert.equal(r.files.size, c.gives.files);
  for (const [k, v] of Object.entries(c.gives.first)) assert.deepEqual(r.notes[0][k], v, k); if (c.gives.voice) assert.deepEqual(r.notes[0].voice, c.gives.voice); for (const k of c.gives.without ?? []) assert.ok(!(k in r.notes[0]));
});
const good = book.cases[0].file, files = good.files.map((f) => ({ id: f.id, type: f.type, bytes: fromBase64(f.data) }));
test('what one app writes, another reads', () => {
  const text = writeNotes({ app: 'barrow', made: good.made, notes: good.notes, files }), r = readNotes(text); assert.equal(r.notes[0].text, 'The wall is wet.'); assert.equal(noteKey(r.notes[0]), 'barrow/note/n1'); assert.deepEqual([...r.files.get('p1').bytes], [...files[0].bytes]);
  assert.throws(() => writeNotes({ app: 'barrow', made: good.made, notes: good.notes, files: [] }), /damaged/);
});
test('text that is not JSON, or cut off in the middle', () => { for (const t of ['', 'hello', '<html>', JSON.stringify(good).slice(0, -40), undefined, new Uint8Array(3)]) assert.equal(readNotes(t).problem.code, 'kind'); });
test('too big, as a file and as one photo', () => { assert.equal(readNotes(' '.repeat(LIMITS.file + 1)).problem.code, 'big'); const f = structuredClone(good); f.files[0].data = 'A'.repeat(17 * 1024 * 1024); assert.equal(readNotes(JSON.stringify(f)).problem.code, 'big'); });
test('no field can be a thing that breaks the reader', () => { for (const k of Object.keys(good.notes[0])) for (const v of [5, [], {}, true, null, 'x'.repeat(7000)]) { const f = structuredClone(good); f.notes[0][k] = v; const r = readNotes(JSON.stringify(f)); assert.ok(r.problem || r.notes, k); } for (const v of [5, 'x', null, {}]) { const f = structuredClone(good); f.files = v; assert.ok(readNotes(JSON.stringify(f)).problem); } });
test('pictures: type and size come from the bytes', () => {
  assert.deepEqual(look(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc0, 0, 11, 8, 0x02, 0x58, 0x03, 0x20, 1, 0, 0])), { type: 'image/jpeg', h: 600, w: 800 }); assert.equal(look(Uint8Array.from([0xff, 0xd8, 0xff])), null); assert.equal(look(new Uint8Array(0)), null);
});
test('bytes survive', () => { const b = Uint8Array.from({ length: 70000 }, (_, i) => i % 256); assert.deepEqual(fromBase64(toBase64(b)), b); assert.equal(fromBase64('a'), null); });
test('a short name for a note', () => {
  assert.equal(noteName({ text: 'Bathroom wall has water damage. It is soft near the floor.' }), 'Bathroom wall has water damage'); assert.equal(noteName({ voice: { words: 'Tap drips.' } }), 'Tap drips'); assert.equal(noteName({ title: 'A', text: 'B' }), 'A'); assert.equal(noteName({}), '');
  const long = noteName({ text: 'word '.repeat(40) }); assert.ok(long.length <= 80 && long.endsWith('word…'));
});
