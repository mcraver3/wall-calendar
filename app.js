/* Wall calendar app.
   Runs the same in the browser preview and on the wall screen.
   On the wall screen the Android shell provides window.WallBridge:
     WallBridge.load() -> JSON string of {cals, events}   (from iCloud)
     WallBridge.save(json)                               (writes changes to iCloud)
     WallBridge.screen(on)                               (real screen off/on)
     WallBridge.listen()                                 (speech; calls window.onWallSpeech(text, isFinal))
     WallBridge.info() -> JSON {connected, account, version}
   Without the bridge (this preview) data stays in this browser. */
{
const $ = s => document.querySelector(s);
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const PALETTE = ['#3b6ef5', '#ff6b4a', '#8b5cf6', '#d99a00', '#14a3a3', '#e84a8a', '#2f9e44', '#6b7280'];
const toMin = t => { if (!t) return null; const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const toHHMM = m => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
const Bridge = window.WallBridge || null;
const WALL = !!Bridge || /[?&]wall=1/.test(location.search);
if (WALL) document.documentElement.dataset.wall = '';
const KEY = 'wallcal.v1';

/* ---------- data ---------- */
function sample() {
  const t = new Date(); const d = n => ymd(addDays(t, n));
  const dow = (w) => ymd(addDays(t, (w - t.getDay() + 7) % 7));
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
const DEF = { sleepOn: true, sleepAt: '22:30', wakeAt: '06:30', theme: 'auto', dusk: '19:30', weekStart: 0, clock: 12, view: 'month', skin: 'studio', hol: true, holNames: true, holOff: [], past: 'fade', kb: 'cal' };
const T = window.WallThemes;
function pastMark(ds) {
  const st = S.set.past; if (st === 'fade' || st === 'off') return '';
  let h = 0; for (const ch of ds) h = (h * 31 + ch.charCodeAt(0)) | 0;
  const j = k => ((((h >> k) & 15) - 7.5) / 7.5); // -1..1, stable per day
  const fresh = ds === ymd(addDays(new Date(), -1)) ? ' fresh' : '';
  const line = (x0, y0, x1, y1, k) => { const mx = (x0 + x1) / 2 + j(k) * 4, my = (y0 + y1) / 2 + j(k + 4) * 4; return `<path pathLength="1" d="M${x0 + j(k + 1) * 3} ${y0 + j(k + 2) * 3}Q${mx} ${my} ${x1 + j(k + 3) * 3} ${y1 + j(k + 5) * 3}"/>`; };
  return `<svg class="mark${fresh}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${line(14, 88, 88, 12, 0)}${st === 'x' ? line(14, 14, 88, 86, 8) : ''}</svg>`;
}
const holOn = m => S.set.hol && !S.set.holOff.includes(m);
const holName = ds => S.set.holNames ? T.holidayOn(ds) : null;
const holLabel = ds => { const h = holName(ds); return h ? `<span class="hol">${T.holIcon(ds)}<span class="hn">${esc(h.name)}</span></span>` : ''; };
let S;
function orderCals(list) { const O = ['family', 'church', 'becca', 'michael']; const k = c => { const i = O.indexOf(String(c.name).trim().toLowerCase()); return i < 0 ? 99 : i; }; return list.map((c, i) => [c, i]).sort((x, y) => k(x[0]) - k(y[0]) || x[1] - y[1]).map(x => x[0]); }
function load() {
  let data = null;
  try { if (Bridge) data = JSON.parse(Bridge.load()); } catch (e) {}
  try { if (!data) data = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!data || !data.cals) data = sample();
  data.set = Object.assign({}, DEF, data.set || {});
  if (data.set.pastV !== 2) { data.set.past = 'fade'; data.set.pastV = 2; }
  data.cals = orderCals(data.cals);
  for (const e of data.events) e.skip = e.skip || [];
  return data;
}
function save() {
  const json = JSON.stringify(S);
  try { localStorage.setItem(KEY, json); } catch (e) {}
  try { if (Bridge) Bridge.save(json); } catch (e) {}
  try { if (window.CalSync) CalSync.push(S.cals, S.events); } catch (e) {}
}
S = load();
const calOf = id => S.cals.find(c => c.id === id) || S.cals[0];

/* ---------- motion helpers ---------- */
function openOv(el) { clearTimeout(el._t); el.hidden = false; el.classList.remove('out'); void el.offsetWidth; el.classList.add('in'); }
function closeOv(el) { if (el.hidden) return; if (window.kbHideIn) kbHideIn(el); el.classList.remove('in'); el.classList.add('out'); clearTimeout(el._t); el._t = setTimeout(() => { el.hidden = true; el.classList.remove('out'); }, 240); }
function play(el, cls) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
let lastAdded = null, lastDayShown = null, wasAway = false;

/* ---------- recurrence ---------- */
const isTrip = Trips.isTrip;
const evOrder = e => isTrip(e) ? -2 : e.allDay ? -1 : e.start; // trips first, then all-day, then by time
function occursOn(e, ds) {
  if (ds < e.date || e.skip.includes(ds)) return false;
  if (e.until && ds > e.until) return false;
  if (!e.repeat) return ds <= (isTrip(e) ? e.endDate : e.date); // trips cover every day through endDate
  const a = pYmd(e.date), b = pYmd(ds);
  switch (e.repeat) {
    case 'daily': return true;
    case 'weekdays': return b.getDay() > 0 && b.getDay() < 6;
    case 'weekly': return a.getDay() === b.getDay();
    case 'biweekly': return (Trips.dayNo(e.date, ds) - 1) % 14 === 0; // every other week, counted from the first one
    case 'monthly': return a.getDate() === b.getDate();
    case 'yearly': return a.getDate() === b.getDate() && a.getMonth() === b.getMonth();
  }
  return false;
}
function eventsOn(ds) {
  return S.events.filter(e => calOf(e.cal).show && occursOn(e, ds))
    .sort((x, y) => evOrder(x) - evOrder(y));
}

/* ---------- formatting ---------- */
function fmt(m, short) {
  if (m == null) return '';
  const h = Math.floor(m / 60), mm = m % 60;
  if (S.set.clock == 24) return `${pad(h)}:${pad(mm)}`;
  const h12 = h % 12 || 12, ap = h < 12 ? 'am' : 'pm';
  if (short) return `${h12}${mm ? ':' + pad(mm) : ''}${ap[0]}`;
  return `${h12}:${pad(mm)} ${ap.toUpperCase()}`;
}
const span = e => e.allDay ? 'All day' : `${fmt(e.start)} – ${fmt(e.end)}`;
function chip(e, ds, withTime = true) {
  const c = calOf(e.cal);
  return `<button class="ev ${c.style}${e.id === lastAdded ? ' pop' : ''}" style="--c:${c.color}" data-id="${e.id}" data-ds="${ds}"><span class="t">${withTime && !e.allDay ? `<em>${fmt(e.start, true)}</em>` : ''}${esc(e.title)}</span></button>`;
}

// one bar covering all of a trip's days in a week (it continues on the next row when the trip crosses weeks)
function tripBar(g, ds, style) {
  const c = calOf(g.e.cal), over = g.e.endDate < todayStr() && S.set.past !== 'off';
  return `<button class="ev trip${g.starts ? ' ts' : ''}${g.ends ? ' te' : ''}${over ? ' over' : ''}${g.e.id === lastAdded ? ' pop' : ''}" style="--c:${c.color};${style}" data-id="${g.e.id}" data-ds="${ds}"><span class="t">${esc(g.e.title)}</span></button>`;
}
const tripsShown = () => S.events.filter(e => isTrip(e) && calOf(e.cal).show);
// left panel: "Day 2 of 5" and the dates
const agiTime = (e, ds) => isTrip(e) ? `Day ${Trips.dayNo(e.date, ds)} of ${Trips.dayNo(e.date, e.endDate)}` : e.allDay ? 'All day' : fmt(e.start, true);

/* ---------- state ---------- */
let cursor = new Date(); let selDay = null;
const todayStr = () => ymd(new Date());

/* ---------- left panel ---------- */
function renderClock() {
  const n = new Date();
  const h = n.getHours(), m = n.getMinutes();
  $('#clock').innerHTML = S.set.clock == 24 ? `${pad(h)}:${pad(m)}` : `${h % 12 || 12}:${pad(m)}<small>${h < 12 ? 'am' : 'pm'}</small>`;
  $('#dateline').innerHTML = `${DOW[n.getDay()]}<span>${MON[n.getMonth()]} ${n.getDate()}, ${n.getFullYear()}</span>`;
}
function renderDay() {
  const ds = selDay || todayStr();
  const d = pYmd(ds), isToday = ds === todayStr();
  $('#dayTitle').textContent = isToday ? 'Today' : `${DOW[d.getDay()]}, ${MON[d.getMonth()].slice(0, 3)} ${d.getDate()}`;
  $('#backToday').hidden = isToday;
  const nowM = new Date().getHours() * 60 + new Date().getMinutes();
  const list = eventsOn(ds);
  let html = list.map(e => {
    const c = calOf(e.cal);
    const past = isToday && !e.allDay && e.end < nowM;
    return `<button class="agi${past ? ' past' : ''}" style="--c:${c.color}" data-id="${e.id}" data-ds="${ds}"><time>${agiTime(e, ds)}</time><span><b>${esc(e.title)}</b><i>${esc(c.name)}${isTrip(e) ? ' · ' + Trips.range(e.date, e.endDate) : e.allDay ? '' : ' · ' + fmt(e.start) + ' – ' + fmt(e.end)}</i></span></button>`;
  }).join('') || `<p class="empty">Nothing scheduled.</p>`;
  if (isToday) {
    const tm = eventsOn(ymd(addDays(new Date(), 1)));
    html += `<p class="empty" style="margin-top:.6em;color:var(--smute);font-weight:600">Tomorrow</p>` +
      (tm.slice(0, 4).map(e => { const c = calOf(e.cal); return `<button class="agi" style="--c:${c.color}" data-id="${e.id}" data-ds="${ymd(addDays(new Date(), 1))}"><time>${agiTime(e, ymd(addDays(new Date(), 1)))}</time><span><b>${esc(e.title)}</b><i>${esc(c.name)}</i></span></button>`; }).join('') || `<p class="empty">Nothing yet.</p>`);
  }
  $('#daylist').innerHTML = html;
  requestAnimationFrame(() => { const dl = $('#daylist'); dl.classList.toggle('scrolly', dl.scrollHeight > dl.clientHeight + 2); });
  [...$('#daylist').children].forEach((el, i) => el.style.setProperty('--i', i));
  if (lastDayShown !== ds) { play($('#daylist'), 'stag'); lastDayShown = ds; }
}

/* ---------- main views ---------- */
function renderFilters() {
  $('#filters').innerHTML = S.cals.map(c => `<button class="chip" style="--c:${c.color}" data-cal="${c.id}" aria-pressed="${c.show}">${esc(c.name)}</button>`).join('') + (Bridge || (window.CalSync && CalSync.live) ? '' : '<span id="sample">Sample events for the preview</span>');
}
function renderMonth() {
  const y = cursor.getFullYear(), mo = cursor.getMonth();
  $('#title').textContent = `${MON[mo]} ${y}`;
  const first = new Date(y, mo, 1);
  const start = addDays(first, -((first.getDay() - S.set.weekStart + 7) % 7));
  const daysIn = new Date(y, mo + 1, 0).getDate();
  const weeks = Math.ceil(((first.getDay() - S.set.weekStart + 7) % 7 + daysIn) / 7);
  const heads = Array.from({ length: 7 }, (_, i) => DOW[(i + S.set.weekStart) % 7].slice(0, 3));
  const cells = [];
  for (let i = 0; i < weeks * 7; i++) {
    const d = addDays(start, i), ds = ymd(d), evs = eventsOn(ds).filter(e => !isTrip(e));
    const past = ds < todayStr() && S.set.past !== 'off';
    const soon = ds > todayStr() && ds <= ymd(addDays(new Date(), 6));
    const cls = ['cell', d.getMonth() !== mo && 'out', ds === todayStr() && 'today', ds === selDay && 'sel', past && 'past', soon && 'soon'].filter(Boolean).join(' ');
    const hl = holLabel(ds);
    cells.push(`<div class="${cls}${hl && holOn(d.getMonth()) ? ' holday' : ''}" data-day="${ds}" data-n="${evs.length}"><span class="dnrow"><span class="dn">${d.getDate()}</span>${hl}</span>${evs.slice(0, 8).map(e => chip(e, ds)).join('')}${past ? pastMark(ds) : ''}</div>`);
  }
  // weeks that are already over get shorter rows, so the weeks ahead have room for their events (unless a trip needs the space)
  const rows = Array.from({ length: weeks }, (_, w) => ymd(addDays(start, w * 7 + 6)) < todayStr() && S.set.past !== 'off' && !tripsShown().some(e => e.date <= ymd(addDays(start, w * 7 + 6)) && e.endDate >= ymd(addDays(start, w * 7))) ? '.55fr' : '1fr');
  const rowCss = rows.includes('1fr') ? ` style="grid-template-rows:${rows.map(r => `minmax(0,${r})`).join(' ')}"` : '';
  $('#view').innerHTML = `<div class="mhead">${heads.map(h => `<span>${h}</span>`).join('')}</div><div class="mgrid"${rowCss}>${cells.join('')}</div>`;
  layTrips(start, weeks);
  fitCells();
}
// lay trip bars across each week, under the day numbers, and push those days' own events below them
function layTrips(start, weeks) {
  const trips = tripsShown(), grid = $('.mgrid'), cells = [...grid.querySelectorAll('.cell')], GAP = 3;
  if (!trips.length) return;
  for (let w = 0; w < weeks; w++) {
    const days = Array.from({ length: 7 }, (_, i) => ymd(addDays(start, w * 7 + i))), row = cells.slice(w * 7, w * 7 + 7);
    const segs = Trips.segments(trips, days); if (!segs.length) continue;
    const top = c => c.offsetTop + c.querySelector('.dnrow').offsetTop + c.querySelector('.dnrow').offsetHeight + GAP;
    const inTrip = i => segs.some(g => g.a <= i && g.b >= i);
    const under = () => Math.max(...row.filter((_, i) => inTrip(i)).map(top));
    let y0 = under(); const bottom = row[0].offsetTop + row[0].clientHeight;
    for (const g of segs) {
      const l = row[g.a].offsetLeft + (g.starts ? 4 : 0), r = row[g.b].offsetLeft + row[g.b].offsetWidth - (g.ends ? 5 : 1);
      grid.insertAdjacentHTML('beforeend', tripBar(g, days[g.a], `left:${l}px;width:${r - l}px;top:${y0}px`));
      g.el = grid.lastElementChild;
    }
    // names wrap to 2 lines when the week has room, otherwise 1 line
    const lanes = Math.max(...segs.map(g => g.lane)) + 1;
    const heights = () => Array.from({ length: lanes }, (_, n) => Math.max(...segs.filter(g => g.lane === n).map(g => g.el.offsetHeight)));
    let hs = heights(); const sum = a => a.reduce((x, h) => x + h + GAP, 0);
    // short rows: smaller day numbers and one-line holiday names, so the bar and "+N more" both fit
    if (y0 + hs[0] * 2 > bottom) { row.forEach(c => c.classList.add('tight')); y0 = under(); segs.forEach(g => { g.el.style.top = y0 + 'px'; }); }
    const room = bottom - y0;
    if (sum(hs) > room * .6) { segs.forEach(g => g.el.classList.add('one')); hs = heights(); }
    if (y0 + hs[0] > bottom - 2) y0 = bottom - 2 - hs[0]; // never spill into the next week
    // too many overlapping trips for the row: the extra ones are counted in "+N more"
    let show = lanes; const moreH = 18;
    while (show > 1 && sum(hs.slice(0, show)) + (show < lanes ? moreH : 0) > room) show--;
    segs.forEach(g => {
      if (g.lane >= show) { g.el.remove(); for (let i = g.a; i <= g.b; i++) row[i].dataset.hid = +(row[i].dataset.hid || 0) + 1; return; }
      g.el.style.top = y0 + sum(hs.slice(0, g.lane)) + 'px'; g.el.style.height = hs[g.lane] + 'px';
    });
    row.forEach((c, i) => {
      const mine = segs.filter(g => g.lane < show && g.a <= i && g.b >= i); if (!mine.length) return;
      const s = document.createElement('span'); s.className = 'tgap';
      s.style.height = Math.max(0, y0 - top(c)) + sum(hs.slice(0, Math.max(...mine.map(g => g.lane)) + 1)) - GAP + 'px';
      c.querySelector('.dnrow').after(s);
    });
  }
}
// show as many events as fit in each day; the rest become "+N more" (tap the day to see them all)
function fitCells() {
  const over = c => c.scrollHeight > c.clientHeight + 1;
  document.querySelectorAll('.mgrid .cell').forEach(cell => {
    // full titles (up to 4 lines) when there's room; busier days get 3, 2, then 1 line, then "+N more"
    const hid = +(cell.dataset.hid || 0); // trips that didn't fit
    if (!hid) {
    if (!over(cell)) return;
    cell.classList.add('c3'); if (!over(cell)) return;
    cell.classList.replace('c3', 'c2'); if (!over(cell)) return;
    cell.classList.replace('c2', 'c1'); if (!over(cell)) return;
    } else cell.classList.add('c1');
    const evs = [...cell.querySelectorAll(':scope > .ev')], total = +cell.dataset.n + hid;
    const more = document.createElement('span'); more.className = 'more';
    cell.insertBefore(more, cell.querySelector(':scope > .mark'));
    let shown = evs.length;
    more.textContent = `+${total - shown} more`;
    if (total > shown && !over(cell)) return;
    do { evs[--shown]?.remove(); more.textContent = `+${total - Math.max(shown, 0)} more`; } while (shown > 0 && over(cell));
  });
}
window.addEventListener('resize', () => { if (S.set.view === 'month') renderMonth(); });
function renderWeek() {
  const start = addDays(cursor, -((cursor.getDay() - S.set.weekStart + 7) % 7));
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const end = days[6];
  $('#title').textContent = start.getMonth() === end.getMonth() ? `${MON[start.getMonth()]} ${start.getDate()}–${end.getDate()}` : `${MON[start.getMonth()].slice(0, 3)} ${start.getDate()} – ${MON[end.getMonth()].slice(0, 3)} ${end.getDate()}`;
  const H0 = 6, H1 = 24;
  let html = `<div class="wk"><div></div>${days.map(d => `<div class="wh${ymd(d) === todayStr() ? ' today' : ''}${ymd(d) < todayStr() && S.set.past !== 'off' ? ' past' : ''}">${DOW[d.getDay()].slice(0, 3)}<b>${d.getDate()}</b>${holName(ymd(d)) ? `<span class="hol" style="justify-content:center">${T.holIcon(ymd(d))}${esc(holName(ymd(d)).name)}</span>` : ''}</div>`).join('')}`;
  const wds = days.map(ymd);
  html += `<div class="wtrips">${Trips.segments(tripsShown(), wds).map(g => tripBar(g, wds[g.a], `grid-column:${g.a + 2}/${g.b + 3};grid-row:${g.lane + 1}`)).join('')}</div>`;
  html += `<div></div>${days.map(d => { const ds = ymd(d); return `<div class="ad" data-day="${ds}">${eventsOn(ds).filter(e => e.allDay && !isTrip(e)).map(e => chip(e, ds)).join('')}</div>`; }).join('')}`;
  html += `<div class="wbody" id="wbody"><div class="hrs">${Array.from({ length: H1 - H0 }, (_, i) => `<div><span>${i ? fmt((H0 + i) * 60, true) : ''}</span></div>`).join('')}</div>`;
  const nowM = new Date().getHours() * 60 + new Date().getMinutes();
  for (const d of days) {
    const ds = ymd(d);
    const evs = eventsOn(ds).filter(e => !e.allDay);
    // side-by-side lanes for overlapping events
    const lanes = []; const placed = evs.map(e => { let l = lanes.findIndex(end => end <= e.start); if (l < 0) { l = lanes.length; lanes.push(0); } lanes[l] = e.end; return { e, l }; });
    const n = Math.max(1, lanes.length);
    html += `<div class="col${ds < todayStr() && S.set.past !== 'off' ? ' past' : ''}" data-day="${ds}">${placed.map(({ e, l }) => {
      const c = calOf(e.cal); const s0 = Math.max(e.start, H0 * 60) - H0 * 60, len = Math.max(25, e.end - Math.max(e.start, H0 * 60));
      return `<button class="ev ${c.style}" style="--c:${c.color};left:calc(${l / n * 100}% + 3px);right:auto;width:calc(${100 / n}% - 6px)" data-s="${s0}" data-len="${len}" data-id="${e.id}" data-ds="${ds}"><em>${fmt(e.start, true)}</em>${esc(e.title)}</button>`;
    }).join('')}${ds === todayStr() && nowM >= H0 * 60 ? `<div class="nowline" data-s="${nowM - H0 * 60}"></div>` : ''}</div>`;
  }
  $('#view').innerHTML = html + '</div></div>';
  const wb = $('#wbody'), hh = wb.querySelector('.hrs div').offsetHeight;
  wb.querySelectorAll('[data-s]').forEach(el => { el.style.top = el.dataset.s / 60 * hh + 'px'; if (el.dataset.len) el.style.height = el.dataset.len / 60 * hh - 2 + 'px'; });
  wb.scrollTop = Math.max(0, (Math.min(new Date().getHours(), 17) - H0 - 1)) * hh;
}
function renderAgenda() {
  const start = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
  $('#title').textContent = 'Coming up';
  let html = '';
  for (let i = 0; i < 28; i++) {
    const d = addDays(start, i), ds = ymd(d), evs = eventsOn(ds).filter(e => !isTrip(e));
    // a trip is one full-width band where it starts (or at the top, if it's already going)
    html += tripsShown().filter(e => e.date === ds || (i === 0 && e.date < ds && e.endDate >= ds)).map(e => `<button class="ev trip ts te band${e.id === lastAdded ? ' pop' : ''}" style="--c:${calOf(e.cal).color}" data-id="${e.id}" data-ds="${ds}"><b>${esc(e.title)}</b><span>${Trips.range(e.date, e.endDate)} · ${Trips.count(e.date, e.endDate)}</span></button>`).join('');
    const hl = holLabel(ds);
    if (!evs.length && !hl) continue;
    html += `<div class="agd${ds === todayStr() ? ' today' : ''}"><h3>${ds === todayStr() ? 'Today' : DOW[d.getDay()]}<span>${MON[d.getMonth()].slice(0, 3)} ${d.getDate()}</span></h3>${hl ? `<p style="margin:0 0 .4em">${hl}</p>` : ''}${evs.map(e => chip(e, ds)).join('')}</div>`;
  }
  $('#view').innerHTML = `<div class="ag">${html || '<p class="empty">Nothing in the next four weeks.</p>'}</div>`;
}
function render(anim) {
  document.querySelectorAll('#viewSeg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S.set.view));
  renderFilters();
  ({ month: renderMonth, week: renderWeek, agenda: renderAgenda })[S.set.view]();
  renderDay();
  applyDecor();
  movePill();
  if (anim) { play($('#view'), 'a-' + anim); play($('#title'), 'a-t'); }
  const away = isAway(), tb = $('#todayBtn');
  tb.classList.toggle('away', away);
  if (away && !wasAway) play(tb, 'nudge');
  wasAway = away;
}
function isAway() {
  const t = new Date(), ts = todayStr();
  if (selDay && selDay !== ts) return true;
  if (S.set.view === 'month') return cursor.getMonth() !== t.getMonth() || cursor.getFullYear() !== t.getFullYear();
  if (S.set.view === 'week') { const wk = d => ymd(addDays(d, -((d.getDay() - S.set.weekStart + 7) % 7))); return wk(cursor) !== wk(t); }
  return ymd(cursor) !== ts;
}
function movePill() {
  const b = $('#viewSeg button[aria-pressed=true]'), p = $('#viewSeg .pill');
  if (b && p) { p.style.left = b.offsetLeft + 'px'; p.style.width = b.offsetWidth + 'px'; }
}
window.addEventListener('resize', movePill);
function applyDecor() {
  const vm = S.set.view === 'agenda' ? new Date().getMonth() : cursor.getMonth();
  const tm = new Date().getMonth();
  const main = $('#main'), side = $('#side');
  main.querySelector('.htag')?.remove();
  if (holOn(vm)) {
    const cfg = T.MONTHS[vm];
    main.style.setProperty('--hacc', cfg.acc); main.classList.add('edge');
    if ($('#mdecor').dataset.k !== '' + vm) { $('#mdecor').innerHTML = T.ribbon(vm); $('#mdecor').dataset.k = vm; }
    if (S.set.view !== 'agenda') $('#title').insertAdjacentHTML('beforeend', `<span class="htag">${esc(cfg.name)}</span>`);
  } else { main.style.removeProperty('--hacc'); main.classList.remove('edge'); $('#mdecor').innerHTML = ''; $('#mdecor').dataset.k = ''; }
  if (holOn(tm)) {
    side.style.setProperty('--acc', T.MONTHS[tm].acc); side.classList.add('scened');
    if ($('#scene').dataset.k !== '' + tm) { const sc = WallScenes.scene(tm); $('#scene').innerHTML = sc.svg; $('#scene').style.background = sc.sky; $('#scene').dataset.k = tm; }
  } else { side.style.removeProperty('--acc'); side.classList.remove('scened'); $('#scene').innerHTML = ''; $('#scene').dataset.k = ''; }
}

/* ---------- navigation ---------- */
function step(n) {
  if (S.set.view === 'month') cursor = new Date(cursor.getFullYear(), cursor.getMonth() + n, 1);
  else cursor = addDays(cursor, n * (S.set.view === 'week' ? 7 : 28));
  render(n > 0 ? 'next' : 'prev');
}
$('#prevBtn').onclick = () => step(-1);
$('#nextBtn').onclick = () => step(1);
$('#todayBtn').onclick = () => {
  const dir = cursor < new Date() ? 'next' : 'prev', moved = isAway();
  cursor = new Date(); selDay = null; render(moved ? dir : null);
};
$('#backToday').onclick = () => { selDay = null; render(); };
$('#viewSeg').onclick = e => {
  const v = e.target.closest('button')?.dataset.v; if (!v || v === S.set.view) return;
  const t = new Date();
  // the agenda starts today when you're looking at this month; otherwise at the start of the month you're on
  if (v === 'agenda') cursor = cursor.getMonth() === t.getMonth() && cursor.getFullYear() === t.getFullYear() ? t : new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  S.set.view = v; save(); render('fade');
};
$('#filters').onclick = e => { const b = e.target.closest('[data-cal]'); if (!b) return; const c = calOf(b.dataset.cal); c.show = !c.show; save(); render(); };
// swipe left/right to change month/week
let sx = null;
$('#view').addEventListener('pointerdown', e => { sx = e.clientX; });
$('#view').addEventListener('pointerup', e => { if (sx !== null && Math.abs(e.clientX - sx) > 90) step(e.clientX < sx ? 1 : -1); sx = null; });

document.addEventListener('click', e => {
  const ev = e.target.closest('[data-id]');
  if (ev && !e.target.closest('.ov')) { openSheet(S.events.find(x => x.id === ev.dataset.id), ev.dataset.ds); return; }
  const day = e.target.closest('[data-day]');
  if (day && !e.target.closest('.ov')) {
    if (selDay === day.dataset.day && day.classList.contains('cell')) openSheet(null, selDay);
    else { selDay = day.dataset.day === todayStr() ? null : day.dataset.day; render(); }
  }
});

/* ---------- add / edit sheet ---------- */
let editing = null, editDs = null, form = {};
function setForm(f) {
  form = Object.assign({ title: '', cal: S.cals[0].id, date: todayStr(), endDate: '', allDay: false, start: 18 * 60, end: 19 * 60, repeat: '', until: '', notes: '', pick: 'last' }, f);
  form.multi = isTrip(form); if (!form.multi) form.endDate = '';
  if (form.start == null) form.start = 18 * 60; if (form.end == null) form.end = form.start + 60;
  if (!S.cals.some(c => c.id === form.cal)) form.cal = S.cals[0].id;
  $('#fTitle').value = form.title;
  $('#fDate').value = form.date;
  $('#fAll').setAttribute('aria-checked', form.allDay);
  $('#fStart').value = toHHMM(form.start ?? 1080); $('#fEnd').value = toHHMM(form.end ?? 1140);
  $('#fRep').value = form.repeat || '';
  $('#fNotes').value = form.notes || '';
  if (form.multi) drawTrip();
  drawFormBits();
}
function drawFormBits() {
  $('#fCals').innerHTML = S.cals.map(c => `<button class="pick cal" style="--c:${c.color}" data-c="${c.id}" aria-pressed="${form.cal === c.id}">${esc(c.name)}</button>`).join('');
  const t = new Date();
  $('#fQuick').innerHTML = [0, 1, 2, 3, 4, 5, 6].map(i => { const d = addDays(t, i), ds = ymd(d); return `<button class="pick" data-q="${ds}" aria-pressed="${form.date === ds}">${i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : DOW[d.getDay()].slice(0, 3)}</button>`; }).join('');
  $('#fSpan').innerHTML = [['0', 'One day'], ['1', 'Multiple days']].map(([m, t]) => `<button class="pick" data-m="${m}" aria-pressed="${form.multi === (m === '1')}">${t}</button>`).join('');
  document.querySelectorAll('.multi').forEach(el => el.style.display = form.multi ? '' : 'none');
  document.querySelectorAll('.single').forEach(el => el.style.display = form.multi ? 'none' : '');
  $('#fTrip').style.setProperty('--c', calOf(form.cal).color);
  document.querySelectorAll('.tm').forEach(el => el.style.display = form.allDay || form.multi ? 'none' : '');
  $('#untilBox').style.display = $('#fRep').value && !form.multi ? '' : 'none';
  $('#fUntilP').innerHTML = [['0', 'Never'], ['1', 'On a date']].map(([u, t]) => `<button class="pick" data-u="${u}" aria-pressed="${!!form.until === (u === '1')}">${t}</button>`).join('');
  $('#fUntil').hidden = !form.until; $('#fUntil').value = form.until || ''; $('#fUntil').min = form.date;
  const dur = toMin($('#fEnd').value) - toMin($('#fStart').value);
  $('#fDur').innerHTML = [30, 60, 90, 120, 180].map(m => `<button class="pick" data-d="${m}" aria-pressed="${dur === m}">${m < 60 ? m + 'm' : m / 60 + 'h'}</button>`).join('');
}
$('#fCals').onclick = e => { const b = e.target.closest('[data-c]'); if (b) { form.cal = b.dataset.c; drawFormBits(); } };
$('#fSpan').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; form.multi = b.dataset.m === '1'; if (form.multi) { form.date = $('#fDate').value || form.date; drawTrip(); } else $('#fDate').value = form.date; drawFormBits(); if (form.multi) $('#fTrip').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
let tripUI = null;
function drawTrip() { tripUI = Trips.picker($('#fTrip'), form, S.set.weekStart, () => { $('#fDate').value = form.date; drawFormBits(); }); }
$('#fUntilP').onclick = e => { const b = e.target.closest('[data-u]'); if (!b) return; if (b.dataset.u === '0') form.until = ''; else if (!form.until) form.until = ymd(addDays(pYmd($('#fDate').value || form.date), 56)); drawFormBits(); if (form.until) try { $('#fUntil').showPicker(); } catch (x) {} };
$('#fUntil').onchange = () => { form.until = $('#fUntil').value; drawFormBits(); };
$('#fRep').onchange = () => { form.repeat = $('#fRep').value; drawFormBits(); };
$('#fQuick').onclick = e => { const b = e.target.closest('[data-q]'); if (b) { form.date = b.dataset.q; $('#fDate').value = form.date; drawFormBits(); } };
$('#fDur').onclick = e => { const b = e.target.closest('[data-d]'); if (b) { $('#fEnd').value = toHHMM(Math.min(toMin($('#fStart').value) + +b.dataset.d, 1439)); drawFormBits(); } };
$('#fDate').onchange = () => { form.date = $('#fDate').value; drawFormBits(); };
$('#fStart').onchange = () => { const old = toMin($('#fEnd').value) - (form.start ?? 0); form.start = toMin($('#fStart').value); $('#fEnd').value = toHHMM(Math.min(form.start + Math.max(old, 30), 1439)); form.end = toMin($('#fEnd').value); drawFormBits(); };
$('#fEnd').onchange = () => { form.end = toMin($('#fEnd').value); drawFormBits(); };
$('#fAll').onclick = () => { form.allDay = !form.allDay; $('#fAll').setAttribute('aria-checked', form.allDay); drawFormBits(); };

function openSheet(ev, ds, voice) {
  editing = ev || null; editDs = ds || null;
  $('#sheetTitle').textContent = ev ? 'Edit event' : 'New event';
  $('#sayBox').hidden = !!ev;
  $('#fDel').hidden = !ev; $('#fDelAll').hidden = !(ev && ev.repeat);
  $('#fDel').textContent = ev && ev.repeat ? 'Delete this day' : 'Delete';
  $('#sayIn').value = ''; $('#preview').hidden = true;
  setForm(ev ? Object.assign({}, ev) : { date: ds || selDay || todayStr(), pick: ds || selDay ? 'last' : 'first' });
  openOv($('#sheet'));
  if (voice) startListening(); else if (!ev && !WALL) setTimeout(() => $('#sayIn').focus(), 50); // on the wall: no keyboard until you tap a field
}
function closeSheet() { stopListening(); closeOv($('#sheet')); }
$('#addBtn').onclick = () => openSheet(null, selDay);
$('#micBtn').onclick = () => openSheet(null, selDay, true);
$('#sheetX').onclick = closeSheet; $('#fCancel').onclick = closeSheet;
$('#sheet').onclick = e => { if (e.target.id === 'sheet') closeSheet(); };

const endFor = (s, e) => e > s ? e : 24 * 60 - 1; // ends after midnight: keep it to the end of the day
const liveEv = ev => ev && S.events.find(x => x.id === ev.id); // the current copy (sync may have replaced the list)
function readForm() {
  if (form.multi) return { title: $('#fTitle').value.trim() || 'New trip', cal: form.cal, date: form.date, endDate: form.endDate > form.date ? form.endDate : '', allDay: true, start: null, end: null, repeat: '', until: '', notes: $('#fNotes').value.trim() };
  return {
    title: $('#fTitle').value.trim() || 'New event', cal: form.cal, date: $('#fDate').value || todayStr(), endDate: '',
    allDay: form.allDay, start: form.allDay ? null : toMin($('#fStart').value), end: form.allDay ? null : endFor(toMin($('#fStart').value), toMin($('#fEnd').value)),
    repeat: $('#fRep').value, until: $('#fRep').value && form.until ? (form.until < $('#fDate').value ? $('#fDate').value : form.until) : '', notes: $('#fNotes').value.trim()
  };
}
let undoFn = null;
function toast(msg, undo) {
  $('#toastMsg').textContent = msg; $('#toastUndo').hidden = !undo; undoFn = undo; $('#toast').hidden = false;
  requestAnimationFrame(() => $('#toast').classList.add('show'));
  clearTimeout(toast.t); toast.t = setTimeout(hideToast, 6000);
}
function hideToast() {
  $('#toast').classList.remove('show'); clearTimeout(toast.h); toast.h = setTimeout(() => { if (!$('#toast').classList.contains('show')) $('#toast').hidden = true; }, 450);
}
$('#toastUndo').onclick = () => { if (undoFn) undoFn(); hideToast(); };
function commit(f, label) {
  const before = JSON.stringify(S.events);
  const cur = liveEv(editing);
  if (cur) { Object.assign(cur, f); lastAdded = cur.id; } else if (editing) { S.events.push(Object.assign({ skip: [] }, editing, f)); lastAdded = editing.id; } else { const ne = Object.assign({ id: uid(), skip: [] }, f); S.events.push(ne); lastAdded = ne.id; }
  setTimeout(() => { lastAdded = null; }, 2500);
  // show where the event landed (month/week); the agenda keeps starting from today unless it's out of range
  const fd = pYmd(f.date);
  if (S.set.view !== 'agenda') cursor = fd;
  else if (fd < cursor || fd > addDays(cursor, 27)) cursor = fd < new Date() ? fd : new Date(Math.min(+cursor, +fd));
  save(); closeSheet(); render();
  toast(label, () => { S.events = JSON.parse(before); save(); render(); });
}
$('#fSave').onclick = () => { if (form.multi && !form.endDate) { tripUI.needLast(); return; } const f = readForm(); commit(f, editing ? 'Event updated' : `Added "${f.title}"`); };
function delEvent(all) {
  const cur = liveEv(editing); if (!cur) { closeSheet(); render(); return; }
  const before = JSON.stringify(S.events), one = cur.repeat && editDs && !all;
  if (one) cur.skip = [...(cur.skip || []), editDs]; // repeating: remove just this day
  else S.events = S.events.filter(e => e.id !== cur.id);
  save(); closeSheet(); render();
  toast(one ? 'Removed this one' : cur.repeat ? 'Removed every one' : 'Event deleted', () => { S.events = JSON.parse(before); save(); render(); });
}
$('#fDel').onclick = () => delEvent(false);
$('#fDelAll').onclick = () => delEvent(true);

/* ---------- say it / type it ---------- */
let parsed = null;
function showParse(text) {
  if (!text.trim()) { $('#preview').hidden = true; parsed = null; return; }
  parsed = parseEvent(text, new Date(), S.cals);
  const d = pYmd(parsed.date), c = calOf(parsed.cal || form.cal);
  const rep = { daily: 'Every day', weekdays: 'Weekdays', weekly: 'Every week', biweekly: 'Every other week', monthly: 'Every month', yearly: 'Every year' }[parsed.repeat] + (parsed.until ? ` until ${MON[pYmd(parsed.until).getMonth()].slice(0, 3)} ${pYmd(parsed.until).getDate()}` : '');
  $('#preview').innerHTML = `<b>${esc(parsed.title)}</b><span class="tag">${parsed.endDate ? Trips.range(parsed.date, parsed.endDate) : `${DOW[d.getDay()].slice(0, 3)}, ${MON[d.getMonth()].slice(0, 3)} ${d.getDate()}`}</span><span class="tag">${parsed.endDate ? Trips.count(parsed.date, parsed.endDate) : parsed.allDay ? 'All day' : fmt(parsed.start) + ' – ' + fmt(parsed.end)}</span><span class="tag" style="background:color-mix(in srgb,${c.color} 22%,transparent)">${esc(c.name)}</span>${parsed.repeat ? `<span class="tag">${rep}</span>` : ''}<button class="go" id="goSave">Save it</button>`;
  $('#preview').hidden = false;
  // fill the form too, so it can be adjusted before saving
  setForm({ title: parsed.title, cal: parsed.cal || form.cal, date: parsed.date, endDate: parsed.endDate, allDay: parsed.allDay, start: parsed.start ?? 1080, end: parsed.end ?? 1140, repeat: parsed.repeat, until: parsed.until });
}
$('#sayIn').oninput = () => showParse($('#sayIn').value);
$('#sayIn').onkeydown = e => { if (e.key === 'Enter' && parsed) { e.preventDefault(); $('#fSave').click(); } };
$('#preview').onclick = e => { if (e.target.id === 'goSave') $('#fSave').click(); };

// speech: native bridge on the wall, Claude dictation in the preview
let dict = null, listening = false;
const claudeReady = window.claude?.use ? window.claude.use('dictation').then(d => { dict = d; if (d) { d.onPartial(({ text }) => heard(text, false)); d.onFinal(({ text }) => heard(text, true)); d.onState(({ state }) => setListening(state === 'listening')); } }).catch(() => {}) : Promise.resolve();
let heardSoFar = '';
function heard(text, final) {
  const t = (heardSoFar + ' ' + text).trim();
  $('#sayIn').value = t; showParse(t);
  if (final) heardSoFar = t;
}
window.onWallSpeech = (text, final) => {
  if (text) { $('#sayIn').value = text; showParse(text); }
  if (final) { setListening(false); if (!text && !$('#sayIn').value) $('#sayHint').textContent = "Didn't catch that. Tap the mic and try again, or type it."; }
};
function setListening(on) { listening = on; $('#sayMic').classList.toggle('on', on); $('#sayHint').textContent = on ? 'Listening… say the event, then pause.' : 'Try "Gym every Monday at 6am" or "Date night Friday 7 to 9 on Becca\'s calendar".'; }
function startListening() {
  heardSoFar = ''; $('#sayIn').value = '';
  if (Bridge && Bridge.listen) { setListening(true); Bridge.listen(); return; }
  if (dict) { setListening(true); dict.start().catch(() => { setListening(false); toast('Microphone not available here. Type the sentence instead.'); }); return; }
  $('#sayHint').textContent = 'Voice works on the wall screen and in the Claude desktop app. Type the same sentence here to test it.';
  if (!WALL) $('#sayIn').focus();
}
function stopListening() { if (dict && listening) dict.stop().catch(() => {}); try { if (Bridge && listening && Bridge.stopListening) Bridge.stopListening(); } catch (e) {} setListening(false); }
$('#sayMic').onclick = () => listening ? stopListening() : startListening();

/* ---------- settings ---------- */
function drawCalList() {
  $('#calList').innerHTML = S.cals.map(c => `<div class="calrow" data-cid="${c.id}"><button class="dot" style="--c:${c.color}" data-act="color" aria-label="Change color"></button><input value="${esc(c.name)}" data-act="name" aria-label="Calendar name"><select data-act="style" aria-label="Style"><option value="soft"${c.style === 'soft' ? ' selected' : ''}>Soft</option><option value="solid"${c.style === 'solid' ? ' selected' : ''}>Solid</option><option value="outline"${c.style === 'outline' ? ' selected' : ''}>Outline</option></select><button class="sw" role="switch" aria-checked="${c.show}" data-act="show" aria-label="Show"></button><button class="btn" data-act="del"${S.cals.length < 2 ? ' disabled' : ''}>Remove</button></div>`).join('');
}
$('#calList').onclick = e => {
  const b = e.target.closest('[data-act]'); if (!b || b.dataset.act === 'name' || b.dataset.act === 'style') return; // redrawing the list here would close the box you just tapped
  saveCalName(); const c = calOf(b.closest('[data-cid]').dataset.cid);
  if (b.dataset.act === 'color') c.color = PALETTE[(PALETTE.indexOf(c.color) + 1) % PALETTE.length];
  if (b.dataset.act === 'show') c.show = !c.show;
  if (b.dataset.act === 'del') {
    const n = S.events.filter(x => x.cal === c.id).length;
    const keep = S.cals.find(x => x !== c);
    S.events.forEach(x => { if (x.cal === c.id) x.cal = keep.id; });
    S.cals = S.cals.filter(x => x !== c);
    toast(n ? `Removed ${c.name}; its ${n} events moved to ${keep.name}` : `Removed ${c.name}`);
  }
  save(); drawCalList(); render();
};
// Names save as you type. (The wall's own keyboard doesn't fire "change" when you tap away, so waiting for that lost the name.)
let nameEdit = null, nameT = 0;
function saveCalName() {
  clearTimeout(nameT); const n = nameEdit; nameEdit = null; if (!n) return;
  const c = S.cals.find(x => x.id === n.id); if (!c || !n.name || c.name === n.name) return;
  c.name = n.name; save(); render();
}
$('#calList').oninput = e => {
  if (e.target.dataset.act !== 'name') return;
  const id = e.target.closest('[data-cid]').dataset.cid;
  if (nameEdit && nameEdit.id !== id) saveCalName();
  nameEdit = { id, name: e.target.value.trim() }; clearTimeout(nameT); nameT = setTimeout(saveCalName, 500);
};
$('#calList').addEventListener('focusout', saveCalName);
$('#calList').onchange = e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const c = calOf(b.closest('[data-cid]').dataset.cid);
  if (b.dataset.act === 'name') { saveCalName(); return; }
  if (b.dataset.act === 'style') c.style = b.value;
  save(); render();
};
$('#addCal').onclick = () => { saveCalName(); S.cals.push({ id: uid(), name: 'New calendar', color: PALETTE[S.cals.length % PALETTE.length], style: 'soft', show: true }); save(); drawCalList(); render(); const n = $('#calList .calrow:last-child input'); n.focus(); n.select(); }; // ready to type its name
function drawLook() {
  $('#themeList').innerHTML = T.THEMES.map(t => { const l = t.light; return `<button class="tcard" data-skin="${t.id}" aria-pressed="${S.set.skin === t.id}"><span class="tprev"><i style="background:${l.side};border-right:1px solid ${l.sbord || l.side}"></i><span style="background:${l.bg}">${[l.acc, l.soft, l.soft, '#3b6ef5', l.soft, '#8b5cf6', l.soft, l.soft].map(c => `<b style="background:${c}"></b>`).join('')}</span></span><p style="font-family:${t.disp},serif;font-weight:${Math.max(t.dw, 500)}">${t.name}<small style="font-family:var(--ui)">${t.tag}</small></p></button>`; }).join('');
  $('#hOn').setAttribute('aria-checked', S.set.hol); $('#hNames').setAttribute('aria-checked', S.set.holNames);
  $('#hMonths').innerHTML = T.MONTHS.map((m, i) => `<button class="pick" data-hm="${i}" aria-pressed="${S.set.hol && !S.set.holOff.includes(i)}"${S.set.hol ? '' : ' disabled'}>${T.icon(m.motifs[0], m)}${MON[i].slice(0, 3)} · ${m.name}</button>`).join('');
}
$('#themeList').onclick = e => { const b = e.target.closest('[data-skin]'); if (!b) return; S.set.skin = b.dataset.skin; save(); applyTheme(); drawLook(); render(); };
$('#hOn').onclick = () => { S.set.hol = !S.set.hol; save(); drawLook(); render(); };
$('#hNames').onclick = () => { S.set.holNames = !S.set.holNames; save(); drawLook(); render(); };
$('#hMonths').onclick = e => { const b = e.target.closest('[data-hm]'); if (!b) return; const i = +b.dataset.hm; S.set.holOff = S.set.holOff.includes(i) ? S.set.holOff.filter(x => x !== i) : [...S.set.holOff, i]; save(); drawLook(); render(); };
function openSettings() {
  drawLook();
  drawCalList();
  $('#sOn').setAttribute('aria-checked', S.set.sleepOn);
  $('#sKb').value = S.set.kb || 'cal'; $('#sSleep').value = S.set.sleepAt; $('#sWake').value = S.set.wakeAt; $('#sTheme').value = S.set.theme; $('#sDusk').value = S.set.dusk;
  $('#sWeek').value = S.set.weekStart; $('#sPast').value = S.set.past; $('#sClock').value = S.set.clock;
  let info = null; try { if (Bridge && Bridge.info) info = JSON.parse(Bridge.info()); } catch (e) {}
  $('#connNote').textContent = info ? `Wall app ${info.version || ''} · loading from ${info.source || 'built-in copy'} · voice ${info.voice ? 'on' : 'unavailable'} · screen off ${info.screenOff ? 'allowed' : 'not allowed yet'} · full lock ${info.kiosk ? 'on' : 'off'}.` :
    'Preview mode: events you add here stay in this browser. On the wall and your phones, everything syncs through your family\'s shared calendar database within about a second.';
  $('#devSetup').hidden = !(Bridge && Bridge.openSetup);
  drawSync();
  openOv($('#settings'));
}
$('#gear').onclick = openSettings;
$('#setX').onclick = () => closeOv($('#settings'));
$('#settings').onclick = e => { if (e.target.id === 'settings') closeOv($('#settings')); };
$('#sOn').onclick = () => { S.set.sleepOn = !S.set.sleepOn; $('#sOn').setAttribute('aria-checked', S.set.sleepOn); save(); pushSchedule(); };
$('#devSetup').onclick = () => { try { Bridge.openSetup(); } catch (e) {} };
// the wall app keeps its own alarms so the screen turns off and back on even while this page is paused
function pushSchedule() { try { if (Bridge && Bridge.setSchedule) Bridge.setSchedule(!!S.set.sleepOn, S.set.sleepAt, S.set.wakeAt); } catch (e) {} }
for (const [id, k, num] of [['#sSleep', 'sleepAt'], ['#sWake', 'wakeAt'], ['#sTheme', 'theme'], ['#sDusk', 'dusk'], ['#sWeek', 'weekStart', 1], ['#sPast', 'past'], ['#sClock', 'clock', 1], ['#sKb', 'kb']])
  $(id).onchange = () => { S.set[k] = num ? +$(id).value : $(id).value; save(); applyTheme(); render(); renderClock(); if (k === 'sleepAt' || k === 'wakeAt') pushSchedule(); };
$('#tryOff').onclick = () => { closeOv($('#settings')); sleepScreen(true); wakeUntil = 0; previewSleep = true; };

/* ---------- screen schedule + look ---------- */
let wakeUntil = 0, previewSleep = false, asleep = false;
const nowMin = () => new Date().getHours() * 60 + new Date().getMinutes();
const inWindow = (a, b, t) => a <= b ? t >= a && t < b : t >= a || t < b;
function applyTheme() {
  let t = S.set.theme;
  if (t === 'auto') t = inWindow(toMin(S.set.dusk), toMin(S.set.wakeAt), nowMin()) ? 'dark' : 'light';
  const R = document.documentElement, changed = R.dataset.theme !== t || R.dataset.skin !== S.set.skin;
  R.dataset.theme = t; R.dataset.skin = S.set.skin;
  const sk = T.THEMES.find(x => x.id === S.set.skin) || T.THEMES[0];
  for (const [k, v] of Object.entries(sk[t])) R.style.setProperty('--' + k, v);
  if (!sk[t].sbord) R.style.setProperty('--sbord', 'transparent');
  R.style.setProperty('--disp', sk.disp); R.style.setProperty('--dw', sk.dw); R.style.setProperty('--ui', sk.ui);
  if (changed && document.readyState !== 'loading' && $('#mdecor')) applyDecor();
}
function sleepScreen(on) {
  if (on === asleep) return; asleep = on;
  $('#sleep').hidden = !on;
  if (on) { closeOv($('#sheet')); closeOv($('#settings')); if (window.ccClose) ccClose(); }
  try { if (Bridge && Bridge.screen) Bridge.screen(!on); } catch (e) {}
}
function tick() {
  renderClock(); applyTheme();
  if (previewSleep || !Bridge) return; // the computer preview never goes dark on its own
  const shouldSleep = S.set.sleepOn && inWindow(toMin(S.set.sleepAt), toMin(S.set.wakeAt), nowMin()) && Date.now() > wakeUntil;
  sleepScreen(shouldSleep);
}
$('#sleep').onclick = () => { previewSleep = false; wakeUntil = Date.now() + 120000; sleepScreen(false); };
// the wall screen can also wake us after a real screen-off
window.onWallWake = () => { previewSleep = false; wakeUntil = Date.now() + 120000; sleepScreen(false); if (window.checkWebSoon) checkWebSoon(); };

/* ---------- cloud sync (Firebase) ---------- */
const SYNC_TXT = { loading: 'Starting sync…', connecting: 'Connecting…', live: 'Synced with the phones', 'signed-out': 'Not signed in: events stay on this device', offline: 'Offline: changes will sync when the internet is back', denied: 'This login isn\u2019t allowed to use the calendar', error: 'Sync problem: will keep retrying' };
function drawSync() {
  const n = $('#syncNote'); if (!n || !window.CalSync) return;
  const st = CalSync.state;
  n.innerHTML = `<b>Sync:</b> ${esc(SYNC_TXT[st] || st)}${CalSync.user ? ' · ' + esc(CalSync.user) : ''} <button class="btn" id="syncBtn" style="margin-left:.6em">${CalSync.user ? 'Sign out' : 'Sign in'}</button>`;
  $('#syncBtn').onclick = () => { if (CalSync.user) { if (confirm('Sign out? This screen will stop syncing until you sign in again.')) CalSync.signOut(); } else { closeOv($('#settings')); CalSync.signIn(); } };
}
if (window.CalSync) {
  CalSync.start({
    wall: !!Bridge,
    local: () => ({ cals: S.cals, events: S.events }),
    onStatus: () => drawSync(),
    onData: (cals, events) => {
      S.cals = orderCals(cals); S.events = events;
      const json = JSON.stringify(S);
      try { localStorage.setItem(KEY, json); } catch (e) {}
      try { if (Bridge) Bridge.save(json); } catch (e) {}
      const list = $('#calList'), typing = list && list.contains(document.activeElement);
      if (!$('#settings').hidden && !typing) drawCalList();
      render();
    }
  });
}
// redraw at midnight and every minute (keeps "today" correct)
let lastDay = todayStr();
setInterval(() => { tick(); if (todayStr() !== lastDay) { lastDay = todayStr(); selDay = null; cursor = new Date(); render(); } else if (S.set.view !== 'month') renderDay(); }, 20000);
// the shell calls this after iCloud changes arrive
window.onWallData = json => { try { const d = JSON.parse(json); S.cals = d.cals; S.events = d.events.map(e => Object.assign({ skip: [] }, e)); render(); } catch (e) {} };

window.addEventListener('storage', e => { if (e.key === KEY && e.newValue) { const d = load(); S.cals = d.cals; S.events = d.events; S.set = d.set; applyTheme(); render(); } });

/* ---------- pull-down control panel ---------- */
const CC = $('#cc');
let ccTimer = 0, ccLocal = { brightness: 160, auto: false, volume: 50, wifi: true, online: navigator.onLine, canSet: false };
const fmt12 = m => S.set.clock == 24 ? toHHMM(m) : `${Math.floor(m / 60) % 12 || 12}:${pad(m % 60)} ${m < 720 ? 'AM' : 'PM'}`;
function ccState() { try { if (Bridge && Bridge.controls) return Object.assign({}, ccLocal, JSON.parse(Bridge.controls())); } catch (e) {} return ccLocal; }
function ccFill(el) { el.style.setProperty('--p', ((el.value - el.min) / (el.max - el.min) * 100) + '%'); }
function ccRender() {
  const n = new Date(), st = ccState();
  $('#ccTime').textContent = fmt12(n.getHours() * 60 + n.getMinutes());
  $('#ccDate').textContent = `${DOW[n.getDay()]}, ${MON[n.getMonth()]} ${n.getDate()}`;
  $('#ccWifiS').textContent = !st.wifi ? 'Not connected' : st.online === false ? 'No internet' : 'Connected';
  $('#ccWifi').setAttribute('aria-pressed', !!st.wifi);
  $('#ccNight').setAttribute('aria-pressed', !!S.set.sleepOn);
  $('#ccNightS').textContent = S.set.sleepOn ? `${fmt12(toMin(S.set.sleepAt))} to ${fmt12(toMin(S.set.wakeAt))}` : 'Stays on all night';
  $('#ccLookS').textContent = { auto: 'Light by day, dark at night', light: 'Always light', dark: 'Always dark' }[S.set.theme] || 'Auto';
  const b = $('#ccBright'); b.value = st.brightness; b.disabled = !!st.auto; ccFill(b);
  $('#ccAuto').setAttribute('aria-pressed', !!st.auto);
  const v = $('#ccVol'); v.value = st.volume; ccFill(v);
  const note = Bridge && !st.canSet ? 'Brightness applies to the calendar only until the full lock is on.' : '';
  $('#ccNote').textContent = note; $('#ccNote').hidden = !note;
}
function ccBump() { clearTimeout(ccTimer); ccTimer = setTimeout(ccClose, 20000); }
function ccOpen() { if (asleep || !CC.hidden) return; closeOv($('#settings')); ccRender(); openOv(CC); ccBump(); }
function ccClose() { clearTimeout(ccTimer); closeOv(CC); }
window.ccOpen = ccOpen; window.ccClose = ccClose;
// swipe down from the top edge (or tap the little handle) to open
let ccY = null;
$('#ccEdge').addEventListener('pointerdown', e => { ccY = e.clientY; $('#ccEdge').setPointerCapture(e.pointerId); });
$('#ccEdge').addEventListener('pointermove', e => { if (ccY !== null && e.clientY - ccY > 40) { ccY = null; ccOpen(); } });
$('#ccEdge').addEventListener('pointerup', e => { if (ccY !== null && Math.abs(e.clientY - ccY) < 8) ccOpen(); ccY = null; });
$('#ccEdge').addEventListener('pointercancel', () => { ccY = null; });
// swipe up on the panel, or tap outside it, to close
let ccUp = null;
CC.addEventListener('pointerdown', e => { ccBump(); ccUp = e.target.closest('input') ? null : e.clientY; });
CC.addEventListener('pointerup', e => { if (ccUp !== null && ccUp - e.clientY > 50) ccClose(); ccUp = null; });
CC.addEventListener('click', e => { if (e.target === CC) ccClose(); });
$('#ccBright').addEventListener('input', e => { ccFill(e.target); ccLocal.brightness = +e.target.value; ccBump(); try { Bridge && Bridge.setBrightness(+e.target.value); } catch (x) {} });
$('#ccVol').addEventListener('input', e => { ccFill(e.target); ccLocal.volume = +e.target.value; ccBump(); try { Bridge && Bridge.setVolume(+e.target.value); } catch (x) {} });
$('#ccAuto').onclick = () => { const on = $('#ccAuto').getAttribute('aria-pressed') !== 'true'; ccLocal.auto = on; try { Bridge && Bridge.setAutoBrightness(on); } catch (x) {} setTimeout(ccRender, 150); };
$('#ccNight').onclick = () => { S.set.sleepOn = !S.set.sleepOn; save(); pushSchedule(); $('#sOn').setAttribute('aria-checked', S.set.sleepOn); ccRender(); };
$('#ccLook').onclick = () => { const o = ['auto', 'light', 'dark']; S.set.theme = o[(o.indexOf(S.set.theme) + 1) % 3]; save(); applyTheme(); ccRender(); };
const ccSys = w => { ccClose(); try { if (Bridge && Bridge.openSystem) Bridge.openSystem(w); } catch (x) {} };
$('#ccWifi').onclick = () => ccSys('wifi');
$('#ccBt').onclick = () => ccSys('bluetooth');
$('#ccSys').onclick = () => ccSys('settings');
$('#ccHome').onclick = () => ccSys('home');
// backup way in: press and hold the clock for 2 seconds
{ let t = 0; const c = $('#clock'); c.addEventListener('pointerdown', () => { clearTimeout(t); t = setTimeout(ccOpen, 2000); }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) c.addEventListener(ev, () => clearTimeout(t)); }
window.onWallUpdate = m => toast(m);
$('#ccCal').onclick = () => { ccClose(); setTimeout(openSettings, 200); };
$('#ccReload').onclick = () => { ccClose(); try { if (Bridge && Bridge.reload) { Bridge.reload(); return; } } catch (x) {} location.reload(); };
$('#ccOff').onclick = () => { ccClose(); wakeUntil = 0; setTimeout(() => sleepScreen(true), 260); };

/* ---------- calendar keyboard (wall screen) ---------- */
const KB = { el: $('#kb'), t: null, shift: false, layer: 'abc', rep: 0 };
const IC = {
  bk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 5H9l-6 7 6 7h12z"/><path d="m17 9-6 6M11 9l6 6"/></svg>',
  sh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3 3 12h5v8h8v-8h5z"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  hide: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="11" rx="2"/><path d="M7 8h.01M11 8h.01M15 8h.01M8 12h8M9 19l3 2 3-2"/></svg>'
};
const KB_ROWS = {
  abc: [['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', 'BK'], ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', "'", 'GO'], ['SH', 'z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '?'], ['123', 'MIC', 'SP', ':', '-', 'HIDE']],
  num: [['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'BK'], ['@', '#', '&', '/', '(', ')', '$', '%', '"', '!', 'GO'], ['+', '=', '*', '_', '~', ';', '<', '>', ',', '.', '?'], ['ABC', 'MIC', 'SP', ':', '-', 'HIDE']]
};
const kbText = el => el && !el.disabled && !el.readOnly && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && /^(text|search|email|url|password|)$/.test(el.getAttribute('type') || '')));
const kbOn = () => WALL && S.set.kb !== 'android';
function kbMark() {
  document.querySelectorAll('input,textarea').forEach(el => { if (!kbText(el)) return; if (kbOn()) el.setAttribute('inputmode', 'none'); else if (el.getAttribute('inputmode') === 'none') el.removeAttribute('inputmode'); });
}
function kbDraw() {
  const t = KB.t, multi = t && t.tagName === 'TEXTAREA', mic = t && t.id === 'sayIn';
  KB.el.innerHTML = KB_ROWS[KB.layer].map(r => '<div class="kr">' + r.filter(k => k !== 'MIC' || mic).map(k => {
    if (k === 'BK') return `<button class="k fn w" data-k="BK" aria-label="Delete">${IC.bk}</button>`;
    if (k === 'GO') return `<button class="k go" data-k="GO">${multi ? 'Return' : t && t.id === 'sayIn' ? 'Add' : 'Done'}</button>`;
    if (k === 'SH') return `<button class="k fn w${KB.shift ? ' on' : ''}" data-k="SH" aria-label="Shift">${IC.sh}</button>`;
    if (k === 'MIC') return `<button class="k mic" data-k="MIC" aria-label="Speak">${IC.mic}</button>`;
    if (k === 'HIDE') return `<button class="k fn w" data-k="HIDE" aria-label="Hide keyboard">${IC.hide}</button>`;
    if (k === 'SP') return `<button class="k sp" data-k=" ">space</button>`;
    if (k === '123' || k === 'ABC') return `<button class="k fn w" data-k="${k}">${k === '123' ? '123' : 'ABC'}</button>`;
    const ch = KB.shift ? k.toUpperCase() : k;
    return `<button class="k" data-k="${esc(ch)}">${esc(ch)}</button>`;
  }).join('') + '</div>').join('');
}
function kbAutoShift() {
  const t = KB.t; if (!t || KB.layer !== 'abc') return;
  if (/^(password|email|url)$/.test(t.getAttribute('type') || '') || t.autocapitalize === 'off' || t.getAttribute('autocapitalize') === 'off') { if (KB.shift) { KB.shift = false; kbDraw(); } return; }
  const before = t.value.slice(0, t.selectionStart ?? t.value.length);
  const want = before === '' || /[.!?]\s$/.test(before) || /\n$/.test(before);
  if (want !== KB.shift) { KB.shift = want; kbDraw(); }
}
function kbShow(el) {
  KB.t = el; KB.layer = 'abc'; KB.shift = false; kbDraw(); kbAutoShift();
  if (KB.el.hidden) { KB.el.hidden = false; void KB.el.offsetWidth; }
  KB.el.classList.add('show');
  document.documentElement.classList.add('kbopen');
  document.documentElement.style.setProperty('--kbh', KB.el.offsetHeight + 'px');
  setTimeout(() => { try { el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {} }, 300);
}
function kbHide() {
  if (!KB.t && KB.el.hidden) return;
  const t = KB.t; KB.t = null;
  KB.el.classList.remove('show');
  document.documentElement.classList.remove('kbopen');
  document.documentElement.style.setProperty('--kbh', '0px');
  clearTimeout(KB.el._t); KB.el._t = setTimeout(() => { if (!KB.t) KB.el.hidden = true; }, 300);
  if (t && document.activeElement === t) t.blur();
}
window.kbHideIn = el => { if (KB.t && el.contains(KB.t)) kbHide(); };
function kbType(ch) {
  const t = KB.t; if (!t) return;
  const a = t.selectionStart ?? t.value.length, b = t.selectionEnd ?? a;
  if (ch === 'BK') { if (a === b && a === 0) return; t.setRangeText('', a === b ? a - 1 : a, b, 'end'); }
  else t.setRangeText(ch, a, b, 'end');
  t.dispatchEvent(new Event('input', { bubbles: true }));
  if (KB.shift && ch.length === 1 && ch !== ' ') { KB.shift = false; kbDraw(); }
  kbAutoShift();
}
function kbPress(k) {
  const t = KB.t; if (!t) return;
  if (k === 'SH') { KB.shift = !KB.shift; kbDraw(); return; }
  if (k === '123' || k === 'ABC') { KB.layer = k === '123' ? 'num' : 'abc'; KB.shift = false; kbDraw(); kbAutoShift(); return; }
  if (k === 'HIDE') { kbHide(); return; }
  if (k === 'MIC') { kbHide(); startListening(); return; }
  if (k === 'GO') {
    if (t.tagName === 'TEXTAREA') { kbType('\n'); return; }
    const e = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    t.dispatchEvent(e);
    if (!e.defaultPrevented) t.dispatchEvent(new Event('change', { bubbles: true }));
    kbHide(); return;
  }
  kbType(k);
}
KB.el.addEventListener('pointerdown', e => {
  const b = e.target.closest('.k'); e.preventDefault(); if (!b) return;
  b.classList.add('down'); const k = b.dataset.k;
  if (k === 'BK') { kbPress('BK'); clearTimeout(KB.rep); KB.rep = setTimeout(function again() { kbPress('BK'); KB.rep = setTimeout(again, 55); }, 420); }
  b._k = k;
});
const kbUp = e => { clearTimeout(KB.rep); const b = e.target.closest && e.target.closest('.k'); KB.el.querySelectorAll('.down').forEach(x => x.classList.remove('down')); if (b && b._k && b._k !== 'BK' && e.type === 'pointerup') kbPress(b._k); };
KB.el.addEventListener('pointerup', kbUp); KB.el.addEventListener('pointercancel', kbUp); KB.el.addEventListener('pointerleave', kbUp);
document.addEventListener('pointerdown', e => { const el = e.target.closest && e.target.closest('input,textarea'); if (el && kbText(el) && kbOn()) el.setAttribute('inputmode', 'none'); }, true);
document.addEventListener('focusin', e => { if (kbOn() && kbText(e.target)) kbShow(e.target); else if (KB.t && !KB.el.contains(e.target)) kbHide(); });
document.addEventListener('focusout', () => setTimeout(() => { if (KB.t && document.activeElement !== KB.t && !kbText(document.activeElement)) kbHide(); }, 60));
document.addEventListener('selectionchange', () => { if (KB.t && document.activeElement === KB.t) kbAutoShift(); });
$('#sKb').addEventListener('change', () => { kbHide(); kbMark(); });
new MutationObserver(() => kbMark()).observe(document.body, { childList: true, subtree: true });
kbMark();
applyTheme(); renderClock(); render(); tick(); pushSchedule();
// trip bars are placed by measuring, so lay them out again once the fonts are in
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (S.set.view === 'month') renderMonth(); applyDecor(); });

/* ---------- pick up new versions by itself ----------
   Every 30 minutes, and when the screen wakes, check version.json at the update address.
   If the design changed, reload once nothing is open (no event sheet, settings, panel or keyboard). */
const WEB_VERSION = '1.6.0';
let newVersion = false;
async function checkWeb() {
  if (location.protocol !== 'https:') return;
  try { const v = await (await fetch('version.json?t=' + Date.now(), { cache: 'no-store' })).json(); newVersion = !!(v.web && v.web !== WEB_VERSION); } catch (e) {}
  reloadIfIdle();
}
function reloadIfIdle() {
  if (!newVersion || asleep || !$('#sheet').hidden || !$('#settings').hidden || !CC.hidden || KB.t || document.querySelector('#csIn:not([hidden])')) return;
  newVersion = false;
  try { if (Bridge && Bridge.reload) { Bridge.reload(); return; } } catch (e) {}
  location.reload();
}
window.checkWebSoon = () => setTimeout(checkWeb, 5000);
setInterval(checkWeb, 30 * 60000); setInterval(reloadIfIdle, 60000); setTimeout(checkWeb, 60000);
}
