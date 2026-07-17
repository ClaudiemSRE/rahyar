/* رهیار — ویو «امروز»: غوطه‌وری عمیق در یک روز */
(function () {
  'use strict';
  const { h, icon } = UI;

  function greeting() {
    const hr = new Date().getHours();
    if (hr < 5) return 'شب‌زنده‌داری بخیر';
    if (hr < 12) return 'صبح بخیر';
    if (hr < 17) return 'ظهر بخیر';
    if (hr < 20) return 'عصر بخیر';
    return 'شب بخیر';
  }

  Views.home = {
    id: 'home', title: 'امروز',
    render(el) {
      const today = J.todayISO();
      let date = App.state.selectedDate || today;
      const st = Store.settings.get();

      /* ---------- سربرگ ---------- */
      const name = st.name ? ' ' + st.name : '';
      el.append(h('div', { class: 'view-head' },
        h('div', { class: 'grow' },
          h('h1', { class: 'view-title' }, greeting() + name),
          h('div', { class: 'view-sub' }, J.formatJalali(today, 'full'))),
        h('button', {
          class: 'icon-btn', 'aria-label': 'تغییر حالت روشن/تیره',
          onclick: () => App.toggleTheme(),
        }, icon(st.theme === 'dark' ? 'sun' : 'moon', 20))));

      /* ---------- نوار هفته ---------- */
      const strip = h('div', { class: 'week-strip' });
      const start = J.addDays(today, -3);
      for (let i = 0; i < 12; i++) {
        const dISO = J.addDays(start, i);
        const jd = J.isoToJalali(dISO);
        const has = Store.tasks.byDate(dISO).some(t => !t.done) || Store.events.byDate(dISO).length;
        strip.append(h('button', {
          class: 'wday' + (dISO === date ? ' sel' : '') + (dISO === today ? ' today' : '') + (has ? ' has' : ''),
          'aria-label': J.formatJalali(dISO, 'full'),
          onclick: () => { App.state.selectedDate = dISO; App.go('home'); },
        },
          h('div', { class: 'wd-name' }, dISO === today ? 'امروز' : J.WEEKDAYS[J.weekdayIndex(dISO)].slice(0, 1)),
          h('div', { class: 'wd-num num' }, J.faDigits(jd.jd)),
          h('div', { class: 'wd-dot' })));
      }
      el.append(strip);
      requestAnimationFrame(() => {
        const selBtn = strip.querySelector('.wday.sel');
        if (selBtn) selBtn.scrollIntoView({ inline: 'center', block: 'nearest' });
      });

      if (date !== today) {
        el.append(h('button', {
          class: 'chip active', style: { margin: '2px 0 10px' },
          onclick: () => App.openDay(today),
        }, icon('refresh', 15), 'بازگشت به امروز — ' + J.relDay(date) + ' را می‌بینی'));
      }

      /* ---------- کارت خلاصه ---------- */
      const hero = h('div');
      function renderHero() {
        const tasks = Store.tasks.byDate(date);
        const done = tasks.filter(t => t.done).length;
        const pct = tasks.length ? Math.round(done / tasks.length * 100) : 0;
        const fMin = Store.focus.minutes(date);
        const ex = Store.expenses.totals(Store.expenses.byDate(date));
        const jr = Store.journal.byDate(date);
        const msg = !tasks.length ? 'برنامه‌ای برای این روز نداری — یکی اضافه کن'
          : pct === 100 ? 'همه کارها انجام شد. آفرین!'
            : pct >= 60 ? 'داری عالی پیش می‌ری، ادامه بده'
              : done ? 'شروع خوبیه — قدم بعدی رو بردار'
                : 'وقتشه اولین کار رو شروع کنی';
        hero.innerHTML = '';
        hero.append(h('div', { class: 'card card-hero' },
          h('div', { class: 'row gap16' },
            UI.ring(pct, { size: 74, stroke: 7, color: '#fff', label: J.faDigits(pct) + '٪' }),
            h('div', { class: 'grow' },
              h('div', { class: 'xbold', style: { fontSize: 'var(--fs-lg)' } },
                tasks.length ? `${J.faDigits(done)} از ${J.faDigits(tasks.length)} کار` : 'روز آزاد'),
              h('div', { class: 'small', style: { opacity: .9, marginTop: '2px' } }, msg),
              h('div', { class: 'row gap8 wrap', style: { marginTop: '9px' } },
                fMin > 0 && h('span', { class: 'badge', style: { background: 'rgba(255,255,255,.18)', color: '#fff' } }, icon('timer', 13), J.faDigits(fMin) + ' دقیقه تمرکز'),
                ex.expense > 0 && h('span', { class: 'badge', style: { background: 'rgba(255,255,255,.18)', color: '#fff' } }, icon('wallet', 13), J.formatMoney(ex.expense) + ' خرج'),
                jr && jr.mood && h('span', { class: 'badge', style: { background: 'rgba(255,255,255,.18)', color: '#fff' } }, icon(UI.moodMeta(jr.mood).icon, 13), 'حال: ' + UI.moodMeta(jr.mood).label))))));
      }
      renderHero();
      el.append(hero);

      /* ---------- هشدار عقب‌افتاده ---------- */
      const od = Store.tasks.overdue();
      if (od.length && date === today) {
        el.append(h('button', {
          class: 'card row gap12', style: { width: '100%', textAlign: 'right', borderColor: 'var(--danger)', background: 'var(--danger-soft)' },
          onclick: () => App.go('tasks', { filter: 'overdue' }),
        },
          h('div', { style: { color: 'var(--danger)' } }, icon('alert', 22)),
          h('div', { class: 'grow' },
            h('div', { class: 'bold small' }, J.faDigits(od.length) + ' کار عقب‌افتاده داری'),
            h('div', { class: 'xsmall faint' }, 'ببین کدوم‌ها رو می‌شه امروز جمع کرد')),
          icon('chevron-left', 18)));
      }

      /* ---------- برنامه زمانی ---------- */
      const tlWrap = h('div', { class: 'section' });
      function renderTimeline() {
        tlWrap.innerHTML = '';
        const evs = Store.events.byDate(date);
        const timed = Store.tasks.byDate(date).filter(t => t.time);
        if (!evs.length && !timed.length) return;
        tlWrap.append(h('div', { class: 'section-title' }, h('span', null, 'برنامه زمانی'),
          h('button', { class: 'more', onclick: () => Views.tasks.eventEditor(null, { date }) }, icon('plus', 15), 'جلسه')));
        const card = h('div', { class: 'card', style: { padding: '14px 12px' } });
        const tl = h('div', { class: 'tl' });
        const hours = [...evs.map(e => parseInt(e.start) || st.dayStart), ...timed.map(t => parseInt(t.time))];
        const from = Math.max(0, Math.min(st.dayStart, ...hours));
        const to = Math.min(24, Math.max(st.dayEnd, ...hours.map(x => x + 1)));
        const nowH = new Date().getHours(), nowM = new Date().getMinutes();
        for (let hr = from; hr < to; hr++) {
          const lane = h('div', { class: 'tl-lane' });
          evs.filter(e => (parseInt(e.start) || -1) === hr).forEach(ev => lane.append(
            h('button', {
              class: 'tl-block', style: { display: 'block', width: '100%', textAlign: 'right', background: 'color-mix(in srgb, ' + (ev.color || 'var(--info)') + ' 14%, transparent)', borderInlineStartColor: ev.color || 'var(--info)' },
              onclick: () => Views.tasks.eventEditor(ev),
            },
              h('div', null, ev.title),
              h('div', { class: 't' }, [J.faTime(ev.start), ev.end && 'تا ' + J.faTime(ev.end), ev.location].filter(Boolean).join(' · ')))));
          timed.filter(t => parseInt(t.time) === hr).forEach(t => lane.append(
            h('button', {
              class: 'tl-block', style: { display: 'block', width: '100%', textAlign: 'right', opacity: t.done ? .5 : 1 },
              onclick: () => Views.tasks.editor(t),
            },
              h('div', { style: t.done ? { textDecoration: 'line-through' } : null }, t.title),
              h('div', { class: 't' }, J.faTime(t.time) + (t.duration ? ' · ' + J.faDigits(t.duration) + ' دقیقه' : '')))));
          const row = h('div', { class: 'tl-row' },
            h('div', { class: 'tl-time num' }, J.faDigits(J.pad2(hr))), lane);
          if (date === today && hr === nowH) {
            const line = h('div', { class: 'tl-now', style: { top: (nowM / 60 * 100) + '%' } });
            row.style.position = 'relative';
            row.append(line);
          }
          tl.append(row);
        }
        card.append(tl); tlWrap.append(card);
      }
      renderTimeline();
      el.append(tlWrap);

      /* ---------- کارهای روز ---------- */
      const taskSec = h('div', { class: 'section' });
      function renderTasks() {
        taskSec.innerHTML = '';
        const tasks = Store.tasks.byDate(date).slice().sort((a, b) =>
          (a.done - b.done) || (a.priority - b.priority) || (a.time || 'zz').localeCompare(b.time || 'zz'));
        taskSec.append(h('div', { class: 'section-title' }, h('span', null, 'کارهای ' + J.relDay(date)),
          h('button', { class: 'more', onclick: () => Views.tasks.editor(null, { date }) }, icon('plus', 15), 'کار جدید')));
        if (!tasks.length) {
          taskSec.append(h('div', { class: 'card' }, UI.empty('sparkles', 'هنوز کاری ثبت نشده', 'با دکمه + یک کار برای این روز اضافه کن')));
          return;
        }
        const card = h('div', { class: 'card', style: { padding: '6px 16px' } });
        tasks.forEach(t => {
          const pm = UI.priorityMeta(t.priority);
          const list = Store.lists.get(t.listId);
          const subs = t.subtasks || [];
          const subDone = subs.filter(s => s.done).length;
          card.append(h('div', { class: 'item' + (t.done ? ' done' : '') },
            h('button', {
              class: 'cbx' + (t.done ? ' checked' : ''), 'aria-label': t.done ? 'برگرداندن' : 'انجام شد',
              onclick: () => { Store.tasks.toggle(t.id); UI.haptic(t.done ? 6 : [12, 40, 18]); renderTasks(); renderHero(); renderTimeline(); },
            }, icon('check', 15)),
            h('button', { class: 'item-body', style: { textAlign: 'right' }, onclick: () => Views.tasks.editor(t) },
              h('div', { class: 'item-title' }, t.title),
              h('div', { class: 'item-meta' },
                h('span', { class: 'tag-dot', style: { background: pm.color } }),
                h('span', null, pm.label),
                t.time && h('span', { class: 'num' }, icon('clock', 12), ' ' + J.faTime(t.time)),
                list && h('span', { style: { color: list.color } }, list.name),
                subs.length ? h('span', null, J.faDigits(subDone) + '/' + J.faDigits(subs.length) + ' زیرکار') : null,
                t.repeat !== 'none' && icon('repeat', 12)))));
        });
        taskSec.append(card);
      }
      renderTasks();
      el.append(taskSec);

      /* ---------- عادت‌ها ---------- */
      const habitSec = h('div', { class: 'section' });
      function renderHabits() {
        habitSec.innerHTML = '';
        const due = Store.habits.all().filter(hb => Store.habits.isDue(hb, date));
        if (!due.length) return;
        habitSec.append(h('div', { class: 'section-title' }, h('span', null, 'عادت‌های روز'),
          h('button', { class: 'more', onclick: () => App.go('habits') }, 'همه', icon('chevron-left', 14))));
        const row = h('div', { class: 'scroll-x' });
        due.forEach(hb => {
          const doneH = hb.log && hb.log[date];
          row.append(h('button', {
            class: 'chip' + (doneH ? ' active' : ''), style: doneH ? { borderColor: hb.color, color: hb.color, background: 'color-mix(in srgb, ' + hb.color + ' 14%, transparent)' } : null,
            onclick: () => { Store.habits.toggleLog(hb.id, date); UI.haptic(); renderHabits(); },
          }, icon(doneH ? 'check' : hb.icon, 15), hb.name,
            h('span', { class: 'xsmall num', style: { opacity: .75 } }, J.faDigits(Store.habits.streak(hb)) + ' روز')));
        });
        habitSec.append(row);
      }
      renderHabits();
      el.append(habitSec);

      /* ---------- مالی روز ---------- */
      const finSec = h('div', { class: 'section' });
      function renderFin() {
        finSec.innerHTML = '';
        const items = Store.expenses.byDate(date);
        const tot = Store.expenses.totals(items);
        finSec.append(h('div', { class: 'section-title' }, h('span', null, 'خرج و مخارج روز'),
          h('button', { class: 'more', onclick: () => Views.finance.editor(null, { date }) }, icon('plus', 15), 'ثبت')));
        const card = h('div', { class: 'card' });
        if (!items.length) {
          card.append(h('div', { class: 'small faint', style: { textAlign: 'center', padding: '6px 0' } }, 'هنوز خرجی برای این روز ثبت نشده'));
        } else {
          card.append(h('div', { class: 'row gap12', style: { marginBottom: '8px' } },
            h('div', { class: 'grow' },
              h('div', { class: 'xsmall faint' }, 'مجموع خرج'),
              h('div', { class: 'xbold num danger-t' }, J.formatMoney(tot.expense) + ' ت')),
            tot.income > 0 && h('div', { class: 'grow' },
              h('div', { class: 'xsmall faint' }, 'درآمد'),
              h('div', { class: 'xbold num success-t' }, J.formatMoney(tot.income) + ' ت'))));
          items.slice(-3).reverse().forEach(x => {
            const cat = Store.expenses.cat(x.kind === 'income' ? 'income' : x.cat);
            card.append(h('button', { class: 'item', style: { width: '100%', textAlign: 'right' }, onclick: () => Views.finance.editor(x) },
              h('div', { class: 'tag-dot', style: { background: cat.color, marginTop: '9px' } }),
              h('div', { class: 'item-body' },
                h('div', { class: 'item-title small' }, x.note || cat.name),
                h('div', { class: 'item-meta' }, cat.name)),
              h('div', { class: 'bold num ' + (x.kind === 'income' ? 'success-t' : '') }, (x.kind === 'income' ? '+' : '−') + J.formatMoney(x.amount))));
          });
          card.append(h('button', { class: 'btn btn-ghost btn-sm mt8', style: { width: '100%' }, onclick: () => App.go('finance') }, 'گزارش کامل ماه', icon('chevron-left', 15)));
        }
        finSec.append(card);
      }
      renderFin();
      el.append(finSec);

      /* ---------- دل‌نوشته و تمرکز ---------- */
      const jr = Store.journal.byDate(date);
      el.append(h('div', { class: 'section stat-grid' },
        h('button', { class: 'stat', style: { textAlign: 'right' }, onclick: () => App.go('journal', { date }) },
          h('div', { class: 's-lbl' }, icon('book', 14), 'دل‌نوشته'),
          jr && (jr.text || jr.mood)
            ? h('div', { class: 'small mt4', style: { display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' } }, jr.text || ('حالم ' + UI.moodMeta(jr.mood).label + ' بود'))
            : h('div', { class: 'small faint mt4' }, 'چند خط برای ' + J.relDay(date) + ' بنویس…')),
        h('button', { class: 'stat', style: { textAlign: 'right' }, onclick: () => App.go('focus') },
          h('div', { class: 's-lbl' }, icon('timer', 14), 'تمرکز عمیق'),
          h('div', { class: 's-val primary-t' }, J.faDigits(Store.focus.minutes(date))),
          h('div', { class: 'xsmall faint' }, 'دقیقه در این روز'))));
    },
  };
})();
