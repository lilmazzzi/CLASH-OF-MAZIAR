/*
  ───────────────────────────────────────────────
  لیست کارت‌ها — فقط همین فایل رو برای عوض کردن کارت‌ها ویرایش کن
  ───────────────────────────────────────────────
  id      : شناسه‌ی انگلیسی. عکس باید توی پوشه‌ی images با همین اسم باشه
            مثلا images/maziar.jpg  یا  images/maziar.webp  یا  images/maziar.png
            (پسوند مهم نیست؛ بازی خودش پیدا می‌کنه)
  name    : اسم فارسی که روی کارت نوشته می‌شه
  rarity  : 'legendary' (افسانه‌ای)  |  'epic' (حماسی)  |  'rare' (کمیاب)
  level   : عدد لول
  emoji   : (اختیاری) به جای حرف اول اسم، این رو نشون می‌ده تا عکس بذاری
  image   : (اختیاری) اگه می‌خوای مسیر دقیق عکس رو خودت بدی، مثلا 'images/x.jpg'
*/
window.CARDS = [
  // ── 👑 افسانه‌ای ──
  { id: 'maziar',       name: 'مازیار',        rarity: 'legendary', level: 100 },
  { id: 'baba',         name: 'بابا',          rarity: 'legendary', level: 95 },
  { id: 'amoomamad',    name: 'عمو ممد',       rarity: 'legendary', level: 90 },
  { id: 'maman',        name: 'مامان',         rarity: 'legendary', level: 85 },
  { id: 'parnia',       name: 'پرنیا',         rarity: 'legendary', level: 80 },

  // ── 💎 حماسی ──
  { id: 'mamanfati',    name: 'مامان فاطی',    rarity: 'epic', level: 45 },
  { id: 'amemarzieh',   name: 'عمه مرضیه',     rarity: 'epic', level: 90 },
  { id: 'amoohamid',    name: 'عمو حمید',      rarity: 'epic', level: 65 },
  { id: 'parham',       name: 'پرهام',         rarity: 'epic', level: 50 },
  { id: 'babaalijan',   name: 'بابا علیجان',   rarity: 'epic', level: 80 },
  { id: 'ava',          name: 'آوا',           rarity: 'epic', level: 85 },
  { id: 'mamanseyed',   name: 'مامان سید',     rarity: 'epic', level: 100 },
  { id: 'daiiabas',     name: 'دایی عباس',     rarity: 'epic', level: 30 },
  { id: 'babahasan',    name: 'بابا حسن',      rarity: 'epic', level: 95 },

  // ── 🟢 کمیاب ──
  { id: 'zanamoo',      name: 'زن عمو سکینه',  rarity: 'rare', level: 100 },
  { id: 'khalehshima',  name: 'خاله شیما',     rarity: 'rare', level: 90 },
  { id: 'khalehelaheh', name: 'خاله الهه',     rarity: 'rare', level: 65 },
  { id: 'mamanmehri',   name: 'مامان مهری',    rarity: 'rare', level: 80 },
  { id: 'khalehelham',  name: 'خاله الهام',    rarity: 'rare', level: 70 },
  { id: 'amehazam',     name: 'عمه اعظم',      rarity: 'rare', level: 75 },
  { id: 'zandaii',      name: 'زندایی شیوا',   rarity: 'rare', level: 30 },
  { id: 'elena',        name: 'النا',          rarity: 'rare', level: 85 },
  { id: 'aghameysam',   name: 'آقا میثم',      rarity: 'rare', level: 50 },
  { id: 'reza',         name: 'رضا',           rarity: 'rare', level: 45 },
  { id: 'aliakbar',     name: 'علی اکبر',      rarity: 'rare', level: 35 },
  { id: 'nila',         name: 'نیلا',          rarity: 'rare', level: 25 },
  { id: 'rasta',        name: 'رستا',          rarity: 'rare', level: 15 },
  { id: 'amooshahram',  name: 'عمو شهرام',     rarity: 'rare', level: 20 },
  { id: 'amirali',      name: 'امیر علی',      rarity: 'rare', level: 10 },
  { id: 'amoosafarali', name: 'عمو صفرعلی',    rarity: 'rare', level: 95 }
];
