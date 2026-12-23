import { ITEMS, HUBS, SHOPS, RUNNERS, quote, kes, mapLink, normPhone, APP } from '../public/core.js';
import * as store from './_store.js';
import { sendText } from './_wa.js';
import { stkPush } from './_mpesa.js';

// ---- pure logic (unit-tested) ----

export function buildOrder({ name, phone, lines, hubId }, id = newId()) {
  const p = normPhone(phone);
  if (!String(name || '').trim()) return { error: 'Name is required' };
  if (!p) return { error: 'Enter a valid Kenyan phone number (07xx / 01xx / 2547xx)' };
  if (!HUBS.some(h => h.id === hubId)) return { error: 'Pick a collection hub' };
  if (!Array.isArray(lines) || !lines.length || lines.length > 30) return { error: 'Add 1–30 items' };
  const clean = [];
  for (const l of lines) {
    const qty = Number(l.qty);
    if (!ITEMS[l.itemId] || !Number.isInteger(qty) || qty < 1 || qty > 50) return { error: `Bad item line: ${l.itemId}` };
    const prev = clean.find(c => c.itemId === l.itemId);
    prev ? (prev.qty += qty) : clean.push({ itemId: l.itemId, qty });
  }
  const shops = Object.fromEntries(clean.map(l => [ITEMS[l.itemId].shopId, 'pending']));
  return {
    order: {
      id, createdAt: new Date().toISOString(), customer: { name: String(name).trim().slice(0, 60), phone: p },
      lines: clean, hubId, quote: quote(clean), status: 'placed', shops, runner: null,
    },
  };
}

// Returns an error string, or null after mutating the order.
export function applyAction(o, action, arg) {
  const allCollected = () => Object.values(o.shops).every(s => s === 'collected');
  switch (action) {
    case 'pay':
      if (o.status !== 'placed') return 'Already paid';
      o.status = 'paid'; return null;
    case 'ready':
      if (!(arg in o.shops)) return 'Shop not in this order';
      if (o.shops[arg] !== 'pending') return 'Already marked';
      o.shops[arg] = 'ready'; return null;
    case 'accept':
      if (o.status !== 'paid') return o.runner ? 'Already taken by another runner' : 'Waiting for payment';
      if (!RUNNERS.some(r => r.id === arg)) return 'Unknown runner';
      o.runner = arg; o.status = 'collecting'; return null;
    case 'collected':
      if (o.status !== 'collecting') return 'Accept the job first';
      if (o.shops[arg] !== 'ready') return 'Shop has not marked items ready';
      o.shops[arg] = 'collected'; return null;
    case 'at_hub':
      if (o.status !== 'collecting' || !allCollected()) return 'Collect from every shop first';
      o.status = 'at_hub'; return null;
    case 'picked_up':
      if (o.status !== 'at_hub') return 'Not at the hub yet';
      o.status = 'picked_up'; return null;
    default:
      return 'Unknown action';
  }
}

export function summary(o) {
  const hub = HUBS.find(h => h.id === o.hubId);
  const items = o.lines.map(l => `• ${l.qty} x ${ITEMS[l.itemId].name}`).join('\n');
  return `${o.id}\n${items}\nTotal: ${kes(o.quote.total)}\nCollect at: ${hub.name}`;
}

// Hides customer phones in public listings.
export const publicView = o => ({ ...o, customer: { name: o.customer.name, phone: o.customer.phone.replace(/\d{4}(\d{3})$/, '****$1') } });

function newId() {
  return 'BP-' + Math.random().toString(36).slice(2, 7).toUpperCase();
}

// ---- persistence + WhatsApp notifications ----

export const placedMsg = o =>
  `Asante ${o.customer.name}! 🛍️ Order received.\n${summary(o)}\n\nPay ${kes(o.quote.total)} via M-Pesa Till ${APP.till}, ref ${o.id}. We'll ping you when it's at the hub.`;

export async function createOrder(input, { notifyCustomer = true } = {}) {
  const r = buildOrder(input);
  if (r.error) return r;
  await store.set('order:' + r.order.id, r.order);
  await store.push('orders', r.order.id);
  const o = r.order;
  if (notifyCustomer) await sendText(o.customer.phone, placedMsg(o));
  for (const shopId of Object.keys(o.shops)) {
    const shop = SHOPS.find(s => s.id === shopId);
    const mine = o.lines.filter(l => ITEMS[l.itemId].shopId === shopId).map(l => `• ${l.qty} x ${ITEMS[l.itemId].name}`).join('\n');
    await sendText(shop.phone, `New ${APP.name} order ${o.id} for ${shop.name}:\n${mine}\nPack it and reply: READY ${o.id}`);
  }
  return r;
}

export async function getOrder(id) {
  return store.get('order:' + String(id || '').toUpperCase().trim());
}

export async function listOrders() {
  const ids = await store.list('orders');
  return (await Promise.all(ids.map(id => store.get('order:' + id)))).filter(Boolean);
}

// Sends the M-Pesa STK prompt for an order. Callers check mpesaReady() first.
// Returns { order } or { error, status } (HTTP-style status for the web route).
export async function requestPayment(id, phone) {
  const o = await getOrder(id);
  if (!o) return { error: 'Order not found', status: 404 };
  if (o.status !== 'placed') return { error: 'Already paid', status: 400 };
  if (o.mpesa?.status === 'pending' && Date.now() - o.mpesa.at < 30e3) return { error: 'Prompt already sent — check your phone', status: 429 };
  const payer = phone ? normPhone(phone) : o.customer.phone;
  if (!payer) return { error: 'Enter a valid Safaricom number', status: 400 };
  const base = process.env.PUBLIC_URL.replace(/\/$/, '');
  const r = await stkPush({ phone: payer, amount: o.quote.total, ref: o.id, callbackUrl: `${base}/api/mpesacb?k=${encodeURIComponent(process.env.MPESA_CALLBACK_SECRET)}` });
  if (r.error) return { error: r.error, status: 502 };
  o.mpesa = { checkoutId: r.checkoutId, status: 'pending', at: Date.now() };
  await store.set('order:' + o.id, o);
  await store.set('mpesa:' + r.checkoutId, o.id);
  return { order: o };
}

export async function act(id, action, arg) {
  const o = await getOrder(id);
  if (!o) return { error: 'Order not found' };
  const err = applyAction(o, action, arg);
  if (err) return { error: err };
  await store.set('order:' + o.id, o);
  const hub = HUBS.find(h => h.id === o.hubId);
  if (action === 'pay') {
    await sendText(o.customer.phone, `✅ Malipo yamefika! We received ${kes(o.quote.total)} for ${o.id}. Shops are packing — we'll ping you when it's at ${hub.name}.`);
    for (const r of RUNNERS) await sendText(r.phone, `🏍️ New errand ${o.id}: ${Object.keys(o.shops).length} shop(s) → ${hub.name}. Earn ${kes(o.quote.runnerPayout)}. Reply ACCEPT ${o.id}`);
  }
  if (action === 'at_hub') {
    await sendText(o.customer.phone, `✅ ${o.id} is ready at ${hub.name}.\nContact: ${hub.contact} (+${hub.phone})\nHours: ${hub.hours}\nMap: ${mapLink(hub)}`);
  }
  return { order: o };
}
