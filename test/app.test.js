import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { quote, normPhone, SHOPS, RUNNERS } from '../public/core.js';
import { buildOrder, applyAction } from '../api/_orders.js';
import { handle, parseCart } from '../api/_bot.js';
import { GET, POST } from '../api/[route].js';

const call = (method, path, body) =>
  GET(new Request('http://x/api/' + path, { method, body: body && JSON.stringify(body) }));

test('quote: every shilling is accounted for', () => {
  const q = quote([{ itemId: 'L1', qty: 2 }, { itemId: 'M2', qty: 1 }, { itemId: 'K1', qty: 1 }]);
  assert.equal(q.goods, 650 * 2 + 120 + 450);
  assert.equal(q.shops, 3);
  assert.equal(q.runnerFee, 150 + 80 * 2);
  assert.equal(q.total, q.sellerPayout + q.runnerPayout + q.hubPayout + q.platformRevenue);
  assert.equal(quote([{ itemId: 'M1', qty: 1 }]).serviceFee, 50); // minimum fee
});

test('phone normalisation', () => {
  assert.equal(normPhone('0712 345 678'), '254712345678');
  assert.equal(normPhone('+254 110 000 000'), '254110000000');
  assert.equal(normPhone('12345'), null);
});

test('buildOrder validates and merges lines', () => {
  assert.match(buildOrder({ name: 'A', phone: 'x', lines: [], hubId: 'kencom' }).error, /phone/);
  assert.match(buildOrder({ name: 'A', phone: '0712345678', lines: [{ itemId: 'ZZ', qty: 1 }], hubId: 'kencom' }).error, /Bad item/);
  assert.match(buildOrder({ name: 'A', phone: '0712345678', lines: [{ itemId: 'L1', qty: 0 }], hubId: 'kencom' }).error, /Bad item/);
  const { order } = buildOrder({ name: 'A', phone: '0712345678', lines: [{ itemId: 'L1', qty: 1 }, { itemId: 'L1', qty: 2 }], hubId: 'kencom' }, 'BP-T');
  assert.deepEqual(order.lines, [{ itemId: 'L1', qty: 3 }]);
});

test('order lifecycle enforces the right order of steps', () => {
  const { order: o } = buildOrder({ name: 'A', phone: '0712345678', lines: [{ itemId: 'L1', qty: 1 }, { itemId: 'B1', qty: 1 }], hubId: 'sarit' }, 'BP-T');
  assert.equal(applyAction(o, 'accept', 'r1'), 'Waiting for payment');
  assert.equal(applyAction(o, 'pay'), null);
  assert.equal(applyAction(o, 'accept', 'r1'), null);
  assert.equal(applyAction(o, 'collected', 'L'), 'Shop has not marked items ready');
  assert.equal(applyAction(o, 'ready', 'L'), null);
  assert.equal(applyAction(o, 'collected', 'L'), null);
  assert.equal(applyAction(o, 'at_hub'), 'Collect from every shop first');
  applyAction(o, 'ready', 'B'); applyAction(o, 'collected', 'B');
  assert.equal(applyAction(o, 'at_hub'), null);
  assert.equal(applyAction(o, 'picked_up'), null);
  assert.equal(o.status, 'picked_up');
});

test('parseCart reads WhatsApp shorthand', () => {
  assert.deepEqual(parseCart('l1x2, m2 , B1 x 3, zz9'), [{ itemId: 'L1', qty: 2 }, { itemId: 'M2', qty: 1 }, { itemId: 'B1', qty: 3 }]);
  assert.deepEqual(parseCart('sp12, FP2x3'), [{ itemId: 'SP12', qty: 1 }, { itemId: 'FP2', qty: 3 }]);
});

test('WhatsApp bot: customer, seller and runner complete an errand', async () => {
  const cust = { from: '254711111111' };
  let s = {};
  const say = async (who, text) => { const r = await handle({ ...who, text }, who === cust ? s : {}); if (who === cust) s = r.session; return r.replies.join('\n'); };
  assert.match(await say(cust, 'hi'), /Karibu/);
  assert.match(await say(cust, '1'), /Phones & electronics/);
  assert.match(await say(cust, 'done'), /empty/);
  let browsed = '';
  for (let n = 1; n <= 11 && !browsed.includes('Luthuli Tech Spot'); n++) browsed = await say(cust, String(n));
  assert.match(browsed, /L1 Phone charger/);
  assert.match(await say(cust, 'L1x2'), /1 shop/);
  assert.match(await say(cust, 'B1'), /2 shop.*\n.*one runner/);
  assert.match(await say(cust, 'done'), /Where will you collect/);
  assert.match(await say(cust, '2'), /name/);
  assert.match(await say(cust, 'Amina'), /Total/);
  const placed = await say(cust, 'yes');
  const id = placed.match(/BP-\w+/)[0];

  const seller = { from: SHOPS.find(x => x.id === 'L').phone };
  const runner = { from: RUNNERS[0].phone };
  assert.match(await say({ from: '254799999999' }, `READY ${id}`), /Only the shop/);
  assert.match(await say(seller, `READY ${id}`), /Marked ready/);
  assert.match(await say(runner, `ACCEPT ${id}`), /Waiting for payment/);
  assert.equal((await call('PATCH', 'orders', { id, action: 'pay' })).status, 200);
  assert.match(await say(runner, `ACCEPT ${id}`), /is yours/);
  assert.match(await say(runner, `GOT ${id} L`), /Updated/);
  await say({ from: SHOPS.find(x => x.id === 'B').phone }, `READY ${id}`);
  await say(runner, `GOT ${id} B`);
  assert.match(await say(runner, `HUB ${id}`), /Ready at collection hub/);
  assert.match(await say(cust, id), /Ready at collection hub/);
});

test('HTTP API: create, list hides phone, webhook auth', async () => {
  const bad = await call('POST', 'orders', { name: '', phone: '07', lines: [], hubId: 'x' });
  assert.equal(bad.status, 400);
  const ok = await call('POST', 'orders', { name: 'Juma', phone: '0722000111', lines: [{ itemId: 'G2', qty: 1 }], hubId: 'yaya' });
  assert.equal(ok.status, 201);
  const list = await (await call('GET', 'orders')).json();
  assert.ok(list.orders.every(o => o.customer.phone.includes('****')));
  assert.equal((await call('GET', 'nope')).status, 404);

  process.env.WHATSAPP_VERIFY_TOKEN = 'tok';
  assert.equal(await (await GET(new Request('http://x/api/whatsapp?hub.mode=subscribe&hub.verify_token=tok&hub.challenge=42'))).text(), '42');
  assert.equal((await GET(new Request('http://x/api/whatsapp?hub.mode=subscribe&hub.verify_token=no&hub.challenge=42'))).status, 403);

  process.env.WHATSAPP_APP_SECRET = 'sec';
  const payload = JSON.stringify({ entry: [{ changes: [{ value: { messages: [{ from: '254733000000', text: { body: 'hi' } }] } }] }] });
  const sig = 'sha256=' + createHmac('sha256', 'sec').update(payload).digest('hex');
  assert.equal((await POST(new Request('http://x/api/whatsapp', { method: 'POST', body: payload, headers: { 'x-hub-signature-256': 'sha256=bad' } }))).status, 401);
  assert.equal((await POST(new Request('http://x/api/whatsapp', { method: 'POST', body: payload, headers: { 'x-hub-signature-256': sig } }))).status, 200);
  delete process.env.WHATSAPP_APP_SECRET;
});
