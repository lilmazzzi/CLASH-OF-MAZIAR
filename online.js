/* بازی آنلاین دو گوشی با کد اتاق (PeerJS) */
'use strict';
window.NET = (() => {
  let peer = null, conn = null, timer = null, box = {}, wait = {};
  const msg = t => { const e = document.getElementById('netMsg'); if (e) e.textContent = t; };
  const clean = (v, d) => String(v || '').trim().slice(0, 14) || d;
  const latin = s => String(s).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '');

  const N = {
    on: false, me: 0, onstart: null, onlost: null,
    send(t, d) { if (conn && conn.open) conn.send({ t, d }); },
    recv(t) { return box[t] && box[t].length ? Promise.resolve(box[t].shift()) : new Promise(r => { wait[t] = r; }); },
    close() {
      const p = peer; peer = conn = null; N.on = false; box = {}; wait = {};
      clearTimeout(timer); msg('');
      if (p) p.destroy();
    },
    host(name) {
      N.close();
      const code = String(10000 + Math.floor(Math.random() * 90000));
      open('cmz-' + code, p => {
        msg(`کد اتاق: ${code} — این کد رو به نفر دوم بده و منتظر بمون`);
        p.on('connection', c => {
          if (conn) { c.on('open', () => c.close()); return; }
          wire(c, d => {
            const names = [clean(name, 'بازیکن ۱'), clean(d, 'بازیکن ۲')];
            if (names[0] === names[1]) names[1] += ' ۲';
            N.send('start', names); begin(0, names);
          });
        });
      }, () => N.host(name));
    },
    join(name, code) {
      code = latin(code);
      if (code.length !== 5) return msg('کد ۵ رقمی رو کامل وارد کن');
      N.close();
      open(undefined, p => {
        const c = p.connect('cmz-' + code, { reliable: true });
        wire(c, null);
        c.on('open', () => N.send('hello', clean(name, 'بازیکن ۲')));
        N.recv('start').then(names => begin(1, names));
      });
      timer = setTimeout(() => { if (!N.on) { N.close(); msg('وصل نشد. کد و اینترنت رو چک کن و دوباره بزن'); } }, 15000);
    }
  };

  function begin(me, names) { clearTimeout(timer); msg(''); N.me = me; N.on = true; N.onstart(names); }
  function lost() {
    const playing = N.on; N.close();
    if (playing) N.onlost(); else msg('ارتباط قطع شد، دوباره امتحان کن');
  }
  function wire(c, onHello) {
    conn = c;
    c.on('data', m => {
      if (conn !== c || !m || typeof m.t !== 'string') return;
      if (m.t === 'hello' && onHello) { onHello(m.d); onHello = null; return; }
      const w = wait[m.t];
      if (w) { delete wait[m.t]; w(m.d); } else (box[m.t] = box[m.t] || []).push(m.d);
    });
    c.on('close', () => { if (conn === c) lost(); });
  }
  function open(id, ready, retry) {
    if (!window.Peer) return msg('بخش آنلاین بارگذاری نشد؛ صفحه رو دوباره باز کن');
    msg('در حال اتصال…');
    const p = peer = new Peer(id);
    p.on('open', () => { if (peer === p) ready(p); });
    p.on('error', e => {
      if (peer !== p) return;
      if (e.type === 'unavailable-id' && retry) return retry();
      const playing = N.on; N.close();
      if (playing) N.onlost();
      else msg(e.type === 'peer-unavailable' ? 'اتاقی با این کد پیدا نشد' : 'اتصال برقرار نشد؛ اینترنت رو چک کن');
    });
  }
  return N;
})();
