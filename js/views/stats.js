/* رهیار — ویو «بینش»: آمار، روندها و مرور هفتگی هوشمند */
(function () {
  'use strict';
  const { h, icon } = UI;

  Views.stats = {
    id: 'stats', title: 'بینش', fab: null,
    render(el) {
      const today = J.todayISO();

      /* داده‌های ۷ روز اخیر */
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const iso = J.addDays(today, -i);
        const tasks = Store.tasks.byDate(iso);
        days.push({
          iso,
          total: tasks.length,
          done: tasks.filter(t => t.done).length,
          focus: Store.focus.minutes(iso),
          mood: (Store.journal.byDate(iso) || {}).mood || 0,
          expense: Store.expenses.totals(Store.expenses.byDate(iso)).expense,
        });
      }
      const wTotal = days.reduce((a, d) => a + d.total, 0);
      const wDone = days.reduce((a, d) => a + d.done, 0);
      const wFocus = days.reduce((a, d) => a + d.focus, 0);
      const wExpense = days.reduce((a, d) => a + d.expense, 0);
      const rate = wTotal ? Math.round(wDone / wTotal * 100) : 0;

      /* امتیاز بهره‌وری امروز */
      const t0 = days[6];
      const habits = Store.habits.all().filter(hb => Store.habits.isDue(hb, today));
      const hDone = habits.filter(hb => hb.log && hb.log[today]).length;
      const score = Math.round(
        (t0.total ? t0.done / t0.total : 0) * 50 +
        Math.min(1, t0.focus / 90) * 30 +
        (habits.length ? hDone / habits.length : 0) * 20);

      el.append(h('div', { class: 'card card-hero' },
        h('div', { class: 'row gap16' },
          UI.ring(score, { size: 76, stroke: 7, color: '#fff', label: J.faDigits(score) }),
          h('div', { class: 'grow' },
            h('div', { class: 'xbold', style: { fontSize: 'var(--fs-lg)' } }, 'امتیاز امروزت'),
            h('div', { class: 'small', style: { opacity: .9 } },
              score >= 80 ? 'فوق‌العاده! امروز واقعاً درخشیدی' :
                score >= 55 ? 'خوب پیش می‌ری — یه قدم دیگه بردار' :
                  score >= 25 ? 'بد نیست، ولی جای بهتر شدن هست' :
                    'روز هنوز تموم نشده — از همین حالا شروع کن'),
            h('div', { class: 'xsmall', style: { opacity: .75, marginTop: '4px' } },
              'کارها ۵۰٪ · تمرکز ۳۰٪ · عادت‌ها ۲۰٪')))));

      /* آمار هفته */
      el.append(h('div', { class: 'stat-grid section' },
        h('div', { class: 'stat' },
          h('div', { class: 's-lbl' }, icon('check-circle', 14), 'کارهای هفته'),
          h('div', { class: 's-val success-t' }, J.faDigits(wDone) + '/' + J.faDigits(wTotal)),
          h('div', { class: 'xsmall faint' }, 'نرخ تکمیل ' + J.faDigits(rate) + '٪')),
        h('div', { class: 'stat' },
          h('div', { class: 's-lbl' }, icon('timer', 14), 'تمرکز هفته'),
          h('div', { class: 's-val primary-t' }, J.faDigits(Math.round(wFocus / 6) / 10)),
          h('div', { class: 'xsmall faint' }, 'ساعت (' + J.faDigits(wFocus) + ' دقیقه)')),
        h('div', { class: 'stat' },
          h('div', { class: 's-lbl' }, icon('wallet', 14), 'خرج هفته'),
          h('div', { class: 's-val accent-t', style: { fontSize: 'var(--fs-lg)' } }, J.formatMoney(wExpense)),
          h('div', { class: 'xsmall faint' }, 'تومان')),
        h('div', { class: 'stat' },
          h('div', { class: 's-lbl' }, icon('book', 14), 'دل‌نوشته'),
          h('div', { class: 's-val', style: { color: '#f472b6' } }, J.faDigits(Store.journal.streak())),
          h('div', { class: 'xsmall faint' }, 'روز پیاپی نوشتی'))));

      /* نمودار کارهای هفته */
      const maxT = Math.max(...days.map(d => d.total), 1);
      el.append(h('div', { class: 'card section' },
        h('div', { class: 'bold small', style: { marginBottom: '10px' } }, 'کارهای ۷ روز اخیر'),
        h('div', { class: 'row gap8', style: { alignItems: 'flex-end', height: '110px' } },
          days.map(d => {
            const hTotal = Math.max(6, d.total / maxT * 68);
            const hDone2 = d.total ? d.done / d.total * hTotal : 0;
            return h('div', { class: 'col grow center', style: { gap: '4px', height: '100%', justifyContent: 'flex-end' } },
              d.total > 0 && h('div', { class: 'xsmall faint num' }, J.faDigits(d.done) + '/' + J.faDigits(d.total)),
              h('div', { style: { width: '100%', maxWidth: '30px', margin: '0 auto', position: 'relative', height: hTotal + 'px' } },
                h('div', { style: { position: 'absolute', inset: 0, borderRadius: '7px', background: 'var(--ring-track)' } }),
                h('div', { style: { position: 'absolute', insetInline: 0, bottom: 0, height: hDone2 + 'px', borderRadius: '7px', background: 'linear-gradient(180deg, var(--success), #16a34a)' } })),
              h('div', { class: 'xsmall ' + (d.iso === today ? 'accent-t bold' : 'faint') },
                d.iso === today ? 'امروز' : J.WEEKDAYS[J.weekdayIndex(d.iso)].slice(0, 1)));
          }))));

      /* روند حال‌وهوا */
      const moods = [];
      for (let i = 13; i >= 0; i--) {
        const iso = J.addDays(today, -i);
        moods.push({ iso, mood: (Store.journal.byDate(iso) || {}).mood || 0 });
      }
      if (moods.some(m => m.mood)) {
        const W = 320, H = 80, pad = 6;
        const pts = [];
        moods.forEach((m, i) => {
          if (m.mood) pts.push([pad + i / 13 * (W - 2 * pad), H - pad - (m.mood - 1) / 4 * (H - 2 * pad)]);
        });
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('style', 'width:100%;height:auto');
        svg.innerHTML =
          (pts.length > 1 ? `<polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="#f472b6" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>` : '') +
          pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="#f472b6"/>`).join('');
        el.append(h('div', { class: 'card section' },
          h('div', { class: 'row between', style: { marginBottom: '6px' } },
            h('div', { class: 'bold small' }, 'روند حال‌وهوا (۲ هفته)'),
            h('div', { class: 'xsmall faint' }, 'بالا = عالی')),
          svg));
      }

      /* بهترین روز */
      const best = days.slice().sort((a, b) => (b.done - a.done) || (b.focus - a.focus))[0];
      if (best && (best.done || best.focus)) {
        el.append(h('div', { class: 'card section row gap12' },
          h('div', {
            style: {
              width: '46px', height: '46px', minWidth: '46px', borderRadius: '15px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'var(--accent-soft)', color: 'var(--accent)',
            }
          }, icon('award', 23)),
          h('div', { class: 'grow' },
            h('div', { class: 'bold small' }, 'بهترین روز هفته‌ات: ' + (best.iso === today ? 'امروز!' : J.WEEKDAYS[J.weekdayIndex(best.iso)])),
            h('div', { class: 'xsmall faint' },
              J.faDigits(best.done) + ' کار تمام‌شده' + (best.focus ? ' · ' + J.faDigits(best.focus) + ' دقیقه تمرکز' : '')))));
      }

      /* مرور هفتگی */
      const tips = [];
      if (rate < 50 && wTotal > 3) tips.push('کارهای کمتری برای هر روز بچین تا نرخ تکمیلت بالا بره — کم ولی پیوسته.');
      if (wFocus < 60) tips.push('این هفته کمتر از یک ساعت تمرکز عمیق داشتی. روزی یک سشن ۲۵ دقیقه‌ای شروع خوبیه.');
      if (!moods.some(m => m.mood)) tips.push('حال‌وهوات رو ثبت کن تا الگوی روزهای خوبت پیدا بشه.');
      const overdue = Store.tasks.overdue().length;
      if (overdue) tips.push(J.faDigits(overdue) + ' کار عقب‌افتاده داری — یا زمان جدید بده یا حذفشون کن.');
      if (!tips.length) tips.push('همه‌چیز رو‌به‌راهه — همین مسیر رو ادامه بده!');

      el.append(h('div', { class: 'card section' },
        h('div', { class: 'row gap8', style: { marginBottom: '8px' } },
          h('span', { class: 'primary-t' }, icon('sparkles', 18)),
          h('div', { class: 'bold small' }, 'پیشنهاد رهیار')),
        h('div', { class: 'col gap8' },
          tips.map(t => h('div', { class: 'row gap8 small muted', style: { alignItems: 'flex-start' } },
            h('span', { class: 'tag-dot', style: { background: 'var(--primary)', marginTop: '9px' } }), h('span', { class: 'grow' }, t))))));
    },
  };
})();
