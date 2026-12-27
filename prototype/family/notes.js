// Notes that go from one app of All Hands Build to another, as one file with the photos inside. The shape in words is in notes.md.
// Plain JavaScript: no packages, no build step, no page. It works in a browser and in Node. MIT licence.
export const FORMAT = 'allhandsbuild-notes', VERSION = 1, MB = 1024 * 1024;
/** file: the whole file as text. photo, sound: one of them, before it became text. */
export const LIMITS = { file: 60 * MB, notes: 50, photos: 10, photo: 12 * MB, sound: 12 * MB, pixels: 60e6, text: 6000, name: 200 };
export const TYPES = { photo: ['image/jpeg', 'image/png', 'image/webp'], sound: ['audio/mpeg', 'audio/mp4', 'audio/webm', 'audio/ogg'] };
const KINDS = ['note', 'point', 'issue', 'problem'], ID = /^[\w.:-]{1,80}$/;

/** The same note has the same key in every file. So an app can see that it already has it. */
export const noteKey = (n) => `${n.from.app}/${n.from.kind}/${n.from.id}`;

// ---- bytes ------------------------------------------------------------------------
export function toBase64(bytes) { let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768)); return btoa(s); }
export function fromBase64(text) { if (typeof text !== 'string' || text.length % 4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(text)) return null; const s = atob(text), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
const says = (b, at, t) => [...t].every((c, i) => b[at + i] === c.charCodeAt(0)), be = (b, i, n) => { let v = 0; for (let k = 0; k < n; k++) v = v * 256 + (b[i + k] ?? 0); return v; }, le = (b, i, n) => { let v = 0; for (let k = n - 1; k >= 0; k--) v = v * 256 + (b[i + k] ?? 0); return v; };
/** What a file really is, by its first bytes, whatever its name says. A picture also gets its size. null: nothing that we take. */
export function look(b) {
  if (b[0] === 0x89 && says(b, 1, 'PNG\r\n\x1a\n') && says(b, 12, 'IHDR')) return { type: 'image/png', w: be(b, 16, 4), h: be(b, 20, 4) };
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) {
    for (let i = 2; i + 9 < b.length;) { if (b[i] !== 0xff) return null; const m = b[i + 1]; if (m === 0xff) { i++; continue; } if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { type: 'image/jpeg', h: be(b, i + 5, 2), w: be(b, i + 7, 2) }; i += 2 + be(b, i + 2, 2); }
    return null;
  }
  if (says(b, 0, 'RIFF') && says(b, 8, 'WEBP')) return says(b, 12, 'VP8X') ? { type: 'image/webp', w: 1 + le(b, 24, 3), h: 1 + le(b, 27, 3) } : says(b, 12, 'VP8L') ? { type: 'image/webp', w: 1 + (le(b, 21, 2) & 0x3fff), h: 1 + ((le(b, 22, 3) >> 6) & 0x3fff) } : says(b, 12, 'VP8 ') ? { type: 'image/webp', w: le(b, 26, 2) & 0x3fff, h: le(b, 28, 2) & 0x3fff } : null;
  if (says(b, 0, 'ID3') || (b[0] === 0xff && (b[1] & 0xe6) === 0xe2)) return { type: 'audio/mpeg' };
  if (says(b, 4, 'ftyp')) return { type: 'audio/mp4' };
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return { type: 'audio/webm' };
  if (says(b, 0, 'OggS')) return { type: 'audio/ogg' };
  return null;
}

// ---- write ------------------------------------------------------------------------
/** Makes the file. notes: as in notes.md. files: [{ id, type, bytes }]. It throws when the result would be refused by readNotes. */
export function writeNotes({ app, made, notes, files }) {
  const file = { format: FORMAT, version: VERSION, app, made, notes, files: files.map(({ id, type, bytes }) => ({ id, type, data: toBase64(bytes) })) }, text = JSON.stringify(file), { problem } = readNotes(text);
  if (problem) throw new Error(problem.text); return text;
}

// ---- read -------------------------------------------------------------------------
const WHY = {
  big: 'This file is too big. The limit is 60 MB.', kind: 'This is not a file with notes from an All Hands Build app.', newer: 'This file comes from a newer app. Update this one first.', broken: 'This file is damaged or was changed. Make it again in the app that it came from.',
  empty: 'There are no notes in this file.', many: `This file has too many notes or photos. The limits are ${LIMITS.notes} notes, and ${LIMITS.photos} photos for each.`, media: 'A photo or sound in this file is not one that we can open.',
};
/** Spaces and line ends stay. Letters that you cannot see, or that turn text round, go out. */
const clean = (t) => t.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '').trim();
const day = (t) => /^\d{4}-\d{2}-\d{2}$/.test(t) && !Number.isNaN(Date.parse(`${t}T00:00Z`)) && new Date(`${t}T00:00Z`).toISOString().startsWith(t);

/** Reads a file that nobody checked. Gives { notes, files, app, made }, or { problem: { code, text } } and nothing else: a file is good as a whole, or it is refused.
    files is a Map from id to { type, bytes }. Texts are plain text: always show them as text, never as HTML. Fields that we do not know are left out. */
export function readNotes(text) {
  const no = (code) => ({ problem: { code, text: WHY[code] } }); let x;
  if (typeof text !== 'string') return no('kind'); if (text.length > LIMITS.file) return no('big');
  try { x = JSON.parse(text); } catch { return no('kind'); }
  if (x?.format !== FORMAT) return no('kind'); if (x.version !== VERSION) return no(Number.isInteger(x.version) && x.version > VERSION ? 'newer' : 'broken');
  let bad = null; const fail = (code) => { bad ??= code; return null; };
  const obj = (o) => o !== null && typeof o === 'object' && !Array.isArray(o), words = (t, max = LIMITS.name) => (t == null ? '' : typeof t !== 'string' || t.length > max ? fail('broken') : clean(t)), id = (t) => (typeof t === 'string' && ID.test(t) ? t : fail('broken'));
  if (!Array.isArray(x.notes) || !Array.isArray(x.files)) return no('broken'); if (!x.notes.length) return no('empty'); if (x.notes.length > LIMITS.notes || x.files.length > LIMITS.notes * (LIMITS.photos + 1)) return no('many');
  const app = id(x.app), made = typeof x.made === 'string' && x.made.length <= 40 && !Number.isNaN(Date.parse(x.made)) ? x.made : fail('broken'), files = new Map();
  for (const f of x.files) {
    if (!obj(f) || !id(f.id) || files.has(f.id)) return no('broken'); const photo = TYPES.photo.includes(f.type); if (!photo && !TYPES.sound.includes(f.type)) return no('media');
    if (typeof f.data !== 'string' || f.data.length * 0.75 > (photo ? LIMITS.photo : LIMITS.sound) + 3) return no(typeof f.data === 'string' ? 'big' : 'broken');
    const bytes = fromBase64(f.data); if (!bytes) return no('broken'); const is = look(bytes); if (is?.type !== f.type || (photo && !(is.w > 0 && is.h > 0 && is.w * is.h <= LIMITS.pixels))) return no('media');
    files.set(f.id, { type: f.type, bytes });
  }
  const used = new Set(), keys = new Set(), take = (f, list) => { if (!files.has(f) || used.has(f) || !list.includes(files.get(f).type)) return fail('broken'); used.add(f); return f; };
  const notes = x.notes.map((n) => {
    if (!obj(n) || !obj(n.from)) return fail('broken');
    const out = { from: { app: id(n.from.app), kind: KINDS.includes(n.from.kind) ? n.from.kind : fail('broken'), id: id(n.from.id) }, title: words(n.title), text: words(n.text, LIMITS.text), voice: null, place: words(n.place), site: words(n.site), person: words(n.person), employer: words(n.employer), day: typeof n.day === 'string' && day(n.day) ? n.day : fail('broken'), urgent: n.urgent === true, photos: [] };
    if (n.voice != null) { if (!obj(n.voice)) return fail('broken'); const s = n.voice.seconds; out.voice = { words: words(n.voice.words, LIMITS.text), checked: n.voice.checked === true, seconds: s == null ? null : Number.isFinite(s) && s >= 0 && s < 86400 ? s : fail('broken'), sound: n.voice.sound == null ? null : take(n.voice.sound, TYPES.sound) }; }
    if (n.photos != null) { if (!Array.isArray(n.photos)) return fail('broken'); if (n.photos.length > LIMITS.photos) return fail('many'); out.photos = n.photos.map((f) => take(f, TYPES.photo)); }
    if (!out.title && !out.text && !out.voice?.words && !out.voice?.sound && !out.photos.length) return fail('broken');
    const key = noteKey(out); if (keys.has(key)) return fail('broken'); keys.add(key); return out;
  });
  if (!bad && used.size !== files.size) bad = 'broken'; // something in the file that no note speaks about
  return bad ? no(bad) : { app, made, notes, files };
}
/** The first words of a note, for a list or a line of a quote. */
export function noteName(n, max = 80) { const t = (n.title || n.text || n.voice?.words || '').split('\n')[0].trim(), s = /^.{12,}?[.!?](?=\s)/.exec(t)?.[0].slice(0, -1) ?? t; return s.length > max ? `${s.slice(0, max - 1).replace(/\s+\S*$/, '')}…` : s.replace(/\.$/, ''); }
