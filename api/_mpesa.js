// Safaricom Daraja: Lipa na M-Pesa Online (STK Push) + status query.
// Env: MPESA_CONSUMER_KEY, MPESA_CONSUMER_SECRET, MPESA_SHORTCODE, MPESA_PASSKEY, MPESA_CALLBACK_SECRET,
// PUBLIC_URL (callback base; never taken from the request, so the secret can't be sent elsewhere),
// optional MPESA_ENV=production (default sandbox), MPESA_TILL (Buy Goods: shortcode = store number, till = PartyB).
const env = () => process.env;
const host = () => (env().MPESA_ENV === 'production' ? 'https://api.safaricom.co.ke' : 'https://sandbox.safaricom.co.ke');

export const mpesaReady = () =>
  ['MPESA_CONSUMER_KEY', 'MPESA_CONSUMER_SECRET', 'MPESA_SHORTCODE', 'MPESA_PASSKEY', 'MPESA_CALLBACK_SECRET', 'PUBLIC_URL'].every(k => env()[k]);

const tok = globalThis.__bpMpesaTok ??= { value: null, until: 0 };
async function token() {
  if (tok.value && Date.now() < tok.until) return tok.value;
  const basic = Buffer.from(`${env().MPESA_CONSUMER_KEY}:${env().MPESA_CONSUMER_SECRET}`).toString('base64');
  const r = await fetch(host() + '/oauth/v1/generate?grant_type=client_credentials', { headers: { Authorization: 'Basic ' + basic } });
  if (!r.ok) throw new Error('M-Pesa auth failed: ' + r.status);
  const j = await r.json();
  tok.value = j.access_token;
  tok.until = Date.now() + (Number(j.expires_in || 3599) - 60) * 1000;
  return tok.value;
}

// Daraja wants Nairobi time, YYYYMMDDHHmmss.
export const timestamp = (d = new Date()) => new Date(d.getTime() + 3 * 3600e3).toISOString().replace(/\D/g, '').slice(0, 14);
const password = ts => Buffer.from(env().MPESA_SHORTCODE + env().MPESA_PASSKEY + ts).toString('base64');

async function post(path, body) {
  const r = await fetch(host() + path, {
    method: 'POST', headers: { Authorization: 'Bearer ' + (await token()), 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  return r.json().catch(() => ({ errorMessage: 'Bad response from M-Pesa (' + r.status + ')' }));
}

// Returns { checkoutId } or { error }.
export async function stkPush({ phone, amount, ref, callbackUrl }) {
  const ts = timestamp(), till = env().MPESA_TILL;
  const j = await post('/mpesa/stkpush/v1/processrequest', {
    BusinessShortCode: env().MPESA_SHORTCODE, Password: password(ts), Timestamp: ts,
    TransactionType: till ? 'CustomerBuyGoodsOnline' : 'CustomerPayBillOnline',
    Amount: Math.ceil(amount), PartyA: phone, PartyB: till || env().MPESA_SHORTCODE, PhoneNumber: phone,
    CallBackURL: callbackUrl, AccountReference: ref.slice(0, 12), TransactionDesc: 'BebaPoa ' + ref,
  });
  return j.ResponseCode === '0' ? { checkoutId: j.CheckoutRequestID } : { error: j.errorMessage || j.ResponseDescription || 'M-Pesa request failed' };
}

// 'paid' | 'failed' (with message) | 'pending' (still waiting for the PIN).
export async function stkQuery(checkoutId) {
  const ts = timestamp();
  const j = await post('/mpesa/stkpushquery/v1/query', { BusinessShortCode: env().MPESA_SHORTCODE, Password: password(ts), Timestamp: ts, CheckoutRequestID: checkoutId });
  if (j.ResultCode == null) return { status: 'pending' };
  return String(j.ResultCode) === '0' ? { status: 'paid' } : { status: 'failed', message: j.ResultDesc };
}

// Reads Safaricom's callback body.
export function parseCallback(body) {
  const cb = body?.Body?.stkCallback;
  if (!cb?.CheckoutRequestID) return null;
  const meta = Object.fromEntries((cb.CallbackMetadata?.Item || []).map(i => [i.Name, i.Value]));
  return { checkoutId: cb.CheckoutRequestID, ok: Number(cb.ResultCode) === 0, message: cb.ResultDesc, amount: Number(meta.Amount || 0), receipt: meta.MpesaReceiptNumber || null };
}
