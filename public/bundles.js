// Ready-made bundles: one tap adds every item to the cart. Item ids come from core.js SHOPS.
import { ITEMS, quote } from './core.js';
import { diyCost } from './copy.js';

// Time of day (device clock, Nairobi users): the matching one is shown first.
export const TIME_BUNDLES = [
  { id: 'asubuhi', from: 5, to: 11, img: 'breakfast', tag: '☀️ Morning', name: 'Asubuhi Kickstart', hook: 'Chai iko, mkate iko. Morning sorted.', items: { GR6: 2, GR5: 2, GR2: 1, FP5: 1 } },
  { id: 'lunch', from: 11, to: 16, img: 'lunch', tag: '🌤️ Afternoon', name: 'Lunch Hustle Pack', hook: 'Cook once, eat twice. Ingredients in one go.', items: { GR4: 1, FP2: 1, FP3: 1, BF4: 1 } },
  { id: 'supper', from: 16, to: 21, img: 'dinner', tag: '🌆 Evening', name: 'Supper Sorted', hook: 'Ugali, sukuma, nyama. Kesho ni Kesho.', items: { GR1: 1, FP1: 2, BF1: 1, FP2: 1 } },
  { id: 'usiku', from: 21, to: 29, img: 'night', tag: '🌙 Late night', name: 'Usiku Restock', hook: 'Order tonight, runner starts 7am. Wake up ready.', items: { GR6: 1, GR5: 2, RX1: 1, EL1: 1 } },
];

// Seasons (month 0 = Jan): shown only while in season.
export const SEASON_BUNDLES = [
  { id: 'xmas', months: [10, 11], img: 'xmas', tag: '🎄 Christmas', name: 'Upcountry Christmas Pack', hook: 'Shopping for shags done before the matatu rush.', items: { XM6: 1, XM3: 1, XM4: 1, XM5: 1 } },
  { id: 'school', months: [0, 4, 7, 8], img: 'school', tag: '🎒 Back to school', name: 'Back-to-School Box', hook: 'Uniform, books, shoes. One runner, zero queues.', items: { BS1: 1, BS2: 1, BS3: 1, SC6: 1 } },
  { id: 'val', months: [1], img: 'gifts', tag: '❤️ Valentine’s', name: 'Valentine Surprise', hook: 'Roses + chocolate, delivered to the hub. You take the credit.', items: { VA1: 1, VA5: 1, VA3: 1 } },
  { id: 'longrains', months: [2, 3, 4], img: 'rain', tag: '🌧️ Long rains', name: 'Long Rains Ready', hook: 'Mvua inakuja. Stay dry, stay moving.', items: { LR1: 1, LR2: 1, LR3: 1 } },
  { id: 'shortrains', months: [9, 10, 11], img: 'rain', tag: '🌦️ Short rains', name: 'Short Rains Kit', hook: 'Umbrella, gumboots, torch. Sorted before the downpour.', items: { SR1: 1, SR2: 1, SR3: 1 } },
  { id: 'exams', months: [9, 10], img: 'office', tag: '📝 Exam season', name: 'KCSE/KPSEA Exam Kit', hook: 'Calculator, maths set, revision. Go get that A.', items: { EX1: 1, EX2: 1, EX3: 1 } },
];

// Emergencies: always available, ordered by urgency.
export const SOS_BUNDLES = [
  { id: 'baby', img: 'babysos', tag: '🍼 Baby SOS', name: 'Diapers Zimeisha', hook: 'Diapers, wipes, formula. No 10pm panic run.', items: { BB1: 1, BB2: 1, BB3: 1 } },
  { id: 'flu', img: 'flu', tag: '🤒 Homa kit', name: 'Flu & Fever Kit', hook: 'Paracetamol, ORS, thermometer. Rest, we run.', items: { RX1: 1, RX2: 1, RX4: 1 } },
  { id: 'gas', img: 'home', tag: '🔥 Gas imeisha', name: 'Gas Refill Rescue', hook: '6 kg refill + regulator. Dinner stays on.', items: { GS1: 1, GS4: 1 } },
  { id: 'blackout', img: 'blackout', tag: '🔦 Stima imepotea', name: 'Blackout Kit', hook: 'Rechargeable bulb + power bank. KPLC can’t stop you.', items: { EL5: 2, EL2: 1 } },
  { id: 'phone', img: 'charger', tag: '📱 Phone imekufa', name: 'Phone Rescue', hook: 'Charger, power bank, screen guard. Stay on M-Pesa.', items: { EL1: 1, EL2: 1, PH1: 1 } },
  { id: 'guests', img: 'guests', tag: '🎉 Wageni wamefika', name: 'Surprise Guests Pack', hook: 'Soda, mkate, chai things. Host like a pro.', items: { WD4: 1, GR6: 2, GR5: 3, GR2: 1, FP5: 1 } },
];

export const timeBundle = (h = new Date().getHours()) => TIME_BUNDLES.find(b => (h < 5 ? h + 24 : h) >= b.from && (h < 5 ? h + 24 : h) < b.to);
export const seasonBundles = (m = new Date().getMonth()) => SEASON_BUNDLES.filter(b => b.months.includes(m));

export function priceBundle(b) {
  const lines = Object.entries(b.items).filter(([id]) => ITEMS[id]).map(([itemId, qty]) => ({ itemId, qty }));
  const q = quote(lines);
  return { lines, goods: q.goods, total: q.total, shops: q.shops, diy: q.goods + diyCost(q.shops), count: lines.reduce((t, l) => t + l.qty, 0) };
}
