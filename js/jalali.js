/* رهیار — موتور تقویم جلالی (الگوریتم jalaali-js) + ابزار قالب‌بندی فارسی */
(function () {
  'use strict';
  const div = (a, b) => ~~(a / b);
  const mod = (a, b) => a - ~~(a / b) * b;
  const BREAKS = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210,
    1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];

  function jalCal(jy) {
    const bl = BREAKS.length, gy = jy + 621;
    let leapJ = -14, jp = BREAKS[0], jump = 0;
    for (let i = 1; i < bl; i++) {
      const jm = BREAKS[i]; jump = jm - jp;
      if (jy < jm) break;
      leapJ += div(jump, 33) * 8 + div(mod(jump, 33), 4);
      jp = jm;
    }
    let n = jy - jp;
    leapJ += div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
    if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
    const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
    const march = 20 + leapJ - leapG;
    if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
    let leap = mod(mod(n + 1, 33) - 1, 4);
    if (leap === -1) leap = 4;
    return { leap, gy, march };
  }
  function g2d(gy, gm, gd) {
    let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4)
      + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
    d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
    return d;
  }
  function d2g(jdn) {
    let j = 4 * jdn + 139361631;
    j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
    const i = div(mod(j, 1461), 4) * 5 + 308;
    const gd = div(mod(i, 153), 5) + 1;
    const gm = mod(div(i, 153), 12) + 1;
    const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
    return { gy, gm, gd };
  }
  function j2d(jy, jm, jd) {
    const r = jalCal(jy);
    return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
  }
  function d2j(jdn) {
    const gy = d2g(jdn).gy;
    let jy = gy - 621;
    const r = jalCal(jy);
    const jdn1f = g2d(gy, 3, r.march);
    let k = jdn - jdn1f;
    if (k >= 0) {
      if (k <= 185) return { jy, jm: 1 + div(k, 31), jd: mod(k, 31) + 1 };
      k -= 186;
    } else {
      jy -= 1; k += 179;
      if (r.leap === 1) k += 1;
    }
    return { jy, jm: 7 + div(k, 30), jd: mod(k, 30) + 1 };
  }

  const MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
    'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
  const WEEKDAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
  const WEEKDAYS_SHORT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
  const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

  function faDigits(x) {
    return String(x).replace(/\d/g, d => FA_DIGITS[+d]);
  }
  function enDigits(x) {
    return String(x)
      .replace(/[۰-۹]/g, d => String(FA_DIGITS.indexOf(d)))
      .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  }
  function pad2(n) { return String(n).padStart(2, '0'); }

  // iso = 'YYYY-MM-DD' میلادی محلی
  function todayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }
  function isoToParts(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return { gy: y, gm: m, gd: d };
  }
  function isoToJalali(iso) {
    const { gy, gm, gd } = isoToParts(iso);
    return d2j(g2d(gy, gm, gd));
  }
  function jalaliToISO(jy, jm, jd) {
    const { gy, gm, gd } = d2g(j2d(jy, jm, jd));
    return `${gy}-${pad2(gm)}-${pad2(gd)}`;
  }
  function isLeapJalali(jy) { return jalCal(jy).leap === 0; }
  function jalaliMonthLength(jy, jm) {
    if (jm <= 6) return 31;
    if (jm <= 11) return 30;
    return isLeapJalali(jy) ? 30 : 29;
  }
  // 0=شنبه … 6=جمعه
  function weekdayIndex(iso) {
    const { gy, gm, gd } = isoToParts(iso);
    return (new Date(gy, gm - 1, gd).getDay() + 1) % 7;
  }
  function addDays(iso, n) {
    const { gy, gm, gd } = isoToParts(iso);
    const d = new Date(gy, gm - 1, gd + n);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }
  function diffDays(isoA, isoB) { // b - a به روز
    const a = isoToParts(isoA), b = isoToParts(isoB);
    return Math.round((new Date(b.gy, b.gm - 1, b.gd) - new Date(a.gy, a.gm - 1, a.gd)) / 864e5);
  }
  function formatJalali(iso, style) {
    const j = isoToJalali(iso);
    const wd = WEEKDAYS[weekdayIndex(iso)];
    if (style === 'full') return `${wd} ${faDigits(j.jd)} ${MONTHS[j.jm - 1]} ${faDigits(j.jy)}`;
    if (style === 'long') return `${faDigits(j.jd)} ${MONTHS[j.jm - 1]} ${faDigits(j.jy)}`;
    if (style === 'monthday') return `${faDigits(j.jd)} ${MONTHS[j.jm - 1]}`;
    if (style === 'weekday') return wd;
    return `${faDigits(j.jy)}/${faDigits(pad2(j.jm))}/${faDigits(pad2(j.jd))}`;
  }
  function relDay(iso) {
    const t = todayISO();
    const diff = diffDays(t, iso);
    if (diff === 0) return 'امروز';
    if (diff === 1) return 'فردا';
    if (diff === -1) return 'دیروز';
    if (diff > 1 && diff < 7) return WEEKDAYS[weekdayIndex(iso)];
    return formatJalali(iso, 'monthday');
  }
  function nowTime() {
    const d = new Date();
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }
  function faTime(hm) { // '14:30' → '۱۴:۳۰'
    return faDigits(hm || '');
  }
  function formatMoney(n) {
    const neg = n < 0;
    const s = Math.round(Math.abs(+n || 0)).toLocaleString('en-US').replace(/,/g, '٬');
    return (neg ? '−' : '') + faDigits(s);
  }
  function parseFaNumber(str) {
    const clean = enDigits(String(str)).replace(/[^\d.-]/g, '');
    return clean ? +clean : 0;
  }

  window.J = {
    toJalali: (gy, gm, gd) => d2j(g2d(gy, gm, gd)),
    toGregorian: (jy, jm, jd) => d2g(j2d(jy, jm, jd)),
    isLeapJalali, jalaliMonthLength,
    MONTHS, WEEKDAYS, WEEKDAYS_SHORT,
    monthName: jm => MONTHS[jm - 1],
    todayISO, isoToJalali, jalaliToISO, weekdayIndex,
    addDays, diffDays, formatJalali, relDay,
    nowTime, faTime, faDigits, enDigits, formatMoney, parseFaNumber, pad2
  };
})();
