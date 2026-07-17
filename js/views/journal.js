/* رهیار — ویو «دل‌نوشته»: ژورنال روزانه + حال‌وهوا */
(function () {
  'use strict';
  const { h, icon } = UI;
  const PROMPTS = [
    'امروز چه چیزی خوشحالت کرد؟',
    'بزرگ‌ترین چالش امروز چی بود؟',
    'فردا دوست داری چه چیزی بهتر باشه؟',
    'برای چه چیزی قدردانی؟',
    'امروز چی یاد گرفتی؟',
  ];

  Views.journal = {
    id: 'journal', title: 'دل‌نوشته', fab: null,
    render(el, params) {
      const date = params.date || App.state.selectedDate || J.todayISO();
      const entry = Store.journal.byDate(date) || { date, text: '', mood: 0, gratitude: '' };
      const streak = Store.journal.streak();

      /* ---------- سربرگ ---------- */
      el.append(h('div', { class: 'row between', style: { margin: '-6px 0 12px' } },
        h('div', { class: 'small muted' }, J.formatJalali(date, 'full')),
        streak > 0 && h('span', { class: 'badge', style: { background: 'var(--accent-soft)', color: 'var(--accent)' } },
          icon('flame', 13), J.faDigits(streak) + ' روز پیاپی')));

      /* ---------- حال‌وهوا ---------- */
      let mood = entry.mood || 0;
      const moodRow = h('div', { class: 'row gap8', style: { justifyContent: 'space-between' } });
      function renderMoods() {
        moodRow.innerHTML = '';
        UI.MOODS.forEach(m => {
          const active = mood === m.v;
          moodRow.append(h('button', {
            class: 'col center', 'aria-label': m.label, 'aria-pressed': active ? 'true' : 'false',
            style: { gap: '4px', flex: 1, padding: '9px 2px', borderRadius: '16px', transition: 'all .2s', background: active ? 'color-mix(in srgb, ' + m.color + ' 14%, transparent)' : 'transparent', color: active ? m.color : 'var(--text-3)', transform: active ? 'scale(1.06)' : '' },
            onclick: () => { mood = mood === m.v ? 0 : m.v; UI.haptic(); save(); renderMoods(); },
          }, icon(m.icon, 30), h('span', { class: 'xsmall bold' }, m.label)));
        });
      }
      renderMoods();
      el.append(h('div', { class: 'card' },
        h('div', { class: 'bold small', style: { marginBottom: '8px' } }, 'حال‌وهوای این روز'),
        moodRow));

      /* ---------- متن ---------- */
      const saveHint = h('span', { class: 'xsmall faint', style: { opacity: 0, transition: 'opacity .3s' } }, 'ذخیره شد');
      const txt = h('textarea', {
        class: 'textarea', placeholder: 'هرچی تو دلته بنویس… این‌جا فقط مال خودته.',
        style: { minHeight: '170px', border: 'none', background: 'transparent', padding: '4px 2px', fontSize: 'var(--fs-md)', lineHeight: '2' },
      }, entry.text || '');
      const grat = h('input', {
        class: 'input', value: entry.gratitude || '',
        placeholder: 'یک چیز که امروز بابتش شکرگزاری…',
      });

      let timer = null;
      function save() {
        clearTimeout(timer);
        timer = setTimeout(() => {
          Store.journal.save({ date, text: txt.value.trim(), mood, gratitude: grat.value.trim() });
          saveHint.style.opacity = 1;
          setTimeout(() => saveHint.style.opacity = 0, 1200);
        }, 450);
      }
      txt.addEventListener('input', save);
      grat.addEventListener('input', save);

      const promptRow = h('div', { class: 'scroll-x', style: { marginTop: '10px' } });
      PROMPTS.forEach(p => promptRow.append(h('button', {
        class: 'chip', style: { fontWeight: 500 },
        onclick: () => { txt.value = (txt.value ? txt.value + '\n\n' : '') + p + '\n'; txt.focus(); save(); },
      }, p)));

      el.append(h('div', { class: 'card mt12' },
        h('div', { class: 'row between' },
          h('div', { class: 'bold small' }, 'دل‌نوشته'), saveHint),
        txt,
        h('div', { class: 'xsmall faint', style: { margin: '8px 2px 6px' } }, 'سوژه کم آوردی؟ یکی از این‌ها:'),
        promptRow,
        h('div', { class: 'mt12' },
          h('div', { class: 'row gap4 xsmall faint', style: { marginBottom: '5px' } }, icon('heart', 13), ' قدردانی روز'),
          grat)));

      /* ---------- نوشته‌های قبلی ---------- */
      const past = Store.journal.all().filter(e => e.date !== date && (e.text || e.mood));
      if (past.length) {
        const sec = h('div', { class: 'section' },
          h('div', { class: 'section-title' }, h('span', null, 'روزهای قبل')));
        past.slice(0, 30).forEach(e => {
          const mm = e.mood ? UI.moodMeta(e.mood) : null;
          sec.append(h('button', {
            class: 'card row gap12', style: { width: '100%', textAlign: 'right', marginBottom: '10px', padding: '13px 15px' },
            onclick: () => App.go('journal', { date: e.date }),
          },
            h('div', {
              style: {
                width: '42px', height: '42px', minWidth: '42px', borderRadius: '14px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: mm ? 'color-mix(in srgb, ' + mm.color + ' 14%, transparent)' : 'var(--surface-2)',
                color: mm ? mm.color : 'var(--text-3)',
              }
            }, icon(mm ? mm.icon : 'book', 21)),
            h('div', { class: 'grow', style: { minWidth: 0 } },
              h('div', { class: 'small bold' }, J.relDay(e.date) + ' · ' + J.formatJalali(e.date, 'monthday')),
              h('div', {
                class: 'xsmall faint',
                style: { overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', marginTop: '2px' }
              }, e.text || (mm ? 'حال: ' + mm.label : ''))),
            icon('chevron-left', 16)));
        });
        el.append(sec);
      }
    },
  };
})();
