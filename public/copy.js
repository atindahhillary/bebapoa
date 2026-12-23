// BebaPoa voice: warm, proudly Nairobi, light Sheng, never fake numbers.
// Levers: loss aversion (what DIY costs), progress (next shop is only +KES 80),
// personalisation (name, time, your own savings), seasonality, and playful identity.

export const HOOKS = [
  { h: 'Errands zimeisha 😮‍💨', p: 'One runner hits every shop. You collect at one spot.' },
  { h: '5 shops. 1 rider. 0 stress.', p: 'One trip fee, however many shops you add.' },
  { h: 'Your time > Nairobi traffic', p: 'Skip the matatu hustle. We beba, you chill.' },
  { h: 'Hustle smart, sio hard 💅🏾', p: 'Save fare, save time, save your Saturday.' },
];

export function greeting(name) {
  const h = new Date().getHours();
  const hi = h < 12 ? 'Habari ya asubuhi' : h < 17 ? 'Sasa' : 'Niaje, jioni poa';
  return name ? `${hi}, ${name} 👋` : `${hi} 👋`;
}

// Month-based campaign. Index 0 = January.
export const SEASONS = [
  { tag: 'Back to school', hook: 'Back to school, bila stress 🎒', p: 'Uniforms, books and supplies from town — one trip.' },
  { tag: "Valentine's", hook: 'Love, delivered to one spot 💘', p: 'Flowers, cake and a surprise — we gather, you show up.' },
  { tag: 'Easter & rains', hook: 'Rains are here. Stay dry, we run ☔', p: 'Umbrellas, gumboots and your Easter shopping in one go.' },
  { tag: 'Rainy season', hook: 'Mvua ikinyesha, we still beba 🌧️', p: "Don't get rained on. Collect everything at one hub." },
  { tag: "Mother's Day", hook: "Mum deserves a whole vibe 💐", p: 'Build a surprise from many shops in minutes.' },
  { tag: "Father's Day", hook: 'Big up Dad 👔', p: 'From Luthuli gadgets to a cake — one order.' },
  { tag: 'Mid-year', hook: 'Mid-year reset, sorted ✨', p: 'Restock the house without losing your weekend.' },
  { tag: 'Back to school', hook: 'Term 3 loading… 📚', p: 'School shopping without the town marathon.' },
  { tag: 'Graduation season', hook: 'Grad szn 🎓', p: 'Flowers, gifts and outfits — one trip, one hub.' },
  { tag: 'Mashujaa', hook: 'Be the hero of your errands 🦸🏾', p: 'Holiday plans? Let one runner handle town.' },
  { tag: 'Short rains', hook: 'Short rains, short errands ☔', p: 'Order from five shops, collect at one spot.' },
  { tag: 'Christmas', hook: 'Christmas errands? Sorted 🎄', p: 'Gifts, nyama and new outfits — skip the December crowds.' },
];
export const season = (d = new Date()) => SEASONS[d.getMonth()];

export const STATUS_COPY = {
  placed: ['💳', 'Almost there — lipa na M-Pesa', 'Your order is saved. Pay to send it to the shops.'],
  paid: ['🧑🏾‍🍳', 'Shops are packing your stuff', 'Sellers got your order on WhatsApp. Relax.'],
  collecting: ['🏍️', 'Runner ameshika road', 'One trip, every shop. Track it live below.'],
  at_hub: ['📍', 'Ready! Come through 🎉', 'Everything is waiting at your hub.'],
  picked_up: ['🥳', 'Errand sorted. Uko sawa!', 'Thanks for choosing BebaPoa. Same time next week?'],
};

// What doing the errand yourself roughly costs: matatu/boda fare + time lost.
export const diyCost = shops => 400 + 300 * shops;
