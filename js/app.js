/* رهیار — پوسته اپ: ناوبری، روتر، تنظیمات، یادآوری */
(function () {
  'use strict';
  const { h, icon } = UI;
  window.Views = window.Views || {};

  const TABS = [
    { id: 'home', label: 'امروز', icon: 'home' },
    { id: 'calendar', label: 'تقویم', icon: 'calendar' },
    { id: 'tasks', label: 'کارها', icon: 'check-circle' },
    { id: 'goals', label: 'اهداف', icon: 'target' },
    { id: 'more', label: 'بیشتر', icon: 'grid' },
  ];
  const MORE_PAGES = [
    { id: 'finance', label: 'مالی', icon: 'wallet', color: '#f5b759' },
    { id: 'journal', label: 'دل‌نوشته', icon: 'book', color: '#f472b6' },
    { id: 'focus', label: 'تمرکز', icon: 'timer', color: '#38bdf8' },
    { id: 'habits', label: 'عادت‌ها', icon: 'flame', color: '#fb923c' },
    { id: 'stats', label: 'بینش', icon: 'chart', color: '#4ade80' },
    { id: 'settings', label: 'تنظیمات', icon: 'settings', color: '#a6acce' },
  ];

  const root = document.getElementById('app');
  let current = 'home';
  let lastTab = 'home';
  let navEl, fabEl;
  let deferredInstall = null;

  const App = {
    state: { selectedDate: J.todayISO() },
    current: () => current,
    go(id, params) {
      const v = Views[id];
      if (!v) return console.warn('ویو ناشناخته:', id);
      current = id;
      if (TABS.some(t => t.id === id)) lastTab = id;
      root.innerHTML = '';
      const el = h('div', { class: 'view', dataset: { view: id } });
      if (!TABS.some(t => t.id === id)) {
        el.append(h('div', { class: 'subpage-head' },
          h('button', { class: 'icon-btn', 'aria-label': 'بازگشت', onclick: () => App.go(lastTab) }, icon('chevron-right', 20)),
          h('h1', { class: 'view-title' }, v.title || '')));
      }
      v.render(el, params || {});
      root.append(el);
      window.scrollTo({ top: 0 });
      renderNav();
      renderFab(v);
      UI.haptic(5);
    },
    rerender() { App.go(current); },
    openDay(iso) {
      App.state.selectedDate = iso || J.todayISO();
      App.go('home');
    },
    toggleTheme() {
      const t = Store.settings.get().theme === 'dark' ? 'light' : 'dark';
      Store.settings.set({ theme: t });
      applyTheme();
    },
    quickAdd,
  };
  window.App = App;

  function applyTheme() {
    const t = Store.settings.get().theme || 'dark';
    document.documentElement.dataset.theme = t;
    const meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.content = t === 'dark' ? '#0a0d1c' : '#eef0fa';
  }

  function renderNav() {
    if (!navEl) {
      navEl = h('nav', { class: 'nav', 'aria-label': 'ناوبری اصلی' }, h('div', { class: 'nav-inner' }));
      document.body.append(navEl);
    }
    const inner = navEl.firstChild;
    inner.innerHTML = '';
    TABS.forEach(t => {
      const active = current === t.id || (t.id === 'more' && MORE_PAGES.some(p => p.id === current));
      inner.append(h('button', {
        class: 'nav-btn' + (active ? ' active' : ''),
        'aria-label': t.label, 'aria-current': active ? 'page' : null,
        onclick: () => t.id === 'more' ? openMore() : App.go(t.id),
      }, icon(t.icon, 22), h('span', null, t.label)));
    });
  }

  function renderFab(v) {
    if (fabEl) { fabEl.remove(); fabEl = null; }
    const fn = v.fab === undefined ? quickAdd : v.fab;
    if (!fn) return;
    fabEl = h('button', { class: 'fab', 'aria-label': 'افزودن', onclick: () => fn() }, icon('plus', 26));
    document.body.append(fabEl);
  }

  function openMore() {
    const grid = h('div', {
      style: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }
    });
    MORE_PAGES.forEach(p => {
      grid.append(h('button', {
        class: 'card', style: { textAlign: 'center', padding: '18px 8px' },
        onclick: () => { s.close(); App.go(p.id); },
      },
        h('div', {
          style: {
            width: '48px', height: '48px', margin: '0 auto 8px', borderRadius: '16px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'color-mix(in srgb, ' + p.color + ' 16%, transparent)', color: p.color,
          }
        }, icon(p.icon, 24)),
        h('div', { class: 'small bold' }, p.label)));
    });
    const inst = deferredInstall && h('button', {
      class: 'btn btn-primary mt16', style: { width: '100%' },
      onclick: async () => { s.close(); deferredInstall.prompt(); deferredInstall = null; },
    }, icon('download', 18), 'نصب رهیار روی گوشی');
    const s = UI.sheet({ title: 'بخش‌های رهیار', content: h('div', null, grid, inst || '') });
  }

  /* ---------- افزودن سریع ---------- */
  function quickAdd() {
    const items = [
      { label: 'کار جدید', icon: 'check-circle', color: '#8b7cf8', go: () => Views.tasks.editor(null, { date: App.state.selectedDate }) },
      { label: 'رویداد / جلسه', icon: 'calendar', color: '#38bdf8', go: () => Views.tasks.eventEditor(null, { date: App.state.selectedDate }) },
      { label: 'هزینه / درآمد', icon: 'wallet', color: '#f5b759', go: () => Views.finance.editor(null, { date: App.state.selectedDate }) },
      { label: 'دل‌نوشته امروز', icon: 'book', color: '#f472b6', go: () => App.go('journal') },
      { label: 'هدف جدید', icon: 'target', color: '#4ade80', go: () => Views.goals.editor() },
      { label: 'عادت جدید', icon: 'flame', color: '#fb923c', go: () => Views.habits.editor() },
    ];
    const grid = h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' } });
    items.forEach(it => grid.append(h('button', {
      class: 'card row gap12', style: { padding: '14px' },
      onclick: () => { s.close(); setTimeout(it.go, 120); },
    },
      h('div', {
        style: {
          width: '42px', height: '42px', minWidth: '42px', borderRadius: '14px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'color-mix(in srgb, ' + it.color + ' 16%, transparent)', color: it.color,
        }
      }, icon(it.icon, 22)),
      h('div', { class: 'small bold' }, it.label))));
    const s = UI.sheet({ title: 'چی اضافه کنیم؟', content: grid });
  }

  /* ---------- تنظیمات ---------- */
  Views.settings = {
    id: 'settings', title: 'تنظیمات', fab: null,
    render(el) {
      const st = Store.settings.get();

      const nameInp = h('input', { class: 'input', value: st.name || '', placeholder: 'مثلاً: سبحان', maxlength: 30 });
      nameInp.addEventListener('change', () => { Store.settings.set({ name: nameInp.value.trim() }); UI.toast('ذخیره شد', 'success'); });

      const budgetInp = UI.moneyInput({ placeholder: 'مثلاً ۱۵٬۰۰۰٬۰۰۰', value: st.budget || '' });
      budgetInp.addEventListener('change', () => { Store.settings.set({ budget: +budgetInp.dataset.value || 0 }); UI.toast('بودجه ماهانه ذخیره شد', 'success'); });

      const hourOpts = sel => Array.from({ length: 25 }, (_, i) => h('option', { value: i, selected: i === sel }, J.faDigits(i) + ':۰۰'));

      el.append(
        h('div', { class: 'card' },
          h('div', { class: 'field' }, h('label', null, 'اسمت چیه؟ (برای خوش‌آمدگویی)'), nameInp),
          h('div', { class: 'field' }, h('label', null, 'حالت نمایش'),
            UI.seg([{ id: 'dark', label: 'تیره' }, { id: 'light', label: 'روشن' }], st.theme,
              id => { Store.settings.set({ theme: id }); applyTheme(); })),
          h('div', { class: 'row gap8' },
            h('div', { class: 'field grow' }, h('label', null, 'شروع روز'),
              h('select', { class: 'input', onchange: e => Store.settings.set({ dayStart: +e.target.value }) }, hourOpts(st.dayStart))),
            h('div', { class: 'field grow' }, h('label', null, 'پایان روز'),
              h('select', { class: 'input', onchange: e => Store.settings.set({ dayEnd: +e.target.value }) }, hourOpts(st.dayEnd)))),
          h('div', { class: 'field', style: { marginBottom: 0 } }, h('label', null, 'بودجه ماهانه (تومان — برای هشدار خرج)'), budgetInp)),

        h('div', { class: 'card' },
          h('div', { class: 'row between' },
            h('div', null, h('div', { class: 'bold' }, 'یادآوری‌ها'), h('div', { class: 'xsmall faint' }, 'اعلان زمان کارها و جلسه‌ها')),
            h('button', {
              class: 'btn btn-sm ' + (st.notif ? 'btn-ghost' : 'btn-primary'),
              onclick: async function () {
                if (!('Notification' in window)) return UI.toast('مرورگر شما اعلان را پشتیبانی نمی‌کند', 'error');
                const p = await Notification.requestPermission();
                Store.settings.set({ notif: p === 'granted' });
                UI.toast(p === 'granted' ? 'یادآوری‌ها فعال شد' : 'اجازه داده نشد', p === 'granted' ? 'success' : 'error');
                App.rerender();
              },
            }, st.notif ? 'فعال است' : 'فعال‌سازی'))),

        h('div', { class: 'card' },
          h('div', { class: 'bold', style: { marginBottom: '10px' } }, 'داده‌ها'),
          h('div', { class: 'row gap8' },
            h('button', {
              class: 'btn grow', onclick: () => {
                const blob = new Blob([Store.export()], { type: 'application/json' });
                const a = h('a', { href: URL.createObjectURL(blob), download: 'rahyar-backup-' + J.todayISO() + '.json' });
                a.click(); URL.revokeObjectURL(a.href);
                UI.toast('پشتیبان دانلود شد', 'success');
              }
            }, icon('download', 18), 'پشتیبان‌گیری'),
            h('button', {
              class: 'btn grow', onclick: () => {
                const f = h('input', { type: 'file', accept: '.json,application/json' });
                f.onchange = () => {
                  const file = f.files[0]; if (!file) return;
                  const r = new FileReader();
                  r.onload = () => {
                    try { Store.import(r.result); applyTheme(); UI.toast('بازیابی انجام شد', 'success'); App.rerender(); }
                    catch (e) { UI.toast('فایل نامعتبر است', 'error'); }
                  };
                  r.readAsText(file);
                };
                f.click();
              }
            }, icon('upload', 18), 'بازیابی')),
          h('button', {
            class: 'btn btn-danger mt8', style: { width: '100%' },
            onclick: async () => {
              if (await UI.confirm('همه داده‌های رهیار برای همیشه پاک شود؟', { danger: true, ok: 'پاک کن' }))
                if (await UI.confirm('مطمئنی؟ این کار برگشت‌پذیر نیست.', { danger: true, ok: 'بله، پاک کن' })) {
                  Store.reset(); applyTheme(); UI.toast('همه‌چیز پاک شد'); App.go('home');
                }
            }
          }, icon('trash', 18), 'پاک‌کردن همه داده‌ها')),

        h('div', { class: 'card', style: { textAlign: 'center' } },
          h('div', { class: 'xbold', style: { fontSize: 'var(--fs-lg)' } }, 'رهیار'),
          h('div', { class: 'small muted mt4' }, 'دستیار زندگی منظم — نسخه ۱٫۰'),
          h('div', { class: 'xsmall faint mt4' }, 'همه داده‌ها فقط روی دستگاه خودت ذخیره می‌شود')));
    },
  };

  /* ---------- موتور یادآوری ---------- */
  const fired = new Set();
  function checkReminders() {
    const st = Store.settings.get();
    const today = J.todayISO(), now = J.nowTime();
    const due = [];
    Store.tasks.byDate(today).forEach(t => { if (!t.done && t.reminder && t.reminder <= now && !fired.has('t' + t.id)) { fired.add('t' + t.id); due.push({ title: t.title, sub: 'وقت انجام این کار است' }); } });
    Store.events.byDate(today).forEach(ev => {
      const r = ev.reminder || ev.start;
      if (r && r <= now && !fired.has('e' + ev.id)) { fired.add('e' + ev.id); due.push({ title: ev.title, sub: ev.start ? 'ساعت ' + J.faTime(ev.start) : 'امروز' }); }
    });
    due.forEach(d => {
      UI.toast('یادآوری: ' + d.title);
      UI.haptic([90, 60, 90]);
      if (st.notif && 'Notification' in window && Notification.permission === 'granted') {
        try { new Notification('رهیار — ' + d.title, { body: d.sub, icon: 'icon.svg' }); } catch (e) { }
      }
    });
  }

  /* ---------- شروع ---------- */
  applyTheme();
  if (!Store.settings.get().onboarded) {
    Store.settings.set({ onboarded: true });
    setTimeout(() => {
      const inp = h('input', { class: 'input', placeholder: 'اسمت رو بنویس (اختیاری)', maxlength: 30 });
      const s = UI.sheet({
        title: 'به رهیار خوش اومدی',
        content: h('div', null,
          h('p', { class: 'muted small', style: { marginBottom: '14px' } },
            'رهیار همه زندگی منظمت رو یکجا جمع می‌کنه: تقویم شمسی، برنامه روزانه، کارها، اهداف، خرج‌ومخارج، دل‌نوشته و تمرکز. همه‌چیز فقط روی گوشی خودت ذخیره می‌شه.'),
          h('div', { class: 'field' }, inp),
          h('button', {
            class: 'btn btn-primary', style: { width: '100%' },
            onclick: () => { Store.settings.set({ name: inp.value.trim() }); s.close(); App.rerender(); },
          }, 'بزن بریم')),
      });
    }, 450);
  }

  let lastDate = J.todayISO();
  setInterval(() => {
    checkReminders();
    const t = J.todayISO();
    if (t !== lastDate) { lastDate = t; App.state.selectedDate = t; App.rerender(); }
  }, 30000);

  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; });
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').then(reg => {
      // بررسی دوره‌ای نسخه جدید + اعلان به‌روزرسانی
      setInterval(() => reg.update().catch(() => { }), 30 * 60 * 1000);
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'activated' && navigator.serviceWorker.controller) {
            const bar = h('div', {
              style: {
                position: 'fixed', insetInline: '14px', zIndex: 'var(--z-toast)',
                bottom: 'calc(var(--nav-h) + var(--safe-b) + 24px)',
                display: 'flex', alignItems: 'center', gap: '10px',
                background: 'var(--surface-solid)', border: '1px solid var(--border)',
                borderRadius: '18px', padding: '12px 16px', boxShadow: 'var(--shadow-lg)',
              }
            },
              icon('sparkles', 20),
              h('div', { class: 'small grow' }, h('b', null, 'نسخه جدید رهیار رسید!')),
              h('button', { class: 'btn btn-primary btn-sm', onclick: () => location.reload() }, 'نوسازی'));
            document.body.append(bar);
          }
        });
      });
    }).catch(() => { });
  }

  App.go('home');
  checkReminders();
})();
