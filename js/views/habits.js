/* رهیار — ویو «عادت‌ها»: ردیاب عادت با استریک */
(function () {
  'use strict';
  const { h, icon } = UI;
  const PALETTE = ['#8b7cf8', '#38bdf8', '#4ade80', '#f5b759', '#fb7185', '#f472b6', '#fb923c', '#2dd4bf'];
  const ICONS = ['flame', 'book', 'activity', 'droplet', 'heart', 'star', 'music', 'coffee', 'moonstar', 'zap', 'target', 'sparkles'];

  function editor(habit) {
    const isNew = !habit;
    const d = isNew
      ? { name: '', icon: 'flame', color: PALETTE[0], days: null }
      : JSON.parse(JSON.stringify(habit));

    const nameInp = h('input', { class: 'input', value: d.name, placeholder: 'مثلاً: ورزش، مطالعه، آب خوردن', maxlength: 60 });

    const iconRow = h('div', { class: 'row gap8 wrap' });
    function renderIcons() {
      iconRow.innerHTML = '';
      ICONS.forEach(ic => iconRow.append(h('button', {
        class: 'icon-btn' + (d.icon === ic ? ' active' : ''), 'aria-label': ic,
        onclick: () => { d.icon = ic; renderIcons(); },
      }, icon(ic, 20))));
    }
    renderIcons();

    const colorRow = h('div', { class: 'row gap8 wrap' });
    PALETTE.forEach(c => {
      const b = h('button', {
        style: { background: c, width: '34px', height: '34px', borderRadius: '50%', border: d.color === c ? '3px solid var(--text)' : '3px solid transparent' },
        'aria-label': 'رنگ', onclick: () => { d.color = c; colorRow.querySelectorAll('button').forEach(x => x.style.borderColor = 'transparent'); b.style.borderColor = 'var(--text)'; },
      });
      colorRow.append(b);
    });

    let days = d.days ? d.days.slice() : [];
    const dayRow = h('div', { class: 'row gap4', style: { justifyContent: 'space-between' } });
    function renderDays() {
      dayRow.innerHTML = '';
      J.WEEKDAYS_SHORT.forEach((w, i) => dayRow.append(h('button', {
        class: 'chip' + (days.includes(i) ? ' active' : ''),
        style: { minWidth: '40px', justifyContent: 'center', padding: '7px 4px' },
        onclick: () => { days.includes(i) ? days.splice(days.indexOf(i), 1) : days.push(i); renderDays(); },
      }, w)));
    }
    renderDays();

    const s = UI.sheet({
      title: isNew ? 'عادت جدید' : 'ویرایش عادت',
      content: h('div', null,
        h('div', { class: 'field' }, nameInp),
        h('div', { class: 'field' }, h('label', null, 'آیکون'), iconRow),
        h('div', { class: 'field' }, h('label', null, 'رنگ'), colorRow),
        h('div', { class: 'field' }, h('label', null, 'روزهای هفته (خالی = هر روز)'), dayRow),
        h('div', { class: 'row gap8' },
          h('button', {
            class: 'btn btn-primary grow', onclick: () => {
              const name = nameInp.value.trim();
              if (!name) { UI.toast('نام عادت را بنویس', 'error'); nameInp.focus(); return; }
              const patch = { name, icon: d.icon, color: d.color, days: days.length ? days.slice().sort() : null };
              if (isNew) Store.habits.add(patch); else Store.habits.update(habit.id, patch);
              s.close(); UI.toast(isNew ? 'عادت ساخته شد' : 'ذخیره شد', 'success'); App.rerender();
            },
          }, isNew ? 'ساختن عادت' : 'ذخیره'),
          !isNew && h('button', {
            class: 'btn btn-danger', onclick: async () => {
              if (await UI.confirm('این عادت و سابقه‌اش حذف شود؟', { danger: true, ok: 'حذف' })) {
                Store.habits.remove(habit.id); s.close(); UI.toast('حذف شد'); App.rerender();
              }
            },
          }, icon('trash', 18)))),
    });
    setTimeout(() => isNew && nameInp.focus(), 350);
  }

  Views.habits = {
    id: 'habits', title: 'عادت‌ها',
    editor,
    fab: () => editor(),
    render(el) {
      const today = J.todayISO();
      const habits = Store.habits.all();
      const best = habits.reduce((a, hb) => Math.max(a, Store.habits.streak(hb)), 0);

      if (habits.length) {
        el.append(h('div', { class: 'stat-grid', style: { marginBottom: '14px' } },
          h('div', { class: 'stat' },
            h('div', { class: 's-lbl' }, icon('layers', 14), 'عادت‌ها'),
            h('div', { class: 's-val' }, J.faDigits(habits.length))),
          h('div', { class: 'stat' },
            h('div', { class: 's-lbl' }, icon('flame', 14), 'بهترین استریک'),
            h('div', { class: 's-val accent-t' }, J.faDigits(best)),
            h('div', { class: 'xsmall faint' }, 'روز پیاپی'))));
      }

      if (!habits.length) {
        el.append(h('div', { class: 'card' }, UI.empty('flame', 'هنوز عادتی نساختی',
          'عادت‌های کوچک، زندگی بزرگ می‌سازند — با دکمه + شروع کن')));
        return;
      }

      habits.forEach(hb => {
        const streak = Store.habits.streak(hb);
        const week = [];
        for (let i = 6; i >= 0; i--) {
          const iso = J.addDays(today, -i);
          week.push({ iso, done: !!(hb.log && hb.log[iso]), due: Store.habits.isDue(hb, iso) });
        }
        el.append(h('div', { class: 'card' },
          h('div', { class: 'row gap12' },
            h('div', {
              style: {
                width: '46px', height: '46px', minWidth: '46px', borderRadius: '15px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: 'color-mix(in srgb, ' + hb.color + ' 15%, transparent)', color: hb.color,
              }
            }, icon(hb.icon, 23)),
            h('div', { class: 'grow' },
              h('div', { class: 'bold' }, hb.name),
              h('div', { class: 'xsmall faint' },
                (hb.days && hb.days.length ? hb.days.map(i2 => J.WEEKDAYS_SHORT[i2]).join('، ') : 'هر روز') +
                (streak ? ' · ' + J.faDigits(streak) + ' روز پیاپی' : ''))),
            h('button', { class: 'icon-btn plain', 'aria-label': 'ویرایش', onclick: () => editor(hb) }, icon('edit', 17))),
          h('div', { class: 'row gap4 mt12', style: { justifyContent: 'space-between' } },
            week.map(w => h('button', {
              'aria-label': J.formatJalali(w.iso, 'full') + (w.done ? ' — انجام شده' : ''),
              style: {
                flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px',
                opacity: w.due ? 1 : .3, padding: '4px 0', borderRadius: '10px',
              },
              onclick: () => { Store.habits.toggleLog(hb.id, w.iso); UI.haptic(); App.rerender(); },
            },
              h('div', { class: 'xsmall faint' }, w.iso === today ? 'امروز' : J.WEEKDAYS_SHORT[J.weekdayIndex(w.iso)]),
              h('div', {
                style: {
                  width: '28px', height: '28px', borderRadius: '10px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: w.done ? hb.color : 'var(--ring-track)',
                  color: '#fff', transition: 'all .2s var(--ease)',
                  boxShadow: w.done ? '0 3px 10px color-mix(in srgb, ' + hb.color + ' 45%, transparent)' : 'none',
                  border: w.iso === today && !w.done ? '2px dashed var(--border-strong)' : 'none',
                }
              }, w.done && icon('check', 15)))))));
      });
    },
  };
})();
