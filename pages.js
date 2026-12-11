/* CLASH OF MAZIAR — احراز هویت ساده‌ی محلی + اتصال به موسیقی‌ی پوسته */
const __file = location.pathname.split('/').pop() || 'index.html';
// صفحه‌ها همیشه باید داخل پوسته (index.html) باز بشن تا موسیقی قطع نشه
if (window.top === window && __file !== 'index.html') location.replace('index.html?go=' + encodeURIComponent(__file));

window.CMM = (() => {
  const m = () => { try { return window.parent !== window ? window.parent.CMMusic : null; } catch { return null; } };
  return {
    scene: (n, f) => { const x = m(); if (x && n) x.scene(n, f); },
    stinger: n => { const x = m(); if (x) x.stinger(n); },
    unlock: () => { const x = m(); if (x) x.unlock(); }
  };
})();
CMM.scene({ 'welcome.html': 'welcome', 'about.html': 'chill', 'howto.html': 'chill', 'family.html': 'chill', 'offline.html': 'chill', 'game.html': 'menu' }[__file]);
['pointerdown', 'touchend', 'keydown'].forEach(e => addEventListener(e, () => CMM.unlock(), { passive: true, capture: true }));
document.addEventListener('visibilitychange', () => CMM.unlock());

/* CLASH OF MAZIAR — احراز هویت ساده‌ی محلی + ثبت PWA */
window.CM = (() => {
  const U = 'cm_users', S = 'cm_session';
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  async function hash(t) {
    try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('cm:' + t));
      return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
    catch { let h = 5381; for (const c of 'cm:' + t) h = ((h << 5) + h + c.charCodeAt(0)) | 0; return 'x' + h; }
  }
  return {
    user: () => get(S, null),
    logout() { try { localStorage.removeItem(S); } catch {} },
    async login(name, pass) {
      name = name.trim(); const key = name.toLowerCase();
      if (!name || !pass) return { ok: false, err: 'نام کاربری و رمز عبور رو کامل وارد کن' };
      const users = get(U, {}), h = await hash(pass);
      if (users[key]) {
        if (users[key].h !== h) return { ok: false, err: 'رمز عبور اشتباهه 🙈' };
        set(S, users[key].name); return { ok: true, name: users[key].name, isNew: false };
      }
      users[key] = { name, h }; set(U, users); set(S, name);
      return { ok: true, name, isNew: true };
    },
    guard() { if (!get(S, null)) location.replace('welcome.html'); }
  };
})();
