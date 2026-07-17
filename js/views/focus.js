/* رهیار — ویو «تمرکز»: سشن تمرکز عمیق (پومودورو) */
(function () {
  'use strict';
  const { h, icon } = UI;

  // وضعیت تایمر در سطح ماژول — با جابه‌جایی بین صفحه‌ها از بین نمی‌رود
  const T = { running: false, paused: false, total: 25 * 60, left: 25 * 60, taskId: '', endAt: 0, tickId: null };

  function beep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      [[880, 0], [1174, .18], [1568, .36]].forEach(([f, t]) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(.001, ctx.currentTime + t);
        g.gain.exponentialRampToValueAtTime(.28, ctx.currentTime + t + .02);
        g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + t + .5);
        o.connect(g).connect(ctx.destination);
        o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + .55);
      });
    } catch (e) { }
  }

  function record(minutes) {
    if (minutes >= 1) Store.focus.add({ date: J.todayISO(), minutes, taskId: T.taskId });
  }
  function complete() {
    clearInterval(T.tickId);
    const mins = Math.round(T.total / 60);
    record(mins);
    T.running = false; T.paused = false; T.left = T.total;
    beep(); UI.haptic([120, 80, 120, 80, 200]);
    UI.toast('سشن ' + J.faDigits(mins) + ' دقیقه‌ای تمام شد. دمت گرم!', 'success');
    if (Store.settings.get().notif && 'Notification' in window && Notification.permission === 'granted') {
      try { new Notification('رهیار — پایان سشن تمرکز', { body: J.faDigits(mins) + ' دقیقه تمرکز عمیق ثبت شد', icon: 'icon.svg' }); } catch (e) { }
    }
    if (App.current() === 'focus') App.rerender();
  }
  function tick() {
    T.left = Math.max(0, Math.round((T.endAt - Date.now()) / 1000));
    updateClock();
    if (T.left <= 0) complete();
  }
  function start() {
    T.endAt = Date.now() + T.left * 1000;
    clearInterval(T.tickId);
    T.tickId = setInterval(tick, 500);
    T.running = true; T.paused = false;
  }

  let clockEl = null, ringEl = null;
  function fmt(sec) {
    const m = Math.floor(sec / 60), s2 = sec % 60;
    return J.faDigits(J.pad2(m)) + ':' + J.faDigits(J.pad2(s2));
  }
  function updateClock() {
    if (clockEl && document.contains(clockEl)) {
      clockEl.textContent = fmt(T.left);
      const pct = (T.total - T.left) / T.total * 100;
      const fg = ringEl && ringEl.querySelectorAll('circle')[1];
      if (fg) {
        const r = +fg.getAttribute('r'), c = 2 * Math.PI * r;
        fg.setAttribute('stroke-dashoffset', c * (1 - pct / 100));
      }
    }
  }

  Views.focus = {
    id: 'focus', title: 'تمرکز', fab: null,
    render(el) {
      const today = J.todayISO();
      const todayMin = Store.focus.minutes(today);
      const sessions = Store.focus.byDate(today);

      /* ---------- تایمر ---------- */
      ringEl = UI.ring((T.total - T.left) / T.total * 100, { size: 230, stroke: 10, label: false });
      ringEl.querySelector('.ring-label')?.remove();
      clockEl = h('div', { class: 'num', style: { fontSize: '46px', fontWeight: 800, letterSpacing: '2px' } }, fmt(T.left));

      const linkedTask = T.taskId && Store.tasks.get(T.taskId);
      const timerBox = h('div', { class: 'card', style: { textAlign: 'center', padding: '26px 16px' } },
        h('div', { style: { position: 'relative', width: '230px', margin: '0 auto' } },
          ringEl,
          h('div', {
            style: { position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '2px' }
          },
            clockEl,
            h('div', { class: 'xsmall faint' }, T.running ? (T.paused ? 'متوقف شده' : 'در حال تمرکز…') : 'آماده شروع'),
            linkedTask && h('div', { class: 'xsmall primary-t bold', style: { maxWidth: '150px', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' } }, linkedTask.title))));
      el.append(timerBox);

      /* پیش‌تنظیم‌ها */
      if (!T.running) {
        const presets = h('div', { class: 'row gap8 center', style: { marginTop: '14px' } });
        [15, 25, 45, 60].forEach(m => presets.append(h('button', {
          class: 'chip' + (T.total === m * 60 ? ' active' : ''),
          onclick: () => { T.total = T.left = m * 60; App.go('focus'); },
        }, J.faDigits(m) + ' دقیقه')));
        timerBox.append(presets);

        const opts = Store.tasks.byDate(today).filter(t => !t.done);
        if (opts.length) {
          const sel = h('select', {
            class: 'input', style: { marginTop: '12px' },
            onchange: e => T.taskId = e.target.value,
          },
            h('option', { value: '' }, 'روی چه کاری تمرکز می‌کنی؟ (اختیاری)'),
            opts.map(t => h('option', { value: t.id, selected: t.id === T.taskId }, t.title)));
          timerBox.append(sel);
        }
      }

      /* کنترل‌ها */
      const controls = h('div', { class: 'row gap8 center', style: { marginTop: '16px' } });
      if (!T.running) {
        controls.append(h('button', { class: 'btn btn-primary', style: { minWidth: '170px' }, onclick: () => { start(); App.go('focus'); } },
          icon('play', 19), 'شروع تمرکز'));
      } else {
        if (T.paused) controls.append(h('button', { class: 'btn btn-primary grow', onclick: () => { start(); App.go('focus'); } }, icon('play', 18), 'ادامه'));
        else controls.append(h('button', { class: 'btn grow', onclick: () => { clearInterval(T.tickId); T.paused = true; App.go('focus'); } }, icon('pause', 18), 'توقف موقت'));
        controls.append(h('button', {
          class: 'btn btn-danger grow', onclick: async () => {
            const elapsed = Math.round((T.total - T.left) / 60);
            if (await UI.confirm(elapsed >= 5 ? `سشن رها شود؟ ${J.faDigits(elapsed)} دقیقه انجام‌شده ثبت می‌شود.` : 'سشن رها شود؟', { danger: true, ok: 'رها کن' })) {
              clearInterval(T.tickId);
              if (elapsed >= 5) record(elapsed);
              T.running = false; T.paused = false; T.left = T.total;
              App.go('focus');
            }
          }
        }, icon('stop', 18), 'رها کردن'));
      }
      timerBox.append(controls);

      /* ---------- آمار امروز ---------- */
      el.append(h('div', { class: 'stat-grid section' },
        h('div', { class: 'stat' },
          h('div', { class: 's-lbl' }, icon('timer', 14), 'امروز'),
          h('div', { class: 's-val primary-t' }, J.faDigits(todayMin)),
          h('div', { class: 'xsmall faint' }, 'دقیقه تمرکز')),
        h('div', { class: 'stat' },
          h('div', { class: 's-lbl' }, icon('zap', 14), 'سشن‌ها'),
          h('div', { class: 's-val accent-t' }, J.faDigits(sessions.length)),
          h('div', { class: 'xsmall faint' }, 'سشن امروز'))));

      /* ---------- هفته ---------- */
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const iso = J.addDays(today, -i);
        days.push({ iso, min: Store.focus.minutes(iso) });
      }
      const max = Math.max(...days.map(d => d.min), 25);
      if (days.some(d => d.min)) {
        el.append(h('div', { class: 'card section' },
          h('div', { class: 'bold small', style: { marginBottom: '10px' } }, 'تمرکز ۷ روز اخیر'),
          h('div', { class: 'row gap8', style: { alignItems: 'flex-end', height: '90px' } },
            days.map(d => h('div', { class: 'col grow center', style: { gap: '4px', height: '100%', justifyContent: 'flex-end' } },
              d.min > 0 && h('div', { class: 'xsmall faint num' }, J.faDigits(d.min)),
              h('div', {
                style: {
                  width: '100%', maxWidth: '30px', margin: '0 auto',
                  height: Math.max(4, d.min / max * 54) + 'px', borderRadius: '6px 6px 3px 3px',
                  background: d.iso === today ? 'linear-gradient(180deg, var(--info), #0ea5e9)' : 'var(--ring-track)',
                }
              }),
              h('div', { class: 'xsmall faint' }, d.iso === today ? 'امروز' : J.WEEKDAYS[J.weekdayIndex(d.iso)].slice(0, 1)))))));
      }

      /* ---------- سشن‌های امروز ---------- */
      if (sessions.length) {
        const card = h('div', { class: 'card section', style: { padding: '6px 16px' } });
        sessions.slice().reverse().forEach(s2 => {
          const t = s2.taskId && Store.tasks.get(s2.taskId);
          const at = new Date(s2.at);
          card.append(h('div', { class: 'item' },
            h('div', { style: { color: 'var(--info)', marginTop: '3px' } }, icon('check-circle', 19)),
            h('div', { class: 'item-body' },
              h('div', { class: 'item-title small' }, J.faDigits(s2.minutes) + ' دقیقه تمرکز'),
              h('div', { class: 'item-meta' }, t ? 'روی: ' + t.title : 'تمرکز آزاد')),
            h('div', { class: 'xsmall faint num' }, J.faDigits(J.pad2(at.getHours())) + ':' + J.faDigits(J.pad2(at.getMinutes())))));
        });
        el.append(h('div', { class: 'section-title', style: { marginTop: '18px' } }, h('span', null, 'سشن‌های امروز')), card);
      }
    },
  };
})();
