// One serverless function for every /api/* route, so in-memory demo data is shared
// between the web dashboards and the WhatsApp bot while the instance is warm.
import * as orders from './_routes/orders.js';
import * as whatsapp from './_routes/whatsapp.js';
import * as chat from './_routes/chat.js';
import * as mpesa from './_routes/mpesa.js';
import * as mpesacb from './_routes/mpesacb.js';

const routes = { orders, whatsapp, chat, mpesa, mpesacb };

async function dispatch(req) {
  const name = new URL(req.url).pathname.split('/').filter(Boolean).pop();
  const fn = routes[name]?.[req.method];
  if (!fn) return Response.json({ error: 'Not found' }, { status: 404 });
  try {
    return await fn(req);
  } catch (e) {
    console.error(e);
    return Response.json({ error: 'Server error' }, { status: 500 });
  }
}

export { dispatch as GET, dispatch as POST, dispatch as PATCH };
