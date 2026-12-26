import { settings, sampleRooms, client, company, others } from './data.js';
import { estimate, price, measure } from './calc.js';
import { I } from '../icons.js';

const KEY = 'sitehand-painting-1', $app = document.getElementById('app');
const fresh = (region = 'us') => ({ region, rooms: [], walk: 0, talked: false, set: settings(region), own: null, priceOk: false, sent: false, msg: null, picks: [], accepted: null });
let st = fresh();
try { st = { ...st, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* private window: start again */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* still works */ } };
let edit = null, timer = null, speaking = false, shown = '';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const s = () => st.set, who = () => client[st.region], us = () => st.region === 'us';
const num = (n, d = 1) => n.toLocaleString(s().locale, { maximumFractionDigits: d });
const cash = (n) => (n < 0 ? '−' : '') + s().cur + Math.abs(n).toLocaleString(s().locale, { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const plural = (n, w) => `${num(n, 2)} ${w}${n === 1 ? '' : 's'}`;
const ftin = (n) => { const i = Math.round(n * 12); return `${Math.floor(i / 12)} ft${i % 12 ? ` ${i % 12} in` : ''}`; };
const len = (n) => (n == null ? '?' : us() ? ftin(n) : `${num(n, 2)} m`);
const word = (k) => ({ walls: 'Walls', ceiling: 'Ceiling', base: s().baseWord, doors: 'Doors', windows: 'Window frames' })[k];
const est = () => estimate(st.rooms, s());
const active = () => st.rooms.filter((r) => r.status !== 'out');
const ready = () => active().length > 0 && active().every((r) => r.status === 'ok') && !est().missing.length;
const day = (add) => new Date(Date.now() + add * 864e5).toLocaleDateString(s().locale, { day: 'numeric', month: 'long', year: 'numeric' });
/** Any change to rooms, rates or price cancels the approved price and the sent quote. */
const changed = () => { st.priceOk = false; st.sent = false; st.accepted = null; st.picks = []; st.msg = null; };

const PIC = {
  living: '<path fill="#d8d0c2" d="M0 0h320v180H0z"/><path fill="#efe9dd" d="M0 0h320l-50 28H50z"/><path fill="#a88a6a" d="M0 180l50-36h220l50 36z"/><path fill="#fff" d="M50 137h220v7H50z"/><g stroke="#8d7f69" stroke-width="5" fill="#b9d4e2"><path d="M80 52h52v56H80zM188 52h52v56h-52z"/></g><g fill="#6b6256"><circle cx="150" cy="60" r="2"/><circle cx="163" cy="78" r="2"/><circle cx="155" cy="96" r="2"/><circle cx="170" cy="58" r="2"/></g>',
  hall: '<path fill="#cfc7b8" d="M0 0h320v180H0z"/><path fill="#e6dfd0" d="M110 40h100v90H110z"/><path fill="#9a7f61" d="M0 180l110-50h100l110 50z"/><path fill="#efe9dd" d="M0 0h320L210 40H110z"/><g fill="#fff" stroke="#8d8271" stroke-width="3"><path d="M22 34l34 12v112l-34 14zM76 52l20 6v80l-20 9zM298 34l-34 12v112l34 14zM244 52l-20 6v80l20 9z"/></g>',
  bed: '<path fill="#d5d6cd" d="M0 0h320v180H0z"/><path fill="#f3efe6" d="M0 0h320l-50 62H50z"/><path d="M160 14c24-8 52 2 50 15s-25 18-45 13-28-20-5-28z" fill="#cda972" stroke="#a37a42" stroke-width="2" opacity=".75"/><path fill="#8f775d" d="M0 180l50-24h220l50 24z"/><path fill="#fff" d="M95 118h130v42H95z"/><path fill="#7b8fa3" d="M95 134h130v30H95z"/>',
};
const photo = (r) => (r.shot && PIC[r.photo] ? `<figure><svg viewBox="0 0 320 180" role="img" aria-label="Sample photo of the ${esc(r.name)}">${PIC[r.photo]}</svg><figcaption>Sample photo, drawn for this demo</figcaption></figure>` : '');

const STEPS = [['walk', 'Walk'], ['rooms', 'Rooms'], ['work', 'Hours'], ['price', 'Price'], ['quote', 'Quote']];
const open = (k) => k === 'walk' || (k === 'rooms' && st.rooms.length > 0) || (['work', 'price'].includes(k) && ready()) || (k === 'quote' && ready() && st.priceOk);
/** This is an example inside Sitehand: no main menu, only its five steps. */
function page(step, title, body, bar = '', back = null) {
  const at = STEPS.findIndex(([k]) => k === step);
  const steps = at < 0 ? '' : `<nav class="fam-seg" aria-label="Steps" style="margin-bottom:0">${STEPS.map(([k, n], i) => `<button type="button" data-go="${k}" ${i === at ? 'aria-current="step" aria-pressed="true"' : ''} ${open(k) ? '' : 'disabled'}>${i < at ? I.check : ''}${n}</button>`).join('')}</nav>`;
  return `<div class="sh-steps"><header class="fam-line" style="margin-bottom:12px;justify-content:space-between"><a href="../" aria-label="Sitehand, back to the main demo"><span class="fam-logo"><img class="on-light" alt="" src="../logos/wordmark.svg"><img class="on-dark" alt="" src="../logos/wordmark-dark.svg"></span></a><span class="fam-tag">Painting example</span></header>
  <main class="fam-stack sh-wide">${back === null ? '' : `<p style="margin-bottom:calc(-1 * var(--fam-space-4))"><button type="button" class="fam-btn" data-kind="quiet" data-go="${back}" style="margin-inline-start:-12px">${I.back}Back</button></p>`}<p class="fam-soft" style="margin-bottom:calc(-1 * var(--fam-space-4))">${esc(title)}</p>${steps}${body}</main>${bar ? `<div class="sh-foot">${bar}</div>` : ''}</div>`;
}

const V = {
  home() {
    const c = who(), begun = st.rooms.length > 0;
    const state = st.accepted ? 'Accepted by the client' : st.sent ? 'Quote sent' : begun ? 'Quote not finished' : 'Walk-through today, 10:00';
    const next = st.accepted || st.sent ? 'sent' : st.priceOk ? 'quote' : begun ? 'rooms' : 'walk';
    return page('', company, `<h1>Today</h1>
      <section class="fam-card"><div class="sh-tight"><span><span class="fam-tag">${state}</span></span><h2>${c.name}</h2><p class="fam-soft">${c.where}<br>Three rooms inside</p></div>
      <button class="fam-btn" data-kind="main" data-go="${next}">${st.accepted || st.sent ? 'Open the quote' : begun ? 'Continue' : 'Start the walk-through'}</button></section>
      <section class="fam-stack"><h2>Waiting for an answer</h2><div class="sh-list">${others.map(([a, b]) => `<div><h3>${a}</h3><p class="fam-soft fam-small">${b}</p></div>`).join('')}</div></section>
      <section class="fam-stack"><h2>Demo settings</h2><div class="fam-field"><span class="fam-label">Units, money and tax</span><div class="fam-seg">${['us', 'nz'].map((k) => `<button data-act="region" data-v="${k}" aria-pressed="${st.region === k}">${k === 'us' ? 'US, feet' : 'NZ, metres'}</button>`).join('')}</div></div>
      <p class="fam-soft fam-small">All people, houses and prices are made up. Nothing is sent. A change of country starts again.</p><button class="fam-btn" data-kind="quiet" data-act="reset">Start the demo again</button></section>`);
  },
  walk() {
    const sample = sampleRooms(st.region), i = Math.min(st.walk, 2), r = sample[i], last = i === 2;
    const got = st.rooms.find((x) => x.id === r.id);
    const words = speaking ? shown : st.talked ? r.said : '';
    return page('walk', who().name, `<div class="sh-tight"><p class="fam-soft">Room ${i + 1} of 3</p><h1>${r.name}</h1></div>
      <div class="sh-words" aria-live="off">${words ? esc(words) : `<span class="fam-soft">Press the button and say what you see: size, doors, windows, coats, repairs.</span>`}</div>
      ${got?.shot ? photo(got) : ''}
      ${st.talked && !speaking ? '' : `<div class="fam-stack"><button class="fam-btn sh-mic" data-kind="main" data-act="talk" aria-label="${speaking ? 'Stop' : 'Talk'}">${speaking ? I.stop : I.walks}</button><p class="fam-soft fam-small" style="text-align:center">${speaking ? 'Listening. Press to stop.' : 'Demo: a sample voice note plays. Your microphone stays off.'}</p></div>`}`,
    st.talked && !speaking ? `<div class="fam-pair"><button class="fam-btn" data-act="photo" ${got?.shot ? 'disabled' : ''}>${got?.shot ? 'Photo added' : 'Take photo'}</button><button class="fam-btn" data-act="again">Talk again</button></div><button class="fam-btn" data-kind="main" data-act="next">${last ? 'Finish and check rooms' : `Next: ${sample[i + 1].name}`}</button>`
      : `<button class="fam-btn" data-act="byhand">Type the rooms instead</button>`, 'home');
  },
  rooms() {
    const left = active().filter((r) => r.status !== 'ok').length;
    const card = (r) => {
      if (r.status === 'out') return `<section class="fam-card"><div class="sh-row"><h2>${esc(r.name)}</h2><span class="fam-tag">Rejected</span></div><button class="fam-btn" data-act="restore" data-id="${r.id}">Put back</button></section>`;
      const m = measure(r, s()), asks = r.items.map((x, i) => [x, i]).filter(([x]) => x.state === 'ask');
      const lines = r.items.filter((x) => x.state === 'on' || x.state === 'extra').map((x) => `<li class="sh-row"><span>${word(x.surface)}${x.state === 'extra' ? ' <span class="fam-tag">Extra</span>' : ''}${x.stain ? '<br><span class="fam-soft fam-small">Seal the stain first</span>' : ''}</span><span class="fam-soft">${plural(x.coats, 'coat')}, ${esc(x.colour)}</span></li>`).join('');
      const why = `${asks.length || !m ? 'Answer the question first' : 'Approve'}`;
      return `<section class="fam-card" id="r-${r.id}"><div class="sh-row"><h2>${esc(r.name)}</h2><span class="fam-tag">${r.status === 'ok' ? `${I.check}Approved` : r.said ? 'Suggested' : 'To check'}</span></div>
        <p>${len(r.l)} × ${len(r.w)}, ${r.h ? `${len(r.h)} high` : 'height missing'}<br><span class="fam-soft">${plural(r.doors, 'door')}, ${plural(r.windows, 'window')}</span></p>
        <ul class="fam-stack">${lines || '<li class="fam-soft">Nothing to paint yet</li>'}${r.prep ? `<li class="sh-row"><span>Repairs</span><span class="fam-soft">${plural(r.prep, 'hour')}</span></li>` : ''}</ul>
        ${m ? '' : `<div class="fam-note sh-note" data-tone="soon">${I.soon}<b>You did not say how high the ${esc(r.name.toLowerCase())} is.</b><button class="fam-btn" data-act="edit" data-id="${r.id}">Add the height</button></div>`}
        ${asks.map(([x, i]) => `<div class="fam-note sh-note" data-tone="soon">${I.soon}<b>${esc(x.ask)}</b><span>You said: “${esc(x.said)}” That is not clear.</span><div class="fam-decide"><button class="fam-btn" data-act="ans" data-v="on" data-id="${r.id}" data-i="${i}">Yes</button><button class="fam-btn" data-act="ans" data-v="extra" data-id="${r.id}" data-i="${i}">As extra</button><button class="fam-btn" data-act="ans" data-v="off" data-id="${r.id}" data-i="${i}">No</button></div></div>`).join('')}
        ${r.said || r.shot ? `<details><summary>Your words${r.shot ? ' and photo' : ''}</summary><div class="fam-stack">${r.said ? `<p class="sh-quoted">“${esc(r.said)}”</p>` : ''}${photo(r)}</div></details>` : ''}
        ${r.status === 'ok' ? `<button class="fam-btn" data-act="edit" data-id="${r.id}">Change</button>` : `<div class="fam-decide"><button class="fam-btn" data-kind="main" data-act="approve" data-id="${r.id}" ${asks.length || !m || !lines ? 'disabled' : ''} title="${why}">Approve</button><button class="fam-btn" data-act="edit" data-id="${r.id}">Change</button><button class="fam-btn" data-act="reject" data-id="${r.id}">Reject</button></div>`}</section>`;
    };
    return page('rooms', who().name, `<div class="sh-tight"><h1>Check each room</h1><p class="fam-soft">This list was made from your words. Nothing gets a price until you approve it.</p></div>
      ${us() && who().year < 1978 ? `<div class="fam-note sh-note" data-tone="soon">${I.soon}<b>House built in ${who().year}</b><span>In homes from before 1978, paid work that disturbs paint needs an EPA lead-safe certified firm. <a href="https://www.epa.gov/lead/lead-renovation-repair-and-painting-program" target="_blank" rel="noopener">Read the rule</a></span></div>` : ''}
      ${st.rooms.map(card).join('')}<button class="fam-btn" data-act="add">Add a room</button>`,
    `${ready() ? '' : `<p class="fam-soft fam-small">${left ? `${plural(left, 'room')} to check` : 'Add or put back a room'}</p>`}<button class="fam-btn" data-kind="main" data-go="work" ${ready() ? '' : 'disabled'}>See hours and paint</button>`, 'home');
  },
  edit() {
    const r = edit; if (!r) return V.rooms();
    const size = (k, n) => `<div class="fam-field"><label class="fam-label" for="f-${k}">${n}</label>${us() ? `<div class="fam-pair"><div class="sh-unit"><input class="fam-input" id="f-${k}" data-f="${k}" data-part="ft" inputmode="numeric" value="${r[k] == null ? '' : Math.floor(Math.round(r[k] * 12) / 12)}"><span>ft</span></div><div class="sh-unit"><input class="fam-input" aria-label="${n}, inches" data-f="${k}" data-part="in" inputmode="numeric" value="${r[k] == null ? '' : Math.round(r[k] * 12) % 12}"><span>in</span></div></div>` : `<div class="sh-unit"><input class="fam-input" id="f-${k}" data-f="${k}" inputmode="decimal" value="${r[k] ?? ''}"><span>m</span></div>`}</div>`;
    const count = (k, n, step = 1) => `<div class="fam-field"><span class="fam-label">${n}</span><div class="fam-group sh-count"><button data-act="less" data-k="${k}" data-step="${step}" aria-label="Less: ${n}">−</button><span aria-live="polite">${num(r[k], 2)}</span><button data-act="more" data-k="${k}" data-step="${step}" aria-label="More: ${n}">+</button></div></div>`;
    const surf = ['walls', 'ceiling', 'base', 'doors', 'windows'].map((k) => {
      const x = r.items.find((q) => q.surface === k), on = x && (x.state === 'on' || x.state === 'extra');
      return `<div class="fam-stack"><label class="fam-option"><input class="fam-check" type="checkbox" data-surf="${k}" ${on ? 'checked' : ''}><span>${word(k)}</span></label>${on ? `<div class="fam-seg" role="group" aria-label="Coats, ${word(k)}">${[1, 2, 3].map((c) => `<button data-act="coats" data-k="${k}" data-v="${c}" aria-pressed="${x.coats === c}">${plural(c, 'coat')}</button>`).join('')}</div><div class="fam-field"><label class="fam-label" for="c-${k}">${us() ? 'Color' : 'Colour'}</label><input class="fam-input" id="c-${k}" data-colour="${k}" value="${esc(x.colour)}"></div><label class="fam-option"><input class="fam-check" type="checkbox" data-extra="${k}" ${x.state === 'extra' ? 'checked' : ''}><span>Offer as an extra</span></label>` : ''}</div>`;
    }).join('');
    return page('rooms', 'Change room', `<div class="fam-field"><label class="fam-label" for="f-name">Room name</label><input class="fam-input" id="f-name" data-f="name" value="${esc(r.name)}"></div>
      ${r.said ? `<p class="sh-quoted">“${esc(r.said)}”</p>` : ''}${size('l', 'Length')}${size('w', 'Width')}${size('h', 'Height')}
      <div class="fam-pair">${count('doors', 'Doors')}${count('windows', 'Windows')}</div>${count('prep', 'Repairs, hours', 0.5)}
      <section class="fam-stack"><h2>What to paint</h2><div class="sh-list">${surf}</div></section>`, `<p class="fam-error" id="err" role="alert" ></p><div class="fam-pair"><button class="fam-btn" data-go="rooms">Cancel</button><button class="fam-btn" data-kind="main" data-act="saveroom">Save</button></div>`, 'rooms');
  },
  work() {
    const e = est(), set = s(), days = e.hours / (set.crew * set.day);
    const unit = (k) => (k === 'base' ? set.len : set.area);
    const rooms = active().map((r) => {
      const L = e.lines.filter((x) => x.room === r.id), x = e.extraRoom.find((q) => q.room === r.id), sum = L.reduce((a, q) => a + q.hours, 0) + x.prep + x.setup;
      return `<div><div class="sh-row"><h3>${esc(r.name)}</h3><b>${num(sum)} h</b></div><details><summary>How we got this</summary><ul class="fam-stack fam-small">${L.map((q) => `<li class="sh-row"><span>${word(q.item.surface)}<br><span class="fam-soft">${q.each ? `${q.qty} × ${plural(q.item.coats, 'coat')} × ${num(q.rate, 2)} h` : `${num(q.qty, 0)} ${unit(q.item.surface)} × ${plural(q.item.coats, 'coat')} ÷ ${num(q.rate)} an hour`}</span></span><span>${num(q.hours)} h</span></li>`).join('')}${x.prep ? `<li class="sh-row"><span>Repairs${r.prepWhy ? `<br><span class="fam-soft">${esc(r.prepWhy)}</span>` : ''}</span><span>${num(x.prep)} h</span></li>` : ''}<li class="sh-row"><span>Cover floor and clean up</span><span>${num(x.setup)} h</span></li></ul></details></div>`;
    }).join('');
    const size = (n) => (us() && n === 0.25 ? '1 quart' : `${num(n)} ${set.vol}`);
    const paint = e.paint.map((p) => `<div class="sh-row"><span><h3>${esc(p.colour)}</h3><span class="fam-soft fam-small">${set.products[p.product].name}<br>Needs ${num(p.amount, 2)} ${set.vol}</span></span><b>${p.list.map((c) => `${c.count} × ${size(c.size)}`).join('<br>')}</b></div>`).join('');
    const rate = (k) => `<div class="fam-field"><label class="fam-label" for="rt-${k}">${word(k)}, one coat</label><div class="sh-unit"><input class="fam-input" id="rt-${k}" inputmode="decimal" data-rate="${k}" value="${set.rates[k].value}"><span>${k === 'doors' ? 'h each door' : k === 'windows' ? 'h each frame' : `${unit(k)} an hour`}</span></div></div>`;
    return page('work', who().name, `<div class="sh-tight"><p class="fam-soft">Work</p><p class="fam-figure">${num(e.hours)} hours</p><p class="fam-soft">About ${plural(Math.ceil(days * 2 - 1e-9) / 2, 'day')} for ${set.crew} people</p></div>
      <div class="fam-note sh-note" data-tone="soon">${I.soon}<b>These speeds are examples</b><span>Use your own before you send a real quote.</span></div>
      <section class="sh-list">${rooms}</section><section class="fam-stack"><h2>Paint to buy</h2><div class="sh-list">${paint}</div><p class="fam-soft fam-small">Doors and windows are taken off the wall area. ${num(set.spare * 100)}% spare is added.</p></section>
      <details><summary>Change speeds and cover</summary><div class="fam-stack">${['walls', 'ceiling', 'base', 'doors', 'windows'].map(rate).join('')}<div class="fam-field"><label class="fam-label" for="cov">Paint cover</label><div class="sh-unit"><input class="fam-input" id="cov" inputmode="decimal" data-num="coverage" value="${set.coverage.value}"><span>${set.area} per ${set.vol}</span></div><span class="fam-soft fam-small">An example. The label on your paint gives the real number.</span></div></div></details>`,
    `<button class="fam-btn" data-kind="main" data-go="price">See the price</button>`, 'rooms');
  },
  price() {
    const e = est(), set = s(), p = price(e, set, st.own);
    return page('price', who().name, `<div class="fam-field"><label class="fam-label" for="own">Your price${set.tax.rate ? `, before ${set.tax.name}` : ''}</label><div class="sh-unit"><span>${set.code}</span><input class="fam-input" id="own" inputmode="decimal" data-num="own" value="${p.net}" style="font-size:var(--fam-text-figure);font-weight:600"></div>${st.own != null ? `<button class="fam-btn" data-kind="quiet" data-act="worked">Use the worked-out price, ${cash(e.worked)}</button>` : '<span class="fam-soft fam-small">Worked out from hours and paint. You can change it.</span>'}</div>
      <section class="fam-card"><h2>What this price gives you</h2><div class="sh-row"><span>For each hour, after paint</span><b>${cash(p.perHour)}</b></div><div class="sh-row"><span>Left after wages and paint</span><b>${cash(p.profit)}</b></div>${p.profit < 0 ? `<div class="fam-note sh-note" data-tone="late">${I.late}<b>You lose money at this price.</b></div>` : ''}<p class="fam-soft fam-small">Van, insurance and other costs still come out of this.</p></section>
      <section class="fam-stack"><h2>How it was worked out</h2><div class="sh-row"><span>${num(e.hours)} hours × ${cash(set.charge)}</span><span>${cash(e.labour)}</span></div><div class="sh-row"><span>Paint and small items<br><span class="fam-soft fam-small">${cash(e.materialsCost)} plus ${num(set.markup * 100)}%</span></span><span>${cash(e.materials)}</span></div><div class="sh-row sh-total"><span>Rounded</span><span>${cash(e.worked)}</span></div></section>
      ${e.extras.length ? `<section class="fam-stack"><h2>Extras the client can add</h2>${e.extras.map((x) => `<div class="sh-row"><span>${esc(st.rooms.find((r) => r.id === x.room).name)}, ${word(x.item.surface).toLowerCase()}</span><b>${cash(x.price)}</b></div>`).join('')}</section>` : ''}
      <section class="fam-stack"><div class="sh-row"><span>${set.tax.name}, ${num(set.tax.rate * 100, 2)}%${set.tax.note ? `<br><span class="fam-soft fam-small">${set.tax.note}</span>` : ''}</span><span>${cash(p.tax)}</span></div><div class="sh-row sh-total"><span>Client pays</span><span>${cash(p.total)}</span></div></section>
      <details><summary>Change rates and tax</summary><div class="fam-stack">${[['charge', 'You charge, each hour', set.charge], ['cost', 'You pay in wages, each hour', set.cost], ['markup', 'Added to paint cost, %', set.markup * 100], ['tax', `${set.tax.name}, %`, set.tax.rate * 100]].map(([k, n, v]) => `<div class="fam-field"><label class="fam-label" for="n-${k}">${n}</label><input class="fam-input" id="n-${k}" inputmode="decimal" data-num="${k}" value="${Number(v.toFixed(3))}"></div>`).join('')}<p class="fam-soft fam-small">All are examples.</p></div></details>`,
    `<button class="fam-btn" data-kind="main" data-act="priceok" ${p.net > 0 ? '' : 'disabled'}>Approve this price</button>`, 'work');
  },
  quote() {
    return page('quote', who().name, `<h1>Read it, then send</h1>${paper(false)}<div class="fam-field"><label class="fam-label" for="msg">Message to ${who().first}</label><textarea class="fam-input" id="msg" data-msg>${esc(message())}</textarea></div>`,
      `<p class="fam-soft fam-small">Demo: nothing leaves this page.</p><button class="fam-btn" data-kind="main" data-act="send">Send quote</button>`, 'price');
  },
  sent() {
    if (!st.sent) return V.home();
    return page('', 'Quote', `<div class="sh-tight"><span><span class="fam-tag">${st.accepted ? `${I.ok}Accepted` : `${I.wait}Sent (demo)`}</span></span><h1>${st.accepted ? `${esc(st.accepted.name)} said yes` : `The quote is with ${who().first}`}</h1><p class="fam-soft">${st.accepted ? `Total ${cash(st.accepted.total)}. In the real app this becomes a job, with the same rooms, hours and paint list for the crew.` : `${who().first} opens a link. No account or app is needed.`}</p></div>
      <p class="fam-soft">The demo ends here. Next in version 1: the job, real hours against quoted hours, and the invoice.</p>`, `<button class="fam-btn" data-kind="main" data-go="client">See what ${who().first} sees</button><button class="fam-btn" data-go="home">Back to Today</button>`, 'home');
  },
  client() {
    if (!st.sent) return V.home();
    return page('', `What ${who().first} sees`, paper(true) + (st.accepted ? `<div class="sh-tight"><h2>Thank you, ${esc(st.accepted.name)}</h2><p class="fam-soft">${company} has your answer.</p></div>` : `<div class="fam-field"><label class="fam-label" for="sign">Type your name to accept</label><input class="fam-input" id="sign" autocomplete="off"><p id="err" class="fam-small" role="alert" ></p></div>`),
      st.accepted ? `<button class="fam-btn" data-go="sent">Back to the painter’s screen</button>` : `<button class="fam-btn" data-kind="main" data-act="accept">Accept, ${cash(total())}</button>`, 'sent');
  },
};
const message = () => st.msg ?? `Hi ${who().first},\n\nThank you for showing me the house. Here is the quote for the ${active().map((r) => r.name.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' and $1')}. It lists what we will do in each room.\n\nAny questions, just call me.\n\n${company}`;
const picked = () => est().extras.filter((x) => st.picks.includes(`${x.room}-${x.item.surface}`));
const total = () => { const p = price(est(), s(), st.own); return price(est(), s(), p.net + picked().reduce((a, x) => a + x.price, 0)).total; };
function paper(live) {
  const e = est(), set = s(), base = price(e, set, st.own).net, add = live ? picked().reduce((a, x) => a + x.price, 0) : 0, p = price(e, set, base + add);
  const scope = active().map((r) => {
    const own = r.items.filter((x) => x.state === 'on'), stain = own.some((x) => x.stain);
    return `<div class="sh-tight"><h3>${esc(r.name)}</h3><ul class="fam-soft">${r.prep ? `<li>${esc(r.prepWhy || 'Repairs before painting')}</li>` : ''}${stain ? '<li>Stain-blocking primer on the ceiling</li>' : ''}${own.map((x) => `<li>${word(x.surface)}: ${plural(x.coats, 'coat')}, ${esc(x.colour.toLowerCase())}</li>`).join('')}</ul></div>`;
  }).join('');
  const extras = e.extras.length ? `<div class="sh-tight"><h3>You can add</h3>${e.extras.map((x) => { const id = `${x.room}-${x.item.surface}`, t = `${esc(st.rooms.find((r) => r.id === x.room).name)}: ${word(x.item.surface).toLowerCase()}, ${plural(x.item.coats, 'coat')}`; return live && !st.accepted ? `<label class="fam-option"><input class="fam-check" type="checkbox" data-pick="${id}" ${st.picks.includes(id) ? 'checked' : ''}><span>${t}</span><b>${cash(x.price)}</b></label>` : `<div class="sh-row"><span>${t}${live && st.picks.includes(id) ? ' <span class="fam-tag">${I.check}Added</span>' : ''}</span><b>${cash(x.price)}</b></div>`; }).join('')}${set.tax.rate ? `<p class="fam-soft fam-small">Before ${set.tax.name}</p>` : ''}</div>` : '';
  return `<article class="fam-card"><div class="sh-tight"><p class="fam-soft fam-small">Quote 1042, ${day(0)}</p><h2>${company}</h2><p>For ${who().name}<br><span class="fam-soft">${who().where}</span></p></div>${scope}<p class="fam-soft fam-small">We cover floors and furniture, and clean up each day. Paint is included.</p>${extras}
    <div class="fam-stack">${set.tax.rate ? `<div class="sh-row"><span>Price</span><span>${cash(p.net)}</span></div><div class="sh-row"><span>${set.tax.name} ${num(set.tax.rate * 100, 2)}%</span><span>${cash(p.tax)}</span></div>` : ''}<div class="sh-row sh-total"><span>Total</span><span>${set.code.slice(0, 2)}${cash(p.total)}</span></div><p class="fam-soft fam-small">Good until ${day(30)}</p></div></article>`;
}

const view = () => { const v = location.hash.slice(1) || 'home'; return V[v] && (['home', 'walk', 'sent', 'client', 'edit'].includes(v) || open(v)) ? v : 'home'; };
let last = '', later = null;
/** Typing in a box and then pressing a button must not lose the press, so wait before a redraw. */
const drawSoon = () => { clearTimeout(later); later = setTimeout(draw, 250); };
function draw() {
  clearTimeout(later);
  const v = view(), a = document.activeElement, same = v === last;
  const mark = same && a && a !== document.body ? (a.id ? `#${a.id}` : [...a.attributes].filter((x) => x.name.startsWith('data-')).map((x) => `[${x.name}="${CSS.escape(x.value)}"]`).join('')) : '';
  const opened = same ? [...document.querySelectorAll('details')].map((d) => d.open) : [];
  $app.innerHTML = V[v]();
  document.querySelectorAll('details').forEach((d, i) => { if (opened[i]) d.open = true; });
  if (!same) { scrollTo(0, 0); }
  if (mark) try { $app.querySelector(mark)?.focus({ preventScroll: true }); } catch { /* nothing to focus */ }
  last = v; save();
}
const go = (v) => { if (location.hash.slice(1) === v) draw(); else location.hash = v; };
const stopTalk = () => { clearInterval(timer); speaking = false; };
const blank = () => ({ id: `r${Date.now()}`, name: '', l: null, w: null, h: null, doors: 1, windows: 1, prep: 0, prepWhy: '', status: 'draft', items: [{ surface: 'walls', coats: 2, colour: 'White', state: 'on' }] });
const keepRoom = () => { const r = { ...sampleRooms(st.region)[st.walk] }; const i = st.rooms.findIndex((x) => x.id === r.id); if (i < 0) st.rooms.push(r); return st.rooms.find((x) => x.id === r.id); };

const A = {
  region: (d) => { if (d.v !== st.region) { stopTalk(); st = fresh(d.v); } draw(); },
  reset: () => { stopTalk(); st = fresh(st.region); draw(); scrollTo(0, 0); },
  talk: () => {
    if (speaking) { stopTalk(); st.talked = true; keepRoom(); return draw(); }
    const w = sampleRooms(st.region)[st.walk].said.split(' '); let i = 0; speaking = true; shown = ''; draw();
    timer = setInterval(() => { shown = w.slice(0, ++i).join(' '); const box = document.querySelector('.sh-words'); if (box) box.textContent = shown; if (i >= w.length) { stopTalk(); st.talked = true; keepRoom(); draw(); } }, 70);
  },
  again: () => { st.talked = false; draw(); },
  photo: () => { keepRoom().shot = true; draw(); },
  next: () => { if (st.walk < 2) { st.walk++; st.talked = st.rooms.some((r) => r.id === sampleRooms(st.region)[st.walk].id); draw(); scrollTo(0, 0); } else go('rooms'); },
  byhand: () => { edit = blank(); go('edit'); },
  add: () => { edit = blank(); go('edit'); },
  edit: (d) => { edit = structuredClone(st.rooms.find((r) => r.id === d.id)); go('edit'); },
  approve: (d) => { st.rooms.find((r) => r.id === d.id).status = 'ok'; draw(); },
  reject: (d) => { st.rooms.find((r) => r.id === d.id).status = 'out'; changed(); draw(); },
  restore: (d) => { st.rooms.find((r) => r.id === d.id).status = 'draft'; changed(); draw(); },
  ans: (d) => { st.rooms.find((r) => r.id === d.id).items[d.i].state = d.v; changed(); draw(); },
  less: (d) => { edit[d.k] = Math.max(0, edit[d.k] - Number(d.step)); draw(); },
  more: (d) => { edit[d.k] += Number(d.step); draw(); },
  coats: (d) => { edit.items.find((x) => x.surface === d.k).coats = Number(d.v); draw(); },
  saveroom: () => {
    const bad = !edit.name.trim() ? 'Give the room a name.' : ![edit.l, edit.w, edit.h].every((n) => n > 0) ? 'Add the length, width and height.' : !edit.items.some((x) => x.state === 'on' || x.state === 'extra') ? 'Choose something to paint.' : '';
    if (bad) { document.getElementById('err').textContent = bad; return; }
    edit.status = edit.items.some((x) => x.state === 'ask') ? 'draft' : 'ok';
    const i = st.rooms.findIndex((r) => r.id === edit.id); if (i < 0) st.rooms.push(edit); else st.rooms[i] = edit;
    edit = null; changed(); go('rooms');
  },
  worked: () => { st.own = null; changed(); draw(); },
  priceok: () => { st.priceOk = true; go('quote'); },
  send: () => { st.sent = true; go('sent'); },
  accept: () => { const name = document.getElementById('sign').value.trim(); if (!name) { document.getElementById('err').textContent = 'Type your name first.'; return; } st.accepted = { name, total: total() }; go('sent'); },
};
$app.addEventListener('click', (ev) => { const b = ev.target.closest('[data-go],[data-act]'); if (!b || b.disabled) return; if (b.dataset.go) { stopTalk(); go(b.dataset.go); } else A[b.dataset.act](b.dataset); });
const parse = (t) => { const n = Number(String(t).replace(/[,\s$]/g, '')); return String(t).trim() !== '' && Number.isFinite(n) && n >= 0 ? n : null; };
$app.addEventListener('input', (ev) => {
  const t = ev.target, d = t.dataset;
  if ('msg' in d) { st.msg = t.value; save(); }
  if (d.f === 'name') edit.name = t.value;
  else if (d.f && d.part) { const v = (p) => $app.querySelector(`[data-f="${d.f}"][data-part="${p}"]`).value, f = parse(v('ft')), i = parse(v('in')); edit[d.f] = f == null && i == null ? null : (f ?? 0) + (i ?? 0) / 12; }
  else if (d.f) edit[d.f] = parse(t.value);
  if (d.colour) edit.items.find((x) => x.surface === d.colour).colour = t.value.trim() || 'White';
});
$app.addEventListener('change', (ev) => {
  const t = ev.target, d = t.dataset, set = st.set;
  if (d.surf) { const x = edit.items.find((q) => q.surface === d.surf); if (x) x.state = t.checked ? 'on' : 'off'; else edit.items.push({ surface: d.surf, coats: 2, colour: 'White', state: 'on' }); draw(); }
  if (d.extra) { edit.items.find((x) => x.surface === d.extra).state = t.checked ? 'extra' : 'on'; draw(); }
  if (d.pick) { st.picks = t.checked ? [...st.picks, d.pick] : st.picks.filter((x) => x !== d.pick); draw(); }
  const n = parse(t.value);
  if (d.rate) { if (n > 0) { set.rates[d.rate].value = n; changed(); } drawSoon(); }
  if (d.num) {
    if (n != null) {
      if (d.num === 'own') st.own = n === est().worked ? null : n;
      else if (d.num === 'coverage') { if (n > 0) set.coverage = { value: n }; }
      else if (d.num === 'markup') set.markup = n / 100;
      else if (d.num === 'tax') set.tax.rate = n / 100;
      else set[d.num] = n;
      changed();
    }
    drawSoon();
  }
});
addEventListener('hashchange', draw);
draw();
