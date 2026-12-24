import { SECTORS, sectorShops, inSeason, APP, HUBS, SHOPS, RUNNERS, ITEMS, FEES, STATUS, quote, kes, mapLink, normPhone } from './core.js';
import { HOOKS, greeting, season, STATUS_COPY, diyCost } from './copy.js';
import { photoFor } from './photos.js';
import { TIME_BUNDLES, SOS_BUNDLES, timeBundle, seasonBundles, priceBundle } from './bundles.js';

const $ = s => document.querySelector(s);
const main = $('#main');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const APK_URL = 'https://github.com/atindahhillary/bebapoa/releases/download/apk-latest/BebaPoa.apk';
const WA_NUMBER = '254700000000'; // replace with the business WhatsApp number once Meta approves it
const waLink = (num, text) => `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
const shopById = id => SHOPS.find(s => s.id === id);
const hubById = id => HUBS.find(h => h.id === id);

async function api(path, opts = {}) {
  const r = await fetch('/api/' + path, { headers: { 'Content-Type': 'application/json' }, ...opts, body: opts.body && JSON.stringify(opts.body) });
  const data = await r.json().catch(() => ({ error: 'Network error' }));
  if (!r.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function toast(msg) {
  const b = $('#banner');
  b.textContent = msg; b.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => (b.hidden = true), 3500);
}

let map; // single Leaflet instance, recreated per view
function drawMap(el, { shops = SHOPS, hubs = HUBS, route } = {}) {
  if (map) map.remove();
  map = L.map(el).setView([-1.2864, 36.8172], 13);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(map);
  const pin = (emoji, cls) => L.divIcon({ html: `<span class="pin ${cls}">${emoji}</span>`, className: '', iconSize: [34, 34], iconAnchor: [17, 34], popupAnchor: [0, -30] });
  hubs.forEach(h => L.marker([h.lat, h.lng], { icon: pin('📍', 'hub'), title: h.name }).addTo(map).bindPopup(
    `<b>${h.name}</b><br>👤 ${h.contact}<br>🕒 ${h.hours}<br><a href="tel:+${h.phone}">📞 Call</a> · <a target="_blank" rel="noopener" href="${waLink(h.phone, 'Hi, about my BebaPoa pickup')}">💬 WhatsApp</a> · <a target="_blank" rel="noopener" href="${mapLink(h)}">🧭 Directions</a>`));
  shops.forEach(s => L.marker([s.lat, s.lng], { icon: pin('🏪', 'shop'), title: s.name }).addTo(map).bindPopup(`<b>${s.name}</b><br>${s.area}`));
  const pts = [...shops, ...hubs].map(p => [p.lat, p.lng]);
  if (route) L.polyline(route.map(p => [p.lat, p.lng]), { color: '#FF5A5F', weight: 4, dashArray: '8 6' }).addTo(map);
  if (pts.length) map.fitBounds(pts, { padding: [40, 40], maxZoom: 15 });
  return map;
}

// ---------- Customer: profile, cart ----------
const cart = JSON.parse(localStorage.getItem('bp-cart') || '{}');
const cartLines = () => Object.entries(cart).filter(([id, q]) => q > 0 && ITEMS[id]).map(([itemId, qty]) => ({ itemId, qty }));
const saveCart = () => {
  localStorage.setItem('bp-cart', JSON.stringify(cart));
  const n = cartLines().reduce((t, l) => t + l.qty, 0), c = $('#cartcount');
  c.textContent = n; c.hidden = !n;
  $('.cartbtn').setAttribute('aria-label', `Cart, ${n} item${n === 1 ? '' : 's'}`);
};
const user = () => JSON.parse(localStorage.getItem('bp-user') || 'null');
const qtyControl = i => `<span class="qty"><button class="minus" aria-label="Remove one ${i.name}" data-dec="${i.id}">−</button><output id="q-${i.id}">${cart[i.id] || 0}</output><button aria-label="Add one ${i.name}" data-inc="${i.id}">+</button></span>`;
function bindQty(root, after) {
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-inc],[data-dec]');
    if (!b) return;
    const id = b.dataset.inc || b.dataset.dec;
    cart[id] = Math.max(0, Math.min(50, (cart[id] || 0) + (b.dataset.inc ? 1 : -1)));
    root.querySelectorAll('#q-' + id).forEach(o => (o.textContent = cart[id]));
    saveCart(); after?.();
    if (b.dataset.inc) {
      const btn = $('.cartbtn'); btn.classList.remove('bump'); void btn.offsetWidth; btn.classList.add('bump');
      if (!after) toast(`Added ✓ ${ITEMS[id].name} — ${quote(cartLines()).shops} shop(s), still 1 runner`);
    }
  });
}

// ---------- Welcome / sign in ----------
function viewWelcome() {
  const u = user() || {};
  main.innerHTML = `<section class="welcome">
    <div class="art" aria-hidden="true">🔌 🧵 🍅<br>🛍️<br>📍<p>Many shops → one runner → one hub</p></div>
    <div class="card">
      <h1>Errands zimeisha. <span>Your day is back.</span></h1>
      <p class="muted">River Road, Luthuli, Gikomba, Marikiti — all in one order. One runner does the town marathon. You collect at one spot near you.</p>
      <form id="wf">
        <label>Your name<input name="name" required maxlength="60" autocomplete="name" value="${esc(u.name || '')}" placeholder="e.g. Amina"></label>
        <label>M-Pesa / WhatsApp number<input name="phone" required inputmode="tel" autocomplete="tel" value="${esc(u.phone || '')}" placeholder="07XX XXX XXX"></label>
        <button class="btn coral block">Twende! Let’s go 🚀</button>
      </form>
      <p class="muted" style="font-size:.8rem">We use your number only for M-Pesa and order updates on WhatsApp.</p>
      <div class="or">— or —</div>
      <a class="btn wa block" target="_blank" rel="noopener" href="${waLink(WA_NUMBER, 'Hi')}">💬 Continue on WhatsApp</a>
      <p style="text-align:center"><a href="/just-saying.html">▶ Watch how it works (60s)</a></p>
      <p style="text-align:center"><a href="#shop" id="skip">Nataka kuangalia tu 👀 (just browsing)</a></p>
    </div></section>`;
  $('#wf').onsubmit = e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    if (!normPhone(f.phone)) return toast('Enter a valid Kenyan number, e.g. 0712 345 678');
    localStorage.setItem('bp-user', JSON.stringify({ name: f.name.trim(), phone: f.phone.trim() }));
    location.hash = 'shop';
  };
  $('#skip').onclick = () => localStorage.setItem('bp-seen', '1');
}

// ---------- Landing ----------
const img = k => `/img/${k}.webp`;
function bundleCard(b, big) {
  const p = priceBundle(b);
  return `<article class="bundle${big ? ' big' : ''}">
    <img src="${img(b.img)}" alt="" loading="lazy" decoding="async" width="640" height="480">
    <div class="bbody"><span class="btag">${b.tag}</span><h3>${b.name}</h3><p>${b.hook}</p>
      <small>${p.count} items · ${p.shops} shop${p.shops > 1 ? 's' : ''} · 1 runner</small>
      <div class="bfoot"><span><b>${kes(p.total)}</b><s>~${kes(p.diy)} DIY</s></span><button class="btn sun sm" data-bundle="${b.id}">Add bundle +</button></div></div></article>`;
}
const allBundles = () => [...TIME_BUNDLES, ...seasonBundles(), ...SOS_BUNDLES];
function bindBundles(root) {
  root.addEventListener('click', e => {
    const btn = e.target.closest('[data-bundle]');
    if (!btn) return;
    const b = allBundles().find(x => x.id === btn.dataset.bundle);
    priceBundle(b).lines.forEach(l => (cart[l.itemId] = Math.min(50, (cart[l.itemId] || 0) + l.qty)));
    saveCart();
    localStorage.setItem('bp-seen', '1');
    toast(`${b.name} added ✓ — one runner collects it all`);
    btn.textContent = 'Added ✓ View cart →'; btn.onclick = () => (location.hash = 'cart');
  });
}
function viewHome() {
  const now = timeBundle(), seasonal = seasonBundles();
  const cats = SECTORS.filter(s => sectorShops(s.id).length);
  main.innerHTML = `<div class="landing">
  <section class="hero">
    <div class="htext">
      <span class="pill">🇰🇪 Nairobi’s multi-shop errand app</span>
      <h1>Errands zimeisha.<br><mark>Many shops. One runner.</mark><br>One pickup.</h1>
      <p>Marikiti, Luthuli, Gikomba, your chemist — all in one order. A runner does the town marathon; you collect at a hub near you. Lipa na M-Pesa once.</p>
      <div class="hcta"><a class="btn sun" href="#shop" data-go>Anza kushop →</a><a class="btn ghost" href="/just-saying.html">▶ Your City Plug (60s)</a></div>
      <ul class="trust"><li>⚡ Same-day runs</li><li>📍 ${HUBS.length} pickup hubs</li><li>💚 M-Pesa</li><li>💬 WhatsApp too</li></ul>
    </div>
    <div class="hart" aria-hidden="true">
      <img class="hmain" src="${img('groceries')}" alt="" width="640" height="480" fetchpriority="high">
      <div class="float f1"><b>BP-4821</b><small>Runner ameshika road 🏍️</small></div>
      <div class="float f2"><b>3 shops → 1 trip</b><small>Saved ~KES 900 💸</small></div>
      <img class="hside" src="${img('hero')}" alt="" width="640" height="480" decoding="async">
    </div>
  </section>

  <section><div class="sec"><h2>Unahitaji nini leo?</h2><a href="#shop" data-go>See all →</a></div>
    <div class="cats">${cats.map(c => `<a class="cat" href="#shop/${c.id}" data-go><img src="${img(c.img)}" alt="" loading="lazy" decoding="async" width="640" height="480"><span>${c.emoji} ${c.name}</span></a>`).join('')}</div></section>

  <section><div class="sec"><h2>Right now: ${now.tag}</h2></div>
    <div class="bgrid lead">${bundleCard(now, true)}${seasonal.map(b => bundleCard(b)).join('')}</div></section>

  <section class="sos"><div class="sec"><h2>🚨 SOS bundles</h2><small>When it can’t wait. Always on.</small></div>
    <div class="bgrid">${SOS_BUNDLES.map(b => bundleCard(b)).join('')}</div></section>

  <section><div class="sec"><h2>All-day bundles</h2></div>
    <div class="bgrid">${TIME_BUNDLES.filter(b => b !== now).map(b => bundleCard(b)).join('')}</div></section>

  <section class="how"><h2>How it works</h2>
    <ol>
      <li><b>Pick from many shops</b><small>Add items from any market, one basket.</small></li>
      <li><b>Choose your hub</b><small>A pickup spot near you, with a real contact person.</small></li>
      <li><b>Lipa na M-Pesa</b><small>Pay once. Sellers, runner and hub are covered.</small></li>
      <li><b>Collect, done</b><small>Track the runner live. Pick up when it’s ready.</small></li>
    </ol>
    <a class="btn ghost" href="/just-saying.html">▶ Watch Your City Plug</a></section>

  <section class="appband"><img src="/icon.svg" alt="" width="64" height="64"><div><h2>Beba BebaPoa kwa simu</h2><p>Get the app — Android APK, or add to your iPhone home screen.</p></div><a class="btn" href="#app">📲 Get the app</a></section>
  <p class="credits">Photos: Unsplash (free licence). Prices are estimates; bundle totals include runner, service and hub fees. DIY = goods + your estimated fares and time.</p>
  </div>`;
  main.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', () => localStorage.setItem('bp-seen', '1')));
  bindBundles(main);
}

// ---------- Home ----------
let filter = { cat: 'All', q: '' };
const prodCard = i => `<article class="prod">
      <div class="img" style="background:${i.shop.tint}" aria-hidden="true">${photoFor(i) ? `<img src="/img/p/${photoFor(i)}.webp" alt="" loading="lazy" decoding="async" width="360" height="270">` : i.emoji}</div>
      <h3>${i.name}</h3><span class="shopname">${i.shop.name} · ${i.shop.area}</span>${i.forWho ? `<span class="shopname">💝 For ${i.forWho}</span>` : ''}${i.contents ? `<span class="shopname">${i.contents.join(' · ')}</span>` : ''}${i.shop.months ? `<span class="tagx">🔥 ${i.shop.cat.replace(/ \(.*\)/, '')}</span>` : ''}
      <div class="foot2"><span class="price">${kes(i.price)}</span>${qtyControl(i)}</div></article>`;
function viewShop(cat) {
  filter.cat = SECTORS.some(s => s.id === cat) ? cat : 'All'; // plain #shop always opens the category overview
  const u = user();
  const sz = season(), saved = +localStorage.getItem('bp-saved') || 0;
  main.innerHTML = `
    <div class="greet"><div><small>${esc(greeting(u && u.name.split(' ')[0]))}</small><h1 id="hook">${HOOKS[0].h}</h1><small id="hookp">${HOOKS[0].p}</small></div>
      ${u ? '' : '<a class="btn ghost sm" href="#welcome">Sign in</a>'}</div>
    <div class="search"><input id="q" type="search" aria-label="Search items" placeholder="Unatafuta nini leo? Chargers, kitenge, tomatoes…" value="${esc(filter.q)}"></div>
    ${saved ? `<p class="save">💸 You’ve kept ~${kes(saved)} in your pocket with BebaPoa so far. Poa sana!</p>` : ''}
    <div class="promo"><div><small class="muted">${sz.tag} special</small><h2>${sz.hook}</h2><p>${sz.p}</p><a class="btn coral sm" href="#cart">Anza sasa →</a></div><div class="big" aria-hidden="true">🛍️</div></div>
    <a class="howto" href="/just-saying.html"><span class="play" aria-hidden="true">▶</span><span><b>Your City Plug · Wacha nikupeleke na mtaratara</b><small>Watch how BebaPoa works in 60 seconds</small></span></a>
    <div class="chips" role="group" aria-label="Categories">${[{ id: 'All', emoji: '✨', name: 'All' }, ...SECTORS.filter(x => sectorShops(x.id).length)].map(c => `<button class="chip" aria-pressed="${c.id === filter.cat}" data-cat="${c.id}">${c.emoji} ${c.name}</button>`).join('')}</div>
    <div class="sec"><h2 id="sectitle"></h2><a href="#map">Hubs near you →</a></div>
    <section class="products" id="grid" aria-live="polite"></section>`;
  const render = () => {
    const q = filter.q.toLowerCase();
    const list = SHOPS.filter(s => inSeason(s) && (filter.cat === 'All' || s.sector === filter.cat)).flatMap(s => s.items.map(i => ({ ...i, shop: s })))
      .filter(i => !q || [i.name, i.shop.name, i.shop.cat, i.shop.area, i.forWho || ''].join(' ').toLowerCase().includes(q));
    const rows = filter.cat === 'All' && !q;
    $('#sectitle').textContent = rows ? 'Shop by category' : filter.cat === 'All' ? `${list.length} results` : SECTORS.find(x => x.id === filter.cat).name + ` · ${list.length} items`;
    $('#grid').className = rows ? 'rows' : 'products';
    $('#grid').innerHTML = rows
      ? SECTORS.map(s => [s, list.filter(i => i.shop.sector === s.id)]).filter(([, l]) => l.length).map(([s, l]) => `<section class="row">
          <div class="sec"><h2>${s.emoji} ${s.name}</h2><button class="seeall" data-see="${s.id}">See all ${l.length} →</button></div>
          <div class="hscroll">${l.slice(0, 10).map(prodCard).join('')}</div></section>`).join('')
      : list.map(prodCard).join('') || '<p class="muted">Nothing matches that search yet.</p>';
  };
  $('#grid').addEventListener('click', e => { const s = e.target.closest('[data-see]'); if (!s) return; filter.cat = s.dataset.see; main.querySelectorAll('.chip').forEach(x => x.setAttribute('aria-pressed', x.dataset.cat === filter.cat)); render(); $('#sectitle').scrollIntoView({ block: 'start' }); });
  main.querySelector('.chips').onclick = e => { const c = e.target.closest('[data-cat]'); if (!c) return; filter.cat = c.dataset.cat; main.querySelectorAll('.chip').forEach(x => x.setAttribute('aria-pressed', x === c)); render(); };
  $('#q').oninput = e => { filter.q = e.target.value; render(); };
  bindQty($('#grid'));
  render();
  let k = 0;
  clearInterval(viewShop.t);
  viewShop.t = setInterval(() => { const h = $('#hook'); if (!h) return clearInterval(viewShop.t); k = (k + 1) % HOOKS.length; h.textContent = HOOKS[k].h; $('#hookp').textContent = HOOKS[k].p; }, 4500);
}

// ---------- Cart & checkout ----------
function viewCart() {
  const u = user() || {};
  const lines = cartLines();
  if (!lines.length) {
    main.innerHTML = `<section class="card narrow empty"><div>🧺</div><h1>Cart iko empty</h1><p class="muted">Ongeza vitu — mix as many shops as you like. One runner collects them all.</p><a class="btn coral" href="#shop">Start shopping 🛍️</a></section>`;
    return;
  }
  const hubId = localStorage.getItem('bp-hub') || HUBS[0].id;
  const byShop = SHOPS.map(s => ({ s, ls: lines.filter(l => ITEMS[l.itemId].shopId === s.id) })).filter(g => g.ls.length);
  main.innerHTML = `<h1>My cart & checkout</h1>
    <ol class="steps"><li class="on">Basket</li><li class="on">Pickup hub</li><li class="on">Pay</li></ol>
    <div class="checkout"><div>
      <section class="card"><h2>🛍️ Basket <small class="muted">· ${byShop.length} shop${byShop.length > 1 ? 's' : ''}</small></h2><div id="basket">
        ${byShop.map(g => `<h3 class="muted" style="margin-top:12px">${g.s.emoji} ${g.s.name}</h3>` + g.ls.map(l => { const i = ITEMS[l.itemId]; return `
          <div class="cline"><div class="img" style="background:${g.s.tint}" aria-hidden="true">${i.emoji}</div>
            <div class="info"><b>${i.name}</b><small>${kes(i.price)} each</small></div>${qtyControl(i)}</div>`; }).join('')).join('')}</div></section>
      <section class="card"><h2>📍 Choose your pickup hub</h2>
        <div class="hubs" role="radiogroup">${HUBS.map(h => `<label class="opt"><input type="radio" name="hub" value="${h.id}" ${h.id === hubId ? 'checked' : ''}>
          <span><b>${h.name}</b><small>👤 ${h.contact} · 🕒 ${h.hours}</small></span></label>`).join('')}</div>
        <div id="cmap" class="map" role="region" aria-label="Map of pickup hubs"></div></section>
      <section class="card"><h2>💳 Payment</h2><div class="hubs">
        <label class="opt"><input type="radio" name="pay" checked><span><b>🟢 M-Pesa</b><small>Pay to Till ${APP.till} — prompt on your phone</small></span></label>
        <label class="opt off"><input type="radio" name="pay" disabled><span><b>💳 Card</b><small>Coming soon</small></span></label></div></section>
    </div>
    <aside class="card" style="position:sticky;top:80px"><h2>Order summary</h2><div id="sum"></div>
      <form id="co"><label>Your name<input name="name" required maxlength="60" autocomplete="name" value="${esc(u.name || '')}"></label>
        <label>M-Pesa / WhatsApp number<input name="phone" required inputmode="tel" autocomplete="tel" value="${esc(u.phone || '')}" placeholder="07XX XXX XXX"></label>
        <button class="btn mpesa block" id="cta">Lipa na M-Pesa</button></form><p class="muted" style="font-size:.78rem;text-align:center">🔒 You only pay once — sellers, runner and hub are all covered.</p></aside></div>
    <div class="paybar"><span><small id="pbsub"></small><b id="pbtotal"></b></span><button class="btn mpesa" id="pbgo">Lipa na M-Pesa →</button></div>`;
  // Phone: sticky total + pay. Submits if details are filled, else jumps to them.
  $('#pbgo').onclick = () => { const f = $('#co'); f.checkValidity() ? f.requestSubmit() : (f.scrollIntoView({ behavior: 'smooth', block: 'center' }), f.reportValidity()); };
  const m = drawMap($('#cmap'), { shops: [] });
  const renderSum = () => {
    const ls = cartLines();
    if (!ls.length) return viewCart();
    const q = quote(ls);
    const diy = diyCost(q.shops), keep = Math.max(0, diy - q.runnerFee - q.serviceFee - q.hubFee);
    $('#sum').innerHTML = `<dl class="totals"><dt>Goods</dt><dd>${kes(q.goods)}</dd><dt>Service fee</dt><dd>${kes(q.serviceFee)}</dd>
      <dt>Runner · ${q.shops} shop${q.shops > 1 ? 's' : ''}, 1 trip</dt><dd>${kes(q.runnerFee)}</dd><dt>Hub handling</dt><dd>${kes(q.hubFee)}</dd>
      <dt class="big">Total</dt><dd class="big">${kes(q.total)}</dd></dl>
      <p class="save">💸 Doing this yourself ≈ ${kes(diy)} in fare & time. With BebaPoa you keep ~${kes(keep)}.</p>
      <p class="muted" style="font-size:.82rem">➕ Need something from another shop? Same runner, same trip — just KES 80 more.</p>`;
    $('#cta').textContent = `Lipa na M-Pesa · ${kes(q.total)}`;
    $('#pbtotal').textContent = kes(q.total);
    $('#pbsub').textContent = `Total · ${q.shops} shop${q.shops > 1 ? 's' : ''}, 1 runner`;
    viewCart.keep = keep;
  };
  bindQty($('#basket'), renderSum);
  main.querySelectorAll('input[name=hub]').forEach(r => (r.onchange = () => { localStorage.setItem('bp-hub', r.value); const h = hubById(r.value); m.setView([h.lat, h.lng], 15); }));
  $('#co').onsubmit = async e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const hub = main.querySelector('input[name=hub]:checked').value;
    try {
      const o = await api('orders', { method: 'POST', body: { name: f.name, phone: f.phone, hubId: hub, lines: cartLines() } });
      Object.keys(cart).forEach(k => delete cart[k]); saveCart();
      localStorage.setItem('bp-user', JSON.stringify({ name: f.name.trim(), phone: f.phone.trim() }));
      localStorage.setItem('bp-last', o.id);
      localStorage.setItem('bp-saved', (+localStorage.getItem('bp-saved') || 0) + (viewCart.keep || 0));
      await api('mpesa', { method: 'POST', body: { id: o.id } }).then(() => toast('📲 Check your phone — enter your M-Pesa PIN'), err => err.message.includes('not set up') || toast(err.message));
      location.hash = 'track/' + o.id;
    } catch (err) { toast(err.message); }
  };
  renderSum();
}

// ---------- Order status ----------
async function viewTrack(id = localStorage.getItem('bp-last') || '') {
  main.innerHTML = `<section class="card narrow"><h1>📦 My orders</h1>
    <form id="tf" class="row"><input name="id" aria-label="Order ID" placeholder="BP-AB12C" value="${esc(id)}" required><button class="btn">Track</button></form><div id="tr"></div></section>`;
  $('#tf').onsubmit = e => { e.preventDefault(); location.hash = 'track/' + new FormData(e.target).get('id').trim().toUpperCase(); };
  if (!id) return;
  try {
    const o = await api('orders?id=' + encodeURIComponent(id));
    const steps = Object.keys(STATUS), at = steps.indexOf(o.status), hub = hubById(o.hubId);
    const [art, title, sub] = STATUS_COPY[o.status];
    $('#tr').innerHTML = `<div class="status-hero"><div class="big" aria-hidden="true">${art}</div><h2>${title}</h2><p class="muted">${sub}<br>${o.id} · ${kes(o.quote.total)}</p></div>
      ${o.status === 'placed' ? (o.mpesaLive
        ? `<form class="ok" id="stk"><b>Lipa ${kes(o.quote.total)} na M-Pesa</b><p id="stkmsg" role="status" aria-live="polite">We send a prompt to your phone — enter your PIN to pay.</p>
            <div class="row"><input name="phone" inputmode="tel" aria-label="M-Pesa number" placeholder="Other M-Pesa number (optional)"><button class="btn mpesa">Send M-Pesa prompt</button></div></form>`
        : `<div class="ok"><b>Pay ${kes(o.quote.total)}</b> to M-Pesa Till <b>${APP.till}</b>, account <b>${o.id}</b>.<br><button class="btn coral" id="pay" style="margin-top:8px">I've paid (demo)</button></div>`) : ''}
      <ol class="timeline">${steps.map((s, i) => `<li class="${i <= at ? 'done' : ''}">${STATUS[s]}</li>`).join('')}</ol>
      <h3>Shops on this errand</h3><ul class="lines">${Object.entries(o.shops).map(([sid, st]) => `<li>${shopById(sid).emoji} ${shopById(sid).name}<span class="tag ${st}">${st}</span></li>`).join('')}</ul>
      <div id="tmap" class="map" role="region" aria-label="Errand route"></div>
      <div class="hubcard"><b>📍 ${hub.name}</b><br>👤 ${hub.contact} · 🕒 ${hub.hours}<br>
      <a href="tel:+${hub.phone}">📞 Call hub</a> · <a target="_blank" rel="noopener" href="${waLink(hub.phone, 'Hi, about my BebaPoa order ' + o.id)}">💬 WhatsApp</a> · <a target="_blank" rel="noopener" href="${mapLink(hub)}">🧭 Directions</a></div>
      ${o.status === 'at_hub' ? `<button class="btn coral block" id="pick">Nimechukua! I’ve collected it ✅</button>` : ''}`;
    const stops = Object.keys(o.shops).map(shopById);
    drawMap($('#tmap'), { shops: stops, hubs: [hub], route: [...stops, hub] });
    $('#pay')?.addEventListener('click', async () => { try { await api('orders', { method: 'PATCH', body: { id: o.id, action: 'pay' } }); viewTrack(o.id); } catch (err) { toast(err.message); } });
    if ($('#stk')) {
      const msg = t => ($('#stkmsg').textContent = t);
      const poll = async (n = 0, run = n ? viewTrack.run : (viewTrack.run = (viewTrack.run || 0) + 1)) => {
        if (!$('#stk') || n > 30 || run !== viewTrack.run) return; // left the page, or ~2.5 min with no answer
        const s = await api('mpesa?id=' + encodeURIComponent(o.id)).catch(() => ({ status: 'pending' }));
        if (s.status === 'paid') { toast('✅ Malipo yamefika! Payment received'); return viewTrack(o.id); }
        if (s.status === 'failed') return msg(`❌ ${s.message || 'Payment not completed'}. Tap to try again.`);
        if (s.status === 'pending') { msg('📲 Prompt sent — enter your M-Pesa PIN on your phone…'); setTimeout(() => poll(n + 1, run), 5000); }
      };
      $('#stk').onsubmit = async e => {
        e.preventDefault();
        const phone = new FormData(e.target).get('phone').trim();
        try { await api('mpesa', { method: 'POST', body: { id: o.id, ...(phone && { phone }) } }); poll(); } catch (err) { msg('⚠️ ' + err.message); }
      };
      poll();
    }
    $('#pick')?.addEventListener('click', async () => { await api('orders', { method: 'PATCH', body: { id: o.id, action: 'picked_up' } }); viewTrack(o.id); });
  } catch (err) { $('#tr').innerHTML = `<p class="err">${esc(err.message)}</p>`; }
}

// ---------- Hubs map ----------
function viewMap() {
  main.innerHTML = `<section class="card"><div class="row between"><h1>🗺️ Collection hubs & shops</h1><button class="btn" id="near">📍 Find my nearest hub</button></div>
    <div id="bigmap" class="map tall" role="region" aria-label="Map of hubs and shops"></div>
    <div class="grid">${HUBS.map(h => `<article class="card hubcard"><b>${h.name}</b><br>👤 ${h.contact}<br>🕒 ${h.hours}<br>
      <a href="tel:+${h.phone}">📞 Call</a> · <a target="_blank" rel="noopener" href="${waLink(h.phone, 'Hi, about my BebaPoa pickup')}">💬 WhatsApp</a> · <a target="_blank" rel="noopener" href="${mapLink(h)}">🧭 Directions</a>
      <button class="btn ghost sm block" data-gmap="${h.id}" style="margin-top:8px">Show on Google Maps</button></article>`).join('')}</div>
    <h2 id="gtitle">📍 ${HUBS[0].name} on Google Maps</h2>
    <iframe id="gmap" class="map tall" title="Google Maps" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="${gEmbed(HUBS[0])}"></iframe></section>`;
  const m = drawMap($('#bigmap'));
  const showG = (src, title) => { $('#gmap').src = src; $('#gtitle').textContent = title; };
  main.querySelectorAll('[data-gmap]').forEach(b => (b.onclick = () => { const h = hubById(b.dataset.gmap); showG(gEmbed(h), `📍 ${h.name} on Google Maps`); $('#gmap').scrollIntoView({ behavior: 'smooth', block: 'center' }); }));
  // Live: follow the user's position on the map; Google shows directions to the nearest hub.
  let me, best;
  $('#near').onclick = () => {
    if (!navigator.geolocation) return toast('This device cannot share its location');
    navigator.geolocation.clearWatch(viewMap.watch);
    viewMap.watch = navigator.geolocation.watchPosition(p => {
      if (!$('#gmap')) return navigator.geolocation.clearWatch(viewMap.watch); // left the page
      const { latitude: lat, longitude: lng } = p.coords;
      const d = h => (h.lat - lat) ** 2 + (h.lng - lng) ** 2;
      const near = [...HUBS].sort((a, b) => d(a) - d(b))[0];
      me ? me.setLatLng([lat, lng]) : (me = L.circleMarker([lat, lng], { radius: 9, color: '#1a73e8', fillOpacity: .9 }).addTo(m).bindPopup('You are here (live)'));
      if (near !== best) {
        best = near;
        m.fitBounds([[lat, lng], [best.lat, best.lng]], { padding: [60, 60] });
        showG(`https://maps.google.com/maps?saddr=${lat},${lng}&daddr=${best.lat},${best.lng}&output=embed`, `🧭 Directions to ${best.name}`);
        toast(`Nearest hub: ${best.name} (${best.contact})`);
      }
    }, () => toast('Location blocked — allow location to find your nearest hub'), { enableHighAccuracy: true, maximumAge: 10000 });
  };
}
const gEmbed = h => `https://maps.google.com/maps?q=${h.lat},${h.lng}&z=16&output=embed`;

// ---------- Seller dashboard ----------
async function viewSeller() {
  const sid = localStorage.getItem('bp-shop') || SHOPS[0].id;
  main.innerHTML = `<section class="card"><div class="row between"><h1>🏪 Seller dashboard</h1>
    <label>Your shop <select id="shopsel">${SHOPS.map(s => `<option value="${s.id}" ${s.id === sid ? 'selected' : ''}>${s.name}</option>`).join('')}</select></label></div>
    <p class="muted">Orders also arrive on your WhatsApp — reply <code>READY BP-XXXXX</code> when packed. You pay ${FEES.sellerCommission * 100}% per sale, nothing upfront.</p>
    <div id="so"></div>
    <a class="btn wa" target="_blank" rel="noopener" href="${waLink(WA_NUMBER, 'I want to sell on BebaPoa. Shop name: ')}">💬 List my shop via WhatsApp</a></section>`;
  $('#shopsel').onchange = e => { localStorage.setItem('bp-shop', e.target.value); viewSeller(); };
  const { orders } = await api('orders');
  const mine = orders.filter(o => sid in o.shops);
  $('#so').innerHTML = mine.length ? mine.map(o => `<article class="card order"><div class="row between"><b>${o.id}</b><span class="tag ${o.shops[sid]}">${o.shops[sid]}</span></div>
    <ul>${o.lines.filter(l => ITEMS[l.itemId].shopId === sid).map(l => `<li>${l.qty} × ${ITEMS[l.itemId].name}</li>`).join('')}</ul>
    <p class="muted">For ${esc(o.customer.name)} · ${STATUS[o.status]}</p>
    ${o.shops[sid] === 'pending' ? `<button class="btn" data-ready="${o.id}">✅ Mark packed & ready</button>` : ''}</article>`).join('')
    : '<p class="muted">No orders yet for this shop. Place one from the Shop tab to see it here.</p>';
  $('#so').onclick = async e => {
    if (!e.target.dataset.ready) return;
    try { await api('orders', { method: 'PATCH', body: { id: e.target.dataset.ready, action: 'ready', arg: sid } }); viewSeller(); } catch (err) { toast(err.message); }
  };
}

// ---------- Runner dashboard ----------
async function viewRunner() {
  const rid = localStorage.getItem('bp-runner') || RUNNERS[0].id;
  main.innerHTML = `<section class="card"><div class="row between"><h1>🏍️ Runner jobs</h1>
    <label>You are <select id="rsel">${RUNNERS.map(r => `<option value="${r.id}" ${r.id === rid ? 'selected' : ''}>${r.name}</option>`).join('')}</select></label></div>
    <p class="muted">One trip, many shops, one drop-off. You keep ${100 - FEES.runnerPlatformCut * 100}% of every runner fee, paid to M-Pesa.</p>
    <div id="rmap" class="map" role="region" aria-label="Route map"></div><div id="ro"></div>
    <a class="btn wa" target="_blank" rel="noopener" href="${waLink(WA_NUMBER, 'I want to be a BebaPoa runner. Name & area: ')}">💬 Become a runner</a></section>`;
  $('#rsel').onchange = e => { localStorage.setItem('bp-runner', e.target.value); viewRunner(); };
  const { orders } = await api('orders');
  const open = orders.filter(o => o.status === 'paid');
  const mine = orders.filter(o => o.runner === rid && o.status === 'collecting');
  const job = mine[0] || open[0];
  if (job) {
    const stops = Object.keys(job.shops).map(shopById);
    drawMap($('#rmap'), { shops: stops, hubs: [hubById(job.hubId)], route: [...stops, hubById(job.hubId)] });
  } else drawMap($('#rmap'));
  const card = (o, active) => `<article class="card order"><div class="row between"><b>${o.id}</b><b>Earn ${kes(o.quote.runnerPayout)}</b></div>
    <ol>${Object.entries(o.shops).map(([sid, st]) => `<li>${shopById(sid).name}, ${shopById(sid).area} <span class="tag ${st}">${st}</span>
      ${active && st === 'ready' ? `<button class="btn sm" data-act="collected" data-id="${o.id}" data-arg="${sid}">Got it</button>` : ''}</li>`).join('')}
      <li>➡️ Drop at <b>${hubById(o.hubId).name}</b></li></ol>
    ${active ? `<button class="btn" data-act="at_hub" data-id="${o.id}">📍 Delivered to hub</button>` : `<button class="btn" data-act="accept" data-id="${o.id}" data-arg="${rid}">Accept job</button>`}</article>`;
  $('#ro').innerHTML = (mine.map(o => card(o, true)).join('') + open.map(o => card(o, false)).join(''))
    || '<p class="muted">No paid jobs right now. Jobs appear here (and on your WhatsApp) once a customer pays.</p>';
  $('#ro').onclick = async e => {
    const { act, id, arg } = e.target.dataset;
    if (!act) return;
    try { await api('orders', { method: 'PATCH', body: { id, action: act, arg } }); viewRunner(); } catch (err) { toast(err.message); }
  };
}

// ---------- WhatsApp ----------
function viewWhatsApp() {
  const sid = localStorage.getItem('bp-sid') || Math.random().toString(36).slice(2, 12);
  localStorage.setItem('bp-sid', sid);
  main.innerHTML = `<div class="wa-layout"><section class="phone" aria-label="WhatsApp chat simulator">
      <header>🟢 BebaPoa Bot <small>online</small></header>
      <div id="chat" class="chat" aria-live="polite"></div>
      <form id="cf"><input name="t" aria-label="Message" placeholder="Type hi…" autocomplete="off"><button aria-label="Send">➤</button></form>
    </section>
    <section class="card"><h1>💬 Everything works on WhatsApp</h1>
      <p>Most Kenyan shops and customers already live on WhatsApp, so BebaPoa runs there too — fully automated:</p>
      <ul class="ticks"><li><b>Customers</b> browse, build a multi-shop basket, choose a hub and get a quote — all by replying with numbers & codes.</li>
      <li><b>Sellers</b> get each order instantly and reply <code>READY BP-XXXXX</code>.</li>
      <li><b>Runners</b> get job alerts and reply <code>ACCEPT</code>, <code>GOT BP-XXXXX L</code>, <code>HUB BP-XXXXX</code>.</li>
      <li><b>Hubs</b> trigger the “ready for pickup” message with map pin & contact person.</li></ul>
      <p>Try it in the simulator, or chat with the live number:</p>
      <a class="btn wa" target="_blank" rel="noopener" href="${waLink(WA_NUMBER, 'Hi')}">Open WhatsApp</a></section></div>`;
  const chat = $('#chat');
  const bubble = (t, me) => { const d = document.createElement('div'); d.className = 'msg ' + (me ? 'me' : 'bot'); d.textContent = t; chat.append(d); chat.scrollTop = chat.scrollHeight; };
  const send = async t => {
    bubble(t, true);
    try { (await api('chat', { method: 'POST', body: { sid, text: t } })).replies.forEach(r => bubble(r)); } catch (err) { bubble('⚠️ ' + err.message); }
  };
  $('#cf').onsubmit = e => { e.preventDefault(); const t = e.target.t.value.trim(); if (t) { e.target.t.value = ''; send(t); } };
  send('hi');
}

// ---------- Business / revenue model ----------
function viewBusiness() {
  const sample = quote([{ itemId: 'L1', qty: 1 }, { itemId: 'B1', qty: 1 }, { itemId: 'M2', qty: 2 }, { itemId: 'K1', qty: 1 }]);
  main.innerHTML = `<section class="card"><h1>📈 How BebaPoa makes money</h1>
    <p>Every party saves money, so every party pays a little. Revenue is earned on <b>both sides of every order</b>, plus recurring subscriptions.</p>
    <div class="grid">
      <article class="card stream"><h3>1 · Customer service fee</h3><p>${FEES.serviceRate * 100}% of basket (min ${kes(FEES.serviceMin)}).</p></article>
      <article class="card stream"><h3>2 · Seller commission</h3><p>${FEES.sellerCommission * 100}% of goods sold. Free listing — no sale, no fee.</p></article>
      <article class="card stream"><h3>3 · Runner trip cut</h3><p>${FEES.runnerPlatformCut * 100}% of the trip fee (${kes(FEES.runnerBase)} + ${kes(FEES.runnerPerExtraShop)}/extra shop).</p></article>
      <article class="card stream"><h3>4 · Hub handling</h3><p>${kes(FEES.hubFee)} per order, split 50/50 with partner hubs (chemists, kiosks, malls).</p></article>
      <article class="card stream"><h3>5 · BebaPoa Plus</h3><p>KES 499/month: no service fee min, priority runners. Locks in repeat customers.</p></article>
      <article class="card stream"><h3>6 · Seller Pro</h3><p>KES 999/month: featured listing, WhatsApp catalogue sync, sales analytics.</p></article>
      <article class="card stream"><h3>7 · Sponsored placement</h3><p>Brands pay to appear in the WhatsApp menu & app — “Today's deal at Luthuli”.</p></article>
      <article class="card stream"><h3>8 · Business accounts</h3><p>Offices, salons & schools: monthly invoice for bulk restocking, 2% extra fee.</p></article>
      <article class="card stream"><h3>9 · Surprise Studio</h3><p>Curated gift packages (Valentine’s, Mother’s Day, birthdays, “send love home” for the diaspora) built from many shops, priced with a 15–20% curation margin.</p></article>
      <article class="card stream"><h3>10 · Seasonal pop-ups</h3><p>Christmas, back-to-school, Eid, Diwali, rains: time-limited shelves with a peak-season service fee.</p></article>
    </div>
    <h2>Unit economics – one 4-shop order</h2>
    <dl class="totals wide"><dt>Customer pays</dt><dd>${kes(sample.total)}</dd><dt>Sellers receive</dt><dd>${kes(sample.sellerPayout)}</dd>
      <dt>Runner receives</dt><dd>${kes(sample.runnerPayout)}</dd><dt>Hub partner receives</dt><dd>${kes(sample.hubPayout)}</dd>
      <dt class="big">BebaPoa keeps</dt><dd class="big">${kes(sample.platformRevenue)} (${Math.round(sample.platformRevenue / sample.total * 100)}% of GMV)</dd></dl>
    <h2>Projection</h2>
    <label>Orders per day: <output id="ov">300</output><input id="od" type="range" min="20" max="5000" step="10" value="300"></label>
    <label>Plus subscribers: <output id="pv">500</output><input id="pd" type="range" min="0" max="20000" step="50" value="500"></label>
    <label>Seller Pro shops: <output id="sv">100</output><input id="sd" type="range" min="0" max="5000" step="10" value="100"></label>
    <p class="proj" id="proj"></p>
    <p class="muted">Costs to plan for: WhatsApp conversation fees (~KES 1–5 per business-initiated chat), M-Pesa charges, runner insurance, hub onboarding. Transaction take-rate covers these from ~150 orders/day.</p></section>`;
  const calc = () => {
    const o = +$('#od').value, p = +$('#pd').value, s = +$('#sd').value;
    $('#ov').textContent = o; $('#pv').textContent = p; $('#sv').textContent = s;
    const monthly = o * 30 * sample.platformRevenue + p * 499 + s * 999;
    $('#proj').innerHTML = `≈ <b>${kes(monthly)}</b> per month · <b>${kes(monthly * 12)}</b> per year`;
  };
  main.querySelectorAll('input[type=range]').forEach(i => (i.oninput = calc));
  calc();
}

// ---------- Get the app ----------
let installEvt;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
function viewApp() {
  main.innerHTML = `<section class="card narrow"><h1>📲 Get BebaPoa</h1>
    <div class="grid">
      <article class="card"><h3>🤖 Android</h3><p>Download the APK and open it (allow “install unknown apps” once).</p><a class="btn" href="${APK_URL}">⬇️ Download APK</a>
        <p class="muted">Or install straight from the browser:</p><button class="btn ghost" id="inst">Install web app</button></article>
      <article class="card"><h3>🍏 iPhone / iPad</h3><p>Open this site in Safari → tap <b>Share</b> → <b>Add to Home Screen</b>. It opens full-screen like a normal app.</p></article>
      <article class="card"><h3>💬 No download</h3><p>Just WhatsApp us. Everything works there too.</p><a class="btn wa" target="_blank" rel="noopener" href="${waLink(WA_NUMBER, 'Hi')}">Chat now</a></article>
    </div></section>`;
  $('#inst').onclick = async () => {
    if (!installEvt) return toast('Use your browser menu → “Install app” / “Add to Home screen”.');
    installEvt.prompt(); installEvt = null;
  };
}

// ---------- More (phone menu) ----------
function viewMore() {
  const tile = (href, icon, title, sub) => `<a class="card moretile" href="${href}"><span aria-hidden="true">${icon}</span><span><b>${title}</b><small>${sub}</small></span></a>`;
  main.innerHTML = `<h1>More</h1><div class="moregrid">
    ${tile('/just-saying.html', '▶️', 'How it works', '60-second video')}
    ${tile('#seller', '🏪', 'Sell on BebaPoa', 'Free listing, 3% per sale')}
    ${tile('#runner', '🏍️', 'Become a runner', 'Earn per errand, paid daily')}
    ${tile('#app', '📲', 'Get the app', 'Android APK & iPhone')}
    ${tile('#business', '📈', 'How we make money', 'Our business model')}
    ${tile('#welcome', '👤', user() ? 'Edit my details' : 'Sign in', user() ? esc(user().name) : 'Name & M-Pesa number')}
  </div>`;
}

// ---------- Router ----------
const views = { home: viewHome, more: viewMore, welcome: viewWelcome, cart: viewCart, shop: viewShop, track: viewTrack, map: viewMap, seller: viewSeller, runner: viewRunner, whatsapp: viewWhatsApp, business: viewBusiness, app: viewApp };
function route() {
  const [name, arg] = location.hash.slice(1).split('/');
  if (name === 'main') return main.focus();
  const first = !name && !user() && !localStorage.getItem("bp-seen");
  const view = first ? viewHome : views[name] || viewShop;
  document.body.classList.toggle('hidebubble', ['cart', 'whatsapp', 'track'].includes(name));
  document.querySelectorAll('nav a').forEach(a => a.setAttribute('aria-current', a.hash === '#' + (views[name] ? name : 'shop') ? 'page' : 'false'));
  Promise.resolve(view(arg && decodeURIComponent(arg))).catch(err => toast(err.message));
  scrollTo(0, 0);
}
// ---------- "How it works" pop-up video ----------
const howDlg = $('#howdlg'), howFrame = $('#howframe');
function openHow() {
  howFrame.src = '/just-saying.html?embed&autoplay';
  howDlg.showModal();
  localStorage.setItem('bp-howseen', '1');
  document.body.classList.add('howseen');
}
function closeHow() {
  howFrame.contentWindow?.postMessage('stop', location.origin);
  howFrame.src = 'about:blank';
  if (howDlg.open) howDlg.close();
}
$('#howbubble').onclick = openHow;
$('#howclose').onclick = closeHow;
howDlg.addEventListener('cancel', e => { e.preventDefault(); closeHow(); });
howDlg.addEventListener('click', e => { if (e.target === howDlg) closeHow(); });
document.addEventListener('click', e => { if (e.target.closest('a[href="/just-saying.html"]')) { e.preventDefault(); openHow(); } });
document.body.classList.toggle('howseen', !!localStorage.getItem('bp-howseen'));
// Nairobi street video: visible from the top, grows stronger with scroll progress.
const cityBg = $('#citybg'), calm = matchMedia('(prefers-reduced-motion: reduce)');
// Skip the video on Data Saver or slow networks (poster still shows), and start it only after the page has loaded.
const net = navigator.connection, slowNet = !!net && (net.saveData || /2g|3g/.test(net.effectiveType || ''));
let pageLoaded = document.readyState === 'complete';
addEventListener('load', () => { pageLoaded = true; onScroll(); }, { once: true });
function onScroll() {
  document.body.classList.toggle('scrolled', scrollY > 240);
  const p = Math.min(1, scrollY / Math.max(400, document.documentElement.scrollHeight - innerHeight));
  document.documentElement.style.setProperty('--p', p.toFixed(3));
  if (pageLoaded && cityBg.paused && !calm.matches && !slowNet) cityBg.play().catch(() => {});
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('hashchange', () => setTimeout(onScroll, 50));
onScroll();

addEventListener('hashchange', route);
saveCart();
route();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');
