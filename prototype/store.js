import { sample } from './data.js';
import { freeze } from './calc.js';
const KEY = 'trade-demo-2';
export let st = sample('nz');
let seen = null; // the saved text that this tab read or wrote last
/** Takes what another tab saved after this one. Gives true when there was something new. `st` is then a new object, so nothing may keep a part of the old one. */
export function catchUp() {
  try { const t = localStorage.getItem(KEY); if (t === null || t === seen) return false; const s = JSON.parse(t); if (s?.v !== 2) return false; st = freeze(s); seen = t; return true; } catch { return false; /* private window */ }
}
catchUp();
export const save = () => { try { const t = JSON.stringify(st); localStorage.setItem(KEY, t); seen = t; } catch { /* still works */ } };
export const uid = (p) => `${p}${Date.now().toString(36)}${st.seq++}`;
export const find = (list, id) => st[list].find((x) => x.id === id);

// Recordings and files stay in this browser, in IndexedDB.
const db = new Promise((ok) => { try { const r = indexedDB.open('trade-demo', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch { ok(null); } });
const tx = async (mode, fn) => { const d = await db; if (!d) return null; return new Promise((ok) => { const t = d.transaction('files', mode), r = fn(t.objectStore('files')); t.oncomplete = () => ok(r.result ?? true); t.onerror = t.onabort = () => ok(null); }); };
const urls = new Map(), kept = new Map();
export async function putFile(id, blob) { kept.set(id, blob); return !!(await tx('readwrite', (s) => s.put(blob, id))); }
export async function dropFile(id) { if (urls.has(id)) URL.revokeObjectURL(urls.get(id)); urls.delete(id); kept.delete(id); await tx('readwrite', (s) => s.delete(id)); }
export async function fileUrl(id) { if (!urls.has(id)) { const b = kept.get(id) ?? (await tx('readonly', (s) => s.get(id))); if (!(b instanceof Blob)) return null; urls.set(id, URL.createObjectURL(b)); } return urls.get(id); }
export async function reset(region) { st = sample(region); save(); kept.clear(); await tx('readwrite', (s) => s.clear()); }
