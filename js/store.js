/* رهیار — لایه داده: state واحد + ذخیره در localStorage + رویداد تغییر */
(function () {
  'use strict';
  const KEY = 'rahyar.v1';

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  const DEFAULT_LISTS = [
    { id: 'inbox', name: 'شخصی', color: '#8b7cf8', icon: 'user' },
    { id: 'work', name: 'کار', color: '#38bdf8', icon: 'briefcase' },
    { id: 'study', name: 'مطالعه', color: '#4ade80', icon: 'book' },
  ];
  const EXPENSE_CATS = [
    { id: 'food', name: 'خوراک', color: '#f5b759', icon: 'coffee' },
    { id: 'transport', name: 'رفت‌وآمد', color: '#38bdf8', icon: 'car' },
    { id: 'shopping', name: 'خرید', color: '#c084fc', icon: 'bag' },
    { id: 'bills', name: 'قبض و اجاره', color: '#fb7185', icon: 'receipt' },
    { id: 'health', name: 'سلامت', color: '#4ade80', icon: 'heart' },
    { id: 'fun', name: 'تفریح', color: '#f472b6', icon: 'gamepad' },
    { id: 'edu', name: 'آموزش', color: '#60a5fa', icon: 'book' },
    { id: 'other', name: 'متفرقه', color: '#94a3b8', icon: 'dots' },
    { id: 'income', name: 'درآمد', color: '#34d399', icon: 'arrow-down-circle' },
  ];

  function blank() {
    return {
      version: 1,
      settings: {
        name: '', theme: 'dark', dayStart: 6, dayEnd: 24,
        notif: false, budget: 0, focusDefault: 25, onboarded: false,
      },
      lists: DEFAULT_LISTS.slice(),
      tasks: [],     // {id,title,note,date,time,duration,priority(1..4),listId,done,doneAt,subtasks:[{id,title,done}],reminder,repeat('none|daily|weekly'),createdAt}
      events: [],    // {id,title,date,start,end,location,note,color,reminder}
      goals: [],     // {id,title,why,horizon('short|mid|long'),deadline,color,milestones:[{id,title,done}],createdAt,doneAt}
      expenses: [],  // {id,amount,kind('expense|income'),cat,note,date,createdAt}
      journal: [],   // {id,date,text,mood(1..5),gratitude,updatedAt}
      habits: [],    // {id,name,icon,color,days:[0..6]|null, log:{iso:true}, createdAt}
      focus: [],     // {id,date,minutes,taskId,at}
    };
  }

  let state;
  try {
    state = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || 'null') || {});
    state.settings = Object.assign(blank().settings, state.settings || {});
    if (!state.lists || !state.lists.length) state.lists = DEFAULT_LISTS.slice();
  } catch (e) { state = blank(); }

  const listeners = [];
  let saveTimer = null;
  function persist() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try { localStorage.setItem(KEY, JSON.stringify(state)); }
      catch (e) { console.error('ذخیره‌سازی ناموفق', e); }
    }, 120);
  }
  function emit(scope) {
    persist();
    listeners.forEach(fn => { try { fn(scope || '*'); } catch (e) { console.error(e); } });
  }

  const byId = (arr, id) => arr.find(x => x.id === id);

  const Store = {
    uid,
    get: () => state,
    on: fn => { listeners.push(fn); return () => listeners.splice(listeners.indexOf(fn), 1); },
    emit,

    settings: {
      get: () => state.settings,
      set(patch) { Object.assign(state.settings, patch); emit('settings'); },
    },

    lists: {
      all: () => state.lists,
      get: id => byId(state.lists, id) || state.lists[0],
      add(o) { const l = Object.assign({ id: uid(), name: '', color: '#8b7cf8', icon: 'list' }, o); state.lists.push(l); emit('lists'); return l; },
      update(id, patch) { const l = byId(state.lists, id); if (l) { Object.assign(l, patch); emit('lists'); } },
      remove(id) {
        state.lists = state.lists.filter(l => l.id !== id);
        state.tasks.forEach(t => { if (t.listId === id) t.listId = 'inbox'; });
        if (!state.lists.length) state.lists = DEFAULT_LISTS.slice();
        emit('lists');
      },
    },

    tasks: {
      all: () => state.tasks,
      get: id => byId(state.tasks, id),
      add(o) {
        const t = Object.assign({
          id: uid(), title: '', note: '', date: J.todayISO(), time: '', duration: 0,
          priority: 3, listId: 'inbox', done: false, doneAt: null,
          subtasks: [], reminder: '', repeat: 'none', createdAt: Date.now(),
        }, o);
        state.tasks.push(t); emit('tasks'); return t;
      },
      update(id, patch) { const t = byId(state.tasks, id); if (t) { Object.assign(t, patch); emit('tasks'); } return t; },
      remove(id) { state.tasks = state.tasks.filter(t => t.id !== id); emit('tasks'); },
      toggle(id) {
        const t = byId(state.tasks, id); if (!t) return;
        t.done = !t.done; t.doneAt = t.done ? Date.now() : null;
        // تکرارشونده: با انجام‌شدن، نسخه بعدی ساخته می‌شود
        if (t.done && t.repeat && t.repeat !== 'none' && t.date) {
          const next = J.addDays(t.date, t.repeat === 'daily' ? 1 : 7);
          if (!state.tasks.some(x => x.title === t.title && x.date === next && !x.done)) {
            state.tasks.push(Object.assign({}, t, {
              id: uid(), date: next, done: false, doneAt: null, createdAt: Date.now(),
              subtasks: (t.subtasks || []).map(s => ({ id: uid(), title: s.title, done: false })),
            }));
          }
        }
        emit('tasks'); return t;
      },
      toggleSub(taskId, subId) {
        const t = byId(state.tasks, taskId); if (!t) return;
        const s = (t.subtasks || []).find(x => x.id === subId);
        if (s) { s.done = !s.done; emit('tasks'); }
      },
      byDate: iso => state.tasks.filter(t => t.date === iso),
      undated: () => state.tasks.filter(t => !t.date && !t.done),
      overdue: () => {
        const t0 = J.todayISO();
        return state.tasks.filter(t => !t.done && t.date && t.date < t0);
      },
      search: q => {
        q = (q || '').trim();
        if (!q) return [];
        return state.tasks.filter(t => (t.title + ' ' + (t.note || '')).includes(q));
      },
    },

    events: {
      all: () => state.events,
      get: id => byId(state.events, id),
      add(o) {
        const ev = Object.assign({
          id: uid(), title: '', date: J.todayISO(), start: '', end: '',
          location: '', note: '', color: '#38bdf8', reminder: '', createdAt: Date.now(),
        }, o);
        state.events.push(ev); emit('events'); return ev;
      },
      update(id, patch) { const ev = byId(state.events, id); if (ev) { Object.assign(ev, patch); emit('events'); } },
      remove(id) { state.events = state.events.filter(e => e.id !== id); emit('events'); },
      byDate: iso => state.events.filter(e => e.date === iso)
        .sort((a, b) => (a.start || '').localeCompare(b.start || '')),
    },

    goals: {
      all: horizon => horizon ? state.goals.filter(g => g.horizon === horizon) : state.goals,
      get: id => byId(state.goals, id),
      add(o) {
        const g = Object.assign({
          id: uid(), title: '', why: '', horizon: 'short', deadline: '',
          color: '#8b7cf8', milestones: [], createdAt: Date.now(), doneAt: null,
        }, o);
        state.goals.push(g); emit('goals'); return g;
      },
      update(id, patch) { const g = byId(state.goals, id); if (g) { Object.assign(g, patch); emit('goals'); } },
      remove(id) { state.goals = state.goals.filter(g => g.id !== id); emit('goals'); },
      toggleMilestone(goalId, msId) {
        const g = byId(state.goals, goalId); if (!g) return;
        const m = (g.milestones || []).find(x => x.id === msId);
        if (m) {
          m.done = !m.done;
          const all = g.milestones.length && g.milestones.every(x => x.done);
          g.doneAt = all ? Date.now() : null;
          emit('goals');
        }
      },
      progress(g) {
        const ms = g.milestones || [];
        if (!ms.length) return g.doneAt ? 100 : 0;
        return Math.round(ms.filter(m => m.done).length / ms.length * 100);
      },
    },

    expenses: {
      CATS: EXPENSE_CATS,
      cat: id => EXPENSE_CATS.find(c => c.id === id) || EXPENSE_CATS[7],
      all: () => state.expenses,
      get: id => byId(state.expenses, id),
      add(o) {
        const x = Object.assign({
          id: uid(), amount: 0, kind: 'expense', cat: 'other',
          note: '', date: J.todayISO(), createdAt: Date.now(),
        }, o);
        state.expenses.push(x); emit('expenses'); return x;
      },
      update(id, patch) { const x = byId(state.expenses, id); if (x) { Object.assign(x, patch); emit('expenses'); } },
      remove(id) { state.expenses = state.expenses.filter(x => x.id !== id); emit('expenses'); },
      byDate: iso => state.expenses.filter(x => x.date === iso),
      byJMonth(jy, jm) {
        return state.expenses.filter(x => {
          if (!x.date) return false;
          const j = J.isoToJalali(x.date);
          return j.jy === jy && j.jm === jm;
        });
      },
      totals(items) {
        let inc = 0, exp = 0;
        (items || state.expenses).forEach(x => x.kind === 'income' ? inc += +x.amount : exp += +x.amount);
        return { income: inc, expense: exp, balance: inc - exp };
      },
    },

    journal: {
      all: () => state.journal.slice().sort((a, b) => b.date.localeCompare(a.date)),
      byDate: iso => state.journal.find(e => e.date === iso),
      save(o) {
        let e = state.journal.find(x => x.date === o.date);
        if (e) Object.assign(e, o, { updatedAt: Date.now() });
        else { e = Object.assign({ id: uid(), text: '', mood: 0, gratitude: '', updatedAt: Date.now() }, o); state.journal.push(e); }
        emit('journal'); return e;
      },
      remove(id) { state.journal = state.journal.filter(x => x.id !== id); emit('journal'); },
      streak() {
        let n = 0, d = J.todayISO();
        if (!state.journal.some(e => e.date === d && (e.text || e.mood))) d = J.addDays(d, -1);
        while (state.journal.some(e => e.date === d && (e.text || e.mood))) { n++; d = J.addDays(d, -1); }
        return n;
      },
    },

    habits: {
      all: () => state.habits,
      get: id => byId(state.habits, id),
      add(o) {
        const h = Object.assign({
          id: uid(), name: '', icon: 'star', color: '#8b7cf8',
          days: null, log: {}, createdAt: Date.now(),
        }, o);
        state.habits.push(h); emit('habits'); return h;
      },
      update(id, patch) { const h = byId(state.habits, id); if (h) { Object.assign(h, patch); emit('habits'); } },
      remove(id) { state.habits = state.habits.filter(h => h.id !== id); emit('habits'); },
      isDue(h, iso) { return !h.days || !h.days.length || h.days.includes(J.weekdayIndex(iso)); },
      toggleLog(id, iso) {
        const h = byId(state.habits, id); if (!h) return;
        h.log = h.log || {};
        if (h.log[iso]) delete h.log[iso]; else h.log[iso] = true;
        emit('habits');
      },
      streak(h) {
        let n = 0, d = J.todayISO();
        if (!h.log || !h.log[d]) d = J.addDays(d, -1);
        while (h.log && h.log[d]) { n++; d = J.addDays(d, -1); }
        return n;
      },
    },

    focus: {
      all: () => state.focus,
      add(o) {
        const s = Object.assign({ id: uid(), date: J.todayISO(), minutes: 25, taskId: '', at: Date.now() }, o);
        state.focus.push(s); emit('focus'); return s;
      },
      byDate: iso => state.focus.filter(s => s.date === iso),
      minutes: iso => state.focus.filter(s => s.date === iso).reduce((a, s) => a + s.minutes, 0),
    },

    export() { return JSON.stringify(state, null, 2); },
    import(json) {
      const data = JSON.parse(json);
      if (!data || typeof data !== 'object' || !('tasks' in data)) throw new Error('فایل نامعتبر است');
      state = Object.assign(blank(), data);
      emit('*'); return true;
    },
    reset() { state = blank(); emit('*'); },
  };

  window.Store = Store;
})();
