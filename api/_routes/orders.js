import { createOrder, listOrders, getOrder, act, publicView } from '../_orders.js';
import { persistent } from '../_store.js';
import { waReady } from '../_wa.js';

const json = (data, status = 200) => Response.json(data, { status });

export async function GET(req) {
  const id = new URL(req.url).searchParams.get('id');
  if (id) {
    const o = await getOrder(id);
    return o ? json(publicView(o)) : json({ error: 'Order not found' }, 404);
  }
  return json({ orders: (await listOrders()).map(publicView), persistent, whatsapp: waReady() });
}

export async function POST(req) {
  const body = await req.json().catch(() => null);
  if (!body) return json({ error: 'Invalid JSON' }, 400);
  const r = await createOrder(body);
  return r.error ? json(r, 400) : json(publicView(r.order), 201);
}

// shortcut: dashboard actions are not authenticated and 'pay' is a manual button.
// Before real money: add phone OTP login per role and an M-Pesa Daraja STK/C2B callback that calls act(id,'pay').
export async function PATCH(req) {
  const { id, action, arg } = (await req.json().catch(() => null)) || {};
  const r = await act(id, action, arg);
  return r.error ? json(r, 400) : json(publicView(r.order));
}
