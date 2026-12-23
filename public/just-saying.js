// "Your City Plug" — Zawadi walks a customer through BebaPoa, scene by scene.
import { HUBS, quote, kes } from './core.js';

const $ = s => document.querySelector(s);
const basket = [{ itemId: 'L1', qty: 1 }, { itemId: 'B1', qty: 1 }, { itemId: 'M2', qty: 1 }];
const q = quote(basket);
const hub = HUBS[0];
const ID = 'BP-7K2QX';
const d = s => `style="--d:${s}s"`;
const tap = (x, y, s) => `<span class="tap" style="left:${x}px;top:${y}px;--d:${s}s"></span>`;
const roads = `<svg viewBox="0 0 228 250" aria-hidden="true"><g stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round">
  <path d="M0 200 L228 140"/><path d="M60 0 L90 250"/><path d="M0 90 L228 60"/><path d="M160 0 L190 250"/><path d="M0 30 L120 250"/></g>
  <g fill="#D8F0DD"><circle cx="190" cy="200" r="26"/><circle cx="20" cy="140" r="18"/></g></svg>`;

const SCENES = [
  { label: 'Errands, the hard way', dur: 7, wave: true,
    say: 'Hey, I’m Zawadi, your city plug. In Nairobi, one errand can mean <em>five shops, five fares</em> and a whole lost day. <em>Wacha nikupeleke na mtaratara.</em>',
    screen: `<div class="scr splash"><img src="/icon.svg" alt=""><b>beba<span>poa</span></b><p class="pop" ${d(.6)}>Shop many shops.<br>Collect at one spot.</p><p class="punch pop" ${d(2.2)}>Wacha nikupeleke<br>na mtaratara 😉</p></div>` },
  { label: '1 · Sign in', dur: 7,
    say: 'First, open BebaPoa and sign in with just your <em>name and M-Pesa number</em>. No long forms.',
    screen: `<div class="scr"><p class="s-h">Karibu BebaPoa 👋</p><p class="s-m">Sign in to start shopping</p>
      <div class="s-in"><small>Your name</small><span class="typed" style="--d:.6s;--w:3.6em">Amina</span></div>
      <div class="s-in"><small>M-Pesa / WhatsApp number</small><span class="typed" style="--d:1.8s;--w:7.4em">0712 345 678</span></div>
      <div class="s-btn coral pop" ${d(3)}>Get started</div>${tap(110, 196, 3.6)}
      <p class="s-m" style="text-align:center">— or —</p><div class="s-btn" style="background:#25D366;color:#06331b">💬 Continue on WhatsApp</div></div>` },
  { label: '2 · Shop many sellers', dur: 9,
    say: 'Now shop like it’s one store: a charger from <em>Luthuli</em>, kitenge from <em>Biashara Street</em>, tomatoes from <em>Marikiti</em>. Three sellers, one cart.',
    screen: `<div class="scr"><span class="s-m">Good morning, Amina 👋</span><p class="s-h">Shop many shops</p>
      <div class="s-in">🔍 <span class="s-m">Search chargers, kitenge…</span></div>
      <div class="chipsx"><span>✨ All</span><span>🔌 Electronics</span><span>🧵 Fabrics</span><span>🥬 Fresh</span></div>
      <div class="grid2">
        <div class="p pop" ${d(.3)}><div class="im" style="background:#E8F0FF">🔌</div><b>Type-C charger</b><small>Luthuli Ave</small><span class="pr">KES 650</span><span class="plus">+</span></div>
        <div class="p pop" ${d(.5)}><div class="im" style="background:#FCE8F3">👗</div><b>Kitenge 6 yards</b><small>Biashara St</small><span class="pr">KES 1,400</span><span class="plus">+</span></div>
        <div class="p pop" ${d(.7)}><div class="im" style="background:#E7F7EC">🍅</div><b>Tomatoes 1kg</b><small>Marikiti</small><span class="pr">KES 120</span><span class="plus">+</span></div>
        <div class="p pop" ${d(.9)}><div class="im" style="background:#FFF7D6">🔒</div><b>Padlock</b><small>Kamukunji</small><span class="pr">KES 450</span><span class="plus">+</span></div>
      </div>${tap(98, 268, 1.8)}${tap(212, 268, 3.2)}${tap(98, 384, 4.6)}
      <span class="badge">🛒<i class="late" ${d(1.9)}>1</i><i class="late" ${d(3.3)}>2</i><i class="late" ${d(4.7)}>3</i></span></div>` },
  { label: '3 · One cart, one fee', dur: 8,
    say: 'Here’s the magic: <em>one runner fee</em> covers every shop. You see every shilling before you pay.',
    screen: `<div class="scr"><p class="s-h">My cart</p><span class="s-m">3 items · 3 shops · 1 trip</span>
      <div class="s-card ln pop" ${d(.2)}><span class="im" style="background:#E8F0FF">🔌</span><span>Type-C charger<br><span class="s-m">Luthuli Tech Spot</span></span></div>
      <div class="s-card ln pop" ${d(.4)}><span class="im" style="background:#FCE8F3">👗</span><span>Kitenge 6 yards<br><span class="s-m">Biashara Fabrics</span></span></div>
      <div class="s-card ln pop" ${d(.6)}><span class="im" style="background:#E7F7EC">🍅</span><span>Tomatoes 1kg<br><span class="s-m">Marikiti Fresh</span></span></div>
      <div class="s-card pop" ${d(1.2)}><div class="row"><span class="s-m">Goods</span><span>${kes(q.goods)}</span></div><div class="row"><span class="s-m">Service fee</span><span>${kes(q.serviceFee)}</span></div>
        <div class="row"><span class="s-m">Runner · 1 trip</span><span>${kes(q.runnerFee)}</span></div><div class="row"><span class="s-m">Hub handling</span><span>${kes(q.hubFee)}</span></div>
        <div class="row tot"><span>Total</span><b>${kes(q.total)}</b></div></div>
      <div class="save pop" ${d(2.4)}>💡 You save ~KES 900 vs. doing it yourself</div></div>` },
  { label: '4 · Pick your hub', dur: 9,
    say: 'Pick a <em>collection hub</em> near you. Every hub is on the live map, with a real contact person and opening hours.',
    screen: `<div class="scr"><p class="s-h">Choose pickup hub</p>
      <div class="minimap">${roads}
        <span class="mpin" style="left:200px;top:40px">📍</span><span class="mpin sel" style="left:110px;top:150px;--d:1.4s">📍</span><span class="mpin" style="left:40px;top:220px">📍</span><span class="mpin" style="left:170px;top:200px">📍</span>
        ${tap(96, 126, 1.2)}</div>
      <div class="s-card pop" ${d(1.6)}><b>📍 ${hub.name}</b><br><span class="s-m">👤 ${hub.contact} · 🕒 ${hub.hours}</span><div class="row" style="margin-top:6px"><span>📞 Call</span><span>💬 WhatsApp</span><span>🧭 Directions</span></div></div>
      <div class="s-btn coral pop" ${d(2.6)}>Confirm hub</div></div>` },
  { label: '5 · Pay with M-Pesa', dur: 7,
    say: 'Pay with <em>M-Pesa</em>. Quick, safe, done.',
    screen: `<div class="scr"><p class="s-h">Payment</p><div class="s-card">🟢 <b>M-Pesa</b> <span class="s-m">· Till</span></div><div class="s-btn coral">Pay ${kes(q.total)}</div>
      <div class="dim" style="animation-delay:.8s;opacity:0"><div class="mpesa" style="width:100%">
        <div class="gone" ${d(3.4)}><b>M-PESA</b><p>Pay ${kes(q.total)} to BebaPoa for ${ID}?</p><div class="s-in">PIN <span class="typed" style="--d:1.6s;--w:3em">● ● ● ●</span></div></div>
        <div class="late" ${d(3.6)}><p class="g">✓ Payment received</p><p class="s-m">${ID} · ${kes(q.total)}</p></div></div></div></div>` },
  { label: '6 · Sellers get it on WhatsApp', dur: 9,
    say: 'Instantly, each seller gets the order <em>on WhatsApp</em>. They pack it and simply reply <em>READY</em>.',
    screen: `<div class="scr wa"><div class="hd">🟢 BebaPoa Bot <span class="s-m" style="color:#cfe">· to sellers</span></div>
      <div class="mb pop" ${d(.4)}>🛍️ New order ${ID} for <b>Luthuli Tech Spot</b>:\n• 1 x Type-C charger\nReply READY ${ID}</div>
      <div class="mb me pop" ${d(1.6)}>READY ${ID}</div>
      <div class="mb pop" ${d(2.8)}>🛍️ New order ${ID} for <b>Biashara Fabrics</b>:\n• 1 x Kitenge 6 yards</div>
      <div class="mb me pop" ${d(3.8)}>READY ${ID} ✅</div>
      <div class="mb pop" ${d(5)}>🛍️ New order ${ID} for <b>Marikiti Fresh</b>:\n• 1 x Tomatoes 1kg</div>
      <div class="mb me pop" ${d(6)}>READY ${ID} 🍅</div></div>` },
  { label: '7 · One runner, one trip', dur: 9,
    say: 'A nearby <em>runner</em> accepts the job and does one trip: shop, to shop, to your hub. You watch every step.',
    screen: `<div class="scr"><p class="s-h">Live tracking</p><span class="s-m">🏍️ Brian is collecting your items</span>
      <div class="minimap">${roads}
        <svg viewBox="0 0 228 250" aria-hidden="true"><path d="M40 220 L100 170 L70 110 L150 80 L200 30" stroke="#F25C3B" stroke-width="4" stroke-dasharray="7 6" fill="none"/></svg>
        <span class="mpin" style="left:40px;top:220px">🔌</span><span class="tick" style="left:40px;top:220px;--d:.8s">✓</span>
        <span class="mpin" style="left:100px;top:170px">👗</span><span class="tick" style="left:100px;top:170px;--d:2.4s">✓</span>
        <span class="mpin" style="left:70px;top:110px">🍅</span><span class="tick" style="left:70px;top:110px;--d:3.7s">✓</span>
        <span class="mpin" style="left:200px;top:30px">📍</span><span class="tick" style="left:200px;top:30px;--d:6.5s">✓</span>
        <span class="runner" aria-hidden="true">🏍️</span></div>
      <div class="s-card row"><span>🧑🏾 <b>Brian</b><br><span class="s-m">Your runner</span></span><span>📞 💬</span></div></div>` },
  { label: '8 · Collect at the hub', dur: 9,
    say: 'When everything is at the hub, you get a WhatsApp with the <em>map pin and contact person</em>. Walk in, collect, done!',
    screen: `<div class="scr"><div class="notif pop" ${d(.3)}><span class="ic">💬</span><span><b>BebaPoa</b><br>✅ ${ID} is ready at ${hub.name}. Contact: ${hub.contact}. 📍 Map pin inside.</span></div>
      <div class="done pop" ${d(2.2)}><div class="big">🎉</div><p class="s-h">Order collected!</p><p class="s-m">3 shops · 1 runner · 1 hub</p><div class="s-btn">Rate your errand ⭐⭐⭐⭐⭐</div></div>
      ${['🎊', '✨', '🛍️', '🎉', '⭐', '🎊', '✨'].map((c, i) => `<span class="confetti" style="left:${20 + i * 32}px;--d:${2.3 + i * .15}s">${c}</span>`).join('')}</div>` },
  { label: 'BebaPoa', dur: 8, wave: true,
    say: 'Many shops. One runner. One spot. <em>BebaPoa</em>, your city plug. 😉',
    screen: `<div class="scr splash"><img src="/icon.svg" alt=""><b>beba<span>poa</span></b><p>Shop many shops.<br>Collect at one spot.</p>
      <a class="s-btn coral pop" ${d(1)} href="/#shop" style="text-decoration:none;width:80%">Start shopping</a>
      <a class="s-btn pop" ${d(1.3)} href="/#whatsapp" style="text-decoration:none;width:80%;background:#25D366;color:#06331b">💬 Order on WhatsApp</a></div>` },
];

// ---- player ----
const stage = $('#stage'), screen = $('#screen'), caption = $('#caption'), avatar = $('#avatar');
let i = -1, t = 0, playing = false, last = 0, speaking = false, sound = true, voice;
const track = $('#track');
track.innerHTML = SCENES.map((s, k) => `<button aria-label="Chapter: ${s.label.replace(/<[^>]+>/g, '')}" data-k="${k}"><i></i></button>`).join('');
const plain = html => html.replace(/<[^>]+>/g, '');
const pickVoice = () => { const vs = speechSynthesis?.getVoices() || []; voice = vs.find(v => /en-KE/i.test(v.lang)) || vs.find(v => /en-(ZA|NG|GB)/i.test(v.lang) && /female|zira|libby|sonia|susan/i.test(v.name)) || vs.find(v => /^en/i.test(v.lang)); };
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }

function speak(text) {
  if (!sound || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace('…', ',').replace('😉', ''));
  if (voice) u.voice = voice;
  u.rate = 1.02; u.pitch = 1.08;
  u.onstart = () => (speaking = true);
  u.onend = u.onerror = () => (speaking = false);
  speaking = true;
  speechSynthesis.speak(u);
}

function go(k) {
  i = k; t = 0;
  const s = SCENES[i];
  screen.innerHTML = s.screen;
  avatar.parentElement.classList.toggle('wave', !!s.wave);
  $('#chapter').textContent = `${i + 1}/${SCENES.length} · ${s.label}`;
  track.querySelectorAll('i').forEach((b, n) => (b.style.width = n < i ? '100%' : '0'));
  caption.innerHTML = '';
  speak(plain(s.say));
}

function frame() {
  const now = performance.now();
  const dt = Math.min(.25, (now - last) / 1000); last = now;
  if (playing && i >= 0) {
    t += dt;
    const s = SCENES[i];
    const shown = Math.min(1, t / (s.dur * .55));
    const chars = Math.round(plain(s.say).length * shown);
    caption.innerHTML = truncateHtml(s.say, chars);
    avatar.parentElement.classList.toggle('talking', speaking || shown < 1);
    track.children[i].firstChild.style.width = Math.min(100, (t / s.dur) * 100) + '%';
    if (t >= s.dur && (!speaking || t > s.dur + 8)) i < SCENES.length - 1 ? go(i + 1) : end(); // some Android voices never fire onend
  }
}

// Reveal the first n visible characters of a string containing simple tags.
function truncateHtml(html, n) {
  let out = '', count = 0;
  for (const part of html.split(/(<[^>]+>)/)) {
    if (part.startsWith('<')) { out += part; continue; }
    const take = Math.max(0, Math.min(part.length, n - count));
    out += part.slice(0, take); count += take;
  }
  return out;
}

function setPlaying(p) {
  playing = p;
  stage.classList.toggle('paused', !p);
  $('#play').textContent = p ? '⏸' : '▶';
  $('#play').setAttribute('aria-label', p ? 'Pause' : 'Play');
  if ('speechSynthesis' in window) p ? speechSynthesis.resume() : speechSynthesis.pause();
  if (!p) avatar.parentElement.classList.remove('talking');
}

let onEnd;
function end() { setPlaying(false); avatar.parentElement.classList.add('wave'); onEnd?.(); }
function start() { $('#bigplay').hidden = true; setPlaying(true); go(0); }

$('#bigplay').onclick = start;
$('#play').onclick = () => (i < 0 ? start() : setPlaying(!playing));
$('#restart').onclick = start;
$('#sound').onclick = e => {
  sound = !sound;
  e.currentTarget.textContent = sound ? '🔊' : '🔇';
  e.currentTarget.classList.remove('nudge');
  if (sound && i >= 0) { speak(plain(SCENES[i].say)); if (!playing) setPlaying(true); }
  e.currentTarget.setAttribute('aria-pressed', sound);
  e.currentTarget.setAttribute('aria-label', sound ? 'Voice-over on' : 'Voice-over off');
  if (!sound) { speechSynthesis?.cancel(); speaking = false; }
};
track.onclick = e => { const b = e.target.closest('[data-k]'); if (b) { $('#bigplay').hidden = true; setPlaying(true); go(+b.dataset.k); } };

// Save as video: records this tab (the browser asks which tab to share) while the explainer plays once.
$('#rec').onclick = async () => {
  if (!navigator.mediaDevices?.getDisplayMedia) return alert('Recording needs desktop Chrome or Edge.');
  let stream;
  try { stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: true, preferCurrentTab: true }); } catch { return; }
  const rec = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm' });
  const chunks = [];
  rec.ondataavailable = e => chunks.push(e.data);
  rec.onstop = () => {
    stream.getTracks().forEach(tr => tr.stop());
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob(chunks, { type: 'video/webm' })), download: 'BebaPoa-Just-Saying.webm' });
    a.click();
  };
  onEnd = () => { onEnd = null; setTimeout(() => rec.stop(), 800); };
  stream.getVideoTracks()[0].onended = () => rec.state === 'recording' && rec.stop();
  rec.start();
  start();
};

// Scale the phone so the whole scene fits the viewport (phones, tablets, the app pop-up).
const params = new URLSearchParams(location.search);
const embed = params.has('embed');
document.body.classList.toggle('embed', embed);
function fit() {
  const narrow = innerWidth <= 820;
  const chrome = embed ? 92 : 190;               // controls + header space
  const presenter = narrow ? 150 : 0;            // caption row under the phone
  const h = (embed ? innerHeight - chrome : Math.min(innerHeight - chrome, 700)) - presenter - 40;
  const w = narrow ? innerWidth - 40 : 300;
  stage.style.setProperty('--s', Math.max(.45, Math.min(1, h / 560, w / 280)).toFixed(3));
}
addEventListener('resize', fit); fit();

// A timer, not requestAnimationFrame: keeps captions and voice-over in sync even when the tab is in the background.
last = performance.now(); setInterval(frame, 50);
if (params.has('autoplay')) {
  // Browsers block sound until a tap, so start silent with captions and invite a tap for voice.
  sound = false;
  const b = $('#sound');
  b.textContent = '🔇 Tap for voice'; b.classList.add('nudge'); b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', 'Voice-over off');
  start();
}
addEventListener('message', e => { if (e.origin === location.origin && e.data === 'stop') { setPlaying(false); speechSynthesis?.cancel(); } });
