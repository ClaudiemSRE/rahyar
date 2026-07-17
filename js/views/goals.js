/* رهیار — ویو «اهداف»: پلن‌های کوتاه، میان و بلندمدت */
(function () {
  'use strict';
  const { h, icon } = UI;
  const PALETTE = ['#8b7cf8', '#38bdf8', '#4ade80', '#f5b759', '#fb7185', '#f472b6', '#c084fc', '#2dd4bf'];
  const HORIZONS = [
    { id: 'short', label: 'کوتاه‌مدت', hint: 'تا ۳ ماه' },
    { id: 'mid', label: 'میان‌مدت', hint: '۳ تا ۱۲ ماه' },
    { id: 'long', label: 'بلندمدت', hint: 'بیش از یک سال' },
  ];
  let horizon = 'short';

  function editor(goal) {
    const isNew = !goal;
    const d = isNew
      ? { title: '', why: '', horizon, deadline: '', color: PALETTE[0], milestones: [] }
      : JSON.parse(JSON.stringify(goal));

    const titleInp = h('input', { class: 'input', value: d.title, placeholder: 'هدفت چیه؟ (مثلاً: یادگیری زبان)', maxlength: 120 });
    const whyInp = h('textarea', { class: 'textarea', placeholder: 'چرا این هدف برات مهمه؟ (انگیزه‌ات را بنویس)', style: { minHeight: '70px' } }, d.why || '');
    let hz = d.horizon;
    const hzSeg = UI.seg(HORIZONS.map(x => ({ id: x.id, label: x.label })), hz, id => hz = id);

    const dlBtn = h('button', { class: 'btn', style: { width: '100%', justifyContent: 'flex-start' } });
    function setDl() {
      dlBtn.innerHTML = '';
      dlBtn.append(icon('flag', 18), h('span', null, d.deadline ? 'ضرب‌الاجل: ' + J.formatJalali(d.deadline, 'long') : 'ضرب‌الاجل (اختیاری)'));
    }
    setDl();
    dlBtn.onclick = async () => {
      const v = await UI.pickDate(d.deadline || J.todayISO(), { allowNone: true, title: 'ضرب‌الاجل هدف' });
      if (v !== undefined) { d.deadline = v; setDl(); }
    };

    const colorRow = h('div', { class: 'row gap8 wrap' });
    PALETTE.forEach(c => {
      const b = h('button', {
        style: { background: c, width: '34px', height: '34px', borderRadius: '50%', border: d.color === c ? '3px solid var(--text)' : '3px solid transparent' },
        'aria-label': 'رنگ', onclick: () => { d.color = c; colorRow.querySelectorAll('button').forEach(x => x.style.borderColor = 'transparent'); b.style.borderColor = 'var(--text)'; },
      });
      colorRow.append(b);
    });

    const msWrap = h('div');
    function renderMs() {
      msWrap.innerHTML = '';
      d.milestones.forEach((m, i) => msWrap.append(h('div', { class: 'row gap8', style: { marginBottom: '6px' } },
        h('span', { class: 'faint xsmall num', style: { minWidth: '18px', textAlign: 'center' } }, J.faDigits(i + 1)),
        h('input', {
          class: 'input grow', value: m.title, placeholder: 'گام…', style: { minHeight: '42px' },
          oninput: e => m.title = e.target.value,
        }),
        h('button', { class: 'icon-btn plain', 'aria-label': 'حذف گام', onclick: () => { d.milestones.splice(i, 1); renderMs(); } }, icon('x', 17)))));
      msWrap.append(h('button', {
        class: 'btn btn-ghost btn-sm',
        onclick: () => { d.milestones.push({ id: Store.uid(), title: '', done: false }); renderMs(); const inps = msWrap.querySelectorAll('input'); inps[inps.length - 1]?.focus(); },
      }, icon('plus', 15), 'گام جدید'));
    }
    renderMs();

    const s = UI.sheet({
      title: isNew ? 'هدف جدید' : 'ویرایش هدف',
      content: h('div', null,
        h('div', { class: 'field' }, titleInp),
        h('div', { class: 'field' }, h('label', null, 'افق زمانی'), hzSeg),
        h('div', { class: 'field' }, dlBtn),
        h('div', { class: 'field' }, h('label', null, 'رنگ'), colorRow),
        h('div', { class: 'field' }, h('label', null, 'گام‌های رسیدن به هدف'), msWrap),
        h('div', { class: 'field' }, whyInp),
        h('div', { class: 'row gap8' },
          h('button', {
            class: 'btn btn-primary grow', onclick: () => {
              const title = titleInp.value.trim();
              if (!title) { UI.toast('عنوان هدف را بنویس', 'error'); titleInp.focus(); return; }
              const patch = { title, why: whyInp.value.trim(), horizon: hz, deadline: d.deadline, color: d.color, milestones: d.milestones.filter(m => m.title.trim()) };
              if (isNew) Store.goals.add(patch); else Store.goals.update(goal.id, patch);
              s.close(); UI.toast(isNew ? 'هدف ثبت شد — قدم اول را بردار!' : 'ذخیره شد', 'success');
              horizon = hz; App.rerender();
            },
          }, isNew ? 'ثبت هدف' : 'ذخیره'),
          !isNew && h('button', {
            class: 'btn btn-danger', onclick: async () => {
              if (await UI.confirm('این هدف حذف شود؟', { danger: true, ok: 'حذف' })) {
                Store.goals.remove(goal.id); s.close(); UI.toast('حذف شد'); App.rerender();
              }
            },
          }, icon('trash', 18)))),
    });
    setTimeout(() => isNew && titleInp.focus(), 350);
  }

  Views.goals = {
    id: 'goals', title: 'اهداف',
    editor,
    fab: () => editor(),
    render(el) {
      const all = Store.goals.all();
      const doneCount = all.filter(g => g.doneAt).length;

      el.append(h('div', { class: 'view-head' },
        h('div', { class: 'grow' },
          h('h1', { class: 'view-title' }, 'اهداف و پلن‌ها'),
          h('div', { class: 'view-sub' },
            all.length ? J.faDigits(all.length) + ' هدف · ' + J.faDigits(doneCount) + ' محقق‌شده' : 'مقصدت را مشخص کن'))));

      el.append(UI.seg(HORIZONS.map(x => ({ id: x.id, label: x.label })), horizon, id => { horizon = id; App.go('goals'); }));

      const hzMeta = HORIZONS.find(x => x.id === horizon);
      el.append(h('div', { class: 'xsmall faint', style: { margin: '8px 4px 2px' } }, hzMeta.hint));

      const goals = Store.goals.all(horizon).sort((a, b) => (!!a.doneAt - !!b.doneAt) || (a.createdAt - b.createdAt));
      const wrap = h('div', { class: 'section' });
      el.append(wrap);

      if (!goals.length) {
        wrap.append(h('div', { class: 'card' }, UI.empty('target', 'هنوز هدفی این‌جا نیست',
          'یک هدف ' + hzMeta.label + ' تعریف کن و گام‌هایش را بچین')));
        return;
      }

      goals.forEach(g => {
        const pct = Store.goals.progress(g);
        const ms = g.milestones || [];
        const daysLeft = g.deadline ? J.diffDays(J.todayISO(), g.deadline) : null;
        const msList = h('div', { style: { display: 'none', marginTop: '10px' } });
        ms.forEach(m => msList.append(h('div', { class: 'row gap8', style: { padding: '5px 0' } },
          h('button', {
            class: 'cbx' + (m.done ? ' checked' : ''), style: { marginTop: 0, width: '23px', height: '23px', minWidth: '23px' },
            'aria-label': 'انجام گام',
            onclick: e => {
              Store.goals.toggleMilestone(g.id, m.id);
              UI.haptic([10, 30, 14]);
              const gg = Store.goals.get(g.id);
              if (gg.doneAt) UI.toast('هدف «' + g.title + '» محقق شد — تبریک!', 'success');
              App.rerender();
            },
          }, icon('check', 13)),
          h('span', { class: 'small' + (m.done ? ' faint' : ''), style: m.done ? { textDecoration: 'line-through' } : null }, m.title))));

        const card = h('div', { class: 'card', style: g.doneAt ? { opacity: .7 } : null },
          h('div', { class: 'row gap12' },
            UI.ring(pct, { size: 62, stroke: 6, color: g.color }),
            h('div', { class: 'grow', style: { minWidth: 0 } },
              h('div', { class: 'row gap8' },
                h('div', { class: 'bold grow', style: { fontSize: 'var(--fs-md)' } }, g.title),
                h('button', { class: 'icon-btn plain', 'aria-label': 'ویرایش', onclick: () => editor(g) }, icon('edit', 17))),
              g.why && h('div', { class: 'xsmall faint', style: { marginTop: '2px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' } }, g.why),
              h('div', { class: 'row gap8 wrap', style: { marginTop: '7px' } },
                g.doneAt
                  ? h('span', { class: 'badge', style: { background: 'var(--success-soft)', color: 'var(--success)' } }, icon('award', 13), 'محقق شد')
                  : ms.length
                    ? h('span', { class: 'badge' }, J.faDigits(ms.filter(m => m.done).length) + ' از ' + J.faDigits(ms.length) + ' گام')
                    : h('span', { class: 'badge' }, 'بدون گام'),
                daysLeft != null && !g.doneAt && h('span', {
                  class: 'badge', style: daysLeft < 0 ? { background: 'var(--danger-soft)', color: 'var(--danger)' } : daysLeft <= 7 ? { background: 'var(--accent-soft)', color: 'var(--accent)' } : null,
                }, icon('flag', 12), daysLeft < 0 ? J.faDigits(-daysLeft) + ' روز گذشته' : daysLeft === 0 ? 'امروز!' : J.faDigits(daysLeft) + ' روز مانده')))),
          ms.length ? h('button', {
            class: 'btn btn-ghost btn-sm mt8', style: { width: '100%' },
            onclick: e => {
              const open = msList.style.display !== 'none';
              msList.style.display = open ? 'none' : 'block';
              e.currentTarget.querySelector('span').textContent = open ? 'نمایش گام‌ها' : 'بستن گام‌ها';
            },
          }, h('span', null, 'نمایش گام‌ها'), icon('chevron-down', 15)) : null,
          msList);
        wrap.append(card);
      });
    },
  };
})();
