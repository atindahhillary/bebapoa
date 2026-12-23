// WhatsApp conversation brain for customers, sellers and runners.
// handle() returns the replies; the caller sends them (real WhatsApp or the web simulator).
import { SHOPS, HUBS, ITEMS, RUNNERS, STATUS, APP, SECTORS, sectorShops, quote, kes, mapLink } from '../public/core.js';
import { createOrder, getOrder, act, placedMsg, requestPayment, summary } from './_orders.js';
import { mpesaReady } from './_mpesa.js';

const MENU = `Niaje! 👋 Karibu ${APP.name} — errands zimeisha.\n${APP.tagline}\n\n1️⃣ Shop from many shops\n2️⃣ Track an order\n3️⃣ Collection hubs near you\n4️⃣ Sell on ${APP.name}\n5️⃣ Become a runner\n\nReply with a number. Send 0 anytime for this menu.`;

// Sectors that have shops open this month (seasonal pop-ups come and go).
const liveSectors = () => SECTORS.filter(x => sectorShops(x.id).length);
const sectorMenu = () => '🛒 What are we getting today? Pick a category:\n\n' + liveSectors().map((x, i) => `${i + 1}. ${x.emoji} ${x.name}`).join('\n')
  + '\n\nMix as many shops as you like — one runner collects everything. Send *DONE* when your cart is ready.';
const sectorList = sec => sectorShops(sec.id).map(s => `*${s.emoji} ${s.name}* (${s.area})\n` + s.items.map(i => `${i.id} ${i.name} – ${kes(i.price)}${i.forWho ? ` _(${i.forWho})_` : ''}`).join('\n')).join('\n\n')
  + `\n\nReply with codes & quantities, e.g. *${sectorShops(sec.id)[0].items[0].id}x2*. Send 0 for the main menu, or another category number.`;
const cartSummary = lines => { const q = quote(lines); return `🛒 Cart: ${lines.reduce((t, l) => t + l.qty, 0)} item(s) from ${q.shops} shop(s) · ${kes(q.goods)}`; };

const HUB_LIST = HUBS.map((h, i) => `${i + 1}. ${h.name} – ${h.hours}`).join('\n');

const HUB_DETAILS = HUBS.map(h => `📍 *${h.name}*\nContact: ${h.contact} (+${h.phone})\n${h.hours}\n${mapLink(h)}`).join('\n\n');

export function parseCart(text) {
  const lines = [];
  for (const [, code, qty] of String(text).toUpperCase().matchAll(/\b([A-Z]{1,2}\d{1,2})\s*(?:X\s*(\d{1,2}))?\b/g)) {
    if (ITEMS[code]) lines.push({ itemId: code, qty: Number(qty || 1) });
  }
  return lines;
}

// Sends the STK prompt and says what to do next. Only for the order's own customer (no prompting strangers).
async function promptPay(o, from, phone) {
  if (!mpesaReady()) return `Pay ${kes(o.quote.total)} via M-Pesa Till ${APP.till}, account ${o.id}.`;
  if (from.startsWith('sim-')) return `🧪 This is the website demo chat, so no real M-Pesa prompt is sent. Pay for real orders on the site or on WhatsApp.`;
  if (from !== o.customer.phone) return 'Only the number that placed this order can request its M-Pesa prompt.';
  const r = await requestPayment(o.id, phone);
  if (r.error) return `⚠️ ${r.error}. Reply *PAY ${o.id}* to try again.`;
  return `📲 M-Pesa prompt sent for *${kes(o.quote.total)}* — enter your PIN on your phone. We'll confirm here once it's paid.\nNo prompt? Reply *PAY ${o.id}*. Paying from another line? Reply *PAY ${o.id} 07XXXXXXXX*.`;
}

const statusMsg = o => `${o.id}: ${STATUS[o.status]}\n` + Object.entries(o.shops).map(([id, st]) => `• ${SHOPS.find(s => s.id === id).name}: ${st}`).join('\n');

export async function handle({ from, phone = from, text }, session = {}) {
  const t = String(text || '').trim();
  const up = t.toUpperCase();
  const shop = SHOPS.find(s => s.phone === from);
  const runner = RUNNERS.find(r => r.phone === from);
  const done = (replies, next = session) => ({ session: next, replies: [].concat(replies) });
  let m;

  // Seller & runner commands work from any step.
  if ((m = up.match(/^READY\s+(BP-\w+)$/))) {
    if (!shop) return done('Only the shop on this order can mark it ready.');
    const r = await act(m[1], 'ready', shop.id);
    return done(r.error ? `⚠️ ${r.error}` : `👍 Marked ready. A runner will pick up ${m[1]} soon.`);
  }
  if ((m = up.match(/^(ACCEPT|HUB)\s+(BP-\w+)$/)) || (m = up.match(/^(GOT)\s+(BP-\w+)\s+([A-Z]{1,2})$/))) {
    if (!runner) return done('This command is for registered runners.');
    const [, cmd, id, shopId] = m;
    const r = await act(id, { ACCEPT: 'accept', HUB: 'at_hub', GOT: 'collected' }[cmd], cmd === 'ACCEPT' ? runner.id : shopId);
    if (r.error) return done(`⚠️ ${r.error}`);
    if (cmd === 'ACCEPT') {
      const stops = Object.keys(r.order.shops).map(id => SHOPS.find(s => s.id === id)).map(s => `• ${s.id}: ${s.name}, ${s.area} ${mapLink(s)}`).join('\n');
      const hub = HUBS.find(h => h.id === r.order.hubId);
      return done(`Job ${id} is yours 🏍️\nStops:\n${stops}\nDrop at: ${hub.name} ${mapLink(hub)}\nAfter each shop reply GOT ${id} <shop code>. At the hub reply HUB ${id}.`);
    }
    return done(`✅ Updated ${id}: ${STATUS[r.order.status]}`);
  }
  if ((m = up.match(/^(?:PAY|LIPA)\s+(BP-\w+)(?:\s+(\+?\d[\d ]{8,14}))?$/))) {
    const o = await getOrder(m[1]);
    return done(o ? await promptPay(o, from, m[2]) : 'Order not found. Check the ID, e.g. BP-AB12C');
  }
  if ((m = up.match(/^(?:TRACK\s+)?(BP-\w+)$/))) {
    const o = await getOrder(m[1]);
    return done(o ? statusMsg(o) : 'Order not found. Check the ID, e.g. BP-AB12C');
  }

  if (!session.step || /^(0|HI|HELLO|HEY|MENU|SASA|NIAJE|MAMBO|START)$/i.test(t)) return done(MENU, { step: 'menu' });

  switch (session.step) {
    case 'menu':
      if (t === '1') return done(sectorMenu(), { step: 'items', lines: [] });
      if (t === '2') return done('Send your order ID, e.g. BP-AB12C');
      if (t === '3') return done(HUB_DETAILS);
      if (t === '4') return done(`Sell on ${APP.name}: list your shop free, pay only 3% per sale. Orders arrive here on WhatsApp — reply READY when packed. Register: ${process.env.PUBLIC_URL || ''}/#seller`);
      if (t === '5') return done(`Runners earn per errand (multi-shop trips pay more) and get paid via M-Pesa daily. Register: ${process.env.PUBLIC_URL || ''}/#runner`);
      return done(MENU);
    case 'items': {
      const cart = session.lines || [];
      if (/^(DONE|CHECKOUT|MALIZA|NIMEMALIZA)$/.test(up)) {
        if (!cart.length) return done('Cart iko empty 🧺 Send item codes first, e.g. *L1x2*.');
        const list = cart.map(l => `• ${l.qty} x ${ITEMS[l.itemId].name}`).join('\n');
        return done(`${list}\n${cartSummary(cart)}\n\n📍 Where will you collect?\n${HUB_LIST}\n\nReply with the hub number.`, { ...session, step: 'hub' });
      }
      const sec = /^\d{1,2}$/.test(t) && liveSectors()[Number(t) - 1];
      if (sec) return done(sectorList(sec));
      const add = parseCart(t);
      if (!add.length) return done('Sijaelewa 🤔 Send item codes like *L1x2, M2*, a category number, or DONE.');
      const lines = cart.map(l => ({ ...l }));
      for (const a of add) { const prev = lines.find(l => l.itemId === a.itemId); prev ? (prev.qty += a.qty) : lines.push(a); }
      if (lines.length > 30) return done('Max 30 different items per errand. Send DONE to checkout.');
      const shops = quote(lines).shops;
      return done(`Added ✅ ${add.map(a => `${a.qty} x ${ITEMS[a.itemId].name}`).join(', ')}\n${cartSummary(lines)}\n${shops > 1 ? '💡 Still one runner, one trip.' : '➕ Add another shop for just KES 80 more.'}\n\nSend more codes, a category number, or *DONE* to checkout.`, { ...session, lines });
    }
    case 'hub': {
      const hub = HUBS[Number(t) - 1];
      if (!hub) return done(`Reply with a number 1–${HUBS.length}.`);
      return done('Great choice! What name should the hub use for your order?', { ...session, step: 'name', hubId: hub.id });
    }
    case 'name': {
      const name = t.slice(0, 60);
      const q = quote(session.lines);
      return done(`Confirm, ${name}:\nGoods ${kes(q.goods)}\nService fee ${kes(q.serviceFee)}\nRunner (${q.shops} shop/s) ${kes(q.runnerFee)}\nHub handling ${kes(q.hubFee)}\n*Total ${kes(q.total)}*\n\nReply YES to place the order or 0 to cancel.`, { ...session, step: 'confirm', name });
    }
    case 'confirm': {
      if (!/^(YES|Y|NDIO|SAWA|OK)$/i.test(t)) return done('Reply YES to confirm, or 0 to start again.');
      const r = await createOrder({ name: session.name, phone, lines: session.lines, hubId: session.hubId }, { notifyCustomer: false });
      if (r.error) return done(`⚠️ ${r.error}`, { step: 'menu' });
      if (!mpesaReady()) return done(placedMsg(r.order), { step: 'menu' });
      return done([`Asante ${r.order.customer.name}! 🛍️ Order received.\n${summary(r.order)}`, await promptPay(r.order, from)], { step: 'menu' });
    }
    default:
      return done(MENU, { step: 'menu' });
  }
}
