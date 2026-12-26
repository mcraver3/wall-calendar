/* Phone version of the family calendar. Same data, themes, holidays and parser as the wall.
   Preview: shares this browser's storage with the wall preview (live, across tabs).
   Real version: both read and write one free cloud database, so changes arrive in about a second. */
{
const $ = s => document.querySelector(s);
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const toMin = t => { if (!t) return null; const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const toHHMM = m => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const PALETTE = ['#3b6ef5', '#ff6b4a', '#8b5cf6', '#d99a00', '#14a3a3', '#e84a8a', '#2f9e44', '#6b7280'];
const T = window.WallThemes, KEY = 'wallcal.v1';
const todayStr = () => ymd(new Date());

/* ---------- data (same shape as the wall) ---------- */
function sample() {
  const t = new Date(); const d = n => ymd(addDays(t, n)); const dow = w => ymd(addDays(t, (w - t.getDay() + 7) % 7));
  return {
    cals: [
      { id: 'fam', name: 'Family', color: PALETTE[2], style: 'solid', show: true },
      { id: 'church', name: 'Church', color: PALETTE[3], style: 'soft', show: true },
      { id: 'wife', name: 'Becca', color: PALETTE[1], style: 'soft', show: true },
      { id: 'me', name: 'Michael', color: PALETTE[0], style: 'soft', show: true }
    ],
    events: [
      { id: uid(), title: 'Thursday service', cal: 'church', date: dow(4), allDay: false, start: 1110, end: 1230, repeat: 'weekly' },
      { id: uid(), title: 'Sunday services', cal: 'church', date: dow(0), allDay: false, start: 480, end: 780, repeat: 'weekly' },
      { id: uid(), title: 'Dinner with family', cal: 'fam', date: d(0), allDay: false, start: 1080, end: 1170, repeat: '' },
      { id: uid(), title: 'Grocery pickup', cal: 'wife', date: d(1), allDay: false, start: 600, end: 630, repeat: '' },
      { id: uid(), title: 'Date night', cal: 'fam', date: d(6), allDay: false, start: 1140, end: 1260, repeat: '' },
      { id: uid(), title: 'Dentist', cal: 'me', date: d(3), allDay: false, start: 570, end: 630, repeat: '' },
      { id: uid(), title: 'Book club', cal: 'wife', date: d(9), allDay: false, start: 1170, end: 1260, repeat: '' },
      { id: uid(), title: 'Trash day', cal: 'fam', date: dow(2), allDay: true, repeat: 'weekly' },
      { id: uid(), title: 'Staff meeting', cal: 'me', date: dow(2), allDay: false, start: 600, end: 690, repeat: 'weekly' },
      { id: uid(), title: 'Christmas Eve', cal: 'fam', date: `${t.getFullYear()}-12-24`, allDay: true, repeat: 'yearly' },
      { id: uid(), title: 'Oil change', cal: 'me', date: d(12), allDay: false, start: 540, end: 600, repeat: '' }
    ]
  };
}
const DEF = { sleepOn: true, sleepAt: '22:30', wakeAt: '06:30', theme: 'auto', dusk: '19:30', weekStart: 0, clock: 12, view: 'month', skin: 'studio', hol: true, holNames: true, holOff: [], past: 'fade', pastV: 2, calOrderV: 1 };
let S;
function orderCals(list) { const O = ['family', 'church', 'becca', 'michael']; const k = c => { const i = O.indexOf(String(c.name).trim().toLowerCase()); return i < 0 ? 99 : i; }; return list.map((c, i) => [c, i]).sort((x, y) => k(x[0]) - k(y[0]) || x[1] - y[1]).map(x => x[0]); }
function load() {
  let d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!d || !d.cals) d = sample();
  d.set = Object.assign({}, DEF, d.set || {});
  d.cals = orderCals(d.cals);
  for (const e of d.events) e.skip = e.skip || [];
  return d;
}
function save() {
  syncing();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  try { if (window.CalSync) CalSync.push(S.cals, S.events); } catch (e) {}
}
S = load();
const calOf = id => S.cals.find(c => c.id === id) || S.cals[0];

const isTrip = Trips.isTrip;
const evOrder = e => isTrip(e) ? -2 : e.allDay ? -1 : e.start; // trips first, then all-day, then by time
const tripsShown = () => S.events.filter(e => isTrip(e) && calOf(e.cal).show);
function occursOn(e, ds) {
  if (ds < e.date || e.skip.includes(ds)) return false;
  if (e.repeat && e.until && ds > e.until) return false;
  if (!e.repeat) return ds <= (isTrip(e) ? e.endDate : e.date); // trips cover every day through endDate
  const a = pYmd(e.date), b = pYmd(ds);
  return { daily: true, weekdays: b.getDay() > 0 && b.getDay() < 6, weekly: a.getDay() === b.getDay(), biweekly: (Trips.dayNo(e.date, ds) - 1) % 14 === 0, monthly: a.getDate() === b.getDate(), yearly: a.getDate() === b.getDate() && a.getMonth() === b.getMonth() }[e.repeat] || false;
}
const eventsOn = ds => S.events.filter(e => calOf(e.cal).show && occursOn(e, ds)).sort((x, y) => evOrder(x) - evOrder(y));
function fmt(m, short) {
  if (m == null) return '';
  const h = Math.floor(m / 60), mm = m % 60;
  if (S.set.clock == 24) return `${pad(h)}:${pad(mm)}`;
  const h12 = h % 12 || 12, ap = h < 12 ? 'am' : 'pm';
  return short ? `${h12}${mm ? ':' + pad(mm) : ''} ${ap}` : `${h12}:${pad(mm)} ${ap.toUpperCase()}`;
}
const holOn = m => S.set.hol && !S.set.holOff.includes(m);

/* ---------- look ---------- */
const nowMin = () => new Date().getHours() * 60 + new Date().getMinutes();
const inWin = (a, b, t) => a <= b ? t >= a && t < b : t >= a || t < b;
function applyTheme() {
  let t = S.set.theme; if (t === 'auto') t = inWin(toMin(S.set.dusk), toMin(S.set.wakeAt), nowMin()) ? 'dark' : 'light';
  const sk = T.THEMES.find(x => x.id === S.set.skin) || T.THEMES[0], R = document.documentElement;
  for (const [k, v] of Object.entries(sk[t])) R.style.setProperty('--' + k, v);
  R.style.setProperty('--disp', sk.disp); R.style.setProperty('--dw', sk.dw); R.style.setProperty('--ui', sk.ui);
  R.style.colorScheme = t;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', sk[t].side);
}

/* ---------- state ---------- */
let sel = todayStr(), mode = 'list', weekOf = new Date(), lastAdded = null, wasAway = false;
const weekStart = d => addDays(d, -((d.getDay() - S.set.weekStart + 7) % 7));

/* ---------- header ---------- */
function renderHead() {
  const d = pYmd(sel), m = d.getMonth();
  $('#mtitle').innerHTML = `${MON[m]}<small>${d.getFullYear()}</small>`;
  const head = $('#head');
  if (holOn(m)) {
    head.style.setProperty('--hacc', T.MONTHS[m].acc); document.documentElement.style.setProperty('--hacc', T.MONTHS[m].acc);
    head.classList.add('scened');
    if ($('#hscene').dataset.k !== '' + m) { const sc = WallScenes.scene(m); $('#hscene').innerHTML = sc.svg.replace('xMidYMax slice', 'xMidYMax slice'); $('#hscene').style.background = sc.sky; $('#hscene').dataset.k = m; }
    $('#htag').textContent = T.MONTHS[m].name;
  } else {
    head.classList.remove('scened'); document.documentElement.style.removeProperty('--hacc'); $('#hscene').dataset.k = '';
  }
  const away = sel !== todayStr() || ymd(weekStart(weekOf)) !== ymd(weekStart(new Date()));
  const tb = $('#todayP');
  tb.innerHTML = away ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H12"/></svg>Today' : 'Today';
  tb.classList.toggle('away', away);
  if (away && !wasAway) { tb.style.animation = 'none'; void tb.offsetWidth; tb.style.animation = ''; }
  wasAway = away;
  $('#modeBtn').innerHTML = mode === 'list'
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>';
}

/* ---------- week strip ---------- */
function renderStrip(dir) {
  const s = weekStart(weekOf), t = todayStr();
  const wk = Array.from({ length: 7 }, (_, i) => ymd(addDays(s, i))), segs = Trips.segments(tripsShown(), wk).filter(g => g.lane < 2);
  $('#days').innerHTML = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(s, i), ds = ymd(d), evs = eventsOn(ds).filter(e => !isTrip(e));
    const bars = segs.filter(g => g.a <= i && g.b >= i).map(g => `<i class="sb${g.starts && g.a === i ? ' ts' : ''}${g.ends && g.b === i ? ' te' : ''}" style="--c:${calOf(g.e.cal).color};bottom:${-3 - g.lane * 5}px"></i>`).join('');
    const cols = [...new Set(evs.map(e => calOf(e.cal).color))].slice(0, 3);
    return `<button class="sd${ds === t ? ' today' : ''}${ds === sel ? ' sel' : ''}${ds < t ? ' past' : ''}" data-d="${ds}"><small>${DOW[d.getDay()][0]}</small><b>${d.getDate()}</b><span class="dots">${cols.map(c => `<i style="--c:${c}"></i>`).join('')}</span>${bars}</button>`;
  }).join('');
  if (dir) { const el = $('#days'); el.classList.remove('anim-n', 'anim-p'); void el.offsetWidth; el.classList.add(dir > 0 ? 'anim-n' : 'anim-p'); }
}
function renderChips() {
  $('#chips').innerHTML = S.cals.map(c => `<button class="chip" style="--c:${c.color}" data-cal="${c.id}" aria-pressed="${c.show}">${esc(c.name)}</button>`).join('');
}

/* ---------- list and month ---------- */
function evCard(e, ds, i) {
  const c = calOf(e.cal), done = ds === todayStr() && !e.allDay && e.end < nowMin();
  return `<button class="ev${done ? ' done' : ''}${e.id === lastAdded ? ' pop' : ''}" style="--c:${c.color};--i:${i}" data-id="${e.id}" data-ds="${ds}"><time>${e.allDay ? 'All day' : fmt(e.start, true) + `<small>${fmt(e.end, true)}</small>`}</time><span><b>${esc(e.title)}</b><i>${esc(c.name)}</i></span></button>`;
}
// a trip is one card with its dates where it starts; on its other days it's a slim "Day 2 of 5" reminder
function tripCard(e, ds, i, full) {
  const c = calOf(e.cal), n = `Day ${Trips.dayNo(e.date, ds)} of ${Trips.dayNo(e.date, e.endDate)}`;
  return `<button class="ev trip${full ? '' : ' slim'}${e.id === lastAdded ? ' pop' : ''}" style="--c:${c.color};--i:${i}" data-id="${e.id}" data-ds="${ds}"><b>${esc(e.title)}</b><span>${full ? `${Trips.range(e.date, e.endDate)} · ${Trips.count(e.date, e.endDate)}${e.date < ds ? ' · ' + n : ''}` : n}</span></button>`;
}
function holLabel(ds) { if (!S.set.holNames) return ''; const h = T.holidayOn(ds); return h ? `<span class="hol">${T.holIcon(ds)}${esc(h.name)}</span>` : ''; }
function dayHead(ds) {
  const d = pYmd(ds), t = todayStr(), tm = ymd(addDays(new Date(), 1));
  const name = ds === t ? 'Today' : ds === tm ? 'Tomorrow' : DOW[d.getDay()];
  return `<h2>${name}<span>${MON[d.getMonth()].slice(0, 3)} ${d.getDate()}</span>${holLabel(ds)}</h2>`;
}
function renderList() {
  const start = sel < todayStr() ? sel : todayStr();
  let html = '', n = 0; const seen = new Set();
  for (let i = 0; i < 45; i++) {
    const ds = ymd(addDays(pYmd(start), i)), evs = eventsOn(ds);
    // days with nothing but an already-listed trip are skipped, so a week away isn't seven near-empty days
    const keep = evs.some(e => !isTrip(e) || !seen.has(e.id)) || ds === todayStr() || ds === sel || T.holidayOn(ds);
    if (!keep) continue;
    html += `<section class="day${ds === todayStr() ? ' today' : ''}" id="d-${ds}">${dayHead(ds)}${evs.map(e => { if (!isTrip(e)) return evCard(e, ds, n++); const full = !seen.has(e.id) || ds === todayStr(); seen.add(e.id); return tripCard(e, ds, n++, full); }).join('') || '<p class="none">Nothing planned.</p>'}</section>`;
  }
  $('#body').innerHTML = html;
}
function renderMonth() {
  const d = pYmd(sel), y = d.getFullYear(), mo = d.getMonth(), first = new Date(y, mo, 1);
  const start = addDays(first, -((first.getDay() - S.set.weekStart + 7) % 7));
  const weeks = Math.ceil(((first.getDay() - S.set.weekStart + 7) % 7 + new Date(y, mo + 1, 0).getDate()) / 7);
  const t = todayStr();
  let g = Array.from({ length: 7 }, (_, i) => `<span class="wd">${DOW[(i + S.set.weekStart) % 7][0]}</span>`).join('');
  let segs = [], lanes = 0; const trips = tripsShown();
  for (let i = 0; i < weeks * 7; i++) {
    const k = i % 7;
    if (!k) { segs = Trips.segments(trips, Array.from({ length: 7 }, (_, j) => ymd(addDays(start, i + j)))).filter(g => g.lane < 3); lanes = segs.length ? Math.max(...segs.map(g => g.lane)) + 1 : 0; }
    // each week's bar hangs off its first day and stretches over the days it covers
    const bars = segs.filter(g => g.a === k).map(g => { const w = g.b - g.a + 1; return `<span class="mb${g.starts ? ' ts' : ''}${g.ends ? ' te' : ''}${g.e.endDate < t ? ' over' : ''}" style="--c:${calOf(g.e.cal).color};--w:${w};top:${41 + g.lane * 19}px">${esc(g.e.title)}</span>`; }).join('');
    const c = addDays(start, i), ds = ymd(c), cols = [...new Set(eventsOn(ds).filter(e => !isTrip(e)).map(e => calOf(e.cal).color))].slice(0, 3);
    g += `<button class="mc${c.getMonth() !== mo ? ' out' : ''}${ds === t ? ' today' : ''}${ds === sel ? ' sel' : ''}${ds < t ? ' past' : ''}${T.holidayOn(ds) && holOn(mo) ? ' holday' : ''}" data-d="${ds}"><b>${c.getDate()}</b>${lanes ? `<span style="height:${lanes * 19 - 2}px"></span>` : ''}${bars}<span class="dots">${cols.map(x => `<i style="--c:${x}"></i>`).join('')}</span></button>`;
  }
  const evs = eventsOn(sel);
  $('#body').innerHTML = `<div class="mgrid">${g}</div><section class="day${sel === t ? ' today' : ''}">${dayHead(sel)}${evs.map((e, i) => isTrip(e) ? tripCard(e, sel, i, true) : evCard(e, sel, i)).join('') || '<p class="none">Nothing planned.</p>'}</section>`;
}
function render(opts = {}) {
  applyTheme(); renderHead(); renderStrip(opts.dir); renderChips();
  mode === 'list' ? renderList() : renderMonth();
  if (mode === 'list' && opts.scroll) scrollToSel();
}
// scroll the list so the selected day is at the top (today = the very top)
function scrollToSel() {
  const b = $('#body'), el = document.getElementById('d-' + sel);
  if (!el || sel === todayStr()) { b.scrollTop = 0; return; }
  // measured from the first day in the list (layout positions, so the slide-in animation can't throw it off)
  b.scrollTop = el.offsetTop - b.firstElementChild.offsetTop;
}

/* ---------- interactions ---------- */
$('#days').onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; sel = b.dataset.d; render({ scroll: true }); };
$('#wPrev').onclick = () => { weekOf = addDays(weekOf, -7); sel = ymd(weekStart(weekOf)) > todayStr() || ymd(addDays(weekStart(weekOf), 6)) < todayStr() ? ymd(weekStart(weekOf)) : todayStr(); render({ dir: -1, scroll: true }); };
$('#wNext').onclick = () => { weekOf = addDays(weekOf, 7); sel = ymd(weekStart(weekOf)) > todayStr() || ymd(addDays(weekStart(weekOf), 6)) < todayStr() ? ymd(weekStart(weekOf)) : todayStr(); render({ dir: 1, scroll: true }); };
let sx = null;
$('#strip').addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
$('#strip').addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) (dx < 0 ? $('#wNext') : $('#wPrev')).click(); sx = null; });
$('#todayP').onclick = () => { const dir = sel > todayStr() ? -1 : 1; sel = todayStr(); weekOf = new Date(); render({ dir, scroll: true }); $('#body').scrollTop = 0; };
$('#modeBtn').onclick = () => { mode = mode === 'list' ? 'month' : 'list'; $('#body').scrollTop = 0; render({ scroll: true }); };
$('#chips').onclick = e => { const b = e.target.closest('[data-cal]'); if (!b) return; const c = calOf(b.dataset.cal); c.show = !c.show; save(); render(); };
$('#body').onclick = e => {
  const ev = e.target.closest('[data-id]'); if (ev) return openSheet(S.events.find(x => x.id === ev.dataset.id), ev.dataset.ds);
  const mc = e.target.closest('[data-d]');
  if (mc) { if (mc.dataset.d === sel) return openSheet(null, sel); sel = mc.dataset.d; weekOf = pYmd(sel); render({ dir: 0 }); }
};

/* ---------- add / edit sheet ---------- */
let editing = null, editDs = null, form = {}, parsed = null;
function setForm(f) {
  form = Object.assign({ title: '', cal: S.cals[0].id, date: sel, endDate: '', allDay: false, start: 18 * 60, end: 19 * 60, repeat: '', until: '', notes: '', pick: 'last' }, f);
  form.multi = isTrip(form); if (!form.multi) form.endDate = '';
  if (form.start == null) form.start = 18 * 60; if (form.end == null) form.end = form.start + 60;
  if (!S.cals.some(c => c.id === form.cal)) form.cal = S.cals[0].id;
  $('#fT').value = form.title; $('#fD').value = form.date; $('#fA').setAttribute('aria-checked', form.allDay);
  $('#fS').value = toHHMM(form.start ?? 1080); $('#fE').value = toHHMM(form.end ?? 1140);
  $('#fR').value = form.repeat || ''; $('#fN').value = form.notes || '';
  if (form.multi) drawTrip();
  bits();
}
function bits() {
  $('#fC').innerHTML = S.cals.map(c => `<button class="pick cal" style="--c:${c.color}" data-c="${c.id}" aria-pressed="${form.cal === c.id}">${esc(c.name)}</button>`).join('');
  $('#fQ').innerHTML = [0, 1, 2, 3, 4, 5, 6].map(i => { const d = addDays(new Date(), i), ds = ymd(d); return `<button class="pick" data-q="${ds}" aria-pressed="${form.date === ds}">${i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : DOW[d.getDay()].slice(0, 3)}</button>`; }).join('');
  $('#fSpan').innerHTML = [['0', 'One day'], ['1', 'Multiple days']].map(([m, t]) => `<button class="pick" data-m="${m}" aria-pressed="${form.multi === (m === '1')}">${t}</button>`).join('');
  $('#oneBox').hidden = $('#repBox').hidden = form.multi; $('#fTrip').hidden = !form.multi;
  $('#fTrip').style.setProperty('--c', calOf(form.cal).color);
  $('#untilBox').style.display = $('#fR').value && !form.multi ? '' : 'none';
  $('#fUntilP').innerHTML = [['0', 'Never'], ['1', 'On a date']].map(([u, t]) => `<button class="pick" data-u="${u}" aria-pressed="${!!form.until === (u === '1')}">${t}</button>`).join('');
  $('#fUntil').hidden = !form.until; $('#fUntil').value = form.until || ''; $('#fUntil').min = form.date;
  $('#tmBox').style.display = form.allDay || form.multi ? 'none' : '';
}
$('#fC').onclick = e => { const b = e.target.closest('[data-c]'); if (b) { form.cal = b.dataset.c; bits(); } };
$('#fSpan').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; form.multi = b.dataset.m === '1'; if (form.multi) { form.date = $('#fD').value || form.date; drawTrip(); } else $('#fD').value = form.date; bits(); if (form.multi) $('#fTrip').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
let tripUI = null;
function drawTrip() { tripUI = Trips.picker($('#fTrip'), form, S.set.weekStart, () => { $('#fD').value = form.date; bits(); }); }
$('#fUntilP').onclick = e => { const b = e.target.closest('[data-u]'); if (!b) return; if (b.dataset.u === '0') form.until = ''; else if (!form.until) form.until = ymd(addDays(pYmd($('#fD').value || form.date), 56)); bits(); if (form.until) try { $('#fUntil').showPicker(); } catch (x) {} };
$('#fUntil').onchange = () => { form.until = $('#fUntil').value; bits(); };
$('#fR').onchange = () => { form.repeat = $('#fR').value; bits(); };
$('#fQ').onclick = e => { const b = e.target.closest('[data-q]'); if (b) { form.date = b.dataset.q; $('#fD').value = form.date; bits(); } };
$('#fD').onchange = () => { form.date = $('#fD').value; bits(); };
$('#fA').onclick = () => { form.allDay = !form.allDay; $('#fA').setAttribute('aria-checked', form.allDay); bits(); };
$('#fS').onchange = () => { const len = toMin($('#fE').value) - (form.start ?? 0); form.start = toMin($('#fS').value); $('#fE').value = toHHMM(Math.min(form.start + Math.max(len, 30), 1439)); };
function openSheet(ev, ds, voice) {
  editing = ev || null; editDs = ds || null;
  $('#shT').textContent = ev ? 'Edit event' : 'New event';
  $('#sayBox').hidden = !!ev; $('#fDel').hidden = !ev; $('#fDelAll').hidden = !(ev && ev.repeat);
  $('#fDel').textContent = ev && ev.repeat ? 'Delete this day' : 'Delete';
  $('#sayIn').value = ''; $('#pv').hidden = true; parsed = null;
  setForm(ev ? Object.assign({}, ev) : { date: ds || sel, pick: (ds || sel) !== todayStr() ? 'last' : 'first' });
  $('#scrim').classList.add('in'); $('#sheet').classList.add('in'); $('#sheet').scrollTop = 0;
  if (voice) listen(); else if (!ev) setTimeout(() => $('#sayIn').focus(), 380);
}
function closeSheet() { stopListen(); $('#scrim').classList.remove('in'); $('#sheet').classList.remove('in'); document.activeElement?.blur(); }
$('#fabAdd').onclick = () => openSheet(null, sel);
$('#fabMic').onclick = () => openSheet(null, sel, true);
$('#scrim').onclick = closeSheet; $('#fX').onclick = closeSheet;
// drag the sheet down to close
let dy0 = null;
$('#sheet').addEventListener('touchstart', e => { if ($('#sheet').scrollTop <= 0) dy0 = e.touches[0].clientY; }, { passive: true });
$('#sheet').addEventListener('touchmove', e => { if (dy0 === null) return; const dy = e.touches[0].clientY - dy0; if (dy > 0) { $('#sheet').style.transition = 'none'; $('#sheet').style.transform = `translateY(${dy}px)`; } }, { passive: true });
$('#sheet').addEventListener('touchend', e => { if (dy0 === null) return; const dy = e.changedTouches[0].clientY - dy0; $('#sheet').style.transition = ''; $('#sheet').style.transform = ''; if (dy > 110) closeSheet(); dy0 = null; });

function showParse(text) {
  if (!text.trim()) { $('#pv').hidden = true; parsed = null; return; }
  parsed = parseEvent(text, new Date(), S.cals);
  const d = pYmd(parsed.date), c = calOf(parsed.cal || form.cal);
  const rep = { daily: 'Every day', weekdays: 'Weekdays', weekly: 'Every week', biweekly: 'Every other week', monthly: 'Every month', yearly: 'Every year' }[parsed.repeat] + (parsed.until ? ` until ${MON[pYmd(parsed.until).getMonth()].slice(0, 3)} ${pYmd(parsed.until).getDate()}` : '');
  $('#pv').innerHTML = `<b>${esc(parsed.title)}</b><span class="tag">${parsed.endDate ? Trips.range(parsed.date, parsed.endDate) : `${DOW[d.getDay()].slice(0, 3)}, ${MON[d.getMonth()].slice(0, 3)} ${d.getDate()}`}</span><span class="tag">${parsed.endDate ? Trips.count(parsed.date, parsed.endDate) : parsed.allDay ? 'All day' : fmt(parsed.start, true) + ' – ' + fmt(parsed.end, true)}</span><span class="tag" style="background:color-mix(in srgb,${c.color} 22%,transparent)">${esc(c.name)}</span>${parsed.repeat ? `<span class="tag">${rep}</span>` : ''}`;
  $('#pv').hidden = false;
  setForm({ title: parsed.title, cal: parsed.cal || form.cal, date: parsed.date, endDate: parsed.endDate, allDay: parsed.allDay, start: parsed.start ?? 1080, end: parsed.end ?? 1140, repeat: parsed.repeat, until: parsed.until });
}
$('#sayIn').oninput = () => showParse($('#sayIn').value);
$('#sayIn').onkeydown = e => { if (e.key === 'Enter' && parsed) { e.preventDefault(); $('#fOk').click(); } };

// voice: the phone's own speech recognition where Safari allows it, otherwise the keyboard's mic
// iPhone Safari's speech recognition sometimes keeps the mic on but never returns words, so:
// a fresh recognizer each time, finish 1.5 s after you stop talking, and if nothing at all comes back
// within 5 s, switch to the keyboard's own dictation mic (always works).
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null, recGot = false, recWatch = 0, recQuiet = 0;
const KB_HINT = 'Tap this box, then the \u{1F3A4} on your keyboard, and say the event.';
function useKeyboardMic(msg) { stopListen(); $('#hint').textContent = msg || KB_HINT; $('#sayIn').focus(); }
function listen() {
  if (!SR) { useKeyboardMic(); return; }
  stopListen();
  try {
    const r = rec = new SR(); r.lang = 'en-US'; r.interimResults = true; r.continuous = false; recGot = false;
    r.onresult = ev => {
      if (r !== rec) return;
      recGot = true; clearTimeout(recWatch);
      const t = [...ev.results].map(x => x[0].transcript).join(' ').trim(); $('#sayIn').value = t; showParse(t);
      clearTimeout(recQuiet); recQuiet = setTimeout(() => { if (r === rec) { stopListen(); $('#hint').textContent = 'Check the details, then Save.'; } }, 1500);
    };
    r.onend = () => { if (r !== rec) return; const got = recGot; stopListen(); $('#hint').textContent = got ? 'Check the details, then Save.' : KB_HINT; if (!got) $('#sayIn').focus(); };
    r.onerror = e => { if (r !== rec) return; useKeyboardMic(/not-allowed|service/.test(e.error || '') ? 'Voice isn\u2019t allowed here. ' + KB_HINT : null); };
    r.start(); $('#sayMic').classList.add('on'); $('#hint').textContent = 'Listening\u2026 say the event, then pause.';
    recWatch = setTimeout(() => { if (r === rec && !recGot) useKeyboardMic(); }, 5000);
  } catch (e) { useKeyboardMic(); }
}
function stopListen() {
  clearTimeout(recWatch); clearTimeout(recQuiet);
  const r = rec; rec = null;
  if (r) { try { r.onresult = r.onend = r.onerror = null; r.stop(); } catch (e) {} try { r.abort(); } catch (e) {} }
  $('#sayMic').classList.remove('on');
}
$('#sayMic').onclick = () => { if (rec) { stopListen(); $('#hint').textContent = 'Check the details, then Save.'; } else listen(); };

let undoFn = null;
function toast(msg, undo) {
  $('#tMsg').textContent = msg; $('#tUndo').hidden = !undo; undoFn = undo; $('#toast').classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => $('#toast').classList.remove('show'), 5000);
}
$('#tUndo').onclick = () => { if (undoFn) undoFn(); $('#toast').classList.remove('show'); };
const endFor = (s, e) => e > s ? e : 24 * 60 - 1; // ends after midnight: keep it to the end of the day
const liveEv = ev => ev && S.events.find(x => x.id === ev.id); // the current copy (sync may have replaced the list)
$('#fOk').onclick = () => {
  if (form.multi && !form.endDate) { tripUI.needLast(); return; }
  const f = form.multi ? { title: $('#fT').value.trim() || 'New trip', cal: form.cal, date: form.date, endDate: form.endDate > form.date ? form.endDate : '', allDay: true, start: null, end: null, repeat: '', until: '', notes: $('#fN').value.trim() } : { title: $('#fT').value.trim() || 'New event', cal: form.cal, date: $('#fD').value || sel, endDate: '', allDay: form.allDay,
    start: form.allDay ? null : toMin($('#fS').value), end: form.allDay ? null : endFor(toMin($('#fS').value), toMin($('#fE').value)), repeat: $('#fR').value, until: $('#fR').value && form.until ? (form.until < $('#fD').value ? $('#fD').value : form.until) : '', notes: $('#fN').value.trim() };
  const before = JSON.stringify(S.events);
  const cur = liveEv(editing);
  if (cur) { Object.assign(cur, f); lastAdded = cur.id; } else if (editing) { S.events.push(Object.assign({ skip: [] }, editing, f)); lastAdded = editing.id; } else { const ne = Object.assign({ id: uid(), skip: [] }, f); S.events.push(ne); lastAdded = ne.id; }
  save(); closeSheet(); sel = f.date; weekOf = pYmd(f.date); render({ scroll: true });
  setTimeout(() => lastAdded = null, 2000);
  toast(editing ? 'Event updated' : `Added "${f.title}"`, () => { S.events = JSON.parse(before); save(); render(); });
};
function delEvent(all) {
  const cur = liveEv(editing); if (!cur) { closeSheet(); render(); return; }
  const before = JSON.stringify(S.events), one = cur.repeat && editDs && !all;
  if (one) cur.skip = [...(cur.skip || []), editDs]; else S.events = S.events.filter(e => e.id !== cur.id);
  save(); closeSheet(); render();
  toast(one ? 'Removed this one' : cur.repeat ? 'Removed every one' : 'Event deleted', () => { S.events = JSON.parse(before); save(); render(); });
}
$('#fDel').onclick = () => delEvent(false);
$('#fDelAll').onclick = () => delEvent(true);

/* ---------- sync ---------- */
const SYNC_TXT = { idle: 'Preview', loading: 'Connecting…', connecting: 'Connecting…', live: 'Synced', 'signed-out': 'Not signed in · tap to sign in', offline: 'Offline · will sync when back online', denied: 'This login isn\u2019t allowed', error: 'Sync problem · retrying' };
function showSync(txt) { const s = $('#sync'); const st = window.CalSync ? CalSync.state : 'idle'; s.classList.toggle('busy', st !== 'live'); s.textContent = txt || SYNC_TXT[st] || st; }
function syncing() { const s = $('#sync'); s.classList.add('busy'); s.textContent = 'Saving…'; clearTimeout(syncing.t); syncing.t = setTimeout(() => showSync(window.CalSync && CalSync.live ? 'Synced just now' : null), 700); }
$('#sync').style.cursor = 'pointer';
$('#sync').onclick = () => { if (!window.CalSync) return; if (!CalSync.user) CalSync.signIn(); else if (confirm('Signed in as ' + CalSync.user + '.\n\nSign out of the family calendar on this phone?')) CalSync.signOut(); };
window.addEventListener('storage', e => { if (window.CalSync && CalSync.live) return; if (e.key === KEY && e.newValue) { S = load(); render(); } });
/* pick up new versions: check when the app comes back to the front */
const WEB_VERSION = '1.6.1';
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || location.protocol !== 'https:' || $('#sheet').classList.contains('in')) return;
  try { const v = await (await fetch('version.json?t=' + Date.now(), { cache: 'no-store' })).json(); if (v.web && v.web !== WEB_VERSION) location.reload(); } catch (e) {}
});
if (window.CalSync) {
  CalSync.start({
    wall: false,
    local: () => ({ cals: S.cals, events: S.events }),
    onStatus: () => { clearTimeout(syncing.t); showSync(); },
    onData: (cals, events) => {
      S.cals = orderCals(cals); S.events = events;
      try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
      if (!$('#sheet').classList.contains('in')) render(); else renderChips();
    }
  });
}
setInterval(() => { if (!$('#sheet').classList.contains('in')) render(); }, 60000);

if (!document.querySelector('meta[name=theme-color]')) { const m = document.createElement('meta'); m.name = 'theme-color'; document.head.appendChild(m); }
render({ scroll: true });
$('#body').scrollTop = 0;
}
