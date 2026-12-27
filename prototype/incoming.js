// Notes from another app of All Hands Build, for example Barrow. They come as a file (family/notes.md). No page here, so it can be tested alone.
import { noteKey, noteName } from './family/notes.js';

/** Where this note already is: { quotes, walks }. The same note has the same key in every file. */
export function placesOf(st, n) {
  const key = noteKey(n), same = (x) => x.from && noteKey(x) === key;
  return { quotes: st.quotes.filter((q) => q.sections.some((s) => s.lines.some(same))), walks: st.walks.filter((w) => w.points.some(same)) };
}
/** Keeps a copy of the note. `ids` gives each photo and sound its new name in this browser. */
export function keepNote(st, n, id, ids) {
  const note = { ...structuredClone(n), id, photos: n.photos.map((f) => ids.get(f)), voice: n.voice && { ...n.voice, sound: n.voice.sound ? ids.get(n.voice.sound) : null } };
  (st.notes ??= []).push(note); return note;
}
export const wordsOf = (n) => [n.title, n.text, n.voice?.words].filter(Boolean).join('\n');
/** The whole note as one paragraph: the words that we offer for the client. A person makes them shorter, not the app. */
export function clientWords(n) {
  const parts = wordsOf(n).split('\n').map((t) => t.trim()).filter(Boolean).filter((t, i, all) => all.indexOf(t) === i);
  return parts.map((t, i) => (i < parts.length - 1 && !/[.!?:;,…]$/.test(t) ? `${t}.` : t)).join(' ').replace(/^([^.!?]+)\.$/, '$1');
}
const link = (n) => ({ from: { ...n.from, text: wordsOf(n).slice(0, 300) }, note: n.id });
/** A line for a quote. It has no price: a person gives one. No photo is for the client until somebody chooses it (`show`). */
export const lineFrom = (n, id, name = '') => ({ id, name: name || clientWords(n) || 'Work in the photo', unit: 'each', qty: 1, hours: null, mat: null, rate: null, option: false, show: [], ...link(n) });
/** A recording and an open point in a walk-through. The quote waits until somebody deals with the point. */
export function pointFrom(w, n, uid) {
  const area = n.place || w.areas[0]; if (!w.areas.includes(area)) w.areas.push(area);
  const cap = { id: uid('a'), kind: 'sent', area, secs: 0, text: '', at: n.day, note: n.id }, point = { id: uid('p'), capId: cap.id, area, text: noteName(n) || 'Look at the photo', said: n.voice?.words || n.text, give: [], state: 'open', by: 'sent', ...link(n) };
  w.caps.push(cap); w.points.push(point); return point;
}
/** Notes that no line and no point uses any more go away. Gives the names of their photos and sounds, to delete them too. */
export function sweep(st) {
  const used = new Set([...st.quotes.flatMap((q) => q.sections.flatMap((s) => s.lines)), ...st.walks.flatMap((w) => [...w.points, ...w.caps])].map((x) => x.note)), gone = (st.notes ?? []).filter((n) => !used.has(n.id));
  st.notes = (st.notes ?? []).filter((n) => used.has(n.id)); return gone.flatMap((n) => [...n.photos, ...(n.voice?.sound ? [n.voice.sound] : [])]);
}
