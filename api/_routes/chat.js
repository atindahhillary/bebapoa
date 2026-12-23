// Web simulator for the WhatsApp bot: same brain, replies returned instead of sent.
import { handle } from '../_bot.js';
import * as store from '../_store.js';

const DEMO_PHONE = '254700000999'; // simulator orders use a demo number, never a real customer

export async function POST(req) {
  const { sid, text } = (await req.json().catch(() => null)) || {};
  if (!/^[a-z0-9]{6,20}$/.test(sid || '') || typeof text !== 'string' || text.length > 500) {
    return Response.json({ error: 'Bad request' }, { status: 400 });
  }
  const key = 'sim:' + sid;
  const { session, replies } = await handle({ from: 'sim-' + sid, phone: DEMO_PHONE, text }, (await store.get(key)) || {});
  await store.set(key, session);
  return Response.json({ replies });
}
