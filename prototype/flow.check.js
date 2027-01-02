// The full path in a real browser, on fresh sample data for New Zealand (Settings, "Start the demo again").
// Paste all of it in the browser console. It needs a microphone, or a browser with a test microphone. The last line says PASS or FAIL.
(async () => {
  const o = [], w = (ms) => new Promise((r) => setTimeout(r, ms)), $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const click = async (s, i = 0) => { const e = $$(s)[i]; if (!e) throw Error('missing ' + s); if (e.disabled) throw Error('disabled ' + s); e.click(); await w(90); };
  const set = (s, v) => { const e = $(s); if (!e) throw Error('missing ' + s); if (e.type === 'checkbox') e.checked = v; else e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); };
  const ok = async () => { await click('#sheet .fam-dialog-foot .fam-btn:last-child'); if ($('#sheet').open) o.push('SHEET: ' + $('#sheet [role=alert]').textContent); };
  const at = async (h) => { location.hash = '#/' + h; await w(130); };
  const text = (s) => $(s).innerText.replace(/\n+/g, ' | ');
  window.confirm = () => true; // on some days a person already has a visit, and the app asks
  try {
    await at('walk/w1');
    await click('[data-act=talk]'); await w(1800); o.push('recording: ' + !!$('.sh-rec') + ' ' + $('#clock').textContent);
    await click('[data-act=stop]'); await w(700); o.push('audio: ' + $$('audio').length + ' ' + ($('audio')?.src ?? '').slice(0, 5));
    await at('quote/q1'); o.push('blocked: ' + text('.sh-note') + ' | send button: ' + !!$('[data-act=send]'));
    await at('walk/w1/check'); await click('.sh-note [data-act=addpoint]'); set('#k-text', 'Fix the hook behind the door'); await ok();
    while ($('[data-act=seen]')) await click('[data-act=seen]');
    for (let g = 0; g < 20; g++) {
      const k = $('[data-point]'); if (!k) break;
      const b = (s) => k.querySelector(s), t = k.querySelector('h2').textContent;
      if (/Client buys/.test(t)) b('[data-v=out]').click();
      else if (/gutter/.test(t)) b('[data-v=ask]').click();
      else if (b('[data-act=size]')) { b('[data-act=size]').click(); await w(60); set('#k-a', '3'); set('#k-b', '2'); await ok(); }
      else if (b('[data-act=price]')) b('[data-act=price]').click();
      else { b('[data-act=pick]').click(); await w(60); set('#k-item', 'hour'); set('#k-qty', '0.5'); await ok(); }
      await w(80);
    }
    o.push('points: ' + $('h1').textContent);
    await at('quote/q1'); o.push('quote: ' + text('main'));
    await click('[data-act=measure]', 1); set('#k-l', '4'); set('#k-w', '3'); set('#k-h', '2.4'); await ok(); o.push('with a room: ' + text('.fam-figure'));
    await click('[data-v=look]'); o.push('paper: ' + text('[data-paper]'));
    await click('[data-act=send]'); await click('[data-to^=client]'); await click('[data-pick]');
    await click('[data-act=accept]'); o.push('no name: ' + $('#err').textContent);
    set('#sign', 'Hana Walker'); await click('[data-act=accept]'); o.push('accepted: ' + text('[data-total]'));
    await click('[data-to^=job]'); o.push('job: ' + text('main')); await click('[data-act=visit]'); await ok();
    await click('[role=tab]', 1); await click('[data-act=addtime]'); set('#k-hours', '14'); await ok();
    await click('[data-act=starttime]'); await ok(); await w(1200); o.push('timer: ' + $('#clock').textContent); await click('[data-act=stoptime]');
    await click('[role=tab]', 3); await click('[data-act=addcost]'); set('#k-name', 'Tap and fan'); set('#k-amount', '365'); await ok();
    // A wrong cost or wrong hours can be corrected and deleted, and a comma is never read as something else
    const each = () => /Each hour earns \| ([^|]*) \|/.exec(text('main'))[1], before = each(), rows = $$('.sh-line').length, last = () => $$('.sh-line').length - 1;
    await click('[data-act=addcost]'); set('#k-name', 'Grout'); set('#k-amount', '75,50'); await click('#sheet .fam-dialog-foot .fam-btn:last-child'); const refused = $('#sheet').open && /comma/.test(text('#sheet [role=alert]'));
    set('#k-amount', '7550'); await ok(); const high = each(); await click('.sh-line', last()); set('#k-amount', '75.50'); await ok(); const right = text('main').includes('$75.50') && each() !== high;
    await click('.sh-line', last()); await click('#sheet [data-x=del]'); const gone = $$('.sh-line').length === rows && each() === before;
    await click('[role=tab]', 1); await click('.sh-line'); set('#k-hours', '15'); await ok(); const longer = text('.sh-line').includes('15 h'); await click('.sh-line'); set('#k-hours', '14'); await ok(); await click('[role=tab]', 3);
    o.push('corrections: ' + [refused, right, gone, longer, each() === before]); if (!refused || !right || !gone || !longer || each() !== before) o.push('ERROR a cost or hours could not be corrected');
    // A draft invoice can be changed and deleted, and a comma is refused
    const bills = () => $$('.fam-row[data-to^="invoice/"]').length, none = bills(), most = () => $('[for=k-amount]').textContent.split(': ')[1];
    await click('[data-act=newinvoice]'); const whole = most(), first = $('#k-amount').value; set('#k-amount', '3,50'); await click('#sheet .fam-dialog-foot .fam-btn:last-child'); const comma = $('#sheet').open && /comma/.test(text('#sheet [role=alert]'));
    set('#k-amount', '400'); await ok(); await w(150); await click('[data-act=newinvoice]'); const same = most() === whole; set('#k-amount', first); await ok(); const fixed = /Deposit: /.test(text('[data-paper]'));
    await click('[data-act=newinvoice]'); await click('#sheet [data-x=del]'); await w(150); const back = location.hash.startsWith('#/job/') && bills() === none; await click('[data-act=newinvoice]'); const again = most() === whole && $('#k-amount').value === first; await click('#sheet [data-x=close]');
    o.push('draft invoice: ' + [comma, same, fixed, back, again]); if (!comma || !same || !fixed || !back || !again) o.push('ERROR a draft invoice could not be corrected');
    await click('[data-act=newinvoice]'); await ok(); o.push('invoice 1: ' + text('[data-paper]')); history.back(); await w(150);
    await click('[data-act=newinvoice]'); await ok(); o.push('invoice 2: ' + text('[data-paper]')); history.back(); await w(150);
    await click('[data-act=newinvoice]'); o.push('third: ' + $('.fam-toast')?.textContent); o.push('money: ' + text('main'));
    await at('claim/j1/k2'); set('[data-pct=x3]', '50'); await w(350); o.push('claim 2: ' + text('.fam-sum')); await click('[data-act=sendclaim]'); await click('[data-act=paidclaim]');
    await at('job/j1'); await click('[role=tab]', 2); await click('[data-act=yes]'); set('#k-who', 'Lee'); await ok();
    await click('[role=tab]', 3); await click('[data-act=newclaim]'); o.push('claim 3: ' + text('.fam-table') + text('.fam-sum'));
    // A change can be corrected and deleted, a comma is refused, and a new price needs a new yes. One in a sent claim stays
    await at('job/j2'); await click('[role=tab]', 2); await click('[data-act=addchange]'); set('#k-name', 'Extra outlet'); set('#k-amount', '120,50'); await click('#sheet .fam-dialog-foot .fam-btn:last-child'); const noComma = $('#sheet').open && /comma/.test(text('#sheet [role=alert]'));
    set('#k-amount', '12050'); await ok(); await click('[data-act=yes]'); set('#k-who', 'Tom'); await ok(); await click('[data-row]'); set('#k-amount', '120.50'); await ok(); const asks = text('main').includes('$120.50') && !!$('[data-act=yes]');
    await click('[data-row]'); await click('#sheet [data-x=del]'); const empty = !$('[data-row]'); await click('[role=tab]', 0); await at('job/j1'); await click('[role=tab]', 2); await click('[data-row=v1]'); const stays = /in a claim that you sent/.test(text('#sheet')) && !$('#k-amount'); await click('#sheet [data-x=close]');
    o.push('changes: ' + [noComma, asks, empty, stays]); if (!noComma || !asks || !empty || !stays) o.push('ERROR a change could not be corrected'); await click('[role=tab]', 3); await click('[data-act=newclaim]');
    // A claim with no new work says why it cannot go, and can be deleted
    const told = $('[data-act=sendclaim]').disabled && text('.sh-note').includes('This claim is $0'); await click('[data-act=delclaim]'); await ok(); await w(150); const claims = $$('.fam-row[data-to^="claim/"]').length;
    o.push('empty claim: ' + [told, claims]); if (!told || claims !== 2 || location.hash !== '#/job/j1') o.push('ERROR an empty claim is a dead end');
    // A visit next week shows in Schedule, one week on
    const day = new Date(); day.setDate(day.getDate() + 7); const next = new Date(day - day.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), seen = () => $$('.sh-week [data-to="job/j2"]').length;
    await at('job/j2'); await click('[data-act=visit]'); set('#k-day', next); await ok();
    await at('plan'); await click('[data-act=week][data-v="1"]'); const nextWeek = seen(); await click('[data-act=week][data-v="0"]');
    o.push('visits next week: ' + nextWeek + ', this week: ' + seen()); if (nextWeek !== 1 || seen() !== 2) o.push('ERROR the visit next week is not in its week');
    // A wrong number stays in its box with a word, and is not used. After a change, the next box keeps its selection, so typing replaces the number
    await at('job/j1'); await click('[role=tab]', 3); await click('[data-act=newclaim]'); const box = $('[data-pct=x4]').value; set('[data-pct=x4]', '30'); await w(350); const due = text('.fam-sum');
    set('[data-pct=x4]', '3010'); await w(350); const held = $('[data-pct=x4]').value === '3010' && $('[aria-invalid=true]') && text('.fam-sum') === due; await click('[data-act=sendclaim]'); const unsent = !!$('[data-act=sendclaim]');
    set('[data-pct=x4]', '20%'); $('[data-pct=x2]').focus(); $('[data-pct=x2]').select(); await w(350); const e = document.activeElement;
    const kept = e.dataset.pct === 'x2' && e.selectionStart === 0 && e.selectionEnd === e.value.length, used = $('[data-pct=x4]').value === '20';
    o.push('wrong number: ' + [!!held, unsent, kept, used]); if (!held || !unsent || !kept || !used) o.push('ERROR a number box lost or changed what was typed'); set('[data-pct=x4]', box); await w(350);
    // Finishing a job stops its clock and keeps the hours. A finished job can be opened again, and is open again when work is left
    await at('job/j2'); await click('[role=tab]', 1); const rows0 = $$('.sh-line').length; await click('[data-act=starttime]'); await ok(); await click('[role=tab]', 0); while ($('[data-done]:not(:checked)')) await click('[data-done]:not(:checked)');
    await click('[data-act=finish]'); const said = /The clock stopped/.test($('.fam-toast').textContent); await click('[role=tab]', 1); const stopped = !$('#clock') && !$('[data-act=starttime]') && $$('.sh-line').length === rows0 + 1;
    const works = () => /\| Working \|/.test(text('main')); await click('[role=tab]', 0); const ended = !works(); await click('[data-act=reopenjob]'); const opened = works() && !!$('[data-act=finish]'); await click('[data-act=finish]'); await click('[role=tab]', 0); await click('[data-done]'); const left = works() && !$('[data-act=reopenjob]');
    o.push('finished job: ' + [said, stopped, ended, opened, left]); if (!said || !stopped || !ended || !opened || !left) o.push('ERROR a finished job kept its clock or could not be opened again');
    // A second tab, here a frame: each one takes what the other saved, and a form that is now old does not save over it
    await at('clients'); const tab2 = Object.assign(document.createElement('iframe'), { src: location.pathname + '#/clients' }); document.body.append(tab2); await new Promise((r) => { tab2.onload = r; }); await w(300);
    const other = async (name) => { const q = (s) => tab2.contentDocument.querySelector(s); q('[data-act=newclient]').click(); await w(90); q('#k-name').value = name; q('#sheet form').requestSubmit(); await w(500); };
    await other('Second Tab'); const arrived = text('main').includes('Second Tab'); await click('[data-act=newclient]'); set('#k-name', 'First Tab'); await other('Third Client');
    await click('#sheet .fam-dialog-foot .fam-btn:last-child'); const warned = $('#sheet').open && /another tab/.test(text('#sheet [role=alert]')) && $('#k-name').value === 'First Tab'; await click('#sheet [data-x=close]');
    await click('[data-act=newclient]'); set('#k-name', 'First Tab'); await ok(); await w(400); const both = ['Second Tab', 'Third Client', 'First Tab'].every((n) => text('main').includes(n) && tab2.contentDocument.querySelector('main').innerText.includes(n)); tab2.remove();
    o.push('two tabs: ' + [arrived, warned, both]); if (!arrived || !warned || !both) o.push('ERROR one tab lost the work of the other');
    // New rates: nothing that was sent may change
    const sent = async () => { const r = []; for (const h of ['client/q1', 'client/q2', 'quote/q3', 'claim/j1/k2', 'money']) { await at(h); r.push(text('main')); } const j = $$('.fam-row').map((x) => x.dataset.to).filter((x) => x?.startsWith('invoice/')); for (const h of j) { await at(h); r.push(text('main')); } return r.join(' # ').replace(/Ready to send \| [^|]*\|/g, ''); };
    const rate = async (charge, tax) => { await at('more'); set('#s-charge', charge); await w(300); set('#s-tax', tax); await w(300); };
    const was = await sent(); await rate(111, 22); const now = await sent(); await at('prices'); o.push('rates changed: ' + text('main').includes('$111 / hour') + ', sent things the same: ' + (was === now)); if (was !== now) o.push('ERROR a sent thing changed'); await rate(75, 15);
    await at('walk/w1/check'); await click('[data-act=undo]'); o.push('locked: ' + $('.fam-toast')?.textContent);
  } catch (e) { o.push('ERROR ' + e.message + ' at ' + location.hash); }
  const all = o.join('\n'), sum = (re) => Number(re.exec(all)?.[1].replace(/,/g, ''));
  const total = sum(/accepted: NZ\$([\d,.]+)/), paid = sum(/invoice 1: .*?To pay \| NZ\$([\d,.]+)/) + sum(/invoice 2: .*?To pay \| NZ\$([\d,.]+)/);
  const good = !/ERROR|SHEET/.test(all) && total > 0 && Math.abs(total - paid) < 0.001 && all.includes('To be paid | $22,571.05') && all.includes('send button: false');
  return `${all}\n${good ? 'PASS' : 'FAIL'}`;
})();
