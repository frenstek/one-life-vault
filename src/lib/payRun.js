// Pay run: every worker's hours and pay for a fortnight, from the roster (with its changes) checked against the progress notes.
// Built 22 Dec 2026 after a night of checking staff invoices by hand (Gurpreet's total, Navdeep's 2 / 4 / 8 Dec lines).
// Pure functions only, so scripts can run the same maths as the page.

export const PAY_ANCHOR = '2026-11-16'; // a Monday that starts a pay fortnight (16-29 Nov, 30 Nov-13 Dec, 14-27 Dec ...)

// Victorian public holidays
export const VIC_PUBLIC_HOLIDAYS = {
  '2026-01-01': "New Year's Day", '2026-01-26': 'Australia Day', '2026-03-09': 'Labour Day', '2026-04-03': 'Good Friday',
  '2026-04-04': 'Easter Saturday', '2026-04-05': 'Easter Sunday', '2026-04-06': 'Easter Monday', '2026-04-25': 'Anzac Day',
  '2026-06-08': "King's Birthday", '2026-09-25': 'AFL Grand Final Friday', '2026-11-03': 'Melbourne Cup',
  '2026-12-25': 'Christmas Day', '2026-12-26': 'Boxing Day', '2026-12-28': 'Boxing Day (additional day)',
  '2027-01-01': "New Year's Day", '2027-01-26': 'Australia Day', '2027-03-08': 'Labour Day', '2027-03-26': 'Good Friday',
  '2027-03-27': 'Easter Saturday', '2027-03-28': 'Easter Sunday', '2027-03-29': 'Easter Monday', '2027-04-25': 'Anzac Day',
  '2027-06-14': "King's Birthday", '2027-11-02': 'Melbourne Cup', '2027-12-25': 'Christmas Day', '2027-12-26': 'Boxing Day',
  '2027-12-27': 'Christmas Day (additional day)', '2027-12-28': 'Boxing Day (additional day)',
};

// ABN rates as paid on contractor invoices (Payroll Details overrides per worker)
export const ABN_DEFAULT = { weekday: 42, saturday: 50, sunday: 60, ph: 80, sleepover: 160 };

export const addDays = (d, n) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
export const dayName = (d) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(`${d}T00:00:00Z`).getUTCDay()];
export function fortnightOf(date) {
  const days = Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${PAY_ANCHOR}T00:00:00Z`)) / 864e5);
  return addDays(PAY_ANCHOR, Math.floor(days / 14) * 14);
}
export const lastFortnight = (today) => addDays(fortnightOf(today), -14);

const first = (s) => String(s || '').trim().toLowerCase().split(/\s+/)[0];
const toMin = (t) => { const [h, m] = String(t).split(':').map(Number); return h * 60 + (m || 0); };
const hhmm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export function time12(t) { const m = toMin(t); const h = Math.floor(m / 60) % 24; const mm = m % 60; return `${h % 12 || 12}${mm ? `:${String(mm).padStart(2, '0')}` : ''} ${h < 12 ? 'am' : 'pm'}`; }
/** "7:00am - 1:00pm" -> ['07:00','13:00'] or null */
export function parseShiftText(s) {
  const m = String(s || '').match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)\s*[-–to]+\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i);
  if (!m) return null;
  const c = (h, mm, ap) => { let x = Number(h) % 12; if (/pm/i.test(ap)) x += 12; return x * 60 + Number(mm || 0); };
  return [hhmm(c(m[1], m[2], m[3])), hhmm(c(m[4], m[5], m[6]))];
}

/** Split a shift into pay buckets in 15-minute steps. 10 pm-6 am inside a shift that runs past midnight is the sleepover. */
export function splitShift(date, start, end) {
  const s = toMin(start); let e = toMin(end); if (e <= s) e += 1440;
  const out = { ordinary: 0, evening: 0, saturday: 0, sunday: 0, ph: 0, sleepover: 0, earlyStart: s < 360, hours: 0 };
  let night = false;
  for (let t = s; t < e; t += 15) {
    const tod = t % 1440;
    if (e > 1440 && (tod >= 1320 || tod < 360)) { night = true; continue; }
    const d = addDays(date, Math.floor(t / 1440)); const w = new Date(`${d}T00:00:00Z`).getUTCDay();
    const key = VIC_PUBLIC_HOLIDAYS[d] ? 'ph' : w === 6 ? 'saturday' : w === 0 ? 'sunday' : tod >= 1200 ? 'evening' : 'ordinary';
    out[key] += 0.25; out.hours += 0.25;
  }
  out.sleepover = night ? 1 : 0;
  return out;
}

/** Melbourne wall-clock time as 'YYYY-MM-DDTHH:MM' */
export const melbourneNow = () => new Date().toLocaleString('sv-SE', { timeZone: 'Australia/Melbourne' }).slice(0, 16).replace(' ', 'T');
const flip = (t) => hhmm((toMin(t) + 720) % 1440); // am <-> pm
const spanHours = (s, e) => { let m = toMin(e) - toMin(s); if (m <= 0) m += 1440; return m / 60; };

const SUM_KEYS = ['ordinary', 'evening', 'saturday', 'sunday', 'ph', 'sleepover', 'hours'];

/**
 * @param {object} p
 * @param {string} p.start  Monday of the fortnight
 * @param {Array}  p.roster shift_roster rows (any range covering the fortnight)
 * @param {Array}  p.notes  progress notes (note_date, staff_name, shift, participant_name)
 * @param {Array}  p.payroll payroll_details rows (employment_type, schads_level, abn_rate_*)
 * @param {Array}  p.staff  staff rows (first_name, last_name, position_type)
 */
export function buildPayRun({ start, roster, notes, payroll = [], staff = [], now = melbourneNow() }) {
  const end = addDays(start, 13);
  // a shift can only be missing its notes once it has finished
  const finished = (d, s, e) => `${toMin(e) <= toMin(s) ? addDays(d, 1) : d}T${e}` <= now;
  const inRange = (d) => d >= start && d <= end;
  const rows = roster.filter((r) => r.staff_id && r.status !== 'cancelled' && !String(r.notes || '').startsWith('AVAIL') && !String(r.notes || '').startsWith('UNAVAIL') && inRange(r.shift_date));
  const rosterKept = rows.length >= 20; // the vault roster wasn't kept before ~30 Nov 2026; then the notes are the record
  const changes = roster.filter((r) => inRange(r.shift_date) && r.staff_id && !String(r.notes || '').startsWith('AVAIL') && (r.notes || r.status === 'cancelled'));

  // one key per person: notes sometimes misspell a name ('Sukhsimra'), so match on the known first names
  const known = [...new Set([...rows.map((r) => first(r.staff_name)), ...staff.map((x) => first(x.first_name)), ...payroll.map((x) => first(x.staff_name))].filter(Boolean))];
  const canon = (name) => { const k = first(name); if (known.includes(k)) return k; const hit = known.find((x) => x.length >= 5 && k.length >= 5 && (x.startsWith(k) || k.startsWith(x))); return hit || k; };
  // notes by worker + date
  const noteMap = {};
  for (const n of notes) {
    if (!inRange(n.note_date)) continue;
    const k = canon(n.staff_name); if (!k) continue;
    const t = parseShiftText(n.shift); // blank shift time: flagged, never guessed from the note text
    ((noteMap[k] ||= {})[n.note_date] ||= []).push({ times: t, name: String(n.staff_name).trim(), who: String(n.participant_name || '').split(' ')[0], written: n.created_at });
  }

  const workers = {};
  const W = (name) => {
    const k = canon(name);
    if (!workers[k]) {
      const pr = payroll.find((p) => first(p.staff_name) === k && p.status !== 'inactive');
      const st = staff.find((s) => first(s.first_name) === k);
      const type = pr?.employment_type || (st?.position_type === 'Contract' ? 'abn' : st ? 'tfn' : 'abn');
      const rates = {
        weekday: Number(pr?.abn_rate_weekday) || ABN_DEFAULT.weekday, saturday: Number(pr?.abn_rate_saturday) || ABN_DEFAULT.saturday,
        sunday: Number(pr?.abn_rate_sunday) || ABN_DEFAULT.sunday, ph: Number(pr?.abn_rate_public_holiday) || ABN_DEFAULT.ph,
        sleepover: Number(pr?.abn_sleepover || pr?.abn_inactive_overnight) || ABN_DEFAULT.sleepover,
      };
      workers[k] = { key: k, name, type, level: pr?.schads_level || '', rates, hasPayroll: !!pr, shifts: [], totals: Object.fromEntries(SUM_KEYS.map((x) => [x, 0])), pay: 0, issues: [] };
    }
    if (name.length > workers[k].name.length) workers[k].name = name;
    return workers[k];
  };

  const issues = [];
  const used = new Set(); // notes matched to a roster shift: `${worker}|${date}|${start}-${end}`
  for (const r of rows.sort((a, b) => (a.shift_date + a.start_time).localeCompare(b.shift_date + b.start_time))) {
    const w = W(r.staff_name); const s = r.start_time.slice(0, 5); const e = r.end_time.slice(0, 5);
    const day = noteMap[w.key]?.[r.shift_date] || [];
    let status = 'match';
    if (!day.length) status = finished(r.shift_date, s, e) ? 'no-notes' : 'upcoming';
    else if (!day.some((n) => n.times && n.times[0] === s && n.times[1] === e)) status = day.every((n) => !n.times) ? 'notes-no-times' : 'times-differ';
    day.forEach((n) => { if (n.times && n.times[0] === s && n.times[1] === e) used.add(`${w.key}|${r.shift_date}|${s}-${e}`); });
    if (status !== 'match' && status !== 'notes-no-times' && day.length) day.forEach((n) => n.times && used.add(`${w.key}|${r.shift_date}|${n.times[0]}-${n.times[1]}`));
    w.shifts.push({ date: r.shift_date, start: s, end: e, source: 'roster', change: r.notes || '', status, noteTimes: [...new Set(day.filter((n) => n.times).map((n) => n.times.join('-')))], split: splitShift(r.shift_date, s, e) });
  }
  // notes with no roster shift: add them (when the roster wasn't kept that's the only record)
  for (const [k, byDay] of Object.entries(noteMap)) {
    for (const [d, list] of Object.entries(byDay)) {
      for (const t of [...new Set(list.filter((n) => n.times).map((n) => n.times.join('-')))]) {
        const [s, e] = t.split('-');
        if (used.has(`${k}|${d}|${t}`)) continue;
        const nm = list.find((n) => /[A-Z]/.test(n.name))?.name || list[0].name; const w = workers[k] || W(nm.charAt(0).toUpperCase() + nm.slice(1));
        const label = `${w.name.split(' ')[0]}, ${dayName(d)} ${d.slice(8)}/${d.slice(5, 7)}`; const said = `${time12(s)}-${time12(e)}`;
        // am/pm typed wrong on one note ('10pm-5:30pm' for a 10am-5:30pm shift): never count it as a second shift
        const typo = w.shifts.find((x) => x.source === 'roster' && x.date === d && ((x.start === flip(s) && x.end === e) || (x.start === s && x.end === flip(e))));
        if (typo) { w.issues.push(`${label}: one note says ${said}, which looks like am/pm typed wrong. Paid as rostered, ${time12(typo.start)}-${time12(typo.end)}.`); continue; }
        if (spanHours(s, e) > 16) { w.issues.push(`${label}: a note says ${said}, too long to be right, so it isn't counted. Check the hours.`); continue; }
        const a0 = Date.parse(`${d}T${s}:00Z`); let b0 = Date.parse(`${d}T${e}:00Z`); if (b0 <= a0) b0 += 864e5;
        const over = w.shifts.find((x) => { const a = Date.parse(`${x.date}T${x.start}:00Z`); let b = Date.parse(`${x.date}T${x.end}:00Z`); if (b <= a) b += 864e5; return a0 < b && a < b0; });
        if (over) { if (!over.noteTimes.includes(t)) over.noteTimes.push(t); if (over.status === 'match') over.status = 'notes-vary'; continue; }
        w.shifts.push({ date: d, start: s, end: e, source: 'notes', change: '', status: rosterKept ? 'not-on-roster' : 'notes-only', noteTimes: [t], split: splitShift(d, s, e) });
      }
    }
  }

  // swapped shift: one worker is rostered with no notes, another wrote notes for the same times. Pay it once, to who wrote the notes.
  for (const w of Object.values(workers)) for (const x of w.shifts.filter((y) => y.status === 'not-on-roster')) {
    for (const o of Object.values(workers)) {
      const hit = o !== w && o.shifts.find((y) => y.status === 'no-notes' && y.date === x.date && y.start === x.start && y.end === x.end);
      if (!hit) continue;
      hit.status = 'covered'; hit.coveredBy = w.name.split(' ')[0]; x.status = 'swapped';
      w.issues.push(`${dayName(x.date)} ${x.date.slice(8)}/${x.date.slice(5, 7)} ${time12(x.start)}-${time12(x.end)}: ${o.name.split(' ')[0]} is on the roster but ${w.name.split(' ')[0]} wrote the notes. Counted for ${w.name.split(' ')[0]} only. Fix the roster if that's right.`);
      break;
    }
  }

  for (const [k, byDay] of Object.entries(noteMap)) for (const [d, list] of Object.entries(byDay)) {
    if (list.every((n) => !n.times) && !(workers[k]?.shifts || []).some((x) => x.date === d)) {
      const w = workers[k] || W(list[0].name);
      w.issues.push(`${w.name.split(' ')[0]}, ${dayName(d)} ${d.slice(8)}/${d.slice(5, 7)}: notes written but with no shift time, so this day isn't counted. Check the hours.`);
    }
  }
  for (const w of Object.values(workers)) {
    w.shifts.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
    for (const x of w.shifts) {
      if (x.status === 'covered') { x.pay = 0; continue; }
      SUM_KEYS.forEach((k) => { w.totals[k] += x.split[k]; });
      const r = w.rates; const sp = x.split;
      x.pay = (sp.ordinary + sp.evening) * r.weekday + sp.saturday * r.saturday + sp.sunday * r.sunday + sp.ph * r.ph + sp.sleepover * r.sleepover;
      w.pay += x.pay;
      const label = `${w.name.split(' ')[0]}, ${dayName(x.date)} ${x.date.slice(8)}/${x.date.slice(5, 7)} ${time12(x.start)}-${time12(x.end)}`;
      if (x.status === 'no-notes') w.issues.push(`${label}: on the roster but no progress notes from ${w.name.split(' ')[0]} that day. Check who worked it.`);
      if (x.status === 'times-differ') w.issues.push(`${label}: notes say ${x.noteTimes.map((t) => t.split('-').map(time12).join('-')).join(', ')}. Check which is right.`);
      if (x.status === 'notes-vary') w.issues.push(`${label}: notes also say ${x.noteTimes.filter((t) => t !== `${x.start}-${x.end}`).map((t) => t.split('-').map(time12).join('-')).join(', ')}. Paid as rostered.`);
      if (x.status === 'not-on-roster') w.issues.push(`${label}: in the notes but not on the roster. Add it to the roster if it was worked.`);
      if (x.split.earlyStart && x.split.sleepover === 0 && w.type === 'tfn') w.issues.push(`${label}: starts before 6 am, so night rates may apply.`);
    }
    // overlaps for the same worker
    const iv = w.shifts.filter((x) => x.status !== 'covered').map((x) => { const a = Date.parse(`${x.date}T${x.start}:00Z`); let b = Date.parse(`${x.date}T${x.end}:00Z`); if (b <= a) b += 864e5; return [a, b, x]; }).sort((p, q) => p[0] - q[0]);
    for (let i = 0; i + 1 < iv.length; i++) {
      if (iv[i + 1][0] < iv[i][1]) w.issues.push(`${w.name.split(' ')[0]}: two shifts overlap on ${dayName(iv[i + 1][2].date)} ${iv[i + 1][2].date.slice(8)}/${iv[i + 1][2].date.slice(5, 7)}. Pay those hours once.`);
    }
    w.pay = Math.round(w.pay * 100) / 100;
    issues.push(...w.issues);
  }
  const list = Object.values(workers).sort((a, b) => a.name.localeCompare(b.name));
  return {
    start, end, rosterKept, changes, upcoming: list.reduce((n, w) => n + w.shifts.filter((x) => x.status === 'upcoming').length, 0),
    abn: list.filter((w) => w.type === 'abn'), tfn: list.filter((w) => w.type !== 'abn'),
    issues, holidays: Object.entries(VIC_PUBLIC_HOLIDAYS).filter(([d]) => inRange(d)),
  };
}
