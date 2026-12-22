/* Natural-language event parser. Free, runs offline, no AI service.
   parseEvent("Dinner with family at 3pm Friday", now, calendars)
   -> { title, date:'YYYY-MM-DD', allDay, start, end (minutes), cal, repeat, found:{...} } */
(function (root) {
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const WORDNUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirty: 30, fifteen: 15, 'forty five': 45, 'forty-five': 45 };
  const DAYRE = '(sun(?:day)?|mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?)';
  const MONRE = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
  const dayIdx = s => DAYS.indexOf(s.slice(0, 3));
  const monIdx = s => MONTHS.indexOf(s.slice(0, 3));

  function to24(h, m, ap, guessPm) {
    h = +h; m = +(m || 0);
    if (ap) { ap = ap[0]; if (ap === 'p' && h < 12) h += 12; if (ap === 'a' && h === 12) h = 0; }
    else if (guessPm && h >= 1 && h <= 7) h += 12;
    return h * 60 + m;
  }

  function parseEvent(text, now, cals) {
    now = now || new Date(); cals = cals || [];
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let s = ' ' + String(text || '').toLowerCase()
      .replace(/(\d)\s*([ap])\.?\s*m\.?/g, '$1 $2m')
      .replace(/[,!?;]/g, ' ')
      .replace(/\s+/g, ' ') + ' ';
    for (const [w, n] of Object.entries(WORDNUM)) {
      s = s.replace(new RegExp(`\\b(at|from|to|until|till) ${w}\\b`, 'g'), `$1 ${n}`)
           .replace(new RegExp(`\\b${w} (am|pm|o'?clock)\\b`, 'g'), `${n} $1`);
    }
    s = s.replace(/(\d) o'?clock/g, '$1');
    const found = {};
    const cut = re => { const m = s.match(re); if (m) s = s.replace(m[0], ' '); return m; };

    // command words
    s = s.replace(/^ (please )?(can you )?(add|schedule|put|create|make|set up|book|new event|remind me to|remind me|i have|we have)( an?)?( event| appointment)?( for)? /, ' ');
    s = s.replace(/ (to|on|in) (the|my|our) calendar /, ' ');

    // calendar
    let cal = null;
    for (const c of cals) {
      const n = c.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const m = cut(new RegExp(` (on|to|in|for)? ?${n}'?s? calendar `)) || cut(new RegExp(` (on|to|in) ${n} `));
      if (m) { cal = c.id; found.cal = c.name; break; }
    }

    // repeat
    let repeat = '', date = null, m;
    if ((m = cut(/ every ?(single )?day | daily /))) repeat = 'daily';
    else if ((m = cut(/ every weekday | on weekdays | weekdays /))) repeat = 'weekdays';
    else if ((m = cut(new RegExp(` every ${DAYRE} `)))) {
      repeat = 'weekly';
      const di = dayIdx(m[1]); const diff = (di - today.getDay() + 7) % 7; date = addDays(today, diff);
    }
    else if ((m = cut(/ every week | weekly /))) repeat = 'weekly';
    else if ((m = cut(/ every month | monthly /))) repeat = 'monthly';
    else if ((m = cut(/ every year | yearly | annually /))) repeat = 'yearly';
    if (repeat) found.repeat = repeat;

    let allDay = !!cut(/ (all day|all-day)( long)? /);

    // dates
    let partOfDay = null;
    if (!date) {
      if ((m = cut(/ (the )?day after tomorrow /))) date = addDays(today, 2);
      else if ((m = cut(/ (tomorrow|tmrw|tmr)( night| morning| afternoon| evening)? /))) {
        date = addDays(today, 1);
        if (m[2]) partOfDay = m[2].trim();
      }
      else if ((m = cut(/ tonight /))) { date = today; partOfDay = 'tonight'; }
      else if ((m = cut(/ (today|this (morning|afternoon|evening)) /))) { date = today; if (m[2]) partOfDay = m[2]; }
      else if ((m = cut(/ in (\d+|a|an|one|two|three) (day|days|week|weeks) /))) {
        const n = { a: 1, an: 1, one: 1, two: 2, three: 3 }[m[1]] || +m[1];
        date = addDays(today, m[2].startsWith('week') ? n * 7 : n);
      }
      else if ((m = cut(new RegExp(` (on )?(the )?(\\d{1,2})(st|nd|rd|th)? (of )?${MONRE}( \\d{4})? `)))) {
        date = new Date(m[7] ? +m[7] : today.getFullYear(), monIdx(m[6]), +m[3]);
        if (!m[7] && date < today) date.setFullYear(date.getFullYear() + 1);
      }
      else if ((m = cut(new RegExp(` (on )?${MONRE}\\.? (\\d{1,2})(st|nd|rd|th)?( \\d{4})? `)))) {
        date = new Date(m[5] ? +m[5] : today.getFullYear(), monIdx(m[2]), +m[3]);
        if (!m[5] && date < today) date.setFullYear(date.getFullYear() + 1);
      }
      else if ((m = cut(/ (on )?(\d{1,2})\/(\d{1,2})(\/(\d{2,4}))? /))) {
        let y = m[5] ? +m[5] : today.getFullYear(); if (y < 100) y += 2000;
        date = new Date(y, +m[2] - 1, +m[3]);
        if (!m[5] && date < today) date.setFullYear(date.getFullYear() + 1);
      }
      else if ((m = cut(new RegExp(` (this |next |on |this coming )?${DAYRE}( night| morning| afternoon| evening)? `)))) {
        const di = dayIdx(m[2]); let diff = (di - today.getDay() + 7) % 7;
        // "next tuesday": if this week's tuesday is still ahead, they mean the one after it
        if ((m[1] || '').trim() === 'next' && (diff === 0 || today.getDay() + diff <= 6)) diff += 7;
        date = addDays(today, diff);
        if (diff === 0) found.sameWeekday = true;
        if (m[3]) partOfDay = m[3].trim();
      }
      else if ((m = cut(/ (on )?the (\d{1,2})(st|nd|rd|th) /))) {
        date = new Date(today.getFullYear(), today.getMonth(), +m[2]);
        if (date < today) date = new Date(today.getFullYear(), today.getMonth() + 1, +m[2]);
      }
      else if ((m = cut(/ next week /))) date = addDays(today, 7);
    }

    // times
    let start = null, end = null, apSaid = false;
    if ((m = cut(/ (from |between )?(\d{1,2})(?::(\d{2}))? ?(am|pm)? ?(-|–|to|until|till|and) ?(\d{1,2})(?::(\d{2}))? ?(am|pm)? /)) && +m[2] <= 12 && +m[6] <= 12) {
      const ap2 = m[8], ap1 = m[4] || (ap2 && +m[2] <= +m[6] ? ap2 : null);
      start = to24(m[2], m[3], ap1, true);
      end = to24(m[6], m[7], ap2 || ap1, true);
      apSaid = !!(m[4] || m[8]);
      if (end <= start && end + 720 > start && end + 720 < 1440) end += 720;
    } else if (m) { s = s + ' ' + m[0]; m = null; }
    if (start === null) {
      if ((m = cut(/ (at |@ |by |around )?(\d{1,2}):(\d{2}) ?(am|pm)? /))) { start = to24(m[2], m[3], m[4], true); apSaid = !!m[4]; }
      else if ((m = cut(/ (at |@ |by |around )?(\d{1,2}) ?(am|pm) /))) { start = to24(m[2], 0, m[3], false); apSaid = true; }
      else if ((m = cut(/ (at |@ |around )(\d{1,2}) /))) start = to24(m[2], 0, null, true);
      else if ((m = cut(/ (at )?noon /))) start = 12 * 60;
      else if ((m = cut(/ at midnight /)) || (!/ midnight \S/.test(s) && (m = cut(/ midnight /)))) start = 0;
      else if ((m = cut(/ in the (morning|afternoon|evening) /))) partOfDay = partOfDay || m[1];
    }
    // "tonight at 8", "friday evening at 7": no am/pm said, but they mean pm
    if (start !== null && !apSaid && start < 720 && start >= 60 && /^(tonight|night|evening|afternoon)$/.test(partOfDay || '')) { start += 720; if (end !== null) end += 720; }
    if (start === null && partOfDay) {
      start = { morning: 9 * 60, afternoon: 14 * 60, evening: 18 * 60, night: 19 * 60, tonight: 19 * 60 }[partOfDay];
    }
    // duration
    if ((m = cut(/ for (an? hour and a half|one and a half hours?|\d+(?:\.\d+)?|an?|half an?|one|two|three|four) ?(hours?|hrs?|h|minutes?|mins?)? /))) {
      let n = m[1];
      let mins;
      if (/and a half/.test(n)) mins = 90;
      else if (/^half/.test(n)) mins = 30;
      else {
        n = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4 }[n] || parseFloat(n);
        mins = /^m/.test(m[2] || '') ? n : n * 60;
      }
      if (start !== null) end = start + mins;
      found.duration = mins;
    }
    if (start !== null) { allDay = false; if (end === null) end = start + 60; if (end <= start) end = 24 * 60 - 1; }
    else allDay = true;
    if (found.sameWeekday && start !== null && start < now.getHours() * 60 + now.getMinutes()) date = addDays(date, 7);
    delete found.sameWeekday;
    if (!date) {
      date = today;
      if (start !== null && start < now.getHours() * 60 + now.getMinutes() - 30) date = addDays(today, 1);
    }

    // title cleanup
    let title = s.replace(/\s+/g, ' ').trim()
      .replace(/^(on|at|for|from|this|next|the|to|and|of)\s+/g, '')
      .replace(/\s+(on|at|for|from|this|next|the|to|and|of|in)$/g, '')
      .replace(/^(on|at|for|this|the)\s+/g, '').trim();
    if (!title) title = 'New event';
    // restore the speaker's capitals (names, places)
    const orig = String(text || '').split(/\s+/);
    title = title.split(' ').map(w => orig.find(o => o.toLowerCase().replace(/[,.!?;]$/, '') === w)?.replace(/[,.!?;]$/, '') || w).join(' ');
    title = title.charAt(0).toUpperCase() + title.slice(1);

    if (!cal) {
      const tl = title.toLowerCase();
      const hit = cals.find(c => new RegExp(`\\b${c.name.toLowerCase()}\\b`).test(tl));
      if (hit) cal = hit.id;
    }
    return { title, date: ymd(date), allDay, start: allDay ? null : start, end: allDay ? null : Math.min(end, 24 * 60 - 1), cal, repeat, found };
  }

  root.parseEvent = parseEvent;
  if (typeof module !== 'undefined') module.exports = { parseEvent };
})(typeof window !== 'undefined' ? window : globalThis);
