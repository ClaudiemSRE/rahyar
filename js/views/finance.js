/* رهیار — ویو «مالی»: خرج و مخارج، بودجه، نمودار دسته‌ها */
(function () {
  'use strict';
  const { h, icon } = UI;
  let cur = null; // {jy, jm}
  let catFilter = '';

  /* ---------- ادیتور تراکنش ---------- */
  function editor(x, defaults) {
    const isNew = !x;
    const d = Object.assign({ amount: 0, kind: 'expense', cat: 'food', note: '', date: J.todayISO() },
      defaults || {}, x ? JSON.parse(JSON.stringify(x)) : {});

    let kind = d.kind;
    const amountInp = UI.moneyInput({ placeholder: 'مبلغ (تومان)', value: d.amount || '' });
    const noteInp = h('input', { class: 'input', value: d.note, placeholder: 'بابت چی؟ (مثلاً: ناهار)', maxlength: 80 });

    const kindSeg = UI.seg([{ id: 'expense', label: 'خرج' }, { id: 'income', label: 'درآمد' }], kind, id => { kind = id; renderCats(); });

    const catWrap = h('div', { class: 'row gap8 wrap' });
    function renderCats() {
      catWrap.innerHTML = '';
      const cats = Store.expenses.CATS.filter(c => kind === 'income' ? c.id === 'income' : c.id !== 'income');
      if (kind === 'income') d.cat = 'income';
      else if (d.cat === 'income') d.cat = 'food';
      cats.forEach(c => {
        const active = d.cat === c.id;
        catWrap.append(h('button', {
          class: 'chip' + (active ? ' active' : ''),
          style: active ? { borderColor: c.color, color: c.color, background: 'color-mix(in srgb, ' + c.color + ' 13%, transparent)' } : null,
          onclick: () => { d.cat = c.id; renderCats(); },
        }, icon(c.icon, 15), c.name));
      });
    }
    renderCats();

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

    const s = UI.sheet({
      title: isNew ? 'ثبت تراکنش' : 'ویرایش تراکنش',
      content: h('div', null,
        h('div', { class: 'field' }, kindSeg),
        h('div', { class: 'field' }, h('label', null, 'مبلغ (تومان)'), amountInp),
        h('div', { class: 'field' }, h('label', null, 'دسته'), catWrap),
        h('div', { class: 'field' }, noteInp),
        h('div', { class: 'field' }, dateBtn),
        h('div', { class: 'row gap8' },
          h('button', {
            class: 'btn btn-primary grow', onclick: () => {
              const amount = +amountInp.dataset.value || 0;
              if (!amount) { UI.toast('مبلغ را وارد کن', 'error'); amountInp.focus(); return; }
              const patch = { amount, kind, cat: d.cat, note: noteInp.value.trim(), date: d.date };
              if (isNew) Store.expenses.add(patch); else Store.expenses.update(x.id, patch);
              // هشدار بودجه
              const st = Store.settings.get();
              if (st.budget && kind === 'expense') {
                const j = J.isoToJalali(d.date);
                const tot = Store.expenses.totals(Store.expenses.byJMonth(j.jy, j.jm));
                if (tot.expense > st.budget) UI.toast('هشدار: از بودجه ماه رد شدی!', 'error');
                else if (tot.expense > st.budget * .85) UI.toast('نزدیک سقف بودجه ماه هستی', 'info');
              }
              s.close(); UI.toast(isNew ? 'ثبت شد' : 'ذخیره شد', 'success'); App.rerender();
            },
          }, isNew ? 'ثبت' : 'ذخیره'),
          !isNew && h('button', {
            class: 'btn btn-danger', onclick: async () => {
              if (await UI.confirm('این تراکنش حذف شود؟', { danger: true, ok: 'حذف' })) {
                Store.expenses.remove(x.id); s.close(); UI.toast('حذف شد'); App.rerender();
              }
            },
          }, icon('trash', 18)))),
    });
    setTimeout(() => isNew && amountInp.focus(), 350);
  }

  /* ---------- نمودار دونات ---------- */
  function donut(items) {
    const byCat = {};
    items.filter(x => x.kind === 'expense').forEach(x => byCat[x.cat] = (byCat[x.cat] || 0) + +x.amount);
    const entries = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
    if (!entries.length) return null;
    const total = entries.reduce((a, e) => a + e[1], 0);

    const size = 150, cx = size / 2, r = 58, sw = 20;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
    svg.setAttribute('width', size); svg.setAttribute('height', size);
    const circ = 2 * Math.PI * r;
    let off = 0;
    entries.forEach(([cat, val]) => {
      const c = Store.expenses.cat(cat);
      const frac = val / total;
      const seg = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      seg.setAttribute('cx', cx); seg.setAttribute('cy', cx); seg.setAttribute('r', r);
      seg.setAttribute('fill', 'none'); seg.setAttribute('stroke', c.color);
      seg.setAttribute('stroke-width', sw);
      seg.setAttribute('stroke-dasharray', `${Math.max(0, frac * circ - 3)} ${circ}`);
      seg.setAttribute('stroke-dashoffset', -off * circ);
      seg.setAttribute('transform', `rotate(-90 ${cx} ${cx})`);
      seg.setAttribute('stroke-linecap', 'round');
      svg.append(seg);
      off += frac;
    });
    const legend = h('div', { class: 'col gap4 grow' });
    entries.slice(0, 5).forEach(([cat, val]) => {
      const c = Store.expenses.cat(cat);
      legend.append(h('div', { class: 'row gap8 small' },
        h('span', { class: 'tag-dot', style: { background: c.color } }),
        h('span', { class: 'grow' }, c.name),
        h('span', { class: 'num faint xsmall' }, J.faDigits(Math.round(val / total * 100)) + '٪')));
    });
    return h('div', { class: 'row gap16', style: { alignItems: 'center' } }, svg, legend);
  }

  /* ---------- روند ۶ ماه ---------- */
  function trend(jy, jm) {
    const months = [];
    let y = jy, m = jm;
    for (let i = 0; i < 6; i++) {
      months.unshift({ jy: y, jm: m, total: Store.expenses.totals(Store.expenses.byJMonth(y, m)).expense });
      m--; if (m < 1) { m = 12; y--; }
    }
    const max = Math.max(...months.map(x => x.total), 1);
    if (months.every(x => !x.total)) return null;
    return h('div', { class: 'row gap8', style: { alignItems: 'flex-end', height: '90px', padding: '4px 2px 0' } },
      months.map(x => h('div', { class: 'col grow center', style: { gap: '4px', height: '100%', justifyContent: 'flex-end' } },
        h('div', {
          class: 'num', style: {
            width: '100%', maxWidth: '38px', margin: '0 auto',
            height: Math.max(5, x.total / max * 62) + 'px',
            borderRadius: '7px 7px 3px 3px',
            background: (x.jy === jy && x.jm === jm) ? 'linear-gradient(180deg, var(--primary), var(--primary-2))' : 'var(--ring-track)',
            transition: 'height .4s var(--ease)',
          }
        }),
        h('div', { class: 'xsmall faint' }, J.monthName(x.jm).slice(0, 3)))));
  }

  /* ---------- ویو ---------- */
  Views.finance = {
    id: 'finance', title: 'مالی',
    editor,
    fab: () => editor(null, { date: App.state.selectedDate }),
    render(el) {
      const tj = J.isoToJalali(J.todayISO());
      if (!cur) cur = { jy: tj.jy, jm: tj.jm };
      const st = Store.settings.get();
      const items = Store.expenses.byJMonth(cur.jy, cur.jm);
      const tot = Store.expenses.totals(items);

      el.append(h('div', { class: 'row between', style: { marginBottom: '12px' } },
        h('button', { class: 'icon-btn', 'aria-label': 'ماه قبل', onclick: () => { cur.jm--; if (cur.jm < 1) { cur.jm = 12; cur.jy--; } App.go('finance'); } }, icon('chevron-right', 19)),
        h('div', { class: 'bold num', style: { fontSize: 'var(--fs-md)' } }, J.monthName(cur.jm) + ' ' + J.faDigits(cur.jy)),
        h('button', { class: 'icon-btn', 'aria-label': 'ماه بعد', onclick: () => { cur.jm++; if (cur.jm > 12) { cur.jm = 1; cur.jy++; } App.go('finance'); } }, icon('chevron-left', 19))));

      /* خلاصه */
      el.append(h('div', { class: 'stat-grid', style: { gridTemplateColumns: '1fr 1fr 1fr' } },
        h('div', { class: 'stat' },
          h('div', { class: 's-lbl' }, icon('arrow-up-circle', 13), 'خرج'),
          h('div', { class: 's-val danger-t', style: { fontSize: 'var(--fs-lg)' } }, J.formatMoney(tot.expense))),
        h('div', { class: 'stat' },
          h('div', { class: 's-lbl' }, icon('arrow-down-circle', 13), 'درآمد'),
          h('div', { class: 's-val success-t', style: { fontSize: 'var(--fs-lg)' } }, J.formatMoney(tot.income))),
        h('div', { class: 'stat' },
          h('div', { class: 's-lbl' }, icon('wallet', 13), 'مانده'),
          h('div', { class: 's-val ' + (tot.balance < 0 ? 'danger-t' : ''), style: { fontSize: 'var(--fs-lg)' } }, J.formatMoney(tot.balance)))));

      /* بودجه */
      if (st.budget > 0) {
        const pct = Math.min(100, Math.round(tot.expense / st.budget * 100));
        el.append(h('div', { class: 'card mt12' },
          h('div', { class: 'row between small', style: { marginBottom: '7px' } },
            h('span', { class: 'bold' }, 'بودجه ماه'),
            h('span', { class: 'num ' + (pct >= 100 ? 'danger-t bold' : 'muted') },
              J.formatMoney(tot.expense) + ' از ' + J.formatMoney(st.budget))),
          h('div', { class: 'bar' }, h('i', {
            style: {
              width: pct + '%',
              background: pct >= 100 ? 'var(--danger)' : pct >= 85 ? 'linear-gradient(90deg, var(--accent), var(--danger))' : undefined,
            }
          }))));
      }

      /* نمودارها */
      const dn = donut(items);
      if (dn) el.append(h('div', { class: 'card mt12' },
        h('div', { class: 'bold small', style: { marginBottom: '8px' } }, 'خرج بر اساس دسته'), dn));
      const tr = trend(cur.jy, cur.jm);
      if (tr) el.append(h('div', { class: 'card mt12' },
        h('div', { class: 'bold small' }, 'روند ۶ ماه اخیر'), tr));

      /* فیلتر دسته */
      const cats = [...new Set(items.map(x => x.kind === 'income' ? 'income' : x.cat))];
      if (cats.length > 1) {
        const row = h('div', { class: 'scroll-x section' });
        row.append(h('button', { class: 'chip' + (!catFilter ? ' active' : ''), onclick: () => { catFilter = ''; App.go('finance'); } }, 'همه'));
        cats.forEach(cid => {
          const c = Store.expenses.cat(cid);
          row.append(h('button', {
            class: 'chip' + (catFilter === cid ? ' active' : ''),
            onclick: () => { catFilter = catFilter === cid ? '' : cid; App.go('finance'); },
          }, icon(c.icon, 14), c.name));
        });
        el.append(row);
      }

      /* لیست گروه‌بندی‌شده بر اساس روز */
      const wrap = h('div', { class: 'section' });
      el.append(wrap);
      let list = items.slice().sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
      if (catFilter) list = list.filter(x => (x.kind === 'income' ? 'income' : x.cat) === catFilter);

      if (!list.length) {
        wrap.append(h('div', { class: 'card' }, UI.empty('wallet', 'تراکنشی ثبت نشده', 'با دکمه + اولین خرج یا درآمد این ماه را ثبت کن')));
        return;
      }
      const groups = {};
      list.forEach(x => (groups[x.date] = groups[x.date] || []).push(x));
      Object.keys(groups).sort().reverse().forEach(iso => {
        const g = groups[iso];
        const gt = Store.expenses.totals(g);
        wrap.append(h('div', { class: 'row between', style: { margin: '12px 4px 6px' } },
          h('span', { class: 'small bold' }, J.relDay(iso) + ' · ' + J.formatJalali(iso, 'monthday')),
          h('span', { class: 'xsmall faint num' }, gt.expense ? '−' + J.formatMoney(gt.expense) : '')));
        const card = h('div', { class: 'card', style: { padding: '4px 16px' } });
        g.forEach(x => {
          const c = Store.expenses.cat(x.kind === 'income' ? 'income' : x.cat);
          card.append(h('button', { class: 'item', style: { width: '100%', textAlign: 'right' }, onclick: () => editor(x) },
            h('div', {
              style: {
                width: '38px', height: '38px', minWidth: '38px', borderRadius: '13px', marginTop: '2px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: 'color-mix(in srgb, ' + c.color + ' 15%, transparent)', color: c.color,
              }
            }, icon(c.icon, 18)),
            h('div', { class: 'item-body' },
              h('div', { class: 'item-title small' }, x.note || c.name),
              h('div', { class: 'item-meta' }, c.name)),
            h('div', { class: 'bold num ' + (x.kind === 'income' ? 'success-t' : '') },
              (x.kind === 'income' ? '+' : '−') + J.formatMoney(x.amount))));
        });
        wrap.append(card);
      });
    },
  };
})();
