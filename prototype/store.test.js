import test from 'node:test';
import assert from 'node:assert/strict';

// One browser store, and a copy of the module for each tab
const kept = new Map(); let full = false;
globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => { if (full) throw new Error('full'); kept.set(k, String(v)); } };
let n = 0; const openTab = () => import(`./store.js?tab=${n++}`);
const add = (tab, name) => { tab.st.clients.push({ id: tab.uid('c'), name }); tab.save(); };
const names = (tab) => tab.st.clients.map((c) => c.name);

test('a tab takes what another tab saved, so its own save does not delete it', async () => {
  const a = await openTab(); a.save(); const b = await openTab();
  add(b, 'From B');
  assert.equal(a.catchUp(), true); add(a, 'From A');
  assert.equal(b.catchUp(), true);
  for (const t of [a, b, await openTab()]) assert.deepEqual(names(t).slice(-2), ['From B', 'From A']);
});

test('nothing new: the data stays the same object, so an open form can save', async () => {
  const a = await openTab(), was = a.st; a.save();
  assert.equal(a.catchUp(), false); add(a, 'Mine');
  assert.equal(a.catchUp(), false); assert.equal(a.st, was);
});

test('work that could not be saved, or a store that was cleared, does not go back to older data', async () => {
  const a = await openTab(); a.save(); full = true; add(a, 'No room'); full = false;
  assert.equal(a.catchUp(), false); assert.equal(names(a).at(-1), 'No room');
  kept.clear(); assert.equal(a.catchUp(), false); assert.equal(names(a).at(-1), 'No room');
  kept.set('trade-demo-2', 'not data'); assert.equal(a.catchUp(), false); assert.equal(names(a).at(-1), 'No room');
});
