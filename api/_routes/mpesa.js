// POST /api/mpesa {id, phone?}  → sends the STK prompt for an order's total.
// GET  /api/mpesa?id=BP-XXXXX   → payment status (asks Safaricom directly while pending).
import { getOrder, act } from '../_orders.js';
import { normPhone } from '../../public/core.js';
import * as store from '../_store.js';
import { mpesaReady, stkPush, stkQuery } from '../_mpesa.js';

const json = (data, status = 200) => Response.json(data, { status });
const view = o => ({ status: o.status === 'placed' ? (o.mpesa?.status || 'unpaid') : 'paid', message: o.mpesa?.message || null, receipt: o.mpesa?.receipt || null });

export async function POST(req) {
  if (!mpesaReady()) return json({ error: 'M-Pesa is not set up yet', demo: true }, 503);
  const { id, phone } = (await req.json().catch(() => null)) || {};
  const o = await getOrder(id);
  if (!o) return json({ error: 'Order not found' }, 404);
  if (o.status !== 'placed') return json({ error: 'Already paid' }, 400);
  if (o.mpesa?.status === 'pending' && Date.now() - o.mpesa.at < 30e3) return json({ error: 'Prompt already sent — check your phone' }, 429);
  const payer = phone ? normPhone(phone) : o.customer.phone;
  if (!payer) return json({ error: 'Enter a valid Safaricom number' }, 400);
  const base = process.env.PUBLIC_URL || new URL(req.url).origin;
  const r = await stkPush({ phone: payer, amount: o.quote.total, ref: o.id, callbackUrl: `${base}/api/mpesacb?k=${encodeURIComponent(process.env.MPESA_CALLBACK_SECRET)}` });
  if (r.error) return json({ error: r.error }, 502);
  o.mpesa = { checkoutId: r.checkoutId, status: 'pending', at: Date.now() };
  await store.set('order:' + o.id, o);
  await store.set('mpesa:' + r.checkoutId, o.id);
  return json(view(o));
}

export async function GET(req) {
  const o = await getOrder(new URL(req.url).searchParams.get('id'));
  if (!o) return json({ error: 'Order not found' }, 404);
  // Callback may land on another serverless instance or be late: confirm with Safaricom ourselves.
  if (o.status === 'placed' && o.mpesa?.status === 'pending' && mpesaReady() && Date.now() - o.mpesa.at > 8e3) {
    const q = await stkQuery(o.mpesa.checkoutId).catch(() => ({ status: 'pending' }));
    if (q.status === 'paid') return json(view((await act(o.id, 'pay')).order || o));
    if (q.status === 'failed') { o.mpesa = { ...o.mpesa, status: 'failed', message: q.message }; await store.set('order:' + o.id, o); }
  }
  return json(view(o));
}
