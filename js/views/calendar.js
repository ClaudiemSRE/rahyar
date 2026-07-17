/* رهیار — ویو «تقویم»: تقویم ماهیانه شمسی */
(function () {
  'use strict';
  const { h, icon } = UI;

  let cur = null; // {jy, jm}
  let selected = null;

  Views.calendar = {
    id: 'calendar', title: 'تقویم',
    fab: () => App.quickAdd(),
    render(el) {
      const today = J.todayISO();
      const tj = J.isoToJalali(today);
      if (!cur) cur = { jy: tj.jy, jm: tj.jm };
      if (!selected) selected = today;

      /* ---------- سربرگ ماه ---------- */
      const head = h('div', { class: 'view-head' },
        h('div', { class: 'grow' },
          h('h1', { class: 'view-title num' }, J.monthName(cur.jm) + ' ' + J.faDigits(cur.jy)),
          h('div', { class: 'view-sub' }, monthSummary())),
        h('button', {
          class: 'icon-btn', 'aria-label': 'برو به امروز',
          onclick: () => { cur = { jy: tj.jy, jm: tj.jm }; selected = today; App.go('calendar'); },
        }, icon('pin', 18)),
        h('button', { class: 'icon-btn', 'aria-label': 'ماه قبل', onclick: () => nav(-1) }, icon('chevron-right', 20)),
        h('button', { class: 'icon-btn', 'aria-label': 'ماه بعد', onclick: () => nav(1) }, icon('chevron-left', 20)));
      el.append(head);

      function monthSummary() {
        const items = Store.expenses.byJMonth(cur.jy, cur.jm);
        const tot = Store.expenses.totals(items);
        let n = 0;
        const len = J.jalaliMonthLength(cur.jy, cur.jm);
        for (let d = 1; d <= len; d++) {
          const iso = J.jalaliToISO(cur.jy, cur.jm, d);
          n += Store.tasks.byDate(iso).filter(t => !t.done).length + Store.events.byDate(iso).length;
        }
        const parts = [];
        if (n) parts.push(J.faDigits(n) + ' برنامه');
        if (tot.expense) parts.push(J.formatMoney(tot.expense) + ' ت خرج');
        return parts.join(' · ') || 'ماه آرامی در پیش داری';
      }

      function nav(dir) {
        cur.jm += dir;
        if (cur.jm > 12) { cur.jm = 1; cur.jy++; }
        if (cur.jm < 1) { cur.jm = 12; cur.jy--; }
        App.go('calendar');
      }

      /* ---------- گرید ماه ---------- */
      const card = h('div', { class: 'card', style: { padding: '12px 10px' } });
      const grid = h('div', { class: 'calgrid' });
      J.WEEKDAYS_SHORT.forEach((w, i) => grid.append(h('div', { class: 'cal-wd' + (i === 6 ? ' fri' : '') }, w)));

      const first = J.jalaliToISO(cur.jy, cur.jm, 1);
      const startDow = J.weekdayIndex(first);
      for (let i = 0; i < startDow; i++) grid.append(h('div', { class: 'calcell out' }));
      const len = J.jalaliMonthLength(cur.jy, cur.jm);

      for (let d = 1; d <= len; d++) {
        const iso = J.jalaliToISO(cur.jy, cur.jm, d);
        const dow = J.weekdayIndex(iso);
        const tasks = Store.tasks.byDate(iso);
        const evs = Store.events.byDate(iso);
        const jr = Store.journal.byDate(iso);
        const exp = Store.expenses.byDate(iso);
        const dots = [];
        if (tasks.some(t => !t.done)) dots.push('var(--primary)');
        if (tasks.length && tasks.every(t => t.done)) dots.push('var(--success)');
        if (evs.length) dots.push('var(--info)');
        if (exp.length) dots.push('var(--accent)');
        if (jr && (jr.text || jr.mood)) dots.push('#f472b6');
        const cell = h('button', {
          class: 'calcell' + (iso === today ? ' today' : '') + (iso === selected ? ' sel' : '') + (dow === 6 ? ' fri' : ''),
          'aria-label': J.formatJalali(iso, 'full'),
          onclick: () => { selected = iso; UI.haptic(5); App.go('calendar'); },
        },
          h('div', { class: 'd num' }, J.faDigits(d)),
          h('div', { class: 'cal-dots' }, dots.slice(0, 4).map(c => h('span', { class: 'cal-dot', style: { background: c } }))),
          evs[0] && h('div', { class: 'cal-sub' }, evs[0].title));
        grid.append(cell);
      }
      card.append(grid);
      el.append(card);

      /* سوایپ برای تغییر ماه */
      let x0 = null;
      card.addEventListener('touchstart', e => x0 = e.touches[0].clientX, { passive: true });
      card.addEventListener('touchend', e => {
        if (x0 == null) return;
        const dx = e.changedTouches[0].clientX - x0; x0 = null;
        if (Math.abs(dx) > 60) nav(dx > 0 ? 1 : -1); // RTL: کشیدن به راست = ماه بعد
      }, { passive: true });

      /* ---------- راهنمای رنگ‌ها ---------- */
      el.append(h('div', { class: 'row gap12 wrap', style: { margin: '10px 4px 0', fontSize: 'var(--fs-xs)', color: 'var(--text-3)' },
      },
        legend('var(--primary)', 'کار'), legend('var(--success)', 'تکمیل'), legend('var(--info)', 'رویداد'),
        legend('var(--accent)', 'مالی'), legend('#f472b6', 'دل‌نوشته')));
      function legend(c, t) { return h('span', { class: 'row gap4' }, h('span', { class: 'cal-dot', style: { background: c, width: '7px', height: '7px' } }), t); }

      /* ---------- خلاصه روز انتخابی ---------- */
      const day = h('div', { class: 'section' });
      const dTasks = Store.tasks.byDate(selected);
      const dEvs = Store.events.byDate(selected);
      const dJr = Store.journal.byDate(selected);
      const dEx = Store.expenses.byDate(selected);
      const dTot = Store.expenses.totals(dEx);

      day.append(h('div', { class: 'section-title' },
        h('span', null, J.relDay(selected) + ' — ' + J.formatJalali(selected, 'full')),
        h('button', { class: 'more', onclick: () => App.openDay(selected) }, 'باز کردن روز', icon('chevron-left', 14))));

      const dayCard = h('div', { class: 'card' });
      if (!dTasks.length && !dEvs.length && !dJr && !dEx.length) {
        dayCard.append(UI.empty('moonstar', 'این روز خالیه', 'با دکمه + براش برنامه بچین'));
      } else {
        dEvs.forEach(ev => dayCard.append(h('button', {
          class: 'item', style: { width: '100%', textAlign: 'right' }, onclick: () => Views.tasks.eventEditor(ev),
        },
          h('div', { style: { color: ev.color || 'var(--info)', marginTop: '3px' } }, icon('calendar', 18)),
          h('div', { class: 'item-body' },
            h('div', { class: 'item-title' }, ev.title),
            h('div', { class: 'item-meta num' },
              ev.start ? 'ساعت ' + J.faTime(ev.start) + (ev.end ? ' تا ' + J.faTime(ev.end) : '') : 'تمام‌روز',
              ev.location && ' · ' + ev.location)))));
        dTasks.forEach(t => dayCard.append(h('div', { class: 'item' + (t.done ? ' done' : '') },
          h('button', {
            class: 'cbx' + (t.done ? ' checked' : ''), 'aria-label': 'انجام شد',
            onclick: () => { Store.tasks.toggle(t.id); App.go('calendar'); },
          }, icon('check', 15)),
          h('button', { class: 'item-body', style: { textAlign: 'right' }, onclick: () => Views.tasks.editor(t) },
            h('div', { class: 'item-title' }, t.title),
            h('div', { class: 'item-meta' },
              h('span', { class: 'tag-dot', style: { background: UI.priorityMeta(t.priority).color } }),
              t.time && h('span', { class: 'num' }, J.faTime(t.time)))))));
        if (dEx.length) dayCard.append(h('div', { class: 'row between', style: { padding: '10px 4px 2px' } },
          h('span', { class: 'small muted' }, icon('wallet', 15), ' خرج این روز'),
          h('span', { class: 'bold num danger-t' }, J.formatMoney(dTot.expense) + ' ت')));
        if (dJr && (dJr.text || dJr.mood)) dayCard.append(h('button', {
          class: 'row gap8', style: { width: '100%', textAlign: 'right', padding: '10px 4px 2px' },
          onclick: () => App.go('journal', { date: selected }),
        },
          h('span', { style: { color: '#f472b6' } }, icon('book', 15)),
          h('span', { class: 'small muted grow', style: { overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' } },
            dJr.text || 'حال: ' + UI.moodMeta(dJr.mood).label)));
      }
      day.append(dayCard);
      el.append(day);
    },
  };
})();
