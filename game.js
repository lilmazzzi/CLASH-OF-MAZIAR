/* ═══════════════════════════════════════════════
   CLASH OF MAZIAR — منطق بازی، صدا و افکت‌ها
   ═══════════════════════════════════════════════ */
'use strict';
(() => {

/* ───────── ابزارهای کوچک ───────── */
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const MS = n => { try { window.CMM && CMM.scene(n); } catch {} };
const PM = () => { try { return window.parent !== window ? window.parent.CMMusic : null; } catch { return null; } };
const rand = (a, b) => a + Math.random() * (b - a);
const fa = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};

const LOW = (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 4) <= 2;
const RAR = {
  legendary: { rank: 3, label: 'LEGENDARY' },
  epic:      { rank: 2, label: 'EPIC' },
  rare:      { rank: 1, label: 'RARE' }
};
const ORD = ['اول', 'دوم', 'سوم', 'چهارم', 'پنجم'];
const ROUNDS = 3, HAND = 5;

const CARDS = (window.CARDS || []).map(c => ({ ...c, rarity: RAR[c.rarity] ? c.rarity : 'rare', level: Number(c.level) || 1 }));

/* ───────── بارگذاری عکس با هر پسوندی ───────── */
const EXTS = ['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'svg', 'jfif', 'JPG', 'JPEG', 'PNG', 'WEBP'];
const imgCache = new Map();
const miss = new Set((() => { try { return JSON.parse(sessionStorage.getItem('cm_miss') || '[]'); } catch { return []; } })());
function loadImage(card) {
  if (imgCache.has(card.id)) return imgCache.get(card.id);
  if (miss.has(card.id)) { const n = Promise.resolve(null); imgCache.set(card.id, n); return n; }
  const list = card.image ? [card.image] : EXTS.map(e => `images/${card.id}.${e}`);
  const probe = u => new Promise(r => { const i = new Image(); i.onload = () => r(true); i.onerror = () => r(false); i.src = u; });
  const p = Promise.all(list.map(probe)).then(res => { const k = res.indexOf(true);
    if (k < 0) { miss.add(card.id); try { sessionStorage.setItem('cm_miss', JSON.stringify([...miss])); } catch {} }
    return k >= 0 ? list[k] : null; });
  imgCache.set(card.id, p);
  return p;
}

/* ═══════════════════════════════════════════════
   صدا (همه با Web Audio ساخته می‌شن؛ فایل صوتی لازم نیست)
   ═══════════════════════════════════════════════ */
const Snd = (() => {
  let ctx, master, sfx, mus, noiseBuf;
  let sfxOn = store.get('sfx', true), musOn = store.get('music', true);
  let step = 0, nextT = 0, timer = null;

  function init() {
    const M = PM(); if (M) M.unlock();
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = .9; master.connect(ctx.destination);
    sfx = ctx.createGain(); sfx.gain.value = sfxOn ? 1 : 0; sfx.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  function tone(f, t0, dur, o = {}) {
    const { type = 'sine', vol = .2, to = null, attack = .005, dest = sfx } = o;
    const os = ctx.createOscillator(), g = ctx.createGain();
    os.type = type; os.frequency.setValueAtTime(f, t0);
    if (to) os.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    os.connect(g); g.connect(dest); os.start(t0); os.stop(t0 + dur + .05);
  }
  function noise(t0, dur, o = {}) {
    const { vol = .2, type = 'bandpass', f0 = 1000, f1 = null, q = 1, att = null } = o;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t0);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + (att ?? Math.min(.02, dur / 3)));
    g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(sfx);
    s.start(t0, Math.random()); s.stop(t0 + dur + .05);
  }

  /* موسیقی‌ی پس‌زمینه: آکورد Am – F – C – G با آرپژ آروم */
  const CH = [[220, 261.63, 329.63], [174.61, 220, 261.63], [261.63, 329.63, 392], [196, 246.94, 293.66]];
  const ARP = [0, 1, 2, 1, 2, 1, 0, 2];
  function schedule() {
    if (!ctx) return;
    if (nextT < ctx.currentTime - 1) nextT = ctx.currentTime + .1;
    while (nextT < ctx.currentTime + .45) {
      const bar = Math.floor(step / 8) % 4, i = step % 8, ch = CH[bar];
      if (i === 0) ch.forEach(f => tone(f / 2, nextT, 2.7, { vol: .11, attack: .7, dest: mus }));
      tone(ch[ARP[i]] * 2, nextT, .55, { type: 'triangle', vol: .07, dest: mus });
      step++; nextT += .3;
    }
  }

  const S = {
    click()  { const t = ctx.currentTime; tone(520, t, .09, { type: 'triangle', vol: .2, to: 780 }); },
    select() { const t = ctx.currentTime; tone(620, t, .12, { type: 'sine', vol: .22, to: 930 }); tone(1240, t + .04, .1, { vol: .08 }); },
    deal()   { const t = ctx.currentTime; noise(t, .16, { type: 'highpass', f0: 1500, f1: 5000, vol: .12 }); tone(300, t, .08, { type: 'triangle', vol: .06, to: 500 }); },
    flip()   { const t = ctx.currentTime; noise(t, .2, { f0: 700, f1: 3200, q: 2, vol: .2 }); tone(260, t, .22, { type: 'triangle', vol: .12, to: 640 }); },
    charge() { const t = ctx.currentTime; tone(150, t, .55, { type: 'sawtooth', vol: .1, to: 420 }); noise(t, .55, { f0: 300, f1: 2400, q: 1.5, vol: .12, att: .45 }); },
    clash()  {
      const t = ctx.currentTime;
      tone(170, t, .5, { vol: .6, to: 34 });
      noise(t, .38, { type: 'lowpass', f0: 3500, f1: 200, vol: .6 });
      tone(1180, t, .7, { type: 'triangle', vol: .12 }); tone(1830, t, .6, { type: 'triangle', vol: .09 }); tone(2650, t, .45, { vol: .06 });
    },
    burn() {
      const t = ctx.currentTime;
      noise(t, 1.9, { type: 'bandpass', f0: 500, f1: 3400, q: .7, vol: .38, att: .25 });
      noise(t, 1.9, { type: 'lowpass', f0: 700, f1: 150, vol: .35, att: .15 });
      tone(90, t, 1.6, { type: 'sawtooth', vol: .05, to: 55 });
      for (let i = 0; i < 28; i++) noise(t + rand(.05, 1.7), rand(.015, .05), { type: 'highpass', f0: rand(2500, 7000), vol: rand(.12, .3) });
    },
    point()  { const t = ctx.currentTime; [523.25, 659.25, 783.99].forEach((f, i) => tone(f, t + i * .09, .35, { type: 'triangle', vol: .22 })); },
    whoosh() {
      const t = ctx.currentTime;
      noise(t, 1.5, { f0: 150, f1: 3000, q: .8, vol: .35, att: .8 });
      tone(110, t, 2.2, { vol: .18, attack: .9, to: 220 });
      tone(220, t + .3, 2.2, { type: 'triangle', vol: .08, attack: .9 });
    },
    roundWin() {
      const t = ctx.currentTime;
      [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, t + i * .11, .55, { type: 'triangle', vol: .2 }));
      tone(130.8, t, 1.2, { vol: .2 });
    },
    fanfare() {
      const t = ctx.currentTime;
      const seq = [[523.25, 0], [523.25, .16], [523.25, .32], [698.46, .5], [659.25, .9], [783.99, 1.1], [1046.5, 1.5]];
      seq.forEach(([f, d]) => { tone(f, t + d, .5, { type: 'square', vol: .1 }); tone(f / 2, t + d, .5, { type: 'triangle', vol: .16 }); });
      [261.63, 329.63, 392, 523.25].forEach(f => tone(f, t + 1.5, 2.2, { type: 'sawtooth', vol: .06, attack: .05 }));
    }
  };

  return {
    init,
    play(n) { if (n === 'clash' || n === 'burn' || n === 'fanfare') { const M = PM(); if (M) M.duck(n === 'clash' ? 700 : 1500); } if (!ctx || !sfxOn || !S[n]) return; try { S[n](); } catch (e) { console.warn(e); } },
    get sfxOn() { return sfxOn; }, get musOn() { const M = PM(); return M ? M.on : false; },
    toggleSfx()   { sfxOn = !sfxOn; store.set('sfx', sfxOn); if (sfx) sfx.gain.value = sfxOn ? 1 : 0; },
    toggleMusic() { const M = PM(); if (M) M.toggle(); }
  };
})();

/* ═══════════════════════════════════════════════
   افکت‌های تصویری: پس‌زمینه‌ی ستاره‌ای + ذرات (آتش، جرقه، کاغذ‌رنگی)
   ═══════════════════════════════════════════════ */
const fxc = $('#fx'), fctx = fxc.getContext('2d');
const bgc = $('#bg'), bctx = bgc.getContext('2d');
let W = 0, H = 0, DPR = 1;
const stars = [];
function resize() {
  DPR = LOW ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  for (const c of [fxc, bgc]) { c.width = W * DPR; c.height = H * DPR; c.getContext('2d').setTransform(DPR, 0, 0, DPR, 0, 0); }
  stars.length = 0;
  const n = Math.round(Math.min(110, W * H / 14000));
  for (let i = 0; i < n; i++) stars.push({
    x: Math.random() * W, y: Math.random() * H, r: rand(.6, 2.4), vy: rand(4, 18),
    ph: Math.random() * 6.28, hue: Math.random() < .5 ? rand(40, 50) : rand(250, 290)
  });
}
addEventListener('resize', resize); resize();

const P = [];
const CONF = ['#ff5f6d', '#ffc371', '#47e8a4', '#4facfe', '#c471ed', '#ffd24a', '#ffffff'];
const addP = o => { if (P.length < (LOW ? 500 : 1800) && (!LOW || Math.random() < .6)) P.push({ life: 0, ph: Math.random() * 6.28, ...o }); };
const FX = {
  ember(x, y, big = 1) { addP({ type: 'ember', x, y, vx: rand(-28, 28), vy: -rand(60, 210), max: rand(.6, 1.5), size: rand(1.6, 4.6) * big, hue: rand(8, 48) }); },
  smoke(x, y) { addP({ type: 'smoke', x, y, vx: rand(-14, 14), vy: -rand(25, 70), max: rand(1, 1.9), size: rand(8, 18) }); },
  sparks(x, y, n = 40, spd = 520) {
    for (let i = 0; i < n; i++) { const a = rand(0, 6.283), s = rand(spd * .2, spd); addP({ type: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 90, max: rand(.35, .95), size: rand(1.4, 3), hue: rand(25, 58) }); }
  },
  confetti(x, y, n = 20, burst = false) {
    for (let i = 0; i < n; i++) addP({
      type: 'confetti', x: x + rand(-30, 30), y,
      vx: burst ? rand(-380, 380) : rand(-50, 50), vy: burst ? -rand(250, 700) : rand(110, 260),
      max: rand(2.6, 4.6), w: rand(6, 12), h: rand(4, 8), rot: rand(0, 6.28), vr: rand(-9, 9), col: CONF[Math.floor(Math.random() * CONF.length)], burst
    });
  }
};
let last = performance.now();
function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;

  // پس‌زمینه
  bctx.clearRect(0, 0, W, H);
  for (const s of stars) {
    s.y -= s.vy * dt; s.ph += dt * 1.6;
    if (s.y < -6) { s.y = H + 6; s.x = Math.random() * W; }
    const a = .25 + .35 * (.5 + .5 * Math.sin(s.ph));
    bctx.fillStyle = `hsla(${s.hue},90%,75%,${a})`;
    bctx.beginPath(); bctx.arc(s.x, s.y, s.r, 0, 6.283); bctx.fill();
  }

  // ذرات
  fctx.clearRect(0, 0, W, H);
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i]; p.life += dt;
    if (p.life >= p.max || p.y > H + 40) { P[i] = P[P.length - 1]; P.pop(); continue; }
    const k = p.life / p.max;
    if (p.type === 'ember') {
      p.x += p.vx * dt + Math.sin(p.life * 9 + p.ph) * 24 * dt; p.y += p.vy * dt; p.vy *= .992;
      const r = p.size * (1 - k * .65), a = 1 - k;
      fctx.globalCompositeOperation = 'lighter';
      fctx.fillStyle = `hsla(${p.hue},100%,55%,${a * .22})`; fctx.beginPath(); fctx.arc(p.x, p.y, r * 3.2, 0, 6.283); fctx.fill();
      fctx.fillStyle = `hsla(${p.hue + 8},100%,${62 + 20 * (1 - k)}%,${a})`; fctx.beginPath(); fctx.arc(p.x, p.y, r, 0, 6.283); fctx.fill();
    } else if (p.type === 'smoke') {
      p.x += p.vx * dt; p.y += p.vy * dt;
      fctx.globalCompositeOperation = 'source-over';
      fctx.fillStyle = `rgba(70,60,66,${(1 - k) * .3})`; fctx.beginPath(); fctx.arc(p.x, p.y, p.size * (1 + k * 1.6), 0, 6.283); fctx.fill();
    } else if (p.type === 'spark') {
      p.vy += 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      fctx.globalCompositeOperation = 'lighter';
      fctx.strokeStyle = `hsla(${p.hue},100%,${65 + 25 * (1 - k)}%,${1 - k})`; fctx.lineWidth = p.size; fctx.lineCap = 'round';
      fctx.beginPath(); fctx.moveTo(p.x, p.y); fctx.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); fctx.stroke();
    } else if (p.type === 'confetti') {
      if (p.burst) p.vy += 520 * dt;
      p.x += p.vx * dt + Math.sin(p.life * 4 + p.ph) * 30 * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      if (p.burst) { p.vx *= .985; }
      fctx.globalCompositeOperation = 'source-over';
      fctx.save(); fctx.translate(p.x, p.y); fctx.rotate(p.rot); fctx.scale(1, Math.abs(Math.sin(p.life * 6 + p.ph)) + .15);
      fctx.globalAlpha = k > .85 ? (1 - k) / .15 : 1; fctx.fillStyle = p.col; fctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); fctx.restore();
    }
  }
  fctx.globalAlpha = 1; fctx.globalCompositeOperation = 'source-over';
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* ═══════════════════════════════════════════════
   وضعیت بازی
   ═══════════════════════════════════════════════ */
const S = { names: ['بازیکن ۱', 'بازیکن ۲'], hands: [[], []], roundWins: [0, 0], turnWins: [0, 0], round: 0, turn: 0, history: [] };
let token = 0;
class Abort extends Error {}
const skip = ms => new Promise((res, rej) => { const t = token; const done = () => { clearTimeout(id); removeEventListener('pointerdown', done); t === token ? res() : rej(new Abort()); }; const id = setTimeout(done, ms); addEventListener('pointerdown', done); });
const sleep = ms => { const t = token; return new Promise((res, rej) => setTimeout(() => (t === token ? res() : rej(new Abort())), ms)); };
let waiter = null;
const waitAct = () => new Promise(r => { waiter = r; });
let confettiTimer = null;

const ov = $('#overlay'), dlg = $('#dlg'), app = $('#app');
const showOv = (html, cls = '') => { ov.innerHTML = html; ov.className = 'overlay show ' + cls; };
const hideOv = () => ov.classList.remove('show');
const showDlg = html => { dlg.innerHTML = html; dlg.classList.add('show'); };
const hideDlg = () => dlg.classList.remove('show');
const showScreen = id => { $$('.screen').forEach(s => s.classList.toggle('active', s.id === id)); MS({ menu: 'menu', game: 'game', gallery: 'chill' }[id]); };

/* ───────── ساخت کارت ───────── */
function makeCard(c, { down = false } = {}) {
  const cw = document.createElement('div');
  cw.className = 'cw'; cw.dataset.r = c.rarity;
  cw.innerHTML = `
    <div class="card r-${c.rarity}${down ? ' down' : ''}">
      <div class="face front">
        <div class="lvl${c.level >= 100 ? ' l3' : ''}"><small>لول</small><span>${fa(c.level)}</span></div>
        <div class="art"><div class="emoji${c.emoji ? '' : ' ini'}">${c.emoji || esc([...c.name][0] || '؟')}</div></div>
        <div class="nameplate"><b>${esc(c.name)}</b><i>${RAR[c.rarity].label}</i></div>
        <div class="shine"></div>
      </div>
      <div class="face back"></div>
      <div class="scorch"></div>
    </div>`;
  loadImage(c).then(u => { if (u) { const a = $('.art', cw); a.style.backgroundImage = `url("${u}")`; a.classList.add('has-img'); } });
  return cw;
}
function flip(cw) {
  const c = $('.card', cw);
  c.classList.add('flipping');
  setTimeout(() => c.classList.remove('down'), 220);
  setTimeout(() => c.classList.remove('flipping'), 500);
}

/* ───────── مقایسه ───────── */
function cmp(a, b) {
  const ra = RAR[a.rarity].rank, rb = RAR[b.rarity].rank;
  if (ra !== rb) return ra > rb ? 1 : -1;
  if (a.level !== b.level) return a.level > b.level ? 1 : -1;
  return 0;
}

/* ───────── HUD ───────── */
function updateHud() {
  for (const p of [0, 1]) {
    $('#nm' + p).textContent = S.names[p];
    $('#sn' + p).textContent = S.names[p];
    $('#ts' + p).textContent = fa(S.turnWins[p]);
    $('#pips' + p).innerHTML = Array.from({ length: ROUNDS }, (_, i) => `<i class="${i < S.roundWins[p] ? 'on' : ''}"></i>`).join('');
  }
  const r = Math.min(S.round, ROUNDS - 1), t = Math.min(S.turn, HAND - 1);
  $('#roundLab').textContent = `مرحله ${ORD[r]} از ${fa(ROUNDS)}`;
  $('#turnLab').textContent = `دست ${fa(t + 1)} از ${fa(HAND)}`;
}
function popScore(p) {
  const el = $('#ts' + p); el.textContent = fa(S.turnWins[p]);
  el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
}

/* ───────── افکت‌ها ───────── */
function centerOf(el) { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
function impact(cws) {
  const a = centerOf(cws[0]), b = centerOf(cws[1]);
  const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
  Snd.play('clash');
  app.classList.remove('shake'); void app.offsetWidth; app.classList.add('shake');
  const fl = $('#flash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
  const sh = document.createElement('div'); sh.className = 'shock'; sh.style.left = x + 'px'; sh.style.top = y + 'px';
  document.body.append(sh); setTimeout(() => sh.remove(), 900);
  FX.sparks(x, y, 70, 640);
  cws.forEach(c => c.classList.add('hit'));
  if (navigator.vibrate) try { navigator.vibrate(70); } catch {}
}
function burn(cw, silent = false, dur = 1200) {
  return new Promise(res => {
    const card = $('.card', cw);
    card.style.setProperty('--burn', '0');
    cw.classList.remove('hit', 'winner');
    cw.classList.add('burning');
    if (!silent) Snd.play('burn');
    const rect = cw.getBoundingClientRect(), t0 = performance.now();
    (function f(now) {
      const k = Math.min(1, (now - t0) / dur), b = Math.pow(k, 1.15) * 118;
      card.style.setProperty('--burn', b.toFixed(2));
      const y = rect.bottom - rect.height * Math.min(b, 100) / 100;
      const n = Math.ceil(rect.width / 9);
      for (let i = 0; i < n; i++) {
        if (b < 100 || Math.random() < .3) FX.ember(rect.left + Math.random() * rect.width, y + rand(-5, 5));
        if (Math.random() < .22) FX.smoke(rect.left + Math.random() * rect.width, y - rand(0, 14));
      }
      if (k < 1) requestAnimationFrame(f);
      else { cw.style.visibility = 'hidden'; res(); }
    })(t0);
  });
}

/* ═══════════════════════════════════════════════
   جریان بازی
   ═══════════════════════════════════════════════ */
async function dealOnline() {
  const byId = id => CARDS.find(c => c.id === id);
  if (NET.me === 0) { dealAll(); NET.send('deal', S.deals.map(p => p.map(h => h.map(c => c.id)))); }
  else S.deals = (await NET.recv('deal')).map(p => p.map(h => h.map(byId)));
}
/* آنلاین: هر دو هم‌زمان انتخاب می‌کنن؛ کارت حریف تا نبرد پشت‌ورو می‌مونه */
async function pickOnline(auto) {
  const me = NET.me, op = 1 - me, got = [null, null];
  let idx = 0;
  if (!auto) { idx = await chooseCard(me); $('#handZone').innerHTML = ''; }
  got[me] = S.hands[me].splice(idx, 1)[0];
  placeFaceDown(me, got[me]);
  if (!auto) NET.send('pick', idx);
  $('#handZone').innerHTML = `<div class="banner wait">منتظر انتخاب ${esc(S.names[op])}…</div>`;
  const j = auto ? 0 : await NET.recv('pick');
  got[op] = S.hands[op].splice(S.hands[op][j] ? j : 0, 1)[0];
  placeFaceDown(op, got[op]);
  await sleep(500);
  return got;
}
/* همه‌ی کارت‌ها یک بار بین مرحله‌ها پخش می‌شن؛ هیچ کارتی تکراری نیست */
function dealAll() {
  const per = HAND * 2; let d = shuffle(CARDS);
  while (d.length < per * ROUNDS) d = d.concat(shuffle(CARDS));
  S.deals = Array.from({ length: ROUNDS }, (_, r) => [d.slice(r * per, r * per + HAND), d.slice(r * per + HAND, (r + 1) * per)]);
}
function dealRound() { S.hands = S.deals[S.round].map(h => [...h]); }
function clearHolders() { for (const p of [0, 1]) $('#holder' + p).innerHTML = '<div class="ghost"></div>'; }

async function roundIntro(r) {
  clearHolders(); $('#handZone').innerHTML = ''; $('#arena').classList.remove('clash');
  showOv(`<div class="intro">
      <div class="intro-sub">آماده باش…</div>
      <div class="intro-main">مرحله ${ORD[r]}</div>
      <div class="intro-line"></div>
    </div>`, 'intro-ov');
  Snd.play('whoosh');
  await sleep(500); FX.sparks(W / 2, H / 2, 40, 360);
  await skip(1300);
  hideOv();
  await sleep(300);
}

function showCover(p) {
  showOv(`<div class="panel p${p}">
      <div class="eye">👀</div>
      <h2>نوبت ${esc(S.names[p])}</h2>
      <p>دستگاه رو بده به <b>${esc(S.names[p])}</b>.<br>حریف نگاه نکنه!</p>
      <button class="btn big" data-act="ready">آماده‌ام</button>
    </div>`);
  Snd.play('select');
  return waitAct();
}

function chooseCard(p) {
  return new Promise(resolve => {
    const hz = $('#handZone'), hand = S.hands[p];
    hz.innerHTML = `
      <div class="pickbar p${p}">
        <div class="hint">${esc(S.names[p])}، یکی از کارت‌هات رو انتخاب کن 👇</div>
        <button class="btn" disabled>بزن بریم ⚔️</button>
      </div>
      <div class="hand"></div>`;
    const row = $('.hand', hz), btn = $('.btn', hz);
    let sel = -1;
    const cws = hand.map((c, i) => {
      const cw = makeCard(c);
      cw.classList.add('inhand'); cw.style.setProperty('--i', i);
      setTimeout(() => Snd.play('deal'), i * 90);
      cw.addEventListener('click', () => {
        if (row.classList.contains('leaving')) return;
        cws.forEach(x => x.classList.remove('sel')); cw.classList.add('sel'); sel = i;
        btn.disabled = false; Snd.play('select');
      });
      row.append(cw); return cw;
    });
    btn.addEventListener('click', () => {
      if (sel < 0) return;
      row.classList.add('leaving'); btn.disabled = true; Snd.play('select');
      cws.forEach((c, i) => c.classList.add(i === sel ? 'launch' : 'fade'));
      setTimeout(() => resolve(sel), 420);
    });
  });
}

function placeFaceDown(p, card) {
  const h = $('#holder' + p); h.innerHTML = '';
  const cw = makeCard(card, { down: true }); cw.classList.add('drop');
  h.append(cw); Snd.play('deal');
}

/* کامپیوتر: آسان = تصادفی؛ سخت = با کمترین کارتیِ که احتمالاً می‌بره دست رو می‌گیره */
function botChoose() {
  const hand = S.hands[1], rnd = () => Math.floor(Math.random() * hand.length);
  if (S.bot !== 'hard' || Math.random() < .15) return rnd();
  const known = new Set([...hand, ...S.seen].map(c => c.id));
  const unseen = CARDS.filter(c => !known.has(c.id));
  const wp = hand.map(c => unseen.length ? unseen.filter(u => cmp(c, u) > 0).length / unseen.length : .5);
  let best = -1;
  wp.forEach((w, i) => { if (w >= .55 && (best < 0 || w < wp[best])) best = i; });
  return best >= 0 ? best : wp.indexOf(Math.min(...wp));
}
async function pick(p, auto) {
  let idx = 0;
  if (!auto) {
    if (S.bot && p === 1) {
      $('#handZone').innerHTML = `<div class="banner wait">${esc(S.names[1])} داره فکر می‌کنه…</div>`;
      await sleep(700); idx = botChoose();
    } else {
      if (!S.bot) { await showCover(p); hideOv(); await sleep(450); }
      idx = await chooseCard(p);
      $('#handZone').innerHTML = '';
    }
  }
  const card = S.hands[p].splice(idx, 1)[0];
  placeFaceDown(p, card);
  await sleep(auto ? 250 : 350);
  return card;
}

async function resolveTurn(ca, cb) {
  S.seen.push(ca, cb);
  const slots = [$('#slot0'), $('#slot1')];
  const holders = [$('#holder0'), $('#holder1')];
  const cws = holders.map(h => $('.cw', h));
  const hz = $('#handZone'); hz.innerHTML = '<div class="banner wait">آماده‌ی نبرد…</div>';
  await sleep(450);

  cws.forEach(flip); Snd.play('flip');
  await sleep(700);

  const res = cmp(ca, cb);
  $('#arena').classList.add('clash');
  slots.forEach(s => s.classList.add('charge')); Snd.play('charge');
  await sleep(560);
  slots.forEach(s => { s.classList.remove('charge'); s.classList.add('slam'); });
  await sleep(125);
  impact(cws);
  await sleep(600);
  slots.forEach(s => s.classList.remove('slam'));

  const w = res > 0 ? 0 : res < 0 ? 1 : -1;
  let title, sub, cls;
  if (w >= 0) {
    const wc = w === 0 ? ca : cb, lc = w === 0 ? cb : ca;
    S.turnWins[w]++; popScore(w); Snd.play('point');
    cws[w].classList.add('winner');
    title = `${S.names[w]} این دست رو برد!`; cls = 'b' + w;
    sub = RAR[wc.rarity].rank !== RAR[lc.rarity].rank
      ? `سبک ${RAR[wc.rarity].label} از ${RAR[lc.rarity].label} بالاتره`
      : `هر دو ${RAR[wc.rarity].label}؛ لول ${fa(wc.level)} در برابر ${fa(lc.level)}`;
  } else {
    title = 'مساوی شد!'; sub = 'هر دو کارت می‌سوزن'; cls = 'draw'; Snd.play('point');
  }
  hz.innerHTML = `<div class="banner ${cls}"><div class="b-title">${esc(title)}</div><div class="b-sub">${esc(sub)}</div></div>`;
  S.history.push(w);
  await sleep(600);

  const losers = w < 0 ? [0, 1] : [1 - w];
  await Promise.all(losers.map((i, n) => burn(cws[i], n > 0)));
  await sleep(200);
  if (w >= 0) { cws[w].classList.remove('winner'); cws[w].classList.add('exit'); await sleep(500); }
  clearHolders();
  $('#arena').classList.remove('clash');
  await sleep(150);
}

async function roundEnd() {
  const [a, b] = S.turnWins;
  const w = a > b ? 0 : b > a ? 1 : -1;
  if (w >= 0) S.roundWins[w]++;
  updateHud();
  Snd.play('roundWin');
  FX.confetti(W / 2, H * .55, 90, true);
  const last = S.round === ROUNDS - 1;
  showOv(`<div class="panel">
      <div class="trophy">🏆</div>
      <h2>پایان مرحله ${ORD[S.round]}</h2>
      ${w >= 0 ? `<div class="winname p${w}">${esc(S.names[w])} مرحله رو برد!</div>` : '<div class="winname">این مرحله مساوی شد</div>'}
      <div class="rscore"><span class="a">${fa(a)}</span><em>:</em><span class="b">${fa(b)}</span></div>
      <p>مجموع مرحله‌ها: ${esc(S.names[0])} ${fa(S.roundWins[0])} — ${fa(S.roundWins[1])} ${esc(S.names[1])}</p>
      <button class="btn big" data-act="next">${last ? 'ببینیم برنده کیه 👑' : 'مرحله‌ی بعد ➜'}</button>
    </div>`);
  await waitAct();
  hideOv(); await sleep(500);
}

async function finale() {
  const [a, b] = S.roundWins;
  const w = a > b ? 0 : b > a ? 1 : -1;
  Snd.play('fanfare'); MS('victory');
  clearInterval(confettiTimer);
  confettiTimer = setInterval(() => FX.confetti(rand(0, W), -10, 6), 130);
  FX.confetti(W / 2, H * .6, 140, true);
  showOv(`<div class="panel">
      <div class="trophy">${w >= 0 ? '👑' : '🤝'}</div>
      <h2>${w >= 0 ? 'قهرمان بازی' : 'بازی مساوی شد!'}</h2>
      ${w >= 0 ? `<div class="winname p${w}">${esc(S.names[w])}</div>` : ''}
      <div class="rscore"><span class="a">${fa(a)}</span><em>:</em><span class="b">${fa(b)}</span></div>
      <p>${esc(S.names[0])} در برابر ${esc(S.names[1])}</p>
      <div class="row">
        <button class="btn big" data-act="replay">بازی دوباره 🔁</button>
        <button class="btn alt big" data-act="menu">منو</button>
      </div>
    </div>`);
  return waitAct();
}

async function run() {
  const my = ++token; MS('game');
  try {
    S.roundWins = [0, 0]; S.history = []; S.seen = [];
    if (NET.on) await dealOnline(); else dealAll();
    for (S.round = 0; S.round < ROUNDS; S.round++) {
      S.turnWins = [0, 0]; S.turn = 0; updateHud();
      await roundIntro(S.round);
      dealRound();
      for (S.turn = 0; S.turn < HAND; S.turn++) {
        updateHud();
        const auto = S.hands[0].length === 1;
        if (auto) {
          $('#handZone').innerHTML = '<div class="banner wait">آخرین کارت‌ها! خودکار وارد نبرد می‌شن…</div>';
          await sleep(1100);
        }
        const [ca, cb] = NET.on ? await pickOnline(auto) : [await pick(0, auto), await pick(1, auto)];
        await resolveTurn(ca, cb);
      }
      await roundEnd();
    }
    const act = await finale();
    if (my !== token) return;
    clearInterval(confettiTimer); hideOv();
    if (act === 'replay') { await sleep(400); run(); } else toMenu();
  } catch (e) { if (!(e instanceof Abort)) console.error(e); }
}

/* ───────── گالری شخصیت‌ها ───────── */
const ICON = { legendary: '👑', epic: '💎', rare: '🟢' };
let gFilter = 'all';
function openGallery() { renderGallery(); showScreen('gallery'); $('#gallery').scrollTop = 0; }
function renderGallery() {
  const box = $('#gGrid'); box.innerHTML = '';
  $$('.gtab').forEach(t => t.classList.toggle('on', t.dataset.f === gFilter));
  let n = 0;
  ['legendary', 'epic', 'rare'].filter(r => gFilter === 'all' || gFilter === r).forEach(r => {
    const list = CARDS.filter(c => c.rarity === r).sort((a, b) => b.level - a.level);
    const sec = document.createElement('section'); sec.className = 'gsec gs-' + r;
    sec.innerHTML = `<h3><span>${ICON[r]}</span> ${RAR[r].label} <em>${fa(list.length)} کارت</em></h3><div class="ggrid"></div>`;
    const grid = $('.ggrid', sec);
    list.forEach(c => {
      const cell = document.createElement('button');
      cell.className = 'gcard'; cell.dataset.id = c.id; cell.style.setProperty('--i', Math.min(n++, 24));
      cell.append(makeCard(c)); grid.append(cell);
    });
    box.append(sec);
  });
}
function showCardInfo(c) {
  const same = CARDS.filter(x => x.rarity === c.rarity).sort((a, b) => b.level - a.level);
  const rk = same.indexOf(c) + 1;
  const beats = CARDS.filter(x => cmp(c, x) > 0).length;
  const loses = CARDS.filter(x => cmp(c, x) < 0).length;
  const others = Math.max(1, CARDS.length - 1);
  showDlg(`<div class="info">
      <div class="info-card" id="infoCard"></div>
      <div class="panel info-panel">
        <h2>${esc(c.name)}</h2>
        <div class="tag-r gs-${c.rarity}">${ICON[c.rarity]} ${RAR[c.rarity].label}</div>
        <div class="stats">
          <div><b>${fa(c.level)}</b><span>لول</span></div>
          <div><b>${fa(loses + 1)}</b><span>رتبه از ${fa(CARDS.length)}</span></div>
          <div><b>${fa(rk)}</b><span>رتبه بین ${RAR[c.rarity].label}</span></div>
        </div>
        <div class="bars">
          <div class="bar win"><span>برنده‌ی ${fa(beats)} کارت</span><span>${fa(Math.round(beats / others * 100))}٪</span><div class="trk"><i style="--v:${beats / others * 100}%"></i></div></div>
          <div class="bar lose"><span>بازنده به ${fa(loses)} کارت</span><span>${fa(Math.round(loses / others * 100))}٪</span><div class="trk"><i style="--v:${loses / others * 100}%"></i></div></div>
        </div>
        <p class="idline">شناسه‌ی عکس: <code>${esc(c.id)}</code></p>
        <button class="btn" data-act="closedlg">بستن</button>
      </div>
    </div>`);
  const holder = $('#infoCard'); holder.append(makeCard(c));
  holder.addEventListener('pointermove', e => {
    const r = holder.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    holder.style.transform = `perspective(700px) rotateY(${x * 26}deg) rotateX(${-y * 26}deg) scale(1.05)`;
  });
  holder.addEventListener('pointerleave', () => { holder.style.transform = ''; });
}

/* ───────── افکت دکمه‌ها ───────── */
function ripple(btn, e) {
  const r = btn.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2;
  const s = document.createElement('span'); s.className = 'rip';
  s.style.cssText = `width:${d}px;height:${d}px;left:${(e.clientX || r.left + r.width / 2) - r.left - d / 2}px;top:${(e.clientY || r.top + r.height / 2) - r.top - d / 2}px`;
  btn.append(s); setTimeout(() => s.remove(), 750);
}
// جرقه‌هایی که از دکمه‌ی شروع بازی بالا میان
setInterval(() => {
  if (!$('#menu').classList.contains('active')) return;
  const b = $('[data-act="start"]'); if (!b) return;
  const r = b.getBoundingClientRect(); if (!r.width) return;
  for (let i = 0; i < 2; i++) FX.ember(r.left + Math.random() * r.width, r.top + r.height * rand(.15, .9), .8);
}, 110);

/* ───────── ناوبری ───────── */
function startBot(level) {
  NET.close(); S.bot = level;
  S.names = [$('#botName').value.trim() || 'بازیکن ۱', 'کامپیوتر 🤖'];
  S.turnWins = [0, 0]; S.roundWins = [0, 0]; S.round = 0; S.turn = 0;
  clearHolders(); $('#handZone').innerHTML = ''; updateHud(); showScreen('game');
  setTimeout(run, 500);
}
function startGame() {
  S.bot = null;
  const n0 = $('#n0').value.trim() || 'بازیکن ۱';
  const n1 = $('#n1').value.trim() || 'بازیکن ۲';
  S.names = [n0, n1]; store.set('names', S.names);
  S.turnWins = [0, 0]; S.roundWins = [0, 0]; S.round = 0; S.turn = 0;
  clearHolders(); $('#handZone').innerHTML = '';
  updateHud(); showScreen('game');
  setTimeout(run, 500);
}
function toMenu() {
  NET.close(); S.bot = null;
  token++; waiter = null;
  clearInterval(confettiTimer); hideOv(); hideDlg();
  showScreen('menu');
}
function startOnline(names) {
  S.bot = null; S.names = names;
  S.turnWins = [0, 0]; S.roundWins = [0, 0]; S.round = 0; S.turn = 0;
  clearHolders(); $('#handZone').innerHTML = ''; hideDlg();
  updateHud(); showScreen('game');
  setTimeout(run, 500);
}
NET.onstart = startOnline;
NET.onlost = () => { toMenu(); showDlg(`<div class="panel"><h2>ارتباط قطع شد</h2><p>حریف از بازی خارج شد یا اینترنت قطع شد. دوباره اتاق بساز.</p><button class="btn" data-act="closedlg">باشه</button></div>`); };
function menuTab(k) {
  for (const x of ['Off', 'On', 'Bot']) $('#pane' + x).hidden = x.toLowerCase() !== k;
  $$('.mode').forEach(b => b.classList.toggle('on', b.dataset.act === 'tab-' + k));
}
function guide() {
  showDlg(`<div class="panel">
      <h2>📜 راهنمای بازی</h2>
      <ul>
        <li>بازی ۳ مرحله داره. توی هر مرحله به هر نفر ۵ کارت تصادفی داده می‌شه و هر ۳۰ کارت دقیقاً یک بار استفاده می‌شن.</li>
        <li>هر دست، هر بازیکن یه کارت رو مخفیانه انتخاب می‌کنه؛ بعد از هر انتخاب دستگاه رو به نفر بعدی بده.</li>
        <li>تک‌نفره: توی بخش «کامپیوتر» با سطح آسان یا سخت بازی کن.</li>
        <li>آنلاین: یکی «ساخت اتاق» رو می‌زنه و کد رو به نفر دوم می‌ده؛ هر کس روی گوشی خودش انتخاب می‌کنه.</li>
        <li>اول «سبک» مقایسه می‌شه: <b dir="ltr">LEGENDARY → EPIC → RARE</b>.</li>
        <li>اگه سبک‌ها برابر بود، کارتی که لول بالاتری داره می‌بره.</li>
        <li>کارت بازنده می‌سوزه 🔥 و کارت‌های بازی‌شده تا آخر مرحله برنمی‌گردن.</li>
        <li>کسی که توی ۵ دست بیشتر ببره، مرحله رو می‌بره؛ و کسی که مرحله‌های بیشتری ببره، قهرمان بازیه!</li>
      </ul>
      <button class="btn" data-act="closedlg">فهمیدم</button>
    </div>`);
}
function askExit() {
  showDlg(`<div class="panel">
      <h2>خروج از بازی؟</h2>
      <p>پیشرفت این بازی از بین می‌ره.</p>
      <div class="row">
        <button class="btn alt" data-act="exit-yes">آره، برگرد منو</button>
        <button class="btn" data-act="closedlg">نه، ادامه بده</button>
      </div>
    </div>`);
}
function refreshTools() {
  $$('[data-act="sfx"]').forEach(b => { b.textContent = Snd.sfxOn ? '🔊' : '🔇'; b.classList.toggle('off', !Snd.sfxOn); });
  $$('[data-act="music"]').forEach(b => { b.textContent = Snd.musOn ? '🎵' : '🔕'; b.classList.toggle('off', !Snd.musOn); });
}

document.addEventListener('pointerdown', () => Snd.init(), { passive: true });
document.addEventListener('click', e => {
  const rb = e.target.closest('.btn'); if (rb && !rb.disabled) ripple(rb, e);
  const g = e.target.closest('.gcard');
  if (g) { Snd.init(); Snd.play('select'); const c = CARDS.find(x => x.id === g.dataset.id); if (c) showCardInfo(c); return; }
  const b = e.target.closest('[data-act]'); if (!b) return;
  const act = b.dataset.act;
  Snd.init(); Snd.play('click');
  switch (act) {
    case 'start': NET.close(); startGame(); break;
    case 'tab-on': menuTab('on'); break;
    case 'tab-off': NET.close(); menuTab('off'); break;
    case 'tab-bot': NET.close(); menuTab('bot'); break;
    case 'bot-easy': startBot('easy'); break;
    case 'bot-hard': startBot('hard'); break;
    case 'host': NET.host($('#myName').value); break;
    case 'join': NET.join($('#myName').value, $('#code').value); break;
    case 'guide': guide(); break;
    case 'closedlg': hideDlg(); break;
    case 'exit': askExit(); break;
    case 'exit-yes': toMenu(); break;
    case 'sfx': Snd.toggleSfx(); refreshTools(); break;
    case 'music': Snd.toggleMusic(); refreshTools(); break;
    case 'gallery': openGallery(); break;
    case 'gback': showScreen('menu'); break;
    case 'gfilter': gFilter = b.dataset.f; renderGallery(); break;
    case 'menu': if (waiter) { const w = waiter; waiter = null; w('menu'); } break;
    default: if (waiter) { const w = waiter; waiter = null; w(act); }
  }
});

/* ───────── شروع ───────── */
(function boot() {
  const saved = store.get('names', null);
  if (saved) { $('#n0').value = saved[0] === 'بازیکن ۱' ? '' : saved[0]; $('#n1').value = saved[1] === 'بازیکن ۲' ? '' : saved[1]; }
  const fan = $('#menuFan');
  const pickR = r => { const l = CARDS.filter(c => c.rarity === r); return l.length ? l[Math.floor(Math.random() * l.length)] : null; };
  [pickR('rare'), pickR('legendary'), pickR('epic')].filter(Boolean).forEach(c => fan.append(makeCard(c)));
  setTimeout(() => (window.requestIdleCallback || (f => f()))(() => CARDS.forEach(loadImage)), 2500);
  refreshTools();
})();

})();
