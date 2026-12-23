// Shared by the browser and the API: catalogue, collection hubs and pricing.
// shortcut: catalogue is seed data in code; move to the database once sellers self-onboard.

export const APP = { name: 'BebaPoa', tagline: 'Shop many shops. Collect at one spot.', till: '000000' };

export const HUBS = [
  { id: 'kencom', name: 'Kencom Hub (CBD)', lat: -1.2864, lng: 36.8250, contact: 'Wanjiku M.', phone: '254700000101', hours: 'Mon–Sat 7am–8pm' },
  { id: 'sarit', name: 'Sarit Hub (Westlands)', lat: -1.2606, lng: 36.8020, contact: 'Otieno K.', phone: '254700000102', hours: 'Mon–Sun 8am–9pm' },
  { id: 'prestige', name: 'Prestige Hub (Ngong Rd)', lat: -1.3005, lng: 36.7860, contact: 'Achieng O.', phone: '254700000103', hours: 'Mon–Sat 8am–8pm' },
  { id: 'gardencity', name: 'Garden City Hub (Thika Rd)', lat: -1.2322, lng: 36.8780, contact: 'Kiprono J.', phone: '254700000104', hours: 'Mon–Sun 9am–9pm' },
  { id: 'yaya', name: 'Yaya Hub (Kilimani)', lat: -1.2925, lng: 36.7875, contact: 'Njeri W.', phone: '254700000105', hours: 'Mon–Sat 8am–7pm' },
];

export const SHOPS = [
  { id: 'L', name: 'Luthuli Tech Spot', area: 'Luthuli Ave', lat: -1.2843, lng: 36.8275, phone: '254700000201',
    items: [['Phone charger (Type-C)', 650], ['Earphones', 450], ['Power bank 10,000mAh', 1800], ['HDMI cable', 500]] },
  { id: 'R', name: 'River Road Prints', area: 'River Road', lat: -1.2830, lng: 36.8290, phone: '254700000202',
    items: [['Business cards (100)', 1200], ['A4 flyers (50)', 1500], ['Rubber stamp', 900], ['Banner 2x1m', 2500]] },
  { id: 'B', name: 'Biashara Fabrics', area: 'Biashara St', lat: -1.2820, lng: 36.8230, phone: '254700000203',
    items: [['Kitenge (6 yards)', 1400], ['Maasai shuka', 800], ['Curtain fabric (m)', 600], ['Kikoi', 700]] },
  { id: 'M', name: 'Marikiti Fresh', area: 'Marikiti Market', lat: -1.2878, lng: 36.8305, phone: '254700000204',
    items: [['Sukuma wiki (bunch)', 30], ['Tomatoes (1kg)', 120], ['Onions (1kg)', 110], ['Avocado (5)', 150]] },
  { id: 'G', name: 'Gikomba Mitumba Plug', area: 'Gikomba', lat: -1.2840, lng: 36.8420, phone: '254700000205',
    items: [['Denim jacket', 900], ['Sneakers', 1500], ['Shirt', 400], ['Handbag', 700]] },
  { id: 'K', name: 'Kamukunji Hardware', area: 'Kamukunji', lat: -1.2860, lng: 36.8400, phone: '254700000206',
    items: [['Padlock', 450], ['Sufuria set', 2200], ['Jerrican 20L', 350], ['Extension cable', 750]] },
].map(s => ({ ...s, items: s.items.map(([name, price], i) => ({ id: `${s.id}${i + 1}`, name, price, shopId: s.id })) }));

export const RUNNERS = [
  { id: 'r1', name: 'Brian (boda)', phone: '254700000301' },
  { id: 'r2', name: 'Faith (walker, CBD)', phone: '254700000302' },
];

export const ITEMS = Object.fromEntries(SHOPS.flatMap(s => s.items).map(i => [i.id, i]));

// Revenue model. Every number here is a tunable business lever.
export const FEES = {
  serviceRate: 0.05, serviceMin: 50,   // customer pays 5% of goods (min KES 50)
  runnerBase: 150, runnerPerExtraShop: 80, // one runner trip covers every shop
  runnerPlatformCut: 0.15,              // platform keeps 15% of the runner fee
  sellerCommission: 0.03,               // seller pays 3% of goods sold
  hubFee: 30,                           // hub handling, paid by customer, split 50/50 with hub partner
};

export function quote(lines) {
  const goods = lines.reduce((t, l) => t + ITEMS[l.itemId].price * l.qty, 0);
  const shops = new Set(lines.map(l => ITEMS[l.itemId].shopId)).size;
  const serviceFee = Math.max(FEES.serviceMin, Math.round(goods * FEES.serviceRate));
  const runnerFee = shops ? FEES.runnerBase + FEES.runnerPerExtraShop * (shops - 1) : 0;
  const total = goods + serviceFee + runnerFee + FEES.hubFee;
  const runnerCut = Math.round(runnerFee * FEES.runnerPlatformCut);
  const sellerCommission = Math.round(goods * FEES.sellerCommission);
  const hubShare = FEES.hubFee / 2;
  return {
    goods, shops, serviceFee, runnerFee, hubFee: FEES.hubFee, total,
    runnerPayout: runnerFee - runnerCut,
    hubPayout: hubShare,
    sellerPayout: goods - sellerCommission,
    platformRevenue: serviceFee + runnerCut + sellerCommission + (FEES.hubFee - hubShare),
  };
}

export const STATUS = {
  placed: 'Placed – waiting for payment & shops',
  paid: 'Paid – shops preparing items',
  collecting: 'Runner collecting from shops',
  at_hub: 'Ready at collection hub',
  picked_up: 'Collected by customer',
};

export const kes = n => 'KES ' + Number(n).toLocaleString('en-KE');
export const mapLink = h => `https://maps.google.com/?q=${h.lat},${h.lng}`;
export const normPhone = p => {
  const d = String(p || '').replace(/\D/g, '');
  if (/^0[17]\d{8}$/.test(d)) return '254' + d.slice(1);
  if (/^254[17]\d{8}$/.test(d)) return d;
  return null;
};
