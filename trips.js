/* Multi-day trips, shared by the wall (app.js) and the phone app (phone.js).
   A trip is an all-day, non-repeating event with an endDate after its date:
     { title, cal, date:'2027-01-08', endDate:'2027-01-12', allDay:true, ... }
   Everything else about it (sync, undo, colors) is a normal event. */
(function () {
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const p = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const isTrip = e => !!(e && !e.repeat && e.endDate && e.endDate > e.date);
  const dayNo = (a, b) => Math.round((Date.UTC(...ymdParts(b)) - Date.UTC(...ymdParts(a))) / 864e5) + 1; // 1 = same day
  function ymdParts(s) { const [y, m, d] = s.split('-').map(Number); return [y, m - 1, d]; }
  const short = s => { const d = p(s); return `${MON[d.getMonth()].slice(0, 3)} ${d.getDate()}`; };
  const long = s => `${DOW[p(s).getDay()]}, ${short(s)}`;
  const range = (a, b) => a.slice(0, 7) === b.slice(0, 7) ? `${short(a)} – ${p(b).getDate()}` : `${short(a)} – ${short(b)}`;
  const count = (a, b) => { const n = dayNo(a, b); return `${n} day${n === 1 ? '' : 's'}`; };

  // Bars for one week: which columns each trip covers, and a row (lane) so overlapping trips stack.
  function segments(trips, days) {
    const first = days[0], last = days[days.length - 1], ends = [];
    return trips.filter(e => e.date <= last && e.endDate >= first)
      .sort((x, y) => x.date < y.date ? -1 : x.date > y.date ? 1 : x.endDate > y.endDate ? -1 : x.endDate < y.endDate ? 1 : x.id < y.id ? -1 : 1)
      .map(e => {
        const a = Math.max(0, days.indexOf(e.date)), z = days.indexOf(e.endDate), b = z < 0 ? days.length - 1 : z;
        let lane = ends.findIndex(x => x < a); if (lane < 0) lane = ends.length; ends[lane] = b;
        return { e, a, b, lane, starts: e.date >= first, ends: e.endDate <= last };
      });
  }

  // First day / last day picker. st = { date, endDate, pick:'first'|'last' }; onChange runs after every tap.
  function picker(el, st, weekStart, onChange) {
    let view = p(st.date); view = new Date(view.getFullYear(), view.getMonth(), 1);
    const today = ymd(new Date());
    function draw() {
      const y = view.getFullYear(), m = view.getMonth(), lead = (view.getDay() - weekStart + 7) % 7;
      const n = Math.ceil((lead + new Date(y, m + 1, 0).getDate()) / 7) * 7, end = st.endDate || st.date;
      let g = '';
      for (let i = 0; i < 7; i++) g += `<span class="tpw">${DOW[(i + weekStart) % 7][0]}</span>`;
      for (let i = 0; i < n; i++) {
        const d = new Date(y, m, 1 - lead + i), ds = ymd(d);
        const c = ['tpd', d.getMonth() !== m && 'out', ds === today && 'now', ds >= st.date && ds <= end && 'in', ds === st.date && 'a', ds === end && 'z'].filter(Boolean).join(' ');
        g += `<button type="button" class="${c}" data-tp="${ds}" aria-label="${long(ds)}"><b>${d.getDate()}</b></button>`;
      }
      const ar = q => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${q}"/></svg>`;
      el.innerHTML = `<div class="tpends">
        <button type="button" data-tpick="first" aria-pressed="${st.pick === 'first'}"><small>First day</small>${long(st.date)}</button>
        <button type="button" data-tpick="last" aria-pressed="${st.pick === 'last'}"><small>Last day</small>${st.endDate ? long(st.endDate) : 'Tap a day'}</button>
        <span class="tpn">${st.endDate ? count(st.date, st.endDate) : ''}</span></div>
        <div class="tphead"><button type="button" data-tpm="-1" aria-label="Previous month">${ar('M15 5l-7 7 7 7')}</button><b>${MON[m]} ${y}</b><button type="button" data-tpm="1" aria-label="Next month">${ar('M9 5l7 7-7 7')}</button></div>
        <div class="tpgrid">${g}</div>`;
    }
    el.onclick = ev => {
      const b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.tpm) view = new Date(view.getFullYear(), view.getMonth() + +b.dataset.tpm, 1);
      else if (b.dataset.tpick) {
        st.pick = b.dataset.tpick;
        const t = p(st.pick === 'last' && st.endDate ? st.endDate : st.date); view = new Date(t.getFullYear(), t.getMonth(), 1);
      } else if (b.dataset.tp) {
        const ds = b.dataset.tp;
        if (st.pick === 'first' || ds < st.date) { st.date = ds; if (st.endDate && st.endDate < ds) st.endDate = ''; st.pick = 'last'; }
        else st.endDate = ds;
        onChange();
      }
      draw();
    };
    draw();
    // Save was pressed before a last day was chosen
    return { needLast() { st.pick = 'last'; draw(); const x = el.querySelector('[data-tpick=last]'); x.classList.add('need'); x.scrollIntoView({ block: 'nearest' }); } };
  }

  const css = document.createElement('style');
  css.textContent = `
.tpick{width:100%;max-width:30em}
.tpends{display:flex;gap:.5em;align-items:center;margin-bottom:.7em}
.tpends button{flex:1;text-align:left;background:var(--soft);border-radius:12px;padding:.5em .85em;font-weight:600;box-shadow:inset 0 0 0 2px transparent}
.tpends button small{display:block;font-size:.75em;font-weight:500;color:var(--mute)}
.tpends button[aria-pressed=true]{box-shadow:inset 0 0 0 2px var(--c)}
.tpends .need{animation:tpneed .4s 2}
@keyframes tpneed{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
.tpn{flex:none;min-width:3.6em;text-align:right;color:var(--mute);font-weight:600;font-size:.9em}
.tphead{display:flex;align-items:center;justify-content:space-between}
.tphead button{width:2.75em;height:2.75em;display:grid;place-items:center;border-radius:50%;background:var(--soft)}
.tpgrid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));row-gap:2px;margin-top:.3em}
.tpw{text-align:center;font-size:.75em;font-weight:600;color:var(--mute);padding:.2em 0}
.tpd{position:relative;height:2.45em;display:grid;place-items:center}
.tpd b{position:relative;width:2.3em;height:2.3em;display:grid;place-items:center;border-radius:50%;font-weight:500}
.tpd.out b{opacity:.35}
.tpd.now b{font-weight:800;box-shadow:inset 0 0 0 1.5px var(--line)}
.tpd.in::before{content:"";position:absolute;inset:.075em 0;background:color-mix(in srgb,var(--c) 24%,transparent)}
.tpd.a::before{left:calc(50% - 1.15em);border-radius:99px 0 0 99px}
.tpd.z::before{right:calc(50% - 1.15em);border-radius:0 99px 99px 0}
.tpd.a.z::before{border-radius:99px}
.tpd.a b,.tpd.z b{background:var(--c);color:#fff;font-weight:700;opacity:1}`;
  document.head.appendChild(css);
  window.Trips = { isTrip, dayNo, range, count, segments, picker };
})();
