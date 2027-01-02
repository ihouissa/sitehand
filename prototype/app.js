import { st, save, catchUp, uid, find, putFile, dropFile, fileUrl, reset } from './store.js';
import { quote as sums, line as lineSum, lines, open, claim, earned, room, cents, FEET, sendQuote, reopenQuote, ratesOf, setPrice, jobFrom, toInvoice, invoiceFor, sendClaim, weekDays, readNumber, stopClock, finishJob, tickWork, changeHeld, editChange, dropChange } from './calc.js';
import { priceBuilder, onPrice } from './family/price-builder.js';
import { company, people } from './data.js';
import { I } from './icons.js';
import { readNotes, noteKey, noteName, LIMITS } from './family/notes.js';
import { placesOf, keepNote, lineFrom, pointFrom, sweep, wordsOf, clientWords } from './incoming.js';

const $app = document.getElementById('app'), $sheet = document.getElementById('sheet'), $toasts = document.getElementById('toasts');
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const us = () => st.set.region === 'us';
const num = (n, d = 1) => Number(n).toLocaleString(st.set.locale, { maximumFractionDigits: d });
const cash = (n) => (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString(st.set.locale, { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const full = (n) => (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString(st.set.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const plural = (n, w) => `${num(n, 2)} ${w}${n === 1 ? '' : 's'}`;
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const f = (unit) => (us() ? FEET[unit] : 1);
const unitName = (u) => ({ m2: us() ? 'sq ft' : 'm²', m: us() ? 'ft' : 'm', each: 'each', hour: 'hours' })[u];
const qtyText = (l) => (l.qty == null ? 'size missing' : l.unit === 'each' ? `${num(l.qty)} ×` : `${num(l.qty * f(l.unit))} ${unitName(l.unit)}`);
/** The name of the work, and how much when that says something. */
const workName = (l) => (l.unit === 'each' && l.qty === 1 ? l.name : `${l.name}, ${l.unit === 'each' ? num(l.qty) : qtyText(l)}`);
const parse = (t) => { const n = Number(String(t).replace(/[,\s$]/g, '')); return String(t).trim() !== '' && Number.isFinite(n) ? n : null; };
const date = (d, o = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(`${d}T12:00`).toLocaleDateString(st.set.locale, o);
const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
/** A long date, some days after `day`. A thing that was sent keeps its day. */
const dayPlus = (day, n) => { const d = new Date(`${day ?? iso(new Date())}T12:00`); d.setDate(d.getDate() + n); return date(iso(d), { day: 'numeric', month: 'long', year: 'numeric' }); };
const cl = (x) => find('clients', x.clientId);
/** The shared price builder, in the units of this country. */
const pb = () => priceBuilder({ locale: st.set.locale, units: us() ? { m2: { name: 'sq ft', per: FEET.m2 }, m: { name: 'ft', per: FEET.m } } : {} });

const PIC = {
  bath: '<path fill="#cfd8da" d="M0 0h320v180H0z"/><path fill="#eef1ef" d="M0 0h320l-46 46H46z"/><g fill="#56604f" opacity=".55"><circle cx="196" cy="20" r="11"/><circle cx="216" cy="28" r="7"/><circle cx="180" cy="31" r="6"/><circle cx="231" cy="16" r="5"/></g><path fill="#fff" stroke="#8d9a9c" stroke-width="2" d="M130 10h36v20h-36z"/><path d="M136 15h24M136 20h24M136 25h24" stroke="#8d9a9c" stroke-width="2"/><path fill="#8f8a80" d="M0 180l46-36h228l46 36z"/><path fill="#fff" stroke="#9aa6a8" stroke-width="2" d="M66 104h70v44H66z"/><path fill="#a98d6d" d="M74 116h54v32H74z"/><path fill="#b9cbd1" stroke="#fff" stroke-width="4" d="M206 62h52v86h-52z"/>',
  tiles: '<path fill="#8c867b" d="M0 0h320v180H0z"/><g fill="#c9c2b4" stroke="#6b665d" stroke-width="2"><path d="M8 8h70v50H8zM88 8h70v50H88zM8 68h70v50H8zM168 8h70v50h-70zM248 8h66v50h-66zM248 68h66v50h-66zM8 128h70v46H8zM88 128h70v46H88zM248 128h66v46h-66z"/><path d="M94 74l68-10 8 48-70 12zM176 78l66 6-8 48-64-8zM172 142l70-8v44h-66z"/></g><path d="M120 92l18 12-10 14" stroke="#4d4840" stroke-width="3" fill="none"/>',
};
/** A photo of the place: their own from the walk-through first, then the sample ones. */
const SAMPLE = { q1: ['photos/bathroom.jpg', 'The bathroom sink, with a bucket under the pipe', '50% 42%'], j1: ['photos/site-corridor.jpg', 'The corridor on level 2', '50% 50%'] };
function photoOf(x) {
  const q = x.quoteId ? find('quotes', x.quoteId) : x, w = q?.walkId && find('walks', q.walkId);
  return { own: w?.caps.find((c) => c.kind === 'photo' && !c.sample), s: SAMPLE[x.quoteId ?? x.id] };
}
/** The same photo, small, for a list. */
const thumb = (x) => { const { own, s } = photoOf(x); return own ? `<img alt="" data-src="${own.id}">` : s ? `<img alt="" src="${s[0]}" style="object-position:${s[2]}">` : `<span class="sh-nophoto">${I.photo}</span>`; };
function hero(x, words) {
  const { own, s } = photoOf(x);
  if (!own && !s) return '';
  return `<figure class="fam-hero sh-hero"${own ? '' : ` style="--at:${s[2]}"`}><img alt="${esc(own ? own.text || 'Photo from the walk-through' : s[1])}" ${own ? `data-src="${own.id}"` : `src="${s[0]}"`}><figcaption>${words}</figcaption></figure>`;
}

// ---- parts of a page, all from the Family UI pack --------------------------------
/** A button. k: main, quiet, danger. One main button on each screen. */
const btn = (label, attr, { k = '', icon = '', off = false, wide = false } = {}) => `<button type="button" class="fam-btn" ${k ? `data-kind="${k}"` : ''} ${wide ? 'data-wide' : ''} ${attr} ${off ? 'disabled' : ''}>${icon ? I[icon] : ''}${label}</button>`;
/** A state has an icon and a word. Colour only when a person must look. */
const state = (tone, text, icon) => `<span class="fam-state" data-tone="${tone}">${I[icon ?? { ok: 'ok', done: 'ok', wait: 'wait', soon: 'soon', late: 'late' }[tone]]}<span>${text}</span></span>`;
const tag = (text, tone = '') => `<span class="fam-tag" ${tone ? `data-tone="${tone}"` : ''}>${text}</span>`;
const note = (body, tone = 'soon') => `<div class="fam-note sh-note" data-tone="${tone}">${I[tone === 'late' ? 'late' : 'soon']}${body}</div>`;
const title = (t) => `<h2 class="fam-group-title">${t}</h2>`;
const row = (a, b) => `<div class="sh-row"><span>${a}</span><span>${b}</span></div>`;
const facts = (rows) => `<dl class="fam-facts">${rows.filter(Boolean).map(([a, b, t]) => `<dt ${t ? 'data-total' : ''}>${a}</dt><dd ${t ? 'data-total' : ''}>${b}</dd>`).join('')}</dl>`;
const numbers = (rows) => `<dl class="fam-numbers">${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
const bar = (value, label) => `<span class="fam-bar" role="progressbar" aria-label="${esc(label)}" aria-valuenow="${Math.round(value)}" aria-valuemin="0" aria-valuemax="100"><span style="width:${Math.min(100, value)}%"></span></span>`;
const empty = (t) => `<p class="fam-soft">${t}</p>`;
/** A row that opens something. */
const go = (to, name, sub, st8 = '', end = '', photo = '') => `<li><button type="button" class="fam-row" ${photo ? 'data-photo' : ''} data-to="${to}">${photo}<span><b>${esc(name)}</b><span class="fam-soft">${sub}</span></span><span data-under>${st8}</span><span>${end}</span></button></li>`;
/** A row that opens its own form, to change or delete it. */
const line = (attr, name, end) => `<button type="button" class="sh-line" ${attr}><span>${name}</span><b>${end}</b></button>`;
const list = (rows, none, tight) => (rows.length ? `<ul class="fam-list" ${tight ? 'data-tight' : ''}>${rows.join('')}</ul>` : empty(none));
const seg = (label, items, attr) => `<div class="fam-seg" role="group" aria-label="${esc(label)}">${items.map(([v, n, on, off]) => `<button type="button" ${attr} data-v="${esc(v)}" aria-pressed="${!!on}" ${off ? 'disabled' : ''}>${esc(n)}</button>`).join('')}</div>`;
const field = (id, label, value, attr, help = '', off = false) => `<div class="fam-field"><label class="fam-label" for="${id}">${label}</label><input class="fam-input" id="${id}" value="${esc(value)}" autocomplete="off" ${attr} ${off ? 'disabled' : ''}>${help ? `<span class="fam-help">${help}</span>` : ''}</div>`;
const logo = (kind) => `<span class="fam-logo"><img class="on-light" alt="Sitehand" src="logos/${kind}.svg"><img class="on-dark" alt="Sitehand" src="logos/${kind}-dark.svg"></span>`;

const NAV = [['today', 'Today'], ['walks', 'Walks'], ['quotes', 'Quotes'], ['jobs', 'Jobs'], ['plan', 'Schedule'], ['money', 'Money'], ['clients', 'Clients'], ['prices', 'Price list']];
/** Recordings that nobody has turned into points, or marked as looked at. */
const silentIn = (w) => w.caps.filter((c) => !c.seen && !w.points.some((p) => p.capId === c.id));
const todo = (w) => open(w).length + silentIn(w).length;
const waiting = () => st.walks.reduce((n, w) => n + todo(w), 0);
/** `shown` is a day in the week that Schedule shows. Null is this week. */
/** The file with notes that is open now: { app, notes, files, done }. It is only in memory. Nothing is saved before a person chooses. */
let inbox = null, lastQuote = '';
let tab = {}, area = {}, shown = null, recording = null, clock = null, toastTimer = null;

/** The frame: menu at the side, or at the bottom of a phone with 5 items. */
function page(at, name, body, o = {}) {
  const inMore = !['today', 'walks', 'quotes', 'jobs'].includes(at);
  const link = ([k, n], cls = '', on = k === at) => `<a class="fam-nav ${cls}" href="#/${k}" ${on ? 'aria-current="page"' : ''}>${I[k]}${n}${k === 'walks' && waiting() ? `<span class="fam-tag" data-tone="new"><span class="fam-hide">To deal with: </span>${waiting()}</span>` : ''}</a>`;
  return `<div class="fam-shell"><nav class="fam-side" aria-label="Main">${logo('wordmark')}${NAV.map((x, i) => link(x, i > 3 ? 'sh-desk' : '')).join('')}${link(['more', 'More'], 'sh-phone', inMore)}${link(['more', 'Settings'], 'sh-desk')}<div class="fam-side-foot">${company}</div></nav>
  <main class="fam-main"><div class="fam-page">${o.back ? `<p style="margin-bottom:8px"><a class="fam-btn" data-kind="quiet" href="#/${o.back[0]}" style="margin-inline-start:-12px">${I.back}${o.back[1]}</a></p>` : ''}${o.hero ?? ''}
  <header class="fam-head" ${o.hero ? 'style="margin-top:14px"' : ''}><div class="sh-tight">${o.hero ? '' : `<h1 tabindex="-1">${esc(name)}</h1>`}${o.text ? `<p class="fam-soft">${o.text}</p>` : ''}${o.state ? `<p>${o.state}</p>` : ''}</div>${o.act ? `<div class="fam-line">${o.act}</div>` : ''}</header>
  ${o.tabs ? `<div class="fam-seg" role="tablist" aria-label="Parts of this page" style="margin-bottom:16px">${o.tabs.list.map(([k, n]) => `<button type="button" role="tab" data-act="tab" data-id="${o.tabs.id}" data-v="${k}" aria-selected="${o.tabs.at === k}" tabindex="${o.tabs.at === k ? 0 : -1}">${n}</button>`).join('')}</div>` : ''}
  <div class="fam-stack sh-wide">${body}</div></div></main></div>`;
}
const QS = { draft: ['wait', 'Not sent', 'note'], sent: ['wait', 'Waiting for the client'], yes: ['ok', 'Accepted'] };
const qState = (q) => state(...QS[q.state]);
const vState = (v) => state(...{ draft: ['wait', 'Not sent', 'note'], sent: ['wait', 'Waiting for payment'], paid: ['done', 'Paid'] }[v]);
const jState = (j) => state(...{ plan: ['soon', 'Pick a day'], on: ['wait', 'Working', 'work'], done: ['done', 'Finished'] }[j.state]);
const kindName = (k) => (k === 'builder' ? 'Main contractor' : 'Homeowner or landlord');

const doneText = (j) => `${j.lines.filter((l) => l.done).length} of ${j.lines.length} done`;
const jobRow = (j) => go(`job/${j.id}`, `${cl(j).name}: ${j.title}`, `Job ${j.no}. ${doneText(j)}`, jState(j), cash(earned(j).price), thumb(j));
/** Every claim and invoice, and the four sums that matter. */
function bills() {
  const all = st.jobs.flatMap((j) => [...j.claims.map((c, i) => ({ to: `claim/${j.id}/${c.id}`, j, name: `Claim ${c.no}, ${c.month}`, total: claim(j, i, st.set).total, state: c.state })), ...(j.invoices ?? []).map((v) => ({ to: `invoice/${j.id}/${v.id}`, j, name: v.name, total: v.total, state: v.state }))]);
  const add = (k) => cash(cents(all.filter((x) => x.state === k).reduce((a, x) => a + x.total, 0))), held = st.jobs.filter((j) => j.claims.length).reduce((a, j) => { const i = j.claims.findLastIndex((c) => c.state !== 'draft'); return a + (i < 0 ? 0 : claim(j, i, st.set).held); }, 0);
  return { all, sums: numbers([['Ready to send', add('draft')], ['Waiting for payment', add('sent')], ['Paid', add('paid')], ['Kept back by contractors', cash(held)]]) };
}
function week(days = weekDays(iso(new Date()))) {
  const now = iso(new Date());
  return `<div class="sh-week">${days.map((x) => `<section class="sh-day" ${x === now ? 'data-now' : ''}><b>${date(x, { weekday: 'short', day: 'numeric' })}${x === now ? ' <span class="fam-soft fam-small">Today</span>' : ''}</b>${st.visits.filter((v) => v.day === x).map((v) => { const j = find('jobs', v.jobId); return btn(`<b>${esc(v.who)}</b><span class="fam-small">${esc(j.title)}</span>`, `data-to="job/${j.id}"`); }).join('')}</section>`).join('')}</div>`;
}

// ---- pages ------------------------------------------------------------------
const V = {
  today() {
    const w = st.walks.filter((x) => todo(x) || !x.caps.length), sent = st.quotes.filter((q) => q.state === 'sent'), day = iso(new Date());
    const vis = st.visits.filter((v) => v.day === day), toPlan = st.jobs.filter((j) => j.state === 'plan');
    const claims = st.jobs.flatMap((j) => j.claims.filter((c) => c.state === 'draft').map((c) => [j, c]));
    const on = st.jobs.filter((j) => j.state !== 'done');
    return page('today', 'Today', `<div class="sh-later">${bills().sums}</div><div class="fam-two"><div class="fam-stack"><section>${title('Needs you')}${list([
      ...w.map((x) => go(`walk/${x.id}${todo(x) ? '/check' : ''}`, `${cl(x).name}: ${x.title}`, todo(x) ? 'From the walk-through' : 'Walk-through', todo(x) ? state('soon', `${plural(todo(x), 'thing')} to deal with`) : state('wait', 'Not started'))),
      ...toPlan.map((j) => go('plan', `${cl(j).name}: ${j.title}`, 'The client said yes', state('soon', 'Pick a day'))),
      ...claims.map(([j, c]) => go(`claim/${j.id}/${c.id}`, `${cl(j).name}: claim ${c.no}`, esc(j.title), state('soon', `${c.month} claim is not sent`)))], 'Nothing right now.')}</section><section>${title('Jobs')}${list(on.map(jobRow), 'No open jobs.')}</section></div>
      <div class="fam-stack"><section>${title('Out today')}${list(vis.map((v) => { const j = find('jobs', v.jobId); return go(`job/${j.id}`, `${v.who}: ${j.title}`, esc(cl(j).where)); }), 'Nobody has a visit today.', true)}</section>
      <section>${title('Waiting for an answer')}${list(sent.map((q) => go(`quote/${q.id}`, cl(q).name, `${esc(q.title)}. Sent ${q.day ? date(q.day) : q.sentOn}`, '', cash(sums(q, st.set).total))), 'No quotes are waiting.', true)}</section></div></div><section class="sh-desk">${title('This week')}${week()}</section>`,
    { text: `<span class="fam-line"><span class="sh-phone">${logo('symbol')}</span>${company} ${tag('Demo')}</span>`, act: btn('New walk-through', 'data-act="newwalk"', { k: 'main', icon: 'walks' }) });
  },
  walks: () => page('walks', 'Walk-throughs', list(st.walks.map((w) => go(`walk/${w.id}`, cl(w).name, esc(w.title), todo(w) ? state('soon', `${todo(w)} to deal with`) : w.caps.length ? state('done', 'All dealt with') : state('wait', 'Not started'), plural(w.caps.length, 'recording'), thumb({ id: w.quoteId, walkId: w.id }))), 'No walk-throughs yet.'), { act: btn('Open notes', 'data-act="opennotes"', { icon: 'file' }) + btn('New walk-through', 'data-act="newwalk"', { k: 'main', icon: 'walks' }) }),
  open() {
    if (!inbox) return page('walks', 'Notes from another app', `<div class="fam-empty">${I.file}<h3>No file is open</h3><p>Open a file with notes. In Barrow, press Send in Notes to make one.</p></div>`, { back: ['walks', 'Walk-throughs'], act: btn('Open notes', 'data-act="opennotes"', { k: 'main', icon: 'file' }) });
    const src = (id) => `src="${inbox.files.get(id).url}"`, left = inbox.notes.filter((n) => !inbox.done.has(noteKey(n))).length;
    const card = (n, i) => { const done = inbox.done.get(noteKey(n)), d = `data-i="${i}"`, p = placesOf(st, n), had = p.quotes.length + p.walks.length;
      if (done) return `<section class="fam-card" aria-label="Note ${i + 1}"><p class="sh-lines">${esc(noteName(n) || 'A photo')}</p><div class="sh-row" style="align-items:center">${done.link ? state('done', esc(done.text)) : state('wait', 'Left out', 'out')}${done.link ? btn('Open', `data-to="${done.link}"`) : btn('Undo', `data-act="noteback" ${d}`, { k: 'quiet', icon: 'undo' })}</div></section>`;
      return `<section class="fam-card" aria-label="Note ${i + 1}">${noteHtml(n, src)}${had ? note(`<b>You already have this note</b><span>In ${esc(whereText(p))}.</span>`) : ''}<div class="fam-decide">${btn('Add to a quote', `data-act="notequote" ${d}`, { k: inbox.notes.findIndex((x) => !inbox.done.has(noteKey(x))) === i ? 'main' : '' })}${btn('Walk point', `data-act="notepoint" ${d}`)}${btn('Leave out', `data-act="noteskip" ${d}`)}</div></section>`; };
    return page('walks', `Notes from ${appName(inbox.app)}`, `<div class="sh-cards">${inbox.notes.map(card).join('')}</div><p class="fam-soft fam-small">The notes are not saved in Sitehand until you add them. When you close this page, open the file again.</p>`, { back: ['walks', 'Walk-throughs'], text: left ? `${plural(left, 'note')} to deal with` : 'All dealt with', act: btn('Open another file', 'data-act="opennotes"', { icon: 'file' }) });
  },
  walk(id, part) {
    const w = find('walks', id); if (!w) return V.walks();
    if (part === 'check') return V.check(w);
    const at = area[id] ?? w.areas[0], n = todo(w), caps = w.caps.filter((c) => c.area === at), d = `data-id="${id}"`;
    return page('walks', w.title, `<div class="fam-line">${seg('Part of the job', w.areas.map((a) => [a, a, a === at]), `data-act="area" ${d}`)}${btn('Add a place', `data-act="addarea" ${d}`, { k: 'quiet', icon: 'add' })}</div>
      <section aria-label="${esc(at)}"><h2>${esc(at)}</h2><div class="fam-list" style="border:0">${caps.map((c) => capHtml(w, c)).join('') || `<div class="fam-empty">${I.walks}<h3>Nothing here yet</h3><p>Talk, film, take a photo, or add a file or a note.</p></div>`}</div>
      ${w.caps.some((c) => c.sample) ? '<p class="fam-soft fam-small">The first five are samples: their words and pictures were made for this demo. Your own recordings are real and stay in this browser.</p>' : ''}</section>
      ${recording ? `<div class="fam-actions" style="grid-template-columns:1fr"><div class="sh-rec" role="status">${state('late', 'Recording', 'walks')}<span class="fam-figure" id="clock">0:00</span>${btn('Stop and save', 'data-act="stop"', { k: 'main', icon: 'stop' })}</div></div>` : `<div class="fam-actions sh-tools" role="group" aria-label="Add to this place">${btn('Talk', `data-act="talk" ${d}`, { k: 'main', icon: 'walks' })}${[['film', 'Video', 'video'], ['snap', 'Photo', 'photo'], ['attach', 'File', 'file'], ['write', 'Note', 'note']].map(([k, t, i]) => btn(t, `data-act="${k}" ${d}`, { icon: i })).join('')}</div>`}`,
    { back: ['walks', 'Walk-throughs'], text: `${esc(cl(w).name)}, ${esc(cl(w).where)}`, act: recording ? '' : btn(n ? `Deal with ${plural(n, 'thing')}` : 'Check the points', `data-to="walk/${id}/check"`, { off: !w.caps.length }) });
  },
  check(w) {
    const left = open(w), done = w.points.length - left.length, silent = silentIn(w), all = w.points.length + silent.length;
    const label = { priced: ['ok', 'In the quote'], out: ['done', 'Not included', 'out'], ask: ['wait', 'Ask the client', 'ask'], none: ['done', 'Nothing to do'] };
    const card = (p, i) => {
      const c = w.caps.find((x) => x.id === p.capId), bad = p.give.some((g) => g[1] == null), d = `data-w="${w.id}" data-id="${p.id}"`, main = (on) => (i === 0 && on ? 'main' : '');
      const src = c ? { voice: 'your voice note', video: 'your video', photo: 'your photo', file: 'your file', note: 'your note', sent: 'a note' }[c.kind] : 'you', got = p.note && find('notes', p.note);
      return `<section class="fam-card" data-point="${p.id}" aria-label="${esc(p.text)}"><p class="fam-by">${p.by === 'ai' ? `${I.ai}Suggested by AI (sample). From ${src}` : got ? `${I.note}From ${appName(got.from.app)}, by ${esc(got.person || 'somebody')}` : `${I.note}You added this. From ${src}`}</p><div class="sh-row"><h2 style="font-size:var(--fam-text-large)">${esc(p.text)}</h2>${tag(esc(p.area))}</div>${p.said ? `<p class="sh-quoted">“${esc(p.said)}”</p>` : ''}${got ? photosHtml(got) : ''}
        ${p.give.length ? facts(p.give.map(([k, n]) => { const it = find('items', k), l = { ...it, qty: n }; return [`${esc(it.name)}<br><span class="fam-small">${qtyText(l)}${p.option ? ', extra' : ''}</span>`, n == null ? 'No size yet' : cash(lineSum(l, st.set).sell)]; })) : ''}
        ${p.need && bad ? note(`<b>${esc(p.need)}</b>`) : ''}
        <div class="fam-decide sh-decide">${p.give.length ? btn(bad ? 'Add the size' : 'Add to quote', `data-act="${bad ? 'size' : 'price'}" ${d}`, { k: main(true), icon: bad ? 'measure' : 'check' }) : btn('Choose from price list', `data-act="pick" ${d}`, { k: main(!p.hint), icon: 'prices' })}
        ${btn('Not included', `data-act="mark" data-v="out" ${d}`, { k: main(p.hint === 'out') })}${btn('Ask the client', `data-act="mark" data-v="ask" ${d}`, { k: main(p.hint === 'ask') })}${btn('Nothing to do', `data-act="mark" data-v="none" ${d}`)}</div></section>`;
    };
    const free = !left.length && !silent.length;
    return page('walks', free ? 'Everything is dealt with' : 'Deal with each point', `<div class="sh-tight">${bar(all ? (done / all) * 100 : 100, 'Points dealt with')}</div>
      ${silent.length ? note(`<b>${plural(silent.length, 'recording')} with no points yet</b><span>Listen or look, then type what must be done. Later, an AI can suggest this for you.</span>${silent.map((c) => `<div class="fam-card">${capHtml(w, c, true)}<div class="fam-pair">${btn('Add a point', `data-act="addpoint" data-w="${w.id}" data-id="${c.id}"`)}${btn('No points in it', `data-act="seen" data-w="${w.id}" data-id="${c.id}"`)}</div></div>`).join('')}`) : ''}
      <div class="fam-two"><div class="fam-stack"><div class="sh-cards">${left.map(card).join('') || empty('Nothing left here.')}</div><p>${btn('Add a point yourself', `data-act="addpoint" data-w="${w.id}"`, { icon: 'add' })}</p></div>
      <section>${title('Done')}${list(w.points.filter((p) => p.state !== 'open').map((p) => `<li class="fam-row" style="grid-template-columns:minmax(0,1fr) auto"><span class="sh-tight"><b>${esc(p.text)}</b>${state(...label[p.state])}</span>${btn('Undo', `data-act="undo" data-w="${w.id}" data-id="${p.id}" aria-label="Undo: ${esc(p.text)}"`, { k: 'quiet', icon: 'undo' })}</li>`), 'Points you deal with move here.')}</section></div>`,
    { back: [`walk/${w.id}`, esc(w.title)], text: `${done} of ${w.points.length} points done${silent.length ? `, ${plural(silent.length, 'recording')} to look at` : ''}. You cannot send the quote until this is finished.`, act: btn('Open the quote', `data-to="quote/${w.quoteId}"`, { k: free ? 'main' : '', icon: 'quotes' }) });
  },
  quotes: () => page('quotes', 'Quotes', list(st.quotes.map((q) => go(`quote/${q.id}`, `${cl(q).name}: ${q.title}`, `Quote ${q.no}. ${kindName(q.kind)}`, qState(q), cash(sums(q, st.set).total), thumb(q))), 'No quotes yet.'), { act: btn('Open notes', 'data-act="opennotes"', { icon: 'file' }) + btn('New quote', 'data-act="newquote"', { k: 'main', icon: 'add' }) }),
  quote(id) {
    const q = find('quotes', id); if (!q) return V.quotes();
    const t = sums(q, st.set), w = q.walkId && find('walks', q.walkId), left = w ? todo(w) : 0, at = tab[id] ?? 'build', locked = q.state !== 'draft', d = `data-q="${id}"`;
    const stop = left || !t.complete, why = left ? 'Deal with the walk-through before you send this.' : 'Add some work before you send this.';
    const body = at === 'build' ? `${(left || !t.count) && !locked ? note(`<b>${why}</b>${left ? `<span>${plural(left, 'thing')} ${left === 1 ? 'is' : 'are'} not in this quote yet.</span>` : ''}`) : ''}
      <div class="fam-two"><div class="fam-stack sh-wide">${pb().lines(q, st.set, { locked, mark: (l) => (l.note ? ` ${tag(`${I.note}Note`)}` : '') + (l.show?.length ? ` ${tag(`${I.photo}For the client`)}` : ''), tools: locked ? null : (p) => `${btn('From price list', `data-act="additem" ${d} data-s="${p.id}"`, { icon: 'prices' })}${btn('Measure a room', `data-act="measure" ${d} data-s="${p.id}"`, { icon: 'measure' })}${btn('Own line', `data-act="addown" ${d} data-s="${p.id}"`, { icon: 'add' })}` })}${locked ? '' : `<p>${btn('Add a room, place or stage', `data-act="addsection" ${d}`, { k: 'quiet', icon: 'add' })}</p>`}</div>
      <div class="fam-stack">${pb().price(q, st.set, { locked })}${pb().yours(q, st.set)}</div></div>`
      : at === 'terms' ? `<div class="fam-stack sh-form"><div class="fam-field"><span class="fam-label">Who is this for?</span>${seg('Who is this for?', [['home', 'Homeowner, landlord', q.kind === 'home', locked], ['builder', 'Main contractor', q.kind === 'builder', locked]], `data-act="kind" ${d}`)}</div>${q.kind === 'home' ? field('dep', 'Deposit, % of the total', num((q.deposit ?? 0) * 100), `inputmode="decimal" data-num="deposit" ${d}`, '', locked) : field('po', 'Their order number', q.po ?? '', `data-text="po" ${d}`, '', locked) + field('ret', 'Money they keep back, %', num((q.retention ?? 0) * 100), `inputmode="decimal" data-num="retention" ${d}`, 'You are paid each month for the work done. They keep this part until the work is proved good.', locked)}</div>`
      : `<div class="sh-paper">${doc(q, false)}</div>`;
    const act = q.state === 'draft' ? (left ? btn(`Deal with ${plural(left, 'thing')}`, `data-to="walk/${w.id}/check"`, { k: 'main' }) : at === 'look' ? btn('Approve and send', `data-act="send" ${d}`, { k: 'main', icon: 'send', off: !!stop }) : btn('Read it before you send', `data-act="tab" data-id="${id}" data-v="look"`, { k: 'main' })) : q.state === 'sent' ? btn('Open the client’s page', `data-to="client/${id}"`, { k: 'main' }) + btn('Take back and change', `data-act="reopen" ${d}`) : btn('Open the job', `data-to="job/${q.jobId}"`, { k: 'main', icon: 'jobs' });
    return page('quotes', q.title, body, { back: ['quotes', 'Quotes'], text: `${esc(cl(q).name)}. Quote ${q.no}`, state: qState(q), act, tabs: { id, at, list: [['build', 'Work and price'], ['terms', 'Terms'], ['look', 'Client view']] } });
  },
  client(id) {
    const q = find('quotes', id); if (!q || q.state === 'draft') return V.quotes();
    return `<header class="fam-line" style="padding:8px 16px 0"><a class="fam-btn" data-kind="quiet" href="#/quote/${id}">${I.back}Back to the app</a><span class="fam-soft fam-small">This is what ${esc(cl(q).name)} sees</span></header><main class="fam-doc">${doc(q, true)}</main>`;
  },
  jobs: () => page('jobs', 'Jobs', list(st.jobs.map(jobRow), 'No jobs yet. A quote becomes a job when the client says yes.')),
  job(id) {
    const j = find('jobs', id); if (!j) return V.jobs();
    const at = tab[id] ?? 'work', e = earned(j), plan = j.lines.reduce((a, l) => a + (l.hours ?? 0), 0), run = j.timer, d = `data-id="${id}"`, vis = st.visits.filter((v) => v.jobId === id), left = j.lines.filter((l) => !l.done).length, press = '<p class="fam-soft fam-small" style="margin-top:8px">Press a line to change or delete it.</p>';
    const act = at === 'work' ? (j.state === 'plan' ? btn('Pick a day', `data-act="visit" ${d}`, { k: 'main', icon: 'plan' }) : j.state === 'done' ? btn('Open the job again', `data-act="reopenjob" ${d}`, { icon: 'undo' }) : left ? '' : btn('Finish the job', `data-act="finish" ${d}`, { k: 'main', icon: 'check' }))
      : at === 'time' ? (run ? btn('Stop the clock', `data-act="stoptime" ${d}`, { k: 'main', icon: 'stop' }) : (j.state === 'done' ? '' : btn('Start the clock', `data-act="starttime" ${d}`, { k: 'main', icon: 'play' })) + btn('Type hours', `data-act="addtime" ${d}`))
      : at === 'changes' ? btn('Add a change', `data-act="addchange" ${d}`, { k: 'main', icon: 'add' })
      : (j.kind === 'builder' ? btn('Start the next claim', `data-act="newclaim" ${d}`, { k: 'main', icon: 'money' }) : btn('Make an invoice', `data-act="newinvoice" ${d}`, { k: 'main', icon: 'money' })) + btn('Add a cost', `data-act="addcost" ${d}`, { icon: 'add' });
    const body = at === 'work' ? `<div class="fam-two"><section>${title(left ? `Work, ${plural(left, 'thing')} left` : 'Work, all done')}<ul class="fam-list">${j.lines.map((l) => `<li><label class="fam-option sh-tick"><input class="fam-check" type="checkbox" data-done="${l.id}" data-j="${id}" ${l.done ? 'checked' : ''}><span>${esc(l.name)}</span></label></li>`).join('')}</ul>${(j.out ?? []).length ? `${title('Not part of this job')}<ul class="fam-soft">${j.out.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</section>
        <div class="fam-stack sh-wide"><section>${title('Where')}<p>${esc(cl(j).where)}</p><p class="fam-soft">${esc(cl(j).note)}</p>${j.po ? `<p>Order number: ${esc(j.po)}</p>` : ''}</section><section>${title('Visits')}${vis.map((v) => `<p>${date(v.day)}: ${esc(v.who)}</p>`).join('') || empty('No day picked yet.')}${j.state === 'plan' ? '' : `<p style="margin-top:12px">${btn('Add a visit', `data-act="visit" ${d}`, { icon: 'plan' })}</p>`}</section></div></div>`
      : at === 'time' ? `${run ? `<section class="fam-card"><p>${state('wait', `${esc(run.who)} is working on: ${esc(run.what)}`)}</p><p class="fam-figure" id="clock">${mmss((Date.now() - run.from) / 1000)}</p></section>` : ''}${numbers([['Quoted hours', num(plan)], ['Real hours', num(e.hours, 2)]])}${j.lines.some((l) => l.hours == null) ? '<p class="fam-soft fam-small">Lines with a set rate have no quoted hours.</p>' : ''}<section>${title('Who worked')}${j.time.length ? j.time.map((t) => line(`data-act="addtime" ${d} data-row="${t.id}"`, `${esc(t.who)}, ${esc(t.what)}`, `${num(t.hours, 2)} h`)).join('') + press : empty('No hours yet.')}</section>`
      : at === 'changes' ? `<p class="fam-soft">Work the client asked for after the quote. It counts only when they say yes.</p>${list(j.changes.map((x) => `<li class="fam-row"><b>${esc(x.name)}</b><span data-under class="fam-line">${x.state === 'yes' ? state('ok', `Yes: ${esc(x.who)}`) : `${state('soon', 'No answer yet')}${btn('They said yes', `data-act="yes" data-j="${id}" data-id="${x.id}"`)}`}${btn('Correct', `data-act="addchange" ${d} data-row="${x.id}" aria-label="Correct: ${esc(x.name)}"`, { k: 'quiet' })}</span><b>${cash(x.amount)}</b></li>`), 'No changes.')}`
      : `${numbers([['Price with changes', cash(e.price)], ['Materials bought', cash(e.spent)], ['Hours worked', num(e.hours, 2)], ['Each hour earns', e.perHour == null ? 'No hours yet' : cash(e.perHour)]])}<p class="fam-soft fam-small">${j.state === 'done' ? 'Each hour: price less materials, divided by hours.' : '“Each hour earns” is true only when the job is finished.'}</p>
        <div class="fam-two"><section>${title(j.kind === 'builder' ? 'Monthly claims' : 'Invoices')}${j.kind === 'builder' ? list(j.claims.map((c, i) => go(`claim/${id}/${c.id}`, `Claim ${c.no}, ${c.month}`, 'With tax', vState(c.state), cash(claim(j, i, st.set).total))), 'No claims yet.') : list((j.invoices ?? []).map((v) => go(`invoice/${id}/${v.id}`, v.name, `Invoice ${v.no}`, vState(v.state), cash(v.total))), 'No invoices yet.')}</section><section>${title('Costs')}${j.costs.length ? j.costs.map((c) => line(`data-act="addcost" ${d} data-row="${c.id}"`, esc(c.name), cash(c.amount))).join('') + press : empty('No costs yet.')}</section></div>`;
    const wait = j.changes.filter((x) => x.state === 'wait').length;
    return page('jobs', j.title, body, { back: ['jobs', 'Jobs'], hero: at === 'work' ? hero(j, `<p>${esc(cl(j).name)}, ${esc(cl(j).where)}</p><h1 tabindex="-1">${esc(j.title)}</h1>`) : '', text: `${esc(cl(j).name)}. Job ${j.no}`, state: jState(j), act, tabs: { id, at, list: [['work', 'Work'], ['time', 'Time'], ['changes', `Changes${wait ? ` (${wait})` : ''}`], ['money', 'Money']] } });
  },
  plan() {
    const no = st.jobs.filter((j) => j.state === 'plan'), now = iso(new Date()), days = weekDays(shown ?? now), later = st.visits.filter((v) => v.day > days[6]).length;
    const short = { day: 'numeric', month: 'short' }, span = (x) => `${date(x[0], short)} to ${date(x[6], x[6].slice(0, 4) === now.slice(0, 4) ? short : { ...short, year: 'numeric' })}`;
    const name = [[-1, 'Last week'], [0, 'This week'], [1, 'Next week']].find(([n]) => weekDays(now, n)[0] === days[0])?.[1];
    const move = (n, icon, label) => btn('', `data-act="week" data-v="${n}" data-icon aria-label="${label}: ${span(weekDays(days[0], n))}"`, { icon });
    return page('plan', 'Schedule', `${no.length ? note(`<b>Pick a day for ${no.length === 1 ? 'this job' : 'these jobs'}</b>${no.map((j, i) => btn(`${esc(cl(j).name)}: ${esc(j.title)}`, `data-act="visit" data-id="${j.id}"`, { k: i ? '' : 'main', icon: 'plan' })).join('')}`) : ''}${week(days)}<section>${title('Jobs')}${list(st.jobs.filter((j) => j.state !== 'done').map(jobRow), 'No open jobs.')}</section>`,
    { text: `${name ? `${name}, ` : ''}${span(days)}${later ? `. ${plural(later, 'later visit')}` : ''}`, act: `${btn('This week', 'data-act="week" data-v="0"')}${move(-1, 'back', 'Week before')}${move(1, 'next', 'Week after')}` });
  },
  money() {
    const { all, sums: four } = bills();
    return page('money', 'Money', `${four}${list(all.map((x) => go(x.to, `${cl(x.j).name}: ${x.name}`, esc(x.j.title), vState(x.state), cash(x.total))), 'No invoices or claims yet.')}<p class="fam-soft fam-small">Mark payments by hand. Card payments have fees, so they are not here.</p>`);
  },
  claim(jid, id) {
    const j = find('jobs', jid), i = j?.claims.findIndex((c) => c.id === id); if (!j || i < 0) return V.jobs();
    const c = j.claims[i], k = claim(j, i, st.set), edit = c.state === 'draft', no = k.waiting;
    const tr = (r) => `<tr><td>${esc(r.name)}${r.change ? ` ${tag('Agreed')}` : ''}<span class="fam-under fam-soft fam-small">${r.was}% to ${r.pct}% of ${cash(r.value)}</span></td><td class="end fam-wide">${cash(r.value)}</td><td>${edit ? `<input class="fam-input sh-pct" inputmode="decimal" aria-label="${esc(r.name)}, percent done" data-pct="${r.id}" data-j="${jid}" data-c="${id}" value="${r.pct}">` : `${r.pct}%${bar(r.pct, `${r.name}: ${r.pct}%`)}`}</td><td class="end fam-wide fam-soft">${cash(cents(r.done - r.month))}</td><td class="end"><b>${cash(r.month)}</b></td></tr>`;
    const head = (t) => `<tr><th colspan="5" scope="rowgroup"><b>${t}</b></th></tr>`, ch = k.rows.filter((r) => r.change);
    const why = edit && !(k.due > 0) ? note(k.due < 0 ? '<b>This claim is below $0</b><span>You cannot send it. Check each percent, or delete the claim.</span>' : '<b>This claim is $0</b><span>It has no new work, so you cannot send it. Type what is done, or delete the claim.</span>') : '';
    return page('money', `Claim ${c.no}, ${c.month}`, `${why}<div><table class="fam-table"><thead><tr><th scope="col">Work</th><th scope="col" class="end fam-wide">Price</th><th scope="col">Done, %</th><th scope="col" class="end fam-wide">Claimed before</th><th scope="col" class="end">This month</th></tr></thead><tbody>${head('Contract work')}${k.rows.filter((r) => !r.change).map(tr).join('')}</tbody>${ch.length + no.length ? `<tbody>${head('Changes to the contract')}${ch.map(tr).join('')}${no.map((x) => `<tr><td>${esc(x.name)} ${tag(`${I.soon}Not agreed yet`, 'soon')}</td><td class="end fam-wide">${cash(x.amount)}</td><td></td><td class="fam-wide"></td><td class="end fam-soft">Not in this claim</td></tr>`).join('')}</tbody>` : ''}</table>
      <div class="fam-sum">${facts([['Contract work', full(k.work)], ['Changes to the contract', full(k.changes)], [`Money kept back, ${num(j.retention * 100)}%`, full(-k.kept)], ['This claim, before tax', full(k.due)], [`${k.taxName}, ${num(k.taxRate * 100)}%`, full(k.tax)], ['To be paid', full(k.total), true]])}<p class="fam-soft fam-small" style="margin-top:12px">All work so far: ${cash(k.done)}. Kept back so far: ${cash(k.held)}. ${us() ? 'Rules for claims and money kept back differ by state.' : 'A New Zealand claim also needs set wording and an official notice. This demo does not make them yet.'}</p></div></div>`,
    { back: [`job/${jid}`, esc(j.title)], text: `${esc(j.title)}, for ${esc(cl(j).name)}. Order number ${esc(j.po || 'not set')}`, state: vState(c.state), act: edit ? btn('Approve and send', `data-act="sendclaim" data-j="${jid}" data-id="${id}"`, { k: 'main', icon: 'send', off: !(k.due > 0) }) + btn('Delete', `data-act="delclaim" data-j="${jid}" data-id="${id}"`, { icon: 'remove' }) : c.state === 'sent' ? btn('Mark as paid', `data-act="paidclaim" data-j="${jid}" data-id="${id}"`, { k: 'main', icon: 'check' }) : '' });
  },
  invoice(jid, id) {
    const j = find('jobs', jid), v = j?.invoices?.find((x) => x.id === id); if (!v) return V.jobs();
    return page('money', `Invoice ${v.no}`, `<article class="fam-card sh-paper" data-paper><div class="sh-tight"><h2>${company}</h2><p>For ${esc(cl(j).name)}<br><span class="fam-soft">${esc(cl(j).where)}</span></p></div>${facts([...v.rows.map(([a, b]) => [esc(a), full(b)]), ['To pay', `${st.set.cur.slice(0, 2)}${full(v.total)}`, true]])}<p class="fam-soft fam-small">Pay to the bank account on file. Due ${dayPlus(v.day, 14)}.</p></article>`, { back: [`job/${jid}`, esc(j.title)], text: dayPlus(v.day, 0), state: vState(v.state), act: v.state === 'draft' ? btn('Approve and send', `data-act="inv" data-v="sent" data-j="${jid}" data-id="${id}"`, { k: 'main', icon: 'send' }) + btn('Change or delete', `data-act="newinvoice" data-id="${jid}" data-row="${id}"`) : v.state === 'sent' ? btn('Mark as paid', `data-act="inv" data-v="paid" data-j="${jid}" data-id="${id}"`, { k: 'main', icon: 'check' }) : '' });
  },
  clients: () => page('clients', 'Clients', list(st.clients.map((c) => go(`person/${c.id}`, c.name, esc(c.where), `<span class="fam-soft">${kindName(c.kind)}</span>`, `<span class="fam-soft">${plural(st.quotes.filter((q) => q.clientId === c.id).length, 'quote')}, ${plural(st.jobs.filter((j) => j.clientId === c.id).length, 'job')}</span>`)), 'No clients yet.'), { act: btn('New client', 'data-act="newclient"', { k: 'main', icon: 'add' }) }),
  person(id) {
    const c = find('clients', id); if (!c) return V.clients(); const mine = (k) => st[k].filter((x) => x.clientId === id);
    return page('clients', c.name, `<p>${esc(c.phone)}<br><span class="fam-soft">${esc(c.note)}</span></p><section>${title('Quotes')}${list(mine('quotes').map((q) => go(`quote/${q.id}`, q.title, `Quote ${q.no}`, qState(q), cash(sums(q, st.set).total))), 'None yet.')}</section><section>${title('Jobs')}${list(mine('jobs').map((j) => go(`job/${j.id}`, j.title, `Job ${j.no}`, jState(j))), 'None yet.')}</section><section>${title('Walk-throughs')}${list(mine('walks').map((w) => go(`walk/${w.id}`, w.title, plural(w.caps.length, 'recording'))), 'None yet.')}</section>`, { back: ['clients', 'Clients'], text: `${kindName(c.kind)}. ${esc(c.where)}` });
  },
  prices() {
    const trades = [...new Set(st.items.map((x) => x.trade))];
    return page('prices', 'Price list', `${note(`<b>These are example prices</b><span>We made them up for this demo. Change every price to yours.</span>`)}${trades.map((t) => `<section><h2 style="margin-bottom:8px">${esc(t)}</h2>${st.items.filter((x) => x.trade === t).map((x) => `<button type="button" class="sh-line" data-act="item" data-id="${x.id}"><span>${esc(x.name)}</span><b>${cash(cents(lineSum({ ...x, qty: 1 }, st.set).sell / f(x.unit)))} ${x.unit === 'each' ? 'each' : `/ ${x.unit === 'hour' ? 'hour' : unitName(x.unit)}`}</b><span class="fam-soft fam-small">${x.rate != null ? 'Set rate' : `${num(x.hours, 2)} h + ${cash(x.mat)} materials${x.unit === 'each' || x.unit === 'hour' ? '' : ' a ' + (us() ? 'square or running metre' : unitName(x.unit))}`}</span></button>`).join('')}</section>`).join('')}`, { text: 'For any trade. Add your own.', act: btn('Add an item or a trade', 'data-act="item"', { k: 'main', icon: 'add' }) });
  },
  more() {
    const s = st.set;
    return page('more', 'Settings', `<nav class="sh-phone" aria-label="More pages">${list(NAV.slice(4).map(([k, n]) => `<li><a class="fam-row" href="#/${k}" style="grid-template-columns:auto 1fr">${I[k]}<b style="text-align:start">${n}</b></a></li>`))}</nav><div class="sh-two"><section class="fam-stack sh-form"><h2>Your rates</h2>${[['charge', 'You charge, each hour', s.charge], ['wage', 'You pay in wages, each hour', s.wage], ['markup', 'Added to materials, %', s.markup * 100], ['tax', `${s.taxName}, %`, s.tax * 100]].map(([k, n, v]) => field(`s-${k}`, n, num(v, 2), `inputmode="decimal" data-num="${k}"`)).join('')}<p class="fam-soft fam-small">A change is for drafts and new quotes. What you sent keeps its prices and tax. All are examples. ${us() ? 'US sales tax differs by state. Ask your accountant.' : ''}</p></section><div class="fam-stack sh-wide">
      <section class="fam-stack sh-form"><h2>AI</h2><p class="fam-soft">None is connected. Everything works without it. Later you can connect one that listens to a walk-through and suggests the points. You will still approve each one.</p></section>
      <section class="fam-stack sh-form"><h2>Demo</h2><div class="fam-field"><span class="fam-label">Country</span>${seg('Country', [['nz', 'NZ, metres', !us()], ['us', 'US, feet', us()]], 'data-act="region"')}</div><p class="fam-soft fam-small">People and jobs are made up. Nothing is sent. A change of country starts again and deletes your recordings.</p><div class="fam-line">${btn('Start the demo again', 'data-act="restart"')}<a class="fam-btn" data-kind="quiet" href="painting/">Open the painting example</a></div></section></div></div><p class="fam-line">${logo('wordmark')}<span class="fam-soft fam-small">For any trade, large or small jobs.</span></p>`);
  },
};
const appName = (a) => ({ barrow: 'Barrow', goodrepair: 'Goodrepair', sitehand: 'Sitehand' })[a] ?? 'another app';
const photosHtml = (n, src = (id) => `data-src="${id}"`) => (n.photos.length ? `<div class="sh-photos" ${n.photos.length > 1 ? 'data-many' : ''}>${n.photos.map((id, i) => `<img alt="Photo ${i + 1} of the note" ${src(id)}>`).join('')}</div>` : '');
/** A note from another app. All of it is text from outside, so all of it goes through esc(). */
const noteHtml = (n, src = (id) => `data-src="${id}"`) => `<div class="sh-tight"><p class="fam-by">${I.note}${appName(n.from.app)}. ${esc([n.person, n.employer].filter(Boolean).join(', ') || 'No name')}, ${date(n.day)}</p>${n.urgent ? state('soon', 'Urgent') : ''}</div>${n.title ? `<b>${esc(n.title)}</b>` : ''}${n.text ? `<p class="sh-lines" dir="auto">${esc(n.text)}</p>` : ''}${n.voice?.words ? `<p class="sh-quoted sh-lines" dir="auto">“${esc(n.voice.words)}”</p><p class="fam-soft fam-small">${n.voice.checked ? 'Words of a voice note' : 'Words of a voice note, written by a computer'}</p>` : ''}${n.voice?.sound ? `<audio controls preload="metadata" ${src(n.voice.sound)}></audio>` : ''}${photosHtml(n, src)}${n.place || n.site ? `<p class="fam-soft fam-small">${esc([n.place, n.site].filter(Boolean).join(', '))}</p>` : ''}`;
function capHtml(w, c, brief) {
  if (c.kind === 'sent') { const n = find('notes', c.note), pts = w.points.filter((p) => p.capId === c.id); return `<div class="sh-cap">${n ? noteHtml(n) : ''}<div class="fam-line"><span class="fam-soft fam-small">${plural(pts.length, 'point')}</span>${btn('Add a point', `data-act="addpoint" data-w="${w.id}" data-id="${c.id}"`, { k: 'quiet', icon: 'add' })}</div></div>`; }
  const kind = { voice: 'Voice', video: 'Video', photo: 'Photo', file: 'File', note: 'Note' }[c.kind], pts = w.points.filter((p) => p.capId === c.id), d = `data-w="${w.id}" data-id="${c.id}"`;
  const media = c.sample ? (c.pic ? `<div class="sh-pic"><svg viewBox="0 0 320 180" role="img" aria-label="Sample picture">${PIC[c.pic]}</svg></div>` : '') : c.kind === 'voice' ? `<audio controls preload="metadata" data-src="${c.id}"></audio>` : c.kind === 'video' ? `<video controls playsinline preload="metadata" data-src="${c.id}"></video>` : c.kind === 'photo' ? `<img alt="${esc(c.text || 'Photo')}" data-src="${c.id}">` : c.kind === 'file' ? `<a data-src="${c.id}" download="${esc(c.name)}">${esc(c.name)}</a>` : '';
  return `<div class="sh-cap" ${brief ? 'style="padding:0"' : ''}><div class="sh-row"><b class="fam-line">${I[{ voice: 'walks', video: 'video', photo: 'photo', file: 'file', note: 'note' }[c.kind]]}${kind}${c.secs ? `, ${mmss(c.secs)}` : ''}</b><span class="fam-soft fam-small">${c.at}${c.sample ? ', sample' : ''}</span></div>${media}${c.text ? `<p>${esc(c.text)}</p>` : ''}${brief ? '' : `<div class="fam-line"><span class="fam-soft fam-small">${pts.length ? plural(pts.length, 'point') : c.seen ? 'No points in it' : 'No points yet'}</span>${btn('Add a point', `data-act="addpoint" ${d}`, { k: 'quiet', icon: 'add' })}${c.sample ? '' : btn('Delete', `data-act="delcap" ${d}`, { k: 'quiet', icon: 'remove' })}</div>`}</div>`;
}
/** Photos of a line that somebody chose for the client. */
const shownHtml = (l) => (l.show?.length ? `<span class="sh-shown">${l.show.map((id) => `<img alt="Photo: ${esc(l.name)}" data-src="${id}">`).join('')}</span>` : '');
/** The quote as the client gets it: their photo first, then plain words, extras and one price. */
function doc(q, live) {
  const picks = live ? q.picks : [], t = sums(q, st.set, picks), w = q.walkId && find('walks', q.walkId), pts = (s) => (w ? w.points.filter((p) => p.state === s) : []), b = q.kind === 'builder', extras = lines(q).filter((l) => l.option), yes = q.state === 'yes';
  const h = hero(q, `<h1 ${live ? 'tabindex="-1"' : ''}>${esc(q.title)}</h1>`), part = (name, body) => `<h2 class="fam-group-title">${name}</h2>${body}`;
  const price = (l) => { const c = lineSum(l, t.rates); return c.ready ? cash(c.sell) : 'No size yet'; };
  return `<article data-paper><p style="margin-bottom:12px">${company}</p>${h || `<h1 ${live ? 'tabindex="-1"' : ''}>${esc(q.title)}</h1>`}
    <div class="fam-doc-cols"><div><p>For ${esc(cl(q).name)}, ${esc(cl(q).where)}<br><span class="fam-soft">Quote ${q.no}, ${dayPlus(q.day, 0)}${b && q.po ? `. Order number ${esc(q.po)}` : ''}</span></p>
      ${q.sections.filter((s) => s.lines.some((l) => !l.option)).map((s) => part(esc(s.name), `<table class="fam-table"><thead class="fam-hide"><tr><th>Work</th><th>Price</th></tr></thead><tbody>${s.lines.filter((l) => !l.option).map((l) => `<tr><td>${esc(workName(l))}${shownHtml(l)}</td><td class="end">${price(l)}</td></tr>`).join('')}</tbody></table>`)).join('')}
      ${q.adjust ? part(q.adjust < 0 ? 'Discount' : 'Other costs', `<table class="fam-table"><tbody><tr><td>${q.adjust < 0 ? 'Taken off the price' : 'Added to the price'}</td><td class="end">${cash(q.adjust)}</td></tr></tbody></table>`) : ''}
      ${extras.length ? part('You can add', extras.map((l) => { const on = picks.includes(l.id); return live && q.state === 'sent' ? `<label class="fam-extra"><input class="fam-check" type="checkbox" data-pick="${l.id}" data-q="${q.id}" ${on ? 'checked' : ''}><span>${esc(workName(l))}${shownHtml(l)}</span><span>${price(l)}</span></label>` : `<div class="fam-extra" style="cursor:auto"><span>${esc(workName(l))}${shownHtml(l)}</span>${on ? state('ok', 'Added') : ''}<span>${price(l)}</span></div>`; }).join('')) : ''}
      ${pts('out').length ? part('Not included', `<ul>${pts('out').map((p) => `<li>${esc(p.text)}</li>`).join('')}</ul>`) : ''}${pts('ask').length ? part('Please tell us', `<ul>${pts('ask').map((p) => `<li>${esc(p.text)}</li>`).join('')}</ul>`) : ''}</div>
      <aside class="fam-card" aria-label="Total"><p class="fam-soft">Total</p><p class="fam-figure" data-total aria-live="polite">${st.set.cur.slice(0, 2)}${full(t.total)}</p>${facts([['Before tax', full(t.net)], [`${t.rates.taxName}, ${num(t.rates.tax * 100)}%`, full(t.tax)], ...(!b && t.deposit ? [['To pay now', full(t.deposit)], ['At the end', full(cents(t.total - t.deposit))]] : [])])}<p class="fam-soft fam-small">${b ? `Paid monthly for work done${q.retention ? `, ${num(q.retention * 100)}% kept back` : ''}. ` : ''}Good until ${dayPlus(q.day, 30)}.</p>
      ${live ? (yes ? `<p class="fam-decided" role="status">${I.check}Accepted. Thank you, ${esc(q.signed)}</p>${btn('Back to your side: open the job', `data-to="job/${q.jobId}"`)}` : `<div class="fam-field"><label class="fam-label" for="sign">Type your name to accept</label><input class="fam-input" id="sign" autocomplete="off" aria-describedby="err"><span class="fam-error" id="err" role="alert"></span></div>${btn('Accept the quote', `data-act="accept" data-q="${q.id}"`, { k: 'main', wide: true })}`) : ''}</aside></div></article>`;
}

// ---- draw ---------------------------------------------------------------------
let last = null, later = null, typing = null;
/** Draws after a change, but not under the hands of a person who already types in the next box. */
const drawSoon = () => { clearTimeout(later); later = setTimeout(() => (typing && typing === document.activeElement ? drawSoon() : draw()), 250); };
/** Number boxes with text that is not used, because it is wrong: { text, problem } for each one. They stay as typed until corrected. */
const wrong = new Map(), boxKey = (el) => el.dataset.pct ?? el.dataset.num;
function showWrong(now) {
  $app.querySelectorAll('[data-num],[data-pct]').forEach((el) => {
    const key = boxKey(el), w = wrong.get(key), id = `wrong-${key}`; document.getElementById(id)?.remove();
    if (!w) { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); return; }
    if (el.value !== w.text) el.value = w.text;
    el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', id);
    const p = Object.assign(document.createElement('span'), { id, className: 'fam-error', textContent: w.problem }); if (key === now) p.setAttribute('role', 'alert');
    (el.closest('tr')?.cells[0] ?? el.parentElement).append(p);
  });
}
/** Leaving a page with a wrong number: the old number stays, so say it. */
const dropWrong = () => { const [w] = wrong.values(); wrong.clear(); if (w) toast(`“${w.text}” was not saved. The number before it stays.`); };
function draw() {
  clearTimeout(later);
  const [v = 'today', ...args] = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean), key = location.hash, same = key === last, a = document.activeElement, had = a && $app.contains(a);
  const mark = same && had ? (a.id ? `#${CSS.escape(a.id)}` : [...a.attributes].filter((x) => x.name.startsWith('data-') && x.name !== 'data-kind').map((x) => `[${x.name}="${CSS.escape(x.value)}"]`).join('')) : '';
  const picked = mark && a.matches('input:not([type=checkbox])') ? [a.selectionStart, a.selectionEnd] : null;
  if (!same) dropWrong();
  const slid = same ? [...$app.querySelectorAll('.fam-seg')].map((x) => x.scrollLeft) : [];
  $app.innerHTML = (Object.hasOwn(V, v) && v !== 'check' ? V[v] : V.today)(...args);
  $app.querySelectorAll('.fam-seg').forEach((x, i) => { if (slid[i]) x.scrollLeft = slid[i]; });
  if (!same) scrollTo(0, 0);
  // Keep the keyboard in its place. If that thing is gone, go to the title.
  const back = (mark && $app.querySelector(mark)) || ((same ? had : last !== null) && $app.querySelector('h1')); if (back) back.focus({ preventScroll: true });
  if (picked && back?.matches('input')) back.setSelectionRange(...picked); // after Tab the whole number is selected, so typing replaces it
  showWrong();
  document.title = `${$app.querySelector('h1')?.textContent ?? 'Demo'} · Sitehand`;
  last = key; save();
  fill(document);
}
/** Gives photos and sounds their file from this browser. */
const fill = (root) => root.querySelectorAll('[data-src]').forEach(async (el) => { const u = await fileUrl(el.dataset.src); if (u) el[el.tagName === 'A' ? 'href' : 'src'] = u; else el.replaceWith('This file is not in this browser any more.'); });
const to = (x) => { const h = `#/${x}`; if (location.hash === h) draw(); else location.hash = h; };
function toast(t) { $toasts.innerHTML = `<div class="fam-toast"><div>${esc(t)}</div></div>`; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $toasts.innerHTML = ''; }, 4500); }

const fit = (el) => { el.style.height = 'auto'; el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`; };
addEventListener('resize', () => $sheet.querySelectorAll('[data-words]').forEach(fit)); // a phone that turns
/** Words of one paragraph in a field that shows all of them. Enter saves, as in a field of one line. */
function grow(el) {
  el.rows = 1; el.addEventListener('input', () => fit(el)); fit(el);
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); el.form.requestSubmit(); } });
}
const oneLine = (t) => t.replace(/\s*\n\s*/g, ' ').trim(); // pasted words can have more lines
/** The shared price builder has a field of one line for the name of the work. It hides the end of a long name, so it becomes a field that grows. */
function growName() {
  const old = $sheet.querySelector('#price-name'), el = document.createElement('textarea');
  Object.assign(el, { id: old.id, name: old.name, className: old.className, value: old.value }); el.dataset.words = ''; old.replaceWith(el); grow(el); el.focus();
}

/** A small form in a dialog. Each field: [name, label, value, options?]. Return a string from ok() to show a problem. */
function ask(name, fields, ok, o = {}) {
  const from = document.activeElement, was = st;
  /** Another tab changed the work under this form, so what it holds is old. Say it, and leave the typed words on the screen. */
  const old = () => { catchUp(); if (was === st || o.info) return false; $sheet.querySelector('[role=alert]').textContent = 'You changed something in another tab. Copy what you typed here, close this form and open it again.'; return true; };
  $sheet.setAttribute('aria-label', name);
  $sheet.innerHTML = `<form method="dialog" class="sh-sheet"><div class="fam-dialog-head"><h2>${esc(name)}</h2><button type="button" class="fam-btn" data-kind="quiet" data-icon data-x="close" aria-label="Close">${I.close}</button></div><div class="fam-stack sh-sheet-body">${o.intro ?? ''}${fields.map(([n, l, v, opt]) => (opt === 'check' ? `<label class="fam-option"><input class="fam-check" type="checkbox" id="k-${n}" name="${n}" ${v ? 'checked' : ''}><span>${esc(l)}</span></label>` : `<div class="fam-field"><label class="fam-label" for="k-${n}">${esc(l)}</label>${Array.isArray(opt) ? `<select class="fam-input" id="k-${n}" name="${n}">${opt.map(([k, t]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>` : opt === 'long' || opt === 'words' ? `<textarea class="fam-input" id="k-${n}" name="${n}" ${opt === 'words' ? 'data-words' : ''}>${esc(v)}</textarea>` : `<input class="fam-input" id="k-${n}" name="${n}" type="${opt === 'date' ? 'date' : 'text'}" ${opt === 'num' ? 'inputmode="decimal"' : ''} value="${esc(v)}" autocomplete="off">`}</div>`)).join('')}</div><div class="sh-sheet-foot"><p class="fam-error" role="alert"></p><div class="fam-dialog-foot">${o.del ? btn('Delete', 'data-x="del"', { k: 'quiet', icon: 'remove' }) : ''}${o.info ? '' : btn('Cancel', 'data-x="close"')}<button class="fam-btn" data-kind="${o.danger ? 'danger' : 'main'}">${esc(o.save ?? 'Save')}</button></div></div></form>`;
  $sheet.onclick = (e) => { const x = e.target.closest('[data-x]')?.dataset.x; if (x === 'close' || e.target === $sheet) $sheet.close(); if ((x === 'del' || x === 'more') && old()) return; if (x === 'del') { $sheet.close(); o.del(); draw(); } if (x === 'more') { $sheet.close(); o.more(); } };
  $sheet.querySelector('form').onsubmit = (e) => { e.preventDefault(); if (old()) return; const bad = ok(Object.fromEntries(new FormData(e.target))); if (typeof bad === 'string') { $sheet.querySelector('[role=alert]').textContent = bad; return; } $sheet.close(); if (bad !== false) draw(); };
  $sheet.showModal(); $sheet.querySelectorAll('[data-words]').forEach(grow); fill($sheet); ($sheet.querySelector('.fam-input, input') ?? $sheet.querySelector('.fam-dialog-foot .fam-btn')).focus();
  if (from) $sheet.onclose = () => { if (from.isConnected) from.focus({ preventScroll: true }); };
}

// ---- actions --------------------------------------------------------------------
const W = (d) => { const w = find('walks', d.w ?? d.id); return { w, p: w?.points.find((x) => x.id === d.id), q: w && find('quotes', w.quoteId) }; };
const section = (q, name) => { let s = q.sections.find((x) => x.name === name); if (!s) { s = { id: uid('s'), name, lines: [] }; q.sections.push(s); } return s; };
const addCap = (id, c) => { const w = find('walks', id); const x = { id: uid('a'), area: area[id] ?? w.areas[0], secs: 0, text: '', at: new Date().toLocaleTimeString(st.set.locale, { hour: '2-digit', minute: '2-digit' }), ...c }; w.caps.push(x); return x; };
/** The quote was sent with these words and prices. A later change to its walk takes it back. */
const touched = (q) => { if (q?.state === 'sent') { reopenQuote(q); toast('The quote is open again. Send it when you are ready.'); } };
const locked = (q) => q?.state === 'yes' && (toast('The client accepted this quote. Add a change to the job instead.'), true);
const setPoint = (d, state) => { const { p, q } = W(d); if (locked(q)) return; touched(q); p.state = state; };
const priceIt = (d, give) => { const { p, q } = W(d); if (locked(q)) return; touched(q); const s = section(q, p.area); p.lineIds = give.map(([k, n]) => { const l = lineOf(k, n, !!p.option); if (p.note) Object.assign(l, { note: p.note, from: p.from, show: [] }); s.lines.push(l); return l.id; }); p.state = 'priced'; };
/** A copy of a price list item, as a line. The quote keeps its prices when the list changes. */
const lineOf = (k, qty, option = false) => { const { trade, id, ...x } = find('items', k); return { ...x, id: uid('l'), itemId: k, qty, option }; };
const itemOpts = () => st.items.map((x) => [x.id, `${x.trade}: ${x.name}`]);
const clientOpts = () => st.clients.map((c) => [c.id, c.name]);
function fileIn(id, kind, accept, capture) {
  const el = document.createElement('input'); el.type = 'file'; el.accept = accept; if (capture) el.capture = 'environment';
  el.onchange = async () => { const b = el.files[0]; if (!b) return; if (b.size > 200e6) return toast('This file is too big for the demo. The limit is 200 MB.'); const c = addCap(id, { kind, name: b.name }); if (!(await putFile(c.id, b))) toast('Saved for now, but it will be lost when you close this page.'); draw(); };
  el.click();
}
async function talk(id) {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return toast('This link cannot use the microphone. Open the https link.');
  let s; try { s = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { return toast('The microphone is off. Allow it in your browser, then press Talk again.'); }
  const r = new MediaRecorder(s), parts = [], from = Date.now(), where = area[id] ?? find('walks', id).areas[0];
  r.ondataavailable = (e) => e.data.size && parts.push(e.data);
  r.onstop = async () => { s.getTracks().forEach((t) => t.stop()); clearInterval(clock); recording = null; const b = new Blob(parts, { type: r.mimeType }); if (b.size) { const c = addCap(id, { kind: 'voice', secs: Math.max(1, Math.round((Date.now() - from) / 1000)), area: where }); if (!(await putFile(c.id, b))) toast('Saved for now, but it will be lost when you close this page.'); } draw(); };
  s.getAudioTracks()[0].onended = () => r.state !== 'inactive' && r.stop();
  r.start(1000); recording = r; draw(); clock = setInterval(() => { const e = document.getElementById('clock'); if (e) e.textContent = mmss((Date.now() - from) / 1000); }, 500);
}
/** The form of one line. The fields, the sum that shows while you type, and the checks come from the shared price builder. */
const lineForm = (q, l, isNew, s, start = l) => { const b = pb(), set = ratesOf(q, st.set), n = l.note && find('notes', l.note);
  ask(isNew ? 'Add work' : 'Change this line', [], (d) => { const r = b.read({ ...d, name: oneLine(d.name) }, start); if (r.problem) return r.problem; Object.assign(l, r.line); if (n) l.show = n.photos.filter((id) => d[`show-${id}`]); if (isNew) s.lines.push(l); },
    { intro: b.fields(start, set) + (isNew ? '' : btn('Choose from the price list', 'data-x="more"', { icon: 'prices' })) + (n ? `<section class="fam-stack sh-from"><h3>The note</h3>${noteHtml({ ...n, photos: [] })}${n.photos.map((id, i) => `<label class="fam-option sh-pickphoto"><input class="fam-check" type="checkbox" name="show-${id}" ${l.show?.includes(id) ? 'checked' : ''}><span>Show photo ${i + 1} to the client</span><img alt="Photo ${i + 1} of the note" data-src="${id}"></label>`).join('')}</section>` : ''),
      more: () => ask('Choose from the price list', [['item', 'From your price list', '', itemOpts()]], (x) => { setTimeout(() => lineForm(q, l, false, null, { ...l, ...lineOf(x.item, null), id: l.id, name: l.name, option: l.option })); return false; }, { save: 'Next' }), ...(isNew ? { save: 'Add' } : { del: () => { q.sections.forEach((x) => { x.lines = x.lines.filter((y) => y !== l); }); for (const w of st.walks) for (const p of w.points) if (p.lineIds?.includes(l.id)) { p.lineIds = p.lineIds.filter((y) => y !== l.id); if (!p.lineIds.length) p.state = 'open'; } tidy(); } }) });
  growName(); b.live($sheet.querySelector('form'), start, set); };
/** Photos and sounds of notes that nothing uses any more leave this browser. */
const tidy = () => sweep(st).forEach(dropFile);

// ---- notes from another app -------------------------------------------------------
const stopFile = (text) => ask('This file did not open', [], () => false, { intro: `<p>${esc(text)}</p><p class="fam-soft">Nothing in Sitehand changed.</p>`, save: 'OK', info: true });
/** Reads and checks the whole file first. Only a good file gets a page, and even then nothing is saved. */
async function openNotes(file) {
  if (file.size > LIMITS.file) return stopFile('This file is too big. The limit is 60 MB.');
  let text; try { text = await file.text(); } catch { return stopFile('Your device could not read this file. Try again.'); }
  const r = readNotes(text); if (r.problem) return stopFile(r.problem.text);
  const urls = new Map();
  for (const [id, f] of r.files) { const blob = new Blob([f.bytes], { type: f.type }); if (f.type.startsWith('image/')) try { (await createImageBitmap(blob)).close(); } catch { urls.forEach((x) => URL.revokeObjectURL(x.url)); return stopFile('A photo in this file is damaged. Make the file again in the app that it came from.'); } urls.set(id, { blob, url: URL.createObjectURL(blob) }); }
  inbox?.files.forEach((x) => URL.revokeObjectURL(x.url)); inbox = { app: r.app, made: r.made, notes: r.notes, files: urls, done: new Map() }; to('open');
}
const inNote = (d) => inbox?.notes[Number(d.i)];
/** Photos and sound first, then the note. When there is no room for them, nothing is added. */
async function takeNote(n) {
  const ids = new Map(); for (const f of [...n.photos, ...(n.voice?.sound ? [n.voice.sound] : [])]) { const id = uid('f'); ids.set(f, id); if (!(await putFile(id, inbox.files.get(f).blob))) { ids.forEach(dropFile); toast('This browser has no room for the photos. Nothing was added.'); return null; } }
  return keepNote(st, n, uid('n'), ids);
}
const whereText = (p) => [...p.quotes.map((q) => `quote ${q.no}, ${q.title}`), ...p.walks.map((w) => `the walk-through ${w.title}`)].join(', and in ');
/** The same note can come twice: ask before there are two of it. */
const once = (n, go) => { const p = placesOf(st, n); if (!p.quotes.length && !p.walks.length) return go(); ask('Add this note again?', [], () => { setTimeout(go); return false; }, { intro: `<p>You already have it in ${esc(whereText(p))}.</p>`, save: 'Add it again' }); };
const newClient = '+', clientFields = () => [['clientId', 'Client', st.clients[0].id, [...clientOpts(), [newClient, 'A new client']]], ['name', 'Name, for a new client', ''], ['title', 'What is the job?', '']];
const clientOf = (x) => { if (x.clientId !== newClient) return find('clients', x.clientId); const c = { id: uid('c'), name: x.name.trim(), kind: 'home', where: '', phone: 'Phone not set', note: '' }; st.clients.push(c); return c; };
const badClient = (x) => (!x.title.trim() ? 'Say what the job is.' : x.clientId === newClient && !x.name.trim() ? 'Type the name of the client.' : '');
const finish = (n, text, link) => { inbox.done.set(noteKey(n), { text, link }); draw(); };
const N = {
  opennotes: () => { const el = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json', className: 'fam-hide', id: 'notes-file' }); el.setAttribute('aria-hidden', 'true'); el.tabIndex = -1; document.getElementById('notes-file')?.remove(); document.body.append(el); el.onchange = () => { const f = el.files[0]; el.remove(); if (f) openNotes(f); }; el.oncancel = () => el.remove(); el.click(); },
  notequote: (d) => { const n = inNote(d); if (n) once(n, () => { const drafts = st.quotes.filter((q) => q.state === 'draft');
    const add = async (make, x) => { const k = await takeNote(n); if (!k) return; const q = make(), l = { ...lineFrom(k, uid('l'), oneLine(x.words)), ...(x.item ? (({ id, name, option, ...it }) => it)(lineOf(x.item, parse(x.qty) / f(find('items', x.item).unit))) : {}) }; section(q, n.place || q.sections[0]?.name || 'Work').lines.push(l); lastQuote = q.id; finish(n, `In quote ${q.no}${x.item ? '' : ', with no price yet'}`, `quote/${q.id}`); };
    ask('Add to a quote', [['quote', 'Which quote?', drafts.some((q) => q.id === lastQuote) ? lastQuote : 'new', [['new', 'A new quote'], ...drafts.map((q) => [q.id, `${q.no}, ${cl(q).name}: ${q.title}`])]], ['words', 'What the client reads', clientWords(n), 'words'], ['item', 'Price', '', [['', 'No price yet'], ...itemOpts()]], ['qty', 'How much, if you chose a price', '', 'num']], (x) => {
      if (x.item && !(parse(x.qty) > 0)) return 'Type how much, or choose “No price yet”.';
      if (x.quote !== 'new') { add(() => find('quotes', x.quote), x); return false; }
      setTimeout(() => ask('New quote', clientFields(), (y) => { const bad = badClient(y); if (bad) return bad; add(() => { const q = blankQuote(uid('q'), clientOf(y), y.title.trim(), null, n.place || 'Work'); st.quotes.unshift(q); return q; }, x); return false; }, { save: 'Make the quote' })); return false;
    }, { save: 'Add', intro: `<p class="fam-soft fam-small">The photo is only for you, until you choose to show it.</p>` }); }); },
  notepoint: (d) => { const n = inNote(d); if (n) once(n, () => { const walks = st.walks.filter((w) => find('quotes', w.quoteId)?.state !== 'yes');
    const add = async (make) => { const k = await takeNote(n); if (!k) return; const w = make(); touched(find('quotes', w.quoteId)); pointFrom(w, k, uid); finish(n, `A point in ${w.title}`, `walk/${w.id}/check`); };
    ask('Keep as a walk point', [['walk', 'Which walk-through?', walks[0]?.id ?? 'new', [...walks.map((w) => [w.id, `${cl(w).name}: ${w.title}`]), ['new', 'A new walk-through']]]], (x) => {
      if (x.walk !== 'new') { add(() => find('walks', x.walk)); return false; }
      setTimeout(() => ask('New walk-through', clientFields(), (y) => { const bad = badClient(y); if (bad) return bad; add(() => newWalk(clientOf(y), y.title.trim(), n.place || 'General')); return false; }, { save: 'Start' })); return false;
    }, { save: 'Keep' }); }); },
  noteskip: (d) => { const n = inNote(d); if (n) finish(n, 'Left out', null); },
  noteback: (d) => { const n = inNote(d); if (n) { inbox.done.delete(noteKey(n)); draw(); } },
};

/** Hours and costs of a job: change the row that is open, or add a new one. */
const keepRow = (rows, old, p, x) => { if (old) Object.assign(old, x); else rows.push({ id: uid(p), ...x }); };
const dropRow = (rows, old) => { rows.splice(rows.indexOf(old), 1); toast('Deleted.'); };
/** The page of a deleted invoice or claim is gone: its place in the history becomes the money of the job. */
const toMoney = (j) => { tab[j.id] = 'money'; history.replaceState(null, '', `#/job/${j.id}`); };
const A = {
  tab: (d) => { dropWrong(); tab[d.id] = d.v; draw(); scrollTo(0, 0); },
  area: (d) => { area[d.id] = d.v; draw(); },
  addarea: (d) => ask('Add a part of the job', [['name', 'Room or place', '']], (x) => { const n = x.name.trim(), w = find('walks', d.id); if (!n) return 'Type a name.'; if (!w.areas.includes(n)) w.areas.push(n); area[d.id] = n; }, { save: 'Add' }),
  talk: (d) => talk(d.id), stop: () => recording?.stop(),
  film: (d) => fileIn(d.id, 'video', 'video/*', true), snap: (d) => fileIn(d.id, 'photo', 'image/*', true), attach: (d) => fileIn(d.id, 'file', '', false),
  write: (d) => ask('Write a note', [['text', 'Note', '', 'long']], (x) => { if (!x.text.trim()) return 'Write something first.'; addCap(d.id, { kind: 'note', text: x.text.trim() }); }),
  delcap: (d) => { const w = find('walks', d.w), n = w.points.filter((p) => p.capId === d.id).length; ask('Delete this recording?', [], () => { w.caps = w.caps.filter((c) => c.id !== d.id); w.points.forEach((p) => { if (p.capId === d.id) p.capId = null; }); dropFile(d.id); }, { intro: `<p>You cannot get it back.${n ? ' Its points stay.' : ''}</p>`, save: 'Delete', danger: true }); },
  seen: (d) => { find('walks', d.w).caps.find((c) => c.id === d.id).seen = true; draw(); },
  addpoint: (d) => { const w = find('walks', d.w), c = w.caps.find((x) => x.id === d.id); if (locked(find('quotes', w.quoteId))) return; ask('Add a point', [['text', 'What must be done?', ''], ['area', 'Where', c?.area ?? area[w.id] ?? w.areas[0], w.areas.map((a) => [a, a])]], (x) => { if (!x.text.trim()) return 'Say what must be done.'; touched(find('quotes', w.quoteId)); w.points.push({ id: uid('p'), capId: c?.id ?? null, area: x.area, text: x.text.trim(), said: '', give: [], state: 'open', by: 'you' }); }, { save: 'Add' }); },
  price: (d) => { priceIt(d, W(d).p.give); draw(); },
  size: (d) => { const { p } = W(d), at = p.give.findIndex((g) => g[1] == null), it = find('items', p.give[at][0]); const two = it.unit === 'm2'; ask(p.text, two ? [['a', `Length, ${us() ? 'ft' : 'm'}`, '', 'num'], ['b', `Width, ${us() ? 'ft' : 'm'}`, '', 'num']] : [['a', `How much (${unitName(it.unit)})`, '', 'num']], (x) => { const n = parse(x.a) * (two ? parse(x.b) : 1); if (!(n > 0)) return 'Type the size.'; p.give[at][1] = n / f(it.unit); }, { intro: `<p class="fam-soft">${esc(p.need ?? '')}</p>` }); },
  pick: (d) => { const { p } = W(d), got = p.note && find('notes', p.note); ask(p.text, [...(got ? [['words', 'What the client reads', clientWords(got) || p.text, 'words']] : []), ['item', 'From your price list', '', itemOpts()], ['qty', 'How much', '1', 'num'], ['option', 'Extra: the client chooses', false, 'check']], (x) => { const n = parse(x.qty); if (!(n > 0)) return 'Add how much.'; p.option = !!x.option; priceIt(d, [[x.item, n / f(find('items', x.item).unit)]]); const l = lines(W(d).q).find((y) => y.id === p.lineIds?.[0]); if (l) l.name = (got && oneLine(x.words)) || p.text; }, { save: 'Add to quote', intro: `<p class="fam-soft fam-small">Use ${us() ? 'feet' : 'metres'}, square ${us() ? 'feet' : 'metres'}, or a count.</p>` }); },
  mark: (d) => { setPoint(d, d.v); draw(); },
  undo: (d) => { const { p, q } = W(d); if (locked(q)) return; touched(q); if (p.lineIds) q.sections.forEach((s) => { s.lines = s.lines.filter((l) => !p.lineIds.includes(l.id)); }); p.lineIds = null; p.state = 'open'; draw(); },
  ...N,
  newwalk: () => ask('New walk-through', [['clientId', 'Client', st.clients[0].id, clientOpts()], ['title', 'What is the job?', ''], ['area', 'First room or place', '']], (x) => { if (!x.title.trim()) return 'Say what the job is.'; to(`walk/${newWalk(find('clients', x.clientId), x.title.trim(), x.area.trim() || 'General').id}`); return false; }, { save: 'Start' }),
  newquote: () => ask('New quote', [['clientId', 'Client', st.clients[0].id, clientOpts()], ['title', 'What is the job?', '']], (x) => { if (!x.title.trim()) return 'Say what the job is.'; const q = blankQuote(uid('q'), find('clients', x.clientId), x.title.trim(), null, 'Work'); st.quotes.unshift(q); to(`quote/${q.id}`); return false; }),
  newclient: () => ask('New client', [['name', 'Name', ''], ['kind', 'Who are they?', 'home', [['home', 'Homeowner or landlord'], ['builder', 'Main contractor']]], ['where', 'Address', ''], ['phone', 'Phone', ''], ['note', 'Good to know', '']], (x) => { if (!x.name.trim()) return 'Type a name.'; st.clients.push({ id: uid('c'), ...x, name: x.name.trim(), phone: x.phone || 'Phone not set' }); }),
  additem: (d) => { const q = find('quotes', d.q), s = q.sections.find((x) => x.id === d.s); ask(`Add to ${s.name}`, [['item', 'From your price list', '', itemOpts()]], (x) => { setTimeout(() => lineForm(q, lineOf(x.item, null), true, s)); return false; }, { save: 'Next' }); },
  addown: (d) => { const q = find('quotes', d.q); lineForm(q, { id: uid('l'), name: '', unit: 'each', qty: 1, hours: null, mat: null, rate: null, option: false }, true, q.sections.find((x) => x.id === d.s)); },
  measure: (d) => { const s = find('quotes', d.q).sections.find((x) => x.id === d.s), u = us() ? 'ft' : 'm'; ask('Measure a room', [['l', `Length, ${u}`, '', 'num'], ['w', `Width, ${u}`, '', 'num'], ['h', `Height, ${u}`, '', 'num'], ['wall', 'Walls: paint, 2 coats', true, 'check'], ['ceil', 'Ceiling: paint, 2 coats', false, 'check'], ['edge', 'Skirting or baseboard: paint', false, 'check']], (x) => { const k = us() ? FEET.m : 1, [a, b, c] = [x.l, x.w, x.h].map((n) => parse(n) / k); if (!(a > 0 && b > 0 && c > 0)) return 'Type all three sizes.'; if (!x.wall && !x.ceil && !x.edge) return 'Choose what to paint.'; const r = room({ l: a, w: b, h: c }); for (const [on, id, n] of [[x.wall, 'pwall', r.walls], [x.ceil, 'pceil', r.ceiling], [x.edge, 'pedge', r.edge]]) if (on) s.lines.push(lineOf(id, n)); }, { save: 'Add', intro: '<p class="fam-soft fam-small">Doors and windows stay in the wall area. Painters do this because cutting in around them takes time.</p>' }); },
  addsection: (d) => ask('Add a part', [['name', 'Room, place or stage', '']], (x) => { if (!x.name.trim()) return 'Type a name.'; section(find('quotes', d.q), x.name.trim()); }, { save: 'Add' }),
  kind: (d) => { const q = find('quotes', d.q); q.kind = d.v; if (d.v === 'builder') q.retention ??= 0.05; draw(); },
  send: (d) => { const q = find('quotes', d.q); sendQuote(q, st.set, iso(new Date())); draw(); toast('Demo: nothing was really sent.'); },
  reopen: (d) => { const q = find('quotes', d.q); reopenQuote(q); tab[q.id] = 'build'; draw(); },
  accept: (d) => { const q = find('quotes', d.q), n = document.getElementById('sign').value.trim(); if (!n) { document.getElementById('err').textContent = 'Type your name first.'; return; }
    const w = q.walkId && find('walks', q.walkId); q.state = 'yes'; q.signed = n;
    const j = jobFrom(q, st.set, { id: uid('j'), no: Math.max(0, ...st.jobs.map((x) => x.no)) + 1, name: workName, out: w ? w.points.filter((p) => p.state === 'out').map((p) => p.text) : [] });
    st.jobs.unshift(j); q.jobId = j.id; draw(); scrollTo(0, 0); toast('Accepted. The quote is now a job.'); },
  visit: (d) => ask('Add a visit', [['day', 'Day', iso(new Date()), 'date'], ['who', 'Who', people[0], people.map((p) => [p, p])]], (x) => { if (!x.day) return 'Pick a day.'; if (st.visits.some((v) => v.day === x.day && v.who === x.who && v.jobId !== d.id) && !confirm(`${x.who} already has another job that day. Add it anyway?`)) return 'Pick another day or person.'; st.visits.push({ id: uid('g'), jobId: d.id, day: x.day, who: x.who }); if (location.hash === '#/plan') shown = x.day; const j = find('jobs', d.id); if (j.state === 'plan') j.state = 'on'; }),
  week: (d) => { const n = Number(d.v); shown = n ? weekDays(shown ?? iso(new Date()), n)[0] : null; draw(); },
  starttime: (d) => { const j = find('jobs', d.id); ask('Start the clock', [['who', 'Who', people[0], people.map((p) => [p, p])], ['what', 'On what', j.lines[0].name, j.lines.map((l) => [l.name, l.name])]], (x) => { j.timer = { ...x, from: Date.now() }; }, { save: 'Start' }); },
  stoptime: (d) => { stopClock(find('jobs', d.id), Date.now(), uid('t')); draw(); },
  addtime: (d) => { const j = find('jobs', d.id), t = j.time.find((x) => x.id === d.row), opts = (all, now) => [...new Set([...(now ? [now] : []), ...all])].map((x) => [x, x]); // a row keeps a name that is not in the list any more
    ask(t ? 'Change these hours' : 'Type hours', [['who', 'Who', t?.who ?? people[0], opts(people, t?.who)], ['what', 'On what', t?.what ?? j.lines[0].name, opts(j.lines.map((l) => l.name), t?.what)], ['hours', 'Hours', t?.hours ?? '', 'num']], (x) => { const r = readNumber(x.hours, { above: true, word: 'Type the hours, like 7.5.' }); if (r.problem) return r.problem; keepRow(j.time, t, 't', { who: x.who, what: x.what, hours: r.value }); }, t && { del: () => dropRow(j.time, t) }); },
  addcost: (d) => { const j = find('jobs', d.id), c = j.costs.find((x) => x.id === d.row);
    ask(c ? 'Change this cost' : 'Add a cost', [['name', 'What did you buy?', c?.name ?? ''], ['amount', 'Amount before tax, $', c?.amount ?? '', 'num']], (x) => { if (!x.name.trim()) return 'Type what you bought.'; const r = readNumber(x.amount, { above: true }); if (r.problem) return r.problem; keepRow(j.costs, c, 'm', { name: x.name.trim(), amount: cents(r.value) }); }, c && { del: () => dropRow(j.costs, c) }); },
  addchange: (d) => { const j = find('jobs', d.id), c = j.changes.find((x) => x.id === d.row), held = c && changeHeld(j, c, st.set);
    if (held) return ask('This change must stay', [], () => false, { intro: `<p>${{ claim: 'It is in a claim that you sent.', invoice: 'It is in an invoice that you sent.', draft: 'An invoice that is not sent yet needs it. Change or delete that invoice first.' }[held]}</p>${held === 'draft' ? '' : '<p>If the price is different now, add a new change for the difference.</p>'}`, save: 'OK', info: true });
    ask(c ? 'Correct this change' : 'Add a change', [['name', 'What changed?', c?.name ?? ''], ['amount', 'Price before tax, $', c?.amount ?? '', 'num']], (x) => { if (!x.name.trim()) return 'Type what changed.'; const r = readNumber(x.amount, { above: true, minus: true, word: 'Type the price, like 120.' }); if (r.problem) return r.problem; const n = { name: x.name.trim(), amount: cents(r.value) };
      if (!c) j.changes.push({ id: uid('v'), ...n, state: 'wait', who: '' }); else if (editChange(c, n)) toast('The price is new, so the client must say yes again.'); },
    c && { intro: c.state === 'yes' ? `<p class="fam-soft">Agreed at ${cash(c.amount)}: ${esc(c.who)}. A new price needs a new yes.</p>` : '', del: () => { dropChange(j, c); toast('Deleted.'); } }); },
  yes: (d) => ask('Who said yes?', [['who', 'Name, and how they told you', '']], (x) => { if (!x.who.trim()) return 'Write who said yes. You may need this later.'; const j = find('jobs', d.j), c = j.changes.find((y) => y.id === d.id); c.state = 'yes'; c.who = x.who.trim(); }),
  finish: (d) => { const t = finishJob(find('jobs', d.id), Date.now(), uid('t')); tab[d.id] = 'money'; draw(); toast(t ? `Finished. The clock stopped and kept ${num(t.hours, 2)} h for ${t.who}. Wrong? Change it in Time.` : 'Finished. Check what each hour earned.'); },
  reopenjob: (d) => { find('jobs', d.id).state = 'on'; draw(); toast('The job is open again.'); },
  newclaim: (d) => { const j = find('jobs', d.id), l = j.claims.at(-1); if (l?.state === 'draft') return to(`claim/${j.id}/${l.id}`); const c = { id: uid('k'), no: j.claims.length + 1, month: new Date().toLocaleDateString(st.set.locale, { month: 'long' }), state: 'draft', pct: { ...(l?.pct ?? {}) } }; j.claims.push(c); to(`claim/${j.id}/${c.id}`); },
  sendclaim: (d) => { if (wrong.size) { $app.querySelector('[aria-invalid=true]')?.focus(); return toast('One number is not right yet. Correct it before you send.'); } const j = find('jobs', d.j); sendClaim(j, j.claims.findIndex((c) => c.id === d.id), st.set); draw(); toast('Demo: nothing was really sent.'); },
  delclaim: (d) => { const j = find('jobs', d.j), c = j.claims.find((x) => x.id === d.id && x.state === 'draft'); if (!c) return; ask('Delete this claim?', [], () => { wrong.clear(); dropRow(j.claims, c); toMoney(j); }, { intro: '<p>It was not sent. The percents that you typed in it are deleted too.</p>', save: 'Delete', danger: true }); },
  paidclaim: (d) => { find('jobs', d.j).claims.find((c) => c.id === d.id).state = 'paid'; draw(); },
  newinvoice: (d) => { const j = find('jobs', d.id), old = j.invoices.find((v) => v.id === d.row && v.state === 'draft'); if (d.row && !old) return;
    const { left, deposit } = toInvoice(j, st.set, old); if (!old && left <= 0) return toast('Everything is already invoiced.');
    ask(old ? 'Change this invoice' : 'Make an invoice', [['amount', `Amount with tax. ${old ? 'The most' : 'Still to invoice'}: ${cash(left)}`, old?.total ?? (deposit || left), 'num']], (x) => { const r = readNumber(x.amount, { above: true }); if (r.problem) return r.problem; if (cents(r.value) > left) return `Type an amount up to ${cash(left)}.`;
      const v = invoiceFor(j, r.value, st.set, old); if (old) { Object.assign(old, v); return; } const n = { id: uid('n'), no: 700 + st.seq, state: 'draft', ...v }; j.invoices.push(n); to(`invoice/${j.id}/${n.id}`); return false; },
    old ? { del: () => { dropRow(j.invoices, old); toMoney(j); } } : { save: 'Make' }); },
  inv: (d) => { const v = find('jobs', d.j).invoices.find((x) => x.id === d.id); v.state = d.v; if (d.v === 'sent') v.day = iso(new Date()); draw(); if (d.v === 'sent') toast('Demo: nothing was really sent.'); },
  item: (d) => { const x = d.id ? find('items', d.id) : null, k = x ? f(x.unit) : 1, v = (n) => (n == null ? '' : Number((n / k).toFixed(4))); ask(x ? 'Change this item' : 'Add an item', [['trade', 'Trade. Type a new one to add it', x?.trade ?? ''], ['name', 'What', x?.name ?? ''], ['unit', 'Priced by', x?.unit ?? 'each', ['each', 'm2', 'm', 'hour'].map((u) => [u, { each: 'Item', hour: 'Hour' }[u] ?? unitName(u)])], ['rate', 'Set price. Leave empty to use hours', v(x?.rate), 'num'], ['hours', 'Hours for one', v(x?.hours), 'num'], ['mat', 'Materials for one, $', v(x?.mat), 'num']], (y) => { const m = f(y.unit), [rate, hours, mat] = [y.rate, y.hours, y.mat].map(parse); if (!y.trade.trim() || !y.name.trim()) return 'Add the trade and what it is.'; if (rate == null && hours == null && mat == null) return 'Add a price, or hours and materials.'; if ([rate, hours, mat].some((n) => n < 0)) return 'Use numbers above zero.'; const n = { trade: y.trade.trim(), name: y.name.trim(), unit: y.unit, rate: rate == null ? null : rate * m, hours: hours == null ? (rate == null ? 0 : null) : hours * m, mat: mat == null ? null : mat * m }; if (x) Object.assign(x, n); else st.items.push({ id: uid('i'), ...n }); }); },
  region: async (d) => { if (d.v !== st.set.region) { recording?.stop(); wrong.clear(); inbox = null; tab = {}; area = {}; shown = null; await reset(d.v); draw(); } },
  restart: () => ask('Start the demo again?', [], () => { inbox = null; tab = {}; area = {}; shown = null; reset(st.set.region).then(() => to('today')); }, { intro: '<p>This deletes what you added, with your recordings.</p>', save: 'Start again', danger: true }),
};
const newWalk = (c, title, a) => { const w = { id: uid('w'), clientId: c.id, title, date: 'Today', areas: [a], caps: [], points: [], quoteId: uid('q') }; st.walks.unshift(w); st.quotes.unshift(blankQuote(w.quoteId, c, w.title, w.id, a)); return w; };
const blankQuote = (id, c, title, walkId, name) => ({ id, no: Math.max(0, ...st.quotes.map((x) => x.no)) + 1, clientId: c.id, walkId, title, kind: c.kind, state: 'draft', deposit: 0, retention: c.kind === 'builder' ? 0.05 : 0, po: '', adjust: 0, picks: [], sections: [{ id: uid('s'), name, lines: [] }] });

$app.addEventListener('click', (e) => { const b = e.target.closest('[data-to],[data-act]'); if (!b || b.disabled) return; if (b.dataset.to) to(b.dataset.to); else A[b.dataset.act](b.dataset); });
$app.addEventListener('change', (e) => {
  const t = e.target, d = t.dataset; let n = null; typing = null;
  if (d.done) { const again = tickWork(find('jobs', d.j), d.done, t.checked); draw(); if (again) toast('There is work left, so the job is open again.'); }
  if (d.pick) { const q = find('quotes', d.q); q.picks = t.checked ? [...q.picks, d.pick] : q.picks.filter((x) => x !== d.pick); draw(); }
  if (d.pct || d.num) { const key = boxKey(t), percent = !['charge', 'wage'].includes(key), r = readNumber(t.value, { percent, max: percent && key !== 'markup' ? 100 : Infinity });
    if (r.problem) { wrong.set(key, { text: t.value, problem: r.problem }); showWrong(key); return; }
    wrong.delete(key); n = r.value; }
  if (d.pct) { find('jobs', d.j).claims.find((c) => c.id === d.c).pct[d.pct] = n; save(); drawSoon(); }
  if (d.text) { find('quotes', d.q)[d.text] = t.value.trim(); save(); }
  if (d.num) { const q = d.q && find('quotes', d.q);
    if (d.num === 'deposit' || d.num === 'retention') q[d.num] = n / 100; else if (d.num === 'markup' || d.num === 'tax') st.set[d.num] = n / 100; else st.set[d.num] = n;
    save(); drawSoon(); }
});
$app.addEventListener('input', (e) => { typing = e.target; });
// The price builder on the page of a quote
const shownQuote = () => { const q = find('quotes', location.hash.split('/')[2]); return q?.state === 'draft' ? q : null; };
onPrice($app, {
  line: ({ id }) => { const q = shownQuote(); if (q) lineForm(q, lines(q).find((l) => l.id === id), false); },
  own: (n) => { const q = shownQuote(); if (q && n != null) { setPrice(q, st.set, n); save(); } },
  useWorked: () => { const q = shownQuote(); if (q) q.adjust = 0; draw(); },
  draw,
});
// Arrow keys move between tabs
$app.addEventListener('keydown', (e) => { if (e.target.role !== 'tab' || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return; const all = [...e.target.parentElement.children], n = all[(all.indexOf(e.target) + (e.key === 'ArrowRight' ? 1 : all.length - 1)) % all.length], { id, v } = n.dataset; n.click(); [...$app.querySelectorAll('[role=tab]')].find((x) => x.dataset.id === id && x.dataset.v === v)?.focus(); });
// The app can be open in two tabs. Each one takes what the other saved, or the last one to save would delete the work of the other
const fromOtherTab = () => { if (!catchUp()) return; for (const id in area) if (!find('walks', id)?.areas.includes(area[id])) delete area[id]; drawSoon(); };
addEventListener('storage', fromOtherTab); addEventListener('pageshow', fromOtherTab); document.addEventListener('visibilitychange', fromOtherTab);
addEventListener('hashchange', () => { if ($sheet.open) $sheet.close(); if (recording) recording.stop(); draw(); });
setInterval(() => { const m = /^#\/job\/([^/]+)/.exec(location.hash), j = m && find('jobs', m[1]), el = document.getElementById('clock'); if (j?.timer && el) el.textContent = mmss((Date.now() - j.timer.from) / 1000); }, 1000);
draw();
