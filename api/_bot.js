// WhatsApp conversation brain for customers, sellers and runners.
// handle() returns the replies; the caller sends them (real WhatsApp or the web simulator).
import { SHOPS, HUBS, ITEMS, RUNNERS, STATUS, APP, quote, kes, mapLink } from '../public/core.js';
import { createOrder, getOrder, act, placedMsg } from './_orders.js';

const MENU = `Karibu ${APP.name}! 👋 ${APP.tagline}\n\n1️⃣ Order from many shops\n2️⃣ Track an order\n3️⃣ Collection hubs near you\n4️⃣ Sell on ${APP.name}\n5️⃣ Become a runner\n\nReply with a number. Send 0 anytime for this menu.`;

const CATALOG = SHOPS.map(s => `*${s.name}* (${s.area})\n` + s.items.map(i => `${i.id} ${i.name} – ${kes(i.price)}`).join('\n')).join('\n\n')
  + `\n\nReply with codes and quantities, e.g. *L1x2, M2, B1x3*`;

const HUB_LIST = HUBS.map((h, i) => `${i + 1}. ${h.name} – ${h.hours}`).join('\n');

const HUB_DETAILS = HUBS.map(h => `📍 *${h.name}*\nContact: ${h.contact} (+${h.phone})\n${h.hours}\n${mapLink(h)}`).join('\n\n');

export function parseCart(text) {
  const lines = [];
  for (const [, code, qty] of String(text).toUpperCase().matchAll(/\b([A-Z]\d)\s*(?:X\s*(\d{1,2}))?\b/g)) {
    if (ITEMS[code]) lines.push({ itemId: code, qty: Number(qty || 1) });
  }
  return lines;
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
  if ((m = up.match(/^(ACCEPT|HUB)\s+(BP-\w+)$/)) || (m = up.match(/^(GOT)\s+(BP-\w+)\s+([A-Z])$/))) {
    if (!runner) return done('This command is for registered runners.');
    const [, cmd, id, shopId] = m;
    const r = await act(id, { ACCEPT: 'accept', HUB: 'at_hub', GOT: 'collected' }[cmd], cmd === 'ACCEPT' ? runner.id : shopId);
    if (r.error) return done(`⚠️ ${r.error}`);
    if (cmd === 'ACCEPT') {
      const stops = Object.keys(r.order.shops).map(id => SHOPS.find(s => s.id === id)).map(s => `• ${s.id}: ${s.name}, ${s.area} ${mapLink(s)}`).join('\n');
      const hub = HUBS.find(h => h.id === r.order.hubId);
      return done(`Job ${id} is yours 🏍️\nStops:\n${stops}\nDrop at: ${hub.name} ${mapLink(hub)}\nAfter each shop reply GOT ${id} <shop letter>. At the hub reply HUB ${id}.`);
    }
    return done(`✅ Updated ${id}: ${STATUS[r.order.status]}`);
  }
  if ((m = up.match(/^(?:TRACK\s+)?(BP-\w+)$/))) {
    const o = await getOrder(m[1]);
    return done(o ? statusMsg(o) : 'Order not found. Check the ID, e.g. BP-AB12C');
  }

  if (!session.step || /^(0|HI|HELLO|HEY|MENU|SASA|NIAJE|MAMBO|START)$/i.test(t)) return done(MENU, { step: 'menu' });

  switch (session.step) {
    case 'menu':
      if (t === '1') return done(['🛒 Pick from any shops — one runner collects everything:', CATALOG], { step: 'items' });
      if (t === '2') return done('Send your order ID, e.g. BP-AB12C');
      if (t === '3') return done(HUB_DETAILS);
      if (t === '4') return done(`Sell on ${APP.name}: list your shop free, pay only 3% per sale. Orders arrive here on WhatsApp — reply READY when packed. Register: ${process.env.PUBLIC_URL || ''}/#seller`);
      if (t === '5') return done(`Runners earn per errand (multi-shop trips pay more) and get paid via M-Pesa daily. Register: ${process.env.PUBLIC_URL || ''}/#runner`);
      return done(MENU);
    case 'items': {
      const lines = parseCart(t);
      if (!lines.length) return done('I could not read any item codes 🤔 Try e.g. *L1x2, M2*');
      const q = quote(lines);
      const list = lines.map(l => `• ${l.qty} x ${ITEMS[l.itemId].name}`).join('\n');
      return done(`${list}\nGoods: ${kes(q.goods)} from ${q.shops} shop(s)\n\nWhere will you collect?\n${HUB_LIST}\n\nReply with the hub number.`, { step: 'hub', lines });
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
      return done(placedMsg(r.order), { step: 'menu' });
    }
    default:
      return done(MENU, { step: 'menu' });
  }
}
