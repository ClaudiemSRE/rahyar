/* رهیار — ویو «کارها»: لیست‌های هوشمند، پروژه‌ها، ادیتور کار و رویداد */
(function () {
  'use strict';
  const { h, icon } = UI;
  const PALETTE = ['#8b7cf8', '#38bdf8', '#4ade80', '#f5b759', '#fb7185', '#f472b6', '#c084fc', '#fb923c', '#2dd4bf'];

  let filter = 'today';
  let listFilter = '';
  let query = '';

  /* ---------- ادیتور کار ---------- */
  function editor(task, defaults) {
    const isNew = !task;
    const d = Object.assign({
      title: '', note: '', date: J.todayISO(), time: '', duration: 0,
      priority: 3, listId: 'inbox', reminder: '', repeat: 'none', subtasks: [],
    }, defaults || {}, task ? JSON.parse(JSON.stringify(task)) : {});

    const titleInp = h('input', { class: 'input', value: d.title, placeholder: 'چه کاری باید انجام بشه؟', maxlength: 120 });
    const noteInp = h('textarea', { class: 'textarea', placeholder: 'جزئیات (اختیاری)', style: { minHeight: '70px' } }, d.note || '');
    const timeInp = h('input', { class: 'input', type: 'time', value: d.time, dir: 'ltr' });
    const remInp = h('input', { class: 'input', type: 'time', value: d.reminder, dir: 'ltr' });
    const durSel = h('select', { class: 'input' },
      [0, 15, 30, 45, 60, 90, 120, 180, 240].map(m =>
        h('option', { value: m, selected: m === +d.duration }, m ? J.faDigits(m) + ' دقیقه' : 'مدت‌زمان: مشخص نیست')));
    const listSel = h('select', { class: 'input' },
      Store.lists.all().map(l => h('option', { value: l.id, selected: l.id === d.listId }, l.name)));
    const repSel = h('select', { class: 'input' },
      [['none', 'بدون تکرار'], ['daily', 'هر روز'], ['weekly', 'هر هفته']].map(([v, t]) =>
        h('option', { value: v, selected: v === d.repeat }, t)));

    const dateBtn = h('button', { class: 'btn', style: { width: '100%', justifyContent: 'flex-start' } });
    function setDateLabel() {
      dateBtn.innerHTML = '';
      dateBtn.append(icon('calendar', 18), h('span', null, d.date ? J.formatJalali(d.date, 'full') : 'بدون تاریخ'));
    }
    setDateLabel();
    dateBtn.onclick = async () => {
      const v = await UI.pickDate(d.date, { allowNone: true });
      if (v !== undefined) { d.date = v; setDateLabel(); }
    };

    let prio = d.priority;
    const prioSeg = UI.seg([1, 2, 3, 4].map(p => ({ id: String(p), label: UI.priorityMeta(p).label })), String(prio), id => prio = +id);

    const subWrap = h('div');
    function renderSubs() {
      subWrap.innerHTML = '';
      d.subtasks.forEach((s2, i) => subWrap.append(h('div', { class: 'row gap8', style: { marginBottom: '6px' } },
        h('button', {
          class: 'cbx' + (s2.done ? ' checked' : ''), style: { marginTop: 0 },
          onclick: () => { s2.done = !s2.done; renderSubs(); },
        }, icon('check', 14)),
        h('input', {
          class: 'input grow', value: s2.title, placeholder: 'زیرکار…',
          oninput: e => s2.title = e.target.value, style: { minHeight: '42px' },
        }),
        h('button', { class: 'icon-btn plain', 'aria-label': 'حذف زیرکار', onclick: () => { d.subtasks.splice(i, 1); renderSubs(); } }, icon('x', 17)))));
      subWrap.append(h('button', {
        class: 'btn btn-ghost btn-sm', onclick: () => { d.subtasks.push({ id: Store.uid(), title: '', done: false }); renderSubs(); subWrap.querySelectorAll('input')[d.subtasks.length - 1]?.focus(); },
      }, icon('plus', 15), 'زیرکار'));
    }
    renderSubs();

    const s = UI.sheet({
      title: isNew ? 'کار جدید' : 'ویرایش کار',
      content: h('div', null,
        h('div', { class: 'field' }, titleInp),
        h('div', { class: 'field' }, h('label', null, 'اولویت'), prioSeg),
        h('div', { class: 'field' }, h('label', null, 'تاریخ'), dateBtn),
        h('div', { class: 'row gap8' },
          h('div', { class: 'field grow' }, h('label', null, 'ساعت'), timeInp),
          h('div', { class: 'field grow' }, h('label', null, 'یادآور'), remInp)),
        h('div', { class: 'row gap8' },
          h('div', { class: 'field grow' }, h('label', null, 'مدت'), durSel),
          h('div', { class: 'field grow' }, h('label', null, 'تکرار'), repSel)),
        h('div', { class: 'field' }, h('label', null, 'فهرست'), listSel),
        h('div', { class: 'field' }, h('label', null, 'زیرکارها'), subWrap),
        h('div', { class: 'field' }, noteInp),
        h('div', { class: 'row gap8' },
          h('button', {
            class: 'btn btn-primary grow', onclick: () => {
              const title = titleInp.value.trim();
              if (!title) { UI.toast('عنوان کار را بنویس', 'error'); titleInp.focus(); return; }
              const patch = {
                title, note: noteInp.value.trim(), date: d.date, time: timeInp.value,
                duration: +durSel.value, priority: prio, listId: listSel.value,
                reminder: remInp.value, repeat: repSel.value,
                subtasks: d.subtasks.filter(x => x.title.trim()),
              };
              if (isNew) Store.tasks.add(patch); else Store.tasks.update(task.id, patch);
              s.close(); UI.toast(isNew ? 'کار اضافه شد' : 'ذخیره شد', 'success'); App.rerender();
            },
          }, isNew ? 'افزودن' : 'ذخیره'),
          !isNew && h('button', {
            class: 'btn btn-danger', onclick: async () => {
              if (await UI.confirm('این کار حذف شود؟', { danger: true, ok: 'حذف' })) {
                Store.tasks.remove(task.id); s.close(); UI.toast('حذف شد'); App.rerender();
              }
            },
          }, icon('trash', 18)))),
    });
    setTimeout(() => isNew && titleInp.focus(), 350);
  }

  /* ---------- ادیتور رویداد ---------- */
  function eventEditor(ev, defaults) {
    const isNew = !ev;
    const d = Object.assign({ title: '', date: J.todayISO(), start: '', end: '', location: '', note: '', color: '#38bdf8', reminder: '' },
      defaults || {}, ev ? JSON.parse(JSON.stringify(ev)) : {});

    const titleInp = h('input', { class: 'input', value: d.title, placeholder: 'عنوان جلسه / رویداد', maxlength: 120 });
    const startInp = h('input', { class: 'input', type: 'time', value: d.start, dir: 'ltr' });
    const endInp = h('input', { class: 'input', type: 'time', value: d.end, dir: 'ltr' });
    const locInp = h('input', { class: 'input', value: d.location, placeholder: 'مکان (اختیاری)' });
    const noteInp = h('textarea', { class: 'textarea', placeholder: 'یادداشت (اختیاری)', style: { minHeight: '70px' } }, d.note || '');

    const dateBtn = h('button', { class: 'btn', style: { width: '100%', justifyContent: 'flex-start' } });
    function setDateLabel() {
      dateBtn.innerHTML = '';
      dateBtn.append(icon('calendar', 18), h('span', null, J.formatJalali(d.date, 'full')));
    }
    setDateLabel();
    dateBtn.onclick = async () => {
      const v = await UI.pickDate(d.date);
      if (v) { d.date = v; setDateLabel(); }
    };

    const colorRow = h('div', { class: 'row gap8 wrap' });
    PALETTE.forEach(c => {
      const b = h('button', {
        class: 'icon-btn', style: { background: c, border: d.color === c ? '3px solid var(--text)' : '3px solid transparent', width: '36px', height: '36px', minWidth: '36px', borderRadius: '50%' },
        'aria-label': 'رنگ', onclick: () => { d.color = c; colorRow.querySelectorAll('button').forEach(x => x.style.borderColor = 'transparent'); b.style.borderColor = 'var(--text)'; },
      });
      colorRow.append(b);
    });

    const s = UI.sheet({
      title: isNew ? 'رویداد جدید' : 'ویرایش رویداد',
      content: h('div', null,
        h('div', { class: 'field' }, titleInp),
        h('div', { class: 'field' }, h('label', null, 'تاریخ'), dateBtn),
        h('div', { class: 'row gap8' },
          h('div', { class: 'field grow' }, h('label', null, 'شروع'), startInp),
          h('div', { class: 'field grow' }, h('label', null, 'پایان'), endInp)),
        h('div', { class: 'field' }, locInp),
        h('div', { class: 'field' }, h('label', null, 'رنگ'), colorRow),
        h('div', { class: 'field' }, noteInp),
        h('div', { class: 'row gap8' },
          h('button', {
            class: 'btn btn-primary grow', onclick: () => {
              const title = titleInp.value.trim();
              if (!title) { UI.toast('عنوان را بنویس', 'error'); titleInp.focus(); return; }
              const patch = {
                title, date: d.date, start: startInp.value, end: endInp.value,
                location: locInp.value.trim(), note: noteInp.value.trim(), color: d.color, reminder: startInp.value,
              };
              if (isNew) Store.events.add(patch); else Store.events.update(ev.id, patch);
              s.close(); UI.toast(isNew ? 'رویداد اضافه شد' : 'ذخیره شد', 'success'); App.rerender();
            },
          }, isNew ? 'افزودن' : 'ذخیره'),
          !isNew && h('button', {
            class: 'btn btn-danger', onclick: async () => {
              if (await UI.confirm('این رویداد حذف شود؟', { danger: true, ok: 'حذف' })) {
                Store.events.remove(ev.id); s.close(); UI.toast('حذف شد'); App.rerender();
              }
            },
          }, icon('trash', 18)))),
    });
    setTimeout(() => isNew && titleInp.focus(), 350);
  }

  /* ---------- مدیریت فهرست‌ها ---------- */
  function manageLists() {
    const body = h('div');
    const s = UI.sheet({ title: 'فهرست‌ها و پروژه‌ها', content: body });
    function render() {
      body.innerHTML = '';
      Store.lists.all().forEach(l => body.append(h('div', { class: 'item' },
        h('span', { class: 'tag-dot', style: { background: l.color, marginTop: '10px' } }),
        h('div', { class: 'item-body' },
          h('div', { class: 'item-title' }, l.name),
          h('div', { class: 'item-meta' }, J.faDigits(Store.tasks.all().filter(t => t.listId === l.id && !t.done).length) + ' کار فعال')),
        h('button', { class: 'icon-btn plain', 'aria-label': 'ویرایش', onclick: () => editList(l) }, icon('edit', 17)),
        l.id !== 'inbox' && h('button', {
          class: 'icon-btn plain', 'aria-label': 'حذف', onclick: async () => {
            if (await UI.confirm(`فهرست «${l.name}» حذف شود؟ کارهایش به «شخصی» منتقل می‌شود.`, { danger: true, ok: 'حذف' })) { Store.lists.remove(l.id); render(); App.rerender(); }
          },
        }, icon('trash', 17)))));
      body.append(h('button', { class: 'btn mt8', style: { width: '100%' }, onclick: () => editList(null) }, icon('plus', 17), 'فهرست جدید'));
    }
    function editList(l) {
      const nameInp = h('input', { class: 'input', value: l ? l.name : '', placeholder: 'نام فهرست (مثلاً: پروژه سایت)' });
      let color = l ? l.color : PALETTE[0];
      const colors = h('div', { class: 'row gap8 wrap', style: { margin: '10px 0 14px' } });
      PALETTE.forEach(c => {
        const b = h('button', {
          style: { background: c, width: '34px', height: '34px', borderRadius: '50%', border: color === c ? '3px solid var(--text)' : '3px solid transparent' },
          onclick: () => { color = c; colors.querySelectorAll('button').forEach(x => x.style.borderColor = 'transparent'); b.style.borderColor = 'var(--text)'; },
        });
        colors.append(b);
      });
      const s2 = UI.sheet({
        title: l ? 'ویرایش فهرست' : 'فهرست جدید',
        content: h('div', null, nameInp, colors,
          h('button', {
            class: 'btn btn-primary', style: { width: '100%' }, onclick: () => {
              const name = nameInp.value.trim();
              if (!name) return UI.toast('نام را بنویس', 'error');
              if (l) Store.lists.update(l.id, { name, color }); else Store.lists.add({ name, color });
              s2.close(); render(); App.rerender();
            },
          }, 'ذخیره')),
      });
      setTimeout(() => nameInp.focus(), 350);
    }
    render();
  }

  /* ---------- ویو ---------- */
  Views.tasks = {
    id: 'tasks', title: 'کارها',
    editor, eventEditor,
    fab: () => editor(null, { date: App.state.selectedDate }),
    render(el, params) {
      if (params.filter) filter = params.filter;
      const today = J.todayISO();

      const searchInp = h('input', { class: 'input', placeholder: 'جستجو در کارها…', value: query, style: { display: query ? 'block' : 'none', marginBottom: '10px' } });
      searchInp.addEventListener('input', () => { query = searchInp.value; renderList(); });

      el.append(h('div', { class: 'view-head' },
        h('div', { class: 'grow' },
          h('h1', { class: 'view-title' }, 'کارها'),
          h('div', { class: 'view-sub' }, J.faDigits(Store.tasks.all().filter(t => !t.done).length) + ' کار فعال')),
        h('button', {
          class: 'icon-btn' + (query ? ' active' : ''), 'aria-label': 'جستجو',
          onclick: () => { const vis = searchInp.style.display !== 'none'; searchInp.style.display = vis ? 'none' : 'block'; if (vis) { query = ''; renderList(); } else searchInp.focus(); },
        }, icon('search', 19)),
        h('button', { class: 'icon-btn', 'aria-label': 'فهرست‌ها', onclick: manageLists }, icon('layers', 19))));
      el.append(searchInp);

      const filters = [
        { id: 'today', label: 'امروز' }, { id: 'week', label: 'این هفته' },
        { id: 'all', label: 'همه' }, { id: 'overdue', label: 'عقب‌افتاده' },
        { id: 'nodate', label: 'بدون تاریخ' }, { id: 'done', label: 'انجام‌شده' },
      ];
      const chipRow = h('div', { class: 'scroll-x', style: { marginBottom: '6px' } });
      filters.forEach(f => chipRow.append(h('button', {
        class: 'chip' + (filter === f.id ? ' active' : ''),
        onclick: () => { filter = f.id; App.go('tasks'); },
      }, f.label)));
      el.append(chipRow);

      const listRow = h('div', { class: 'scroll-x', style: { marginBottom: '4px' } });
      listRow.append(h('button', { class: 'chip' + (!listFilter ? ' active' : ''), onclick: () => { listFilter = ''; App.go('tasks'); } }, 'همه فهرست‌ها'));
      Store.lists.all().forEach(l => listRow.append(h('button', {
        class: 'chip' + (listFilter === l.id ? ' active' : ''),
        style: listFilter === l.id ? { borderColor: l.color, color: l.color, background: 'color-mix(in srgb, ' + l.color + ' 12%, transparent)' } : null,
        onclick: () => { listFilter = listFilter === l.id ? '' : l.id; App.go('tasks'); },
      }, h('span', { class: 'tag-dot', style: { background: l.color } }), l.name)));
      el.append(listRow);

      const wrap = h('div', { class: 'section' });
      el.append(wrap);

      function getTasks() {
        let ts = Store.tasks.all();
        if (query.trim()) ts = Store.tasks.search(query);
        else if (filter === 'today') ts = ts.filter(t => t.date === today && !t.done);
        else if (filter === 'week') ts = ts.filter(t => t.date && t.date >= today && t.date <= J.addDays(today, 6) && !t.done);
        else if (filter === 'overdue') ts = Store.tasks.overdue();
        else if (filter === 'nodate') ts = ts.filter(t => !t.date && !t.done);
        else if (filter === 'done') ts = ts.filter(t => t.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
        else ts = ts.filter(t => !t.done);
        if (listFilter) ts = ts.filter(t => t.listId === listFilter);
        return ts;
      }

      function taskRow(t) {
        const pm = UI.priorityMeta(t.priority);
        const list = Store.lists.get(t.listId);
        const subs = t.subtasks || [];
        return h('div', { class: 'item' + (t.done ? ' done' : '') },
          h('button', {
            class: 'cbx' + (t.done ? ' checked' : ''), 'aria-label': 'انجام شد',
            onclick: () => { Store.tasks.toggle(t.id); UI.haptic([12, 40, 18]); renderList(); },
          }, icon('check', 15)),
          h('button', { class: 'item-body', style: { textAlign: 'right' }, onclick: () => editor(t) },
            h('div', { class: 'item-title' }, t.title),
            h('div', { class: 'item-meta' },
              h('span', { class: 'tag-dot', style: { background: pm.color } }),
              t.date && h('span', { class: (t.date < today && !t.done) ? 'danger-t bold' : null }, J.relDay(t.date)),
              t.time && h('span', { class: 'num' }, J.faTime(t.time)),
              list && h('span', { style: { color: list.color } }, list.name),
              subs.length ? h('span', null, J.faDigits(subs.filter(x => x.done).length) + '/' + J.faDigits(subs.length)) : null,
              t.repeat !== 'none' && icon('repeat', 12))),
          filter === 'overdue' && h('button', {
            class: 'btn btn-sm btn-ghost', style: { color: 'var(--primary)' },
            onclick: () => { Store.tasks.update(t.id, { date: today }); UI.toast('به امروز منتقل شد', 'success'); renderList(); },
          }, 'امروز'));
      }

      function renderList() {
        wrap.innerHTML = '';
        const ts = getTasks();
        if (!ts.length) {
          wrap.append(h('div', { class: 'card' }, UI.empty(
            filter === 'done' ? 'award' : 'sparkles',
            query ? 'چیزی پیدا نشد' : filter === 'overdue' ? 'هیچ کار عقب‌افتاده‌ای نداری' : filter === 'done' ? 'هنوز کاری تمام نشده' : 'این‌جا خالیه',
            query ? 'عبارت دیگری را امتحان کن' : 'با دکمه + کار جدید اضافه کن')));
          return;
        }
        if (filter === 'week' || filter === 'all' || filter === 'overdue') {
          const groups = {};
          ts.forEach(t => { const k = t.date || 'بدون‌تاریخ'; (groups[k] = groups[k] || []).push(t); });
          Object.keys(groups).sort().forEach(k => {
            wrap.append(h('div', { class: 'section-title', style: { marginTop: '14px' } },
              h('span', { class: 'small' }, k === 'بدون‌تاریخ' ? 'بدون تاریخ' : J.relDay(k) + ' — ' + J.formatJalali(k, 'monthday'))));
            const card = h('div', { class: 'card', style: { padding: '4px 16px' } });
            groups[k].sort((a, b) => a.priority - b.priority || (a.time || 'zz').localeCompare(b.time || 'zz'))
              .forEach(t => card.append(taskRow(t)));
            wrap.append(card);
          });
        } else {
          const card = h('div', { class: 'card', style: { padding: '4px 16px' } });
          ts.sort((a, b) => a.priority - b.priority || (a.time || 'zz').localeCompare(b.time || 'zz'))
            .forEach(t => card.append(taskRow(t)));
          wrap.append(card);
        }
      }
      renderList();
    },
  };
})();
