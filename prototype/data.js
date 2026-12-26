import { cents, freeze } from './calc.js';
// Made-up company, clients and jobs. Every price, hour and rate is OUR OWN EXAMPLE, not a trade average. Change them all.
export const company = 'Sample Trade Co.';
export const people = ['Sam', 'Jo', 'Ari'];
export const defaults = (region) => ({ region, charge: 75, wage: 45, markup: 0.2, tax: region === 'nz' ? 0.15 : 0, taxName: region === 'nz' ? 'GST' : 'Sales tax', cur: region === 'nz' ? 'NZ$' : 'US$', locale: region === 'nz' ? 'en-NZ' : 'en-US' });
const i = (id, trade, name, unit, hours, mat, rate = null) => ({ id, trade, name, unit, hours, mat, rate });
/** A trade is only data: add rows here, or in the app, and a new trade works. */
export const items = [
  i('hour', 'General', 'Labour', 'hour', 1, 0), i('protect', 'General', 'Cover floors and clean up', 'each', 1.5, 20), i('rubbish', 'General', 'Take rubbish away', 'each', 1, 120),
  i('leak', 'Plumbing', 'Find and fix a leak under a sink', 'each', 2, 35), i('tap', 'Plumbing', 'Replace a tap', 'each', 1, 140), i('toilet', 'Plumbing', 'Replace a toilet', 'each', 3, 420),
  i('lift', 'Tiling', 'Lift old floor tiles', 'm2', 0.6, 4), i('lay', 'Tiling', 'Lay floor tiles, client buys tiles', 'm2', 1.4, 18), i('wtile', 'Tiling', 'Tile a wall', 'm2', 1.6, 58),
  i('fan', 'Electrical', 'Fit an extractor fan', 'each', 2.5, 190), i('socket', 'Electrical', 'Add a power outlet', 'each', 1.2, 28),
  i('board', 'Carpentry', 'Replace wall board', 'm2', 0.6, 14), i('ease', 'Carpentry', 'Free a sticking door', 'each', 0.75, 5), i('door', 'Carpentry', 'Hang a new door', 'each', 1.5, 180), i('base', 'Carpentry', 'Fit skirting or baseboard', 'm', 0.25, 9),
  i('pwall', 'Painting', 'Paint walls again, fill and 2 coats', 'm2', 0.22, 4), i('pceil', 'Painting', 'Paint ceiling: seal, fill and 2 coats', 'm2', 0.25, 4),
  i('pdoor', 'Painting', 'Paint a door and frame, both sides', 'each', null, null, 130), i('pedge', 'Painting', 'Paint skirting or small trim, new work', 'm', 0.1, 1.5),
];
const from = (id, itemId, qty, o = {}) => { const { trade, ...x } = items.find((q) => q.id === itemId); return { ...x, id, itemId, qty, option: false, ...o }; };
const cap = (id, kind, area, secs, text, o = {}) => ({ id, kind, area, secs, text, sample: true, at: '10:' + (10 + Number(id.slice(1)) * 3), ...o });
const pt = (id, capId, area, text, said, give, o = {}) => ({ id, capId, area, text, said, give, state: 'open', by: 'ai', ...o });

export function sample(region = 'nz') {
  const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); const mon = (d.getDay() + 6) % 7; d.setDate(d.getDate() - mon + n); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); }, today = (new Date().getDay() + 6) % 7, ago = (n) => day(today - n);
  const set = defaults(region), tax = set.tax;
  const bill = (id, no, name, title, total, state, day) => { const net = cents(total / (1 + tax)); return { id, no, name, total, state, day, rows: [[`${name}: ${title}`, net], ...(tax ? [[`${set.taxName} ${tax * 100}%`, cents(total - net)]] : [])] }; };
  const all = {
    v: 2, set, seq: 100, items: structuredClone(items),
    clients: [
      { id: 'c1', name: 'Hana Walker', kind: 'home', where: '14 Rata Lane, Fernbrook', phone: 'Phone not set', note: 'Dog in the back yard. Close the gate.' },
      { id: 'c2', name: 'Example Builders', kind: 'builder', where: '3 Dock Road, Fernbrook', phone: 'Phone not set', note: 'Send claims by the 20th. Site manager: Lee.' },
      { id: 'c3', name: 'Example Rentals', kind: 'home', where: '8 Mill Street, Fernbrook', phone: 'Phone not set', note: 'Landlord. Tenant needs one day of warning.' },
      { id: 'c4', name: 'Tom Ferris', kind: 'home', where: '27 Kowhai Street, Fernbrook', phone: 'Phone not set', note: 'Works from home. Ring the bell.' },
    ],
    walks: [{
      id: 'w1', clientId: 'c1', title: 'Bathroom and hallway', date: 'Today, 10:00', areas: ['Bathroom', 'Hallway', 'Outside'], quoteId: 'q1',
      caps: [
        cap('a1', 'voice', 'Bathroom', 24, 'The tap drips and the cupboard under the sink is wet, so find that leak first and put a new tap in. The floor tiles are loose, about four square metres. Take them all up and lay new ones. She already has the tiles.'),
        cap('a2', 'video', 'Bathroom', 38, 'The fan does not work, so there is mould on the ceiling. New fan, then seal the ceiling and paint it.', { pic: 'bath' }),
        cap('a3', 'photo', 'Bathroom', 0, 'Loose tiles beside the shower', { pic: 'tiles' }),
        cap('a4', 'voice', 'Hallway', 21, 'Hallway walls, fill and two coats. Five metres long, two point four high, both sides. One door sticks. She might want the two bedroom doors painted as well, so give that as an extra.'),
        cap('a5', 'note', 'Outside', 0, 'Gutter leaks at the front corner. Not sure if she wants this now.'),
      ],
      points: [
        pt('p1', 'a1', 'Bathroom', 'Find the leak and fit a new tap', 'find that leak first and put a new tap in', [['leak', 1], ['tap', 1]]),
        pt('p2', 'a1', 'Bathroom', 'Lift the floor tiles and lay new ones', 'about four square metres. Take them all up and lay new ones', [['lift', 4], ['lay', 4]]),
        pt('p3', 'a1', 'Bathroom', 'Client buys the floor tiles', 'She already has the tiles', [], { hint: 'out' }),
        pt('p4', 'a2', 'Bathroom', 'Fit a new fan', 'The fan does not work', [['fan', 1]]),
        pt('p5', 'a2', 'Bathroom', 'Seal and paint the ceiling', 'seal the ceiling and paint it', [['pceil', null]], { need: 'You did not say how big the ceiling is.' }),
        pt('p6', 'a4', 'Hallway', 'Fill and paint both walls', 'Five metres long, two point four high, both sides', [['pwall', 24]]),
        pt('p7', 'a4', 'Hallway', 'Free the sticking door', 'One door sticks', [['ease', 1]]),
        pt('p8', 'a4', 'Hallway', 'Paint two bedroom doors, as an extra', 'give that as an extra', [['pdoor', 2]], { option: true }),
        pt('p9', 'a5', 'Outside', 'Repair the gutter at the front?', 'Not sure if she wants this now', [], { hint: 'ask' }),
      ],
    }, {
      id: 'w2', clientId: 'c3', title: 'New door and wall repair', date: 'Last week', areas: ['Front room'], quoteId: 'q2',
      caps: [cap('a6', 'voice', 'Front room', 12, 'The front room door is broken, so hang a new one. The wall beside it needs new board, about three square metres, then paint the wall.')],
      points: [pt('p10', 'a6', 'Front room', 'Hang a new door', 'hang a new one', [['door', 1]], { state: 'priced', lineIds: ['l1'] }), pt('p11', 'a6', 'Front room', 'New board, then paint the wall', 'about three square metres, then paint the wall', [['board', 3], ['pwall', 18]], { state: 'priced', lineIds: ['l2', 'l3'] })],
    }],
    quotes: [
      { id: 'q1', no: 1042, clientId: 'c1', walkId: 'w1', title: 'Bathroom and hallway', kind: 'home', state: 'draft', deposit: 0.2, adjust: 0, picks: [], sections: [{ id: 's1', name: 'Bathroom', lines: [] }, { id: 's2', name: 'Hallway', lines: [] }] },
      { id: 'q2', no: 1041, clientId: 'c3', walkId: 'w2', title: 'New door and wall repair', kind: 'home', state: 'sent', day: ago(3), deposit: 0, adjust: 0, picks: [], sections: [{ id: 's3', name: 'Front room', lines: [from('l1', 'door', 1), from('l2', 'board', 3), from('l3', 'pwall', 18), from('l4', 'protect', 1)] }] },
      { id: 'q3', no: 1040, clientId: 'c4', walkId: null, title: 'Kitchen splashback and outlets', kind: 'home', state: 'yes', signed: 'Tom Ferris', jobId: 'j2', day: ago(8), deposit: 0.2, adjust: 0, picks: [], sections: [{ id: 's4', name: 'Kitchen', lines: [from('l5', 'wtile', 5), from('l6', 'socket', 2), from('l7', 'protect', 1)] }] },
    ],
    jobs: [{
      id: 'j1', no: 318, clientId: 'c2', title: 'Level 2 fit-out', kind: 'builder', po: 'PO 7781', state: 'on', retention: 0.05, quoteId: null,
      lines: [{ id: 'x1', name: 'Wall board, 420 m²', value: 18900, hours: 180, done: true }, { id: 'x2', name: 'Doors, 24', value: 11400, hours: 60, done: false }, { id: 'x3', name: 'Paint walls, 840 m²', value: 16800, hours: 190, done: false }, { id: 'x4', name: 'Skirting, 310 m', value: 6200, hours: 78, done: false }],
      changes: [{ id: 'v1', name: 'Extra wall beside the lift', amount: 1850, state: 'yes', who: 'Lee, by email' }, { id: 'v2', name: 'Move two door frames', amount: 640, state: 'wait', who: '' }],
      claims: [{ id: 'k1', no: 1, month: 'November', state: 'paid', pct: { x1: 60, x2: 0, x3: 0, x4: 0 } }, { id: 'k2', no: 2, month: 'December', state: 'draft', pct: { x1: 100, x2: 25, x3: 10, x4: 0, v1: 100 } }],
      time: [{ id: 't1', who: 'Sam', what: 'Wall board', hours: 96 }, { id: 't2', who: 'Ari', what: 'Wall board', hours: 92 }, { id: 't3', who: 'Jo', what: 'Doors', hours: 14 }],
      costs: [{ id: 'm1', name: 'Wall board and screws', amount: 6240 }, { id: 'm2', name: 'Door sets, first load', amount: 2150 }], notes: [], invoices: [],
    }, {
      // From quote 1040: 5 m2 of tiles 948, two outlets 247.20, protection 136.50
      id: 'j2', no: 317, clientId: 'c4', title: 'Kitchen splashback and outlets', kind: 'home', po: '', state: 'on', retention: 0, quoteId: 'q3', net: 1331.7, deposit: cents(cents(1331.7 * (1 + tax)) * 0.2), out: [],
      lines: [{ id: 'l5', name: 'Tile a wall, 5 m²', value: 948, hours: 8, done: true }, { id: 'l6', name: 'Add a power outlet, 2', value: 247.2, hours: 2.4, done: false }, { id: 'l7', name: 'Cover floors and clean up', value: 136.5, hours: 1.5, done: false }],
      changes: [], claims: [], time: [{ id: 't4', who: 'Jo', what: 'Tile a wall', hours: 9 }], costs: [{ id: 'm3', name: 'Tiles and grout', amount: 281 }],
      invoices: [bill('n1', 641, 'Deposit', 'Kitchen splashback and outlets', cents(cents(1331.7 * (1 + tax)) * 0.2), 'paid', ago(7))],
    }, {
      id: 'j3', no: 316, clientId: 'c3', title: 'Two sticking doors', kind: 'home', po: '', state: 'done', retention: 0, quoteId: null, net: 124.5, deposit: 0, out: [],
      lines: [{ id: 'l8', name: 'Free a sticking door, 2', value: 124.5, hours: 1.5, done: true }], changes: [], claims: [], time: [{ id: 't5', who: 'Sam', what: 'Free a sticking door', hours: 1.5 }], costs: [{ id: 'm4', name: 'Hinge screws', amount: 8 }],
      invoices: [bill('n2', 640, 'Invoice', 'Two sticking doors', cents(124.5 * (1 + tax)), 'sent', ago(2))],
    }],
    visits: [{ id: 'g1', jobId: 'j1', day: day(0), who: 'Sam' }, { id: 'g2', jobId: 'j1', day: day(1), who: 'Sam' }, { id: 'g3', jobId: 'j1', day: day(1), who: 'Ari' }, { id: 'g4', jobId: 'j2', day: day(2), who: 'Jo' }, { id: 'g6', jobId: 'j2', day: day(3), who: 'Jo' }, { id: 'g5', jobId: 'j1', day: day(today), who: 'Ari' }],
  };
  if (region !== 'us') return freeze(all);
  // The same sample, said and measured in feet.
  let s = JSON.stringify(all);
  for (const [x, y] of [['about four square metres', 'about forty square feet'], ['about three square metres', 'about thirty square feet'], ['Tile a wall, 5 m²', 'Tile a wall, 53.8 sq ft'], ['Five metres long, two point four high, both sides', 'Sixteen feet long, eight high, both sides'], ['Wall board, 420 m²', 'Wall board, 4,500 sq ft'], ['Paint walls, 840 m²', 'Paint walls, 9,000 sq ft'], ['Skirting, 310 m', 'Baseboard, 1,000 ft'], ['["lift",4],["lay",4]', `["lift",${40 / 10.76391}],["lay",${40 / 10.76391}]`], ['["pwall",24]', `["pwall",${256 / 10.76391}]`]]) s = s.replaceAll(x, y);
  return freeze(JSON.parse(s));
}
export const make = from;
