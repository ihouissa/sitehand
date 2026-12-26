// Made-up company, clients and house. Every speed, rate and price is OUR OWN EXAMPLE, not a trade average. The user must change them.
const S = {
  us: {
    key: 'us', place: 'United States', cur: '$', code: 'US$', locale: 'en-US', len: 'ft', area: 'sq ft', vol: 'gal', baseWord: 'Baseboards',
    door: { w: 3, h: 7 }, window: { w: 3, h: 4 }, windowFrameArea: 6, baseHeight: 0.45,
    rates: { walls: { value: 160 }, ceiling: { value: 130 }, base: { value: 55 }, doors: { value: 0.7 }, windows: { value: 0.5 } },
    coverage: { value: 400 }, setupHours: 1, spare: 0.1, charge: 65, cost: 38, sundries: 60, markup: 0.15,
    tax: { name: 'Sales tax', rate: 0, note: 'Rules differ by state. Ask your accountant.' }, crew: 2, day: 8,
    products: {
      wall: { name: 'Wall paint, low sheen', cans: [{ size: 1, price: 55, main: true }, { size: 5, price: 250 }] },
      ceiling: { name: 'Ceiling paint, flat', cans: [{ size: 1, price: 38, main: true }, { size: 5, price: 170 }] },
      trim: { name: 'Trim paint, semi-gloss', cans: [{ size: 0.25, price: 24 }, { size: 1, price: 62, main: true }] },
      stain: { name: 'Stain-blocking primer', cans: [{ size: 0.25, price: 18, main: true }, { size: 1, price: 48 }] },
    },
  },
  nz: {
    key: 'nz', place: 'New Zealand', cur: '$', code: 'NZ$', locale: 'en-NZ', len: 'm', area: 'm²', vol: 'L', baseWord: 'Skirting boards',
    door: { w: 0.9, h: 2.1 }, window: { w: 0.9, h: 1.2 }, windowFrameArea: 0.55, baseHeight: 0.14,
    rates: { walls: { value: 15 }, ceiling: { value: 12 }, base: { value: 17 }, doors: { value: 0.7 }, windows: { value: 0.5 } },
    coverage: { value: 11 }, setupHours: 1, spare: 0.1, charge: 70, cost: 45, sundries: 80, markup: 0.15,
    tax: { name: 'GST', rate: 0.15, note: '' }, crew: 2, day: 8,
    products: {
      wall: { name: 'Wall paint, low sheen', cans: [{ size: 1, price: 48 }, { size: 4, price: 120, main: true }, { size: 10, price: 260 }] },
      ceiling: { name: 'Ceiling paint, flat', cans: [{ size: 1, price: 40 }, { size: 4, price: 95, main: true }, { size: 10, price: 200 }] },
      trim: { name: 'Trim paint, semi-gloss', cans: [{ size: 1, price: 52 }, { size: 4, price: 135, main: true }] },
      stain: { name: 'Stain-blocking primer', cans: [{ size: 1, price: 45, main: true }, { size: 4, price: 130 }] },
    },
  },
};
export const settings = (k) => ({ ...structuredClone(S[k]), productFor: { walls: 'wall', ceiling: 'ceiling', base: 'trim', doors: 'trim', windows: 'trim' } });
export const company = 'Sample Painting Co.';
export const client = {
  us: { name: 'Dana Whitlock', first: 'Dana', where: '14 Alder Court, Fernbrook', year: 1962 },
  nz: { name: 'Hana Walker', first: 'Hana', where: '14 Rata Lane, Fernbrook', year: 1962 },
};
export const others = [['The Reed family', 'Sent 3 days ago. Opened yesterday'], ['Example Dental', 'Sent last week. Not opened']];

const it = (surface, coats, colour, state = 'on', o = {}) => ({ surface, coats, colour, state, ...o });
export const sampleRooms = (k) => {
  const us = k === 'us', d = (a, b) => (us ? a : b), base = d('baseboards', 'skirting');
  return [
    { id: 'living', name: 'Living room', photo: 'living', l: d(18, 5.5), w: d(14, 4.3), h: d(9, 2.7), doors: 1, windows: 2, prep: 1.5, prepWhy: 'Fill nail holes, sand',
      said: `Living room. ${d('Eighteen by fourteen, nine foot ceiling', 'Five and a half by four point three, two point seven high')}. One door, two windows. Walls two coats of warm white, ceiling one coat, ${base} two coats. Lots of nail holes, say an hour and a half of filling. The window frames look a bit tired.`,
      items: [it('walls', 2, 'Warm white'), it('ceiling', 1, 'White'), it('base', 2, 'White'), it('windows', 2, 'White', 'ask', { ask: 'Paint the window frames?', said: 'The window frames look a bit tired.' })] },
    { id: 'hall', name: 'Hallway', photo: 'hall', l: d(14, 4.2), w: d(4, 1.2), h: null, doors: 4, windows: 0, prep: 0.5, prepWhy: 'Scuff marks, light sand',
      said: `Hallway. ${d('Fourteen by four', 'Four point two by one point two')}, four doors. Walls two coats, same warm white. ${d('Baseboards', 'Skirting')} two coats. The client may want the doors done too, so price that as an extra. Half an hour for the scuff marks.`,
      items: [it('walls', 2, 'Warm white'), it('base', 2, 'White'), it('doors', 2, 'White', 'extra')] },
    { id: 'bed', name: 'Main bedroom', photo: 'bed', l: d(13, 4), w: d(12, 3.6), h: d(9, 2.7), doors: 1, windows: 1, prep: 1, prepWhy: 'Scrape the water stain',
      said: `Main bedroom. ${d('Thirteen by twelve, nine foot', 'Four by three point six, two point seven high')}. One door, one window. Walls two coats, soft green. There is an old water stain on the ceiling, so seal that first, then two coats. The leak is fixed. One hour to scrape it. Leave the ${base}.`,
      items: [it('walls', 2, 'Soft green'), it('ceiling', 2, 'White', 'on', { stain: d(10, 1) })] },
  ].map((r) => ({ ...r, status: 'draft' }));
};
