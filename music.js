/* ═══════════════════════════════════════════════
   CLASH OF MAZIAR — موتور موسیقی
   در پوسته‌ی اصلی (index.html) زنده می‌مونه و بین صفحه‌ها هیچ‌وقت قطع نمی‌شه.
   همه‌ی آهنگ‌ها با Web Audio ساخته می‌شن؛ فایل صوتی لازم نیست.
   صحنه‌ها: welcome · menu · chill · game · victory
   ═══════════════════════════════════════════════ */
window.CMMusic = (() => {
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };
  const LOOK = 1.8;                 // جلوتر زمان‌بندی می‌کنیم تا حتی با تایمر کند تب پس‌زمینه، صدا نبُره
  const VOL = .55;
  let ctx, out, duck, comp, analyser, noiseBuf, bus = null, trk = null, timer = null;
  let on = store.get('music', true), cur = null, wanted = null;
  const listeners = [];

  /* ───────── ابزارهای صدا ───────── */
  function tone(f, t0, dur, o = {}) {
    const { type = 'sine', vol = .2, to = null, attack = .005, dest, lp = null, det = 0 } = o;
    const os = ctx.createOscillator(), g = ctx.createGain();
    os.type = type; os.frequency.setValueAtTime(f, t0); if (det) os.detune.value = det;
    if (to) os.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    const at = Math.min(attack, dur * .8);
    g.gain.setValueAtTime(.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + at);
    g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    let n = os;
    if (lp) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; os.connect(fl); n = fl; }
    n.connect(g); g.connect(dest); os.start(t0); os.stop(t0 + dur + .05);
  }
  function noise(t0, dur, o = {}) {
    const { vol = .2, type = 'bandpass', f0 = 1000, f1 = null, q = 1, att = null, dest } = o;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t0);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + (att ?? Math.min(.02, dur / 3)));
    g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(dest); s.start(t0, Math.random()); s.stop(t0 + dur + .05);
  }
  const kick  = (t, B, v = .5) => { tone(125, t, .26, { vol: v, to: 42, dest: B }); noise(t, .03, { type: 'highpass', f0: 3000, vol: v * .25, dest: B }); };
  const snare = (t, B, v = .22) => { noise(t, .17, { f0: 1900, q: .8, vol: v, dest: B }); tone(200, t, .12, { type: 'triangle', vol: v * .6, to: 130, dest: B }); };
  const hat   = (t, B, v = .04) => noise(t, .05, { type: 'highpass', f0: 7500, vol: v, dest: B });
  const clap  = (t, B, v = .2) => { for (let i = 0; i < 3; i++) noise(t + i * .012, .09, { f0: 1500, q: 1.2, vol: v, dest: B }); };

  /* ───────── آهنگ‌ها ───────── */
  const TRACKS = {};

  // منوی اصلی — همون آهنگ قبلی (Am – F – C – G با آرپژ آروم)
  const CH = [[220, 261.63, 329.63], [174.61, 220, 261.63], [261.63, 329.63, 392], [196, 246.94, 293.66]];
  const ARP = [0, 1, 2, 1, 2, 1, 0, 2];
  TRACKS.menu = { dur: .3, play(i, t, B) {
    const bar = Math.floor(i / 8) % 4, s = i % 8, ch = CH[bar];
    if (s === 0) ch.forEach(f => tone(f / 2, t, 2.7, { vol: .11, attack: .7, dest: B }));
    tone(ch[ARP[s]] * 2, t, .55, { type: 'triangle', vol: .07, dest: B });
  } };

  // ورود / خوش‌آمد — سینمایی و رازآلود (Dm – Bb – Gm – A)
  const WC = [[146.83, 174.61, 220], [116.54, 146.83, 174.61], [98, 116.54, 146.83], [110, 138.59, 164.81]];
  const BELL = [587.33, 698.46, 783.99, 880, 1046.5];
  TRACKS.welcome = { dur: .5, play(i, t, B) {
    const bar = Math.floor(i / 8) % 4, s = i % 8, ch = WC[bar];
    if (s === 0) {
      ch.forEach((f, k) => { tone(f, t, 4.3, { type: 'sawtooth', vol: .04, attack: 1.5, lp: 750, det: k % 2 ? 7 : -7, dest: B }); tone(f * 2, t, 4.3, { vol: .03, attack: 1.8, dest: B }); });
      tone(ch[0] / 2, t, 4.2, { vol: .16, attack: .9, dest: B });
      if (bar % 2 === 0) { tone(82, t, .8, { vol: .3, to: 44, dest: B }); noise(t, .6, { type: 'lowpass', f0: 400, f1: 90, vol: .12, dest: B }); }
    }
    if (s === 2 || s === 5 || (s === 7 && bar === 3)) {
      const f = BELL[(i * 3 + bar * 2) % 5];
      tone(f, t, 1.8, { vol: .06, attack: .01, dest: B }); tone(f * 2, t, 1.1, { vol: .022, dest: B });
    }
  } };

  // صفحه‌های آروم (درباره من، آموزش، خانواده، شخصیت‌ها) — لوفای ملایم
  const LC = [[261.63, 329.63, 392, 493.88], [220, 261.63, 329.63, 392], [174.61, 220, 261.63, 329.63], [196, 246.94, 293.66, 349.23]];
  const LA = [null, 1, 2, null, 3, 2, 1, null];
  TRACKS.chill = { dur: .34, play(i, t, B) {
    const bar = Math.floor(i / 8) % 4, s = i % 8, ch = LC[bar], sw = (s % 2) ? .05 : 0;
    if (s === 0) ch.forEach(f => tone(f, t, 2.7, { type: 'triangle', vol: .045, attack: .25, lp: 1300, dest: B }));
    if (s === 0 || s === 3 || s === 5) tone(ch[0] / (bar === 2 ? 2 : 2), t, .55, { vol: .22, attack: .01, dest: B });
    if (LA[s] !== null) { const f = ch[LA[s]] * 2; tone(f, t + sw, .6, { type: 'triangle', vol: .06, dest: B }); tone(f * 2, t + sw, .35, { vol: .018, dest: B }); }
    if (s === 0 || s === 5) kick(t, B, .3);
    if (s === 2 || s === 6) snare(t + .01, B, .1);
    hat(t + sw, B, .022);
  } };

  // بازی — ضرب‌دار و پرانرژی (Dm – Bb – F – C)
  const GC = [[293.66, 349.23, 440, 587.33], [233.08, 293.66, 349.23, 466.16], [349.23, 440, 523.25, 698.46], [261.63, 329.63, 392, 523.25]];
  const GB = [73.42, 58.27, 87.31, 65.41];
  const GA = [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 2, 1, 3, 2];
  TRACKS.game = { dur: .125, play(i, t, B) {
    const bar = Math.floor(i / 16) % 4, s = i % 16, ch = GC[bar];
    if (s === 0) ch.slice(0, 3).forEach((f, k) => tone(f / 2, t, 2.0, { type: 'sawtooth', vol: .03, attack: .08, lp: 900, det: k * 5 - 5, dest: B }));
    if (s % 4 === 0) kick(t, B, .5);
    if (s === 4 || s === 12) snare(t, B, .2);
    if (s % 2 === 1) hat(t, B, .035);
    if (s % 4 === 2) hat(t, B, .02);
    if (s % 2 === 0 || s === 15) tone(GB[bar] * (s === 15 ? 2 : 1), t, .2, { type: 'sawtooth', vol: .15, lp: 420, dest: B });
    tone(ch[GA[s]], t, .11, { type: 'square', vol: .028, lp: 2600, dest: B });
  } };

  // پیروزی — فاتحانه و شاد (C – F – G – C)
  const VC = [[523.25, 659.25, 783.99], [523.25, 698.46, 880], [493.88, 587.33, 783.99], [523.25, 659.25, 783.99]];
  const VB = [65.41, 87.31, 98, 65.41];
  TRACKS.victory = { dur: .2, play(i, t, B) {
    const bar = Math.floor(i / 8) % 4, s = i % 8, ch = VC[bar];
    if (s === 0 || s === 3 || s === 4) ch.forEach(f => tone(f, t, .32, { type: 'sawtooth', vol: .035, attack: .02, lp: 2400, dest: B }));
    if (s % 2 === 0) kick(t, B, .42);
    if (s === 2 || s === 6) clap(t, B, .13);
    hat(t + .1, B, .03);
    tone(VB[bar] * (s % 4 === 2 ? 1.5 : 1), t, .18, { type: 'triangle', vol: .24, dest: B });
    tone(ch[[0, 1, 2, 1, 2, 1, 0, 2][s]] * 2, t, .26, { type: 'triangle', vol: .05, dest: B });
  } };

  /* ───────── جلوه‌های کوتاه (روی موسیقی) ───────── */
  const STING = {
    curtain() { // باز شدن پرده
      const t = ctx.currentTime + .05;
      noise(t, 2.6, { f0: 200, f1: 4200, q: .8, vol: .1, att: 1.8, dest: out });
      tone(146.83, t, 3.2, { type: 'sawtooth', vol: .05, attack: 1.7, lp: 900, dest: out });
      tone(293.66, t, 3.2, { type: 'triangle', vol: .05, attack: 1.7, dest: out });
      tone(1174.7, t + 2.2, 1.8, { vol: .09, dest: out }); tone(1568, t + 2.35, 1.6, { vol: .06, dest: out });
    },
    hail() { // استقبال بعد از ورود
      const t = ctx.currentTime + .03;
      [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, k) => { tone(f, t + k * .1, .5, { type: 'square', vol: .06, lp: 3000, dest: out }); tone(f / 2, t + k * .1, .5, { type: 'triangle', vol: .12, dest: out }); });
      [523.25, 659.25, 783.99, 1046.5].forEach(f => tone(f, t + .55, 1.8, { type: 'sawtooth', vol: .05, attack: .04, lp: 2800, dest: out }));
      tone(130.8, t + .55, 1.8, { vol: .25, dest: out });
    }
  };

  /* ───────── موتور ───────── */
  function ensure() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ctx = new AC();
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    analyser = ctx.createAnalyser(); analyser.fftSize = 512;
    comp.connect(analyser); comp.connect(ctx.destination);
    out = ctx.createGain(); out.gain.value = on ? VOL : 0; out.connect(comp);
    duck = ctx.createGain(); duck.gain.value = 1; duck.connect(out);
    const dl = ctx.createDelay(); dl.delayTime.value = .34;
    const fb = ctx.createGain(); fb.gain.value = .32;
    const wet = ctx.createGain(); wet.gain.value = .35;
    duck.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(out);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    ctx.onstatechange = kickCtx;
    timer = setInterval(tick, 200);
    return true;
  }
  function kickCtx() { if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => {}); }

  function start(name, fast) {
    const T = TRACKS[name]; if (!T || !ctx) return;
    const now = ctx.currentTime, fade = fast ? .5 : 1.5;
    if (bus) {
      const ob = bus; ob.gain.cancelScheduledValues(now); ob.gain.setValueAtTime(ob.gain.value, now);
      ob.gain.linearRampToValueAtTime(0, now + fade);
      setTimeout(() => { try { ob.disconnect(); } catch {} }, (fade + LOOK + .6) * 1000);
    }
    bus = ctx.createGain(); bus.gain.setValueAtTime(0, now); bus.gain.linearRampToValueAtTime(1, now + (fast ? .35 : 1.3)); bus.connect(duck);
    trk = { T, step: 0, nextT: now + .12, bus };
    cur = name; listeners.forEach(f => { try { f(name); } catch {} });
  }
  function tick() {
    if (!ctx || !trk || !on || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (trk.nextT < now - .5) trk.nextT = now + .1;
    while (trk.nextT < now + LOOK) { try { trk.T.play(trk.step, trk.nextT, trk.bus); } catch (e) { console.warn(e); } trk.step++; trk.nextT += trk.T.dur; }
  }

  /* هر بار که کاربر لمس کنه یا تب برگرده، اگه مرورگر صدا رو متوقف کرده بود، دوباره راه می‌افته */
  setInterval(kickCtx, 1500);
  document.addEventListener('visibilitychange', kickCtx);
  addEventListener('pageshow', kickCtx); addEventListener('focus', kickCtx);

  return {
    unlock() { if (!ensure()) return; kickCtx(); if (wanted && cur !== wanted) start(wanted); },
    scene(name, fast) { if (!TRACKS[name]) return; wanted = name; if (!ctx || name === cur) return; start(name, fast); },
    stinger(n) { if (ctx && on && STING[n]) { try { STING[n](); } catch (e) { console.warn(e); } } },
    duck(ms = 700) { if (!ctx) return; const t = ctx.currentTime; duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(.3, t, .03); duck.gain.setTargetAtTime(1, t + ms / 1000, .25); },
    toggle() { on = !on; store.set('music', on); if (out) out.gain.setTargetAtTime(on ? VOL : 0, ctx.currentTime, .15); return on; },
    onscene(f) { listeners.push(f); },
    get on() { return on; },
    get scene_() { return cur; },
    get state() { return ctx ? ctx.state : 'none'; },
    level() { if (!analyser) return 0; const a = new Uint8Array(analyser.fftSize); analyser.getByteTimeDomainData(a); let m = 0; for (const v of a) m = Math.max(m, Math.abs(v - 128)); return m / 128; }
  };
})();
