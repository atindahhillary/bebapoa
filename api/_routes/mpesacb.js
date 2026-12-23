// Safaricom STK callback. Daraja does not sign callbacks, so the URL carries a secret
// only we and Safaricom know, and the paid amount must cover the order total.
import { timingSafeEqual } from 'node:crypto';
import { getOrder, act } from '../_orders.js';
import * as store from '../_store.js';
import { parseCallback } from '../_mpesa.js';

const ack = () => Response.json({ ResultCode: 0, ResultDesc: 'Accepted' });
const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function POST(req) {
  const secret = process.env.MPESA_CALLBACK_SECRET || '';
  if (!secret || !same(new URL(req.url).searchParams.get('k') || '', secret)) return Response.json({ error: 'Forbidden' }, { status: 403 });
  const cb = parseCallback(await req.json().catch(() => null));
  if (!cb) return ack();
  const o = await getOrder(await store.get('mpesa:' + cb.checkoutId));
  if (!o || o.status !== 'placed' || o.mpesa?.checkoutId !== cb.checkoutId) return ack();
  if (cb.ok && cb.amount >= Math.ceil(o.quote.total)) {
    const r = await act(o.id, 'pay');
    if (r.order) { r.order.mpesa = { ...o.mpesa, status: 'paid', receipt: cb.receipt }; await store.set('order:' + o.id, r.order); }
  } else {
    o.mpesa = { ...o.mpesa, status: 'failed', message: cb.ok ? 'Amount did not match' : cb.message };
    await store.set('order:' + o.id, o);
  }
  return ack();
}
