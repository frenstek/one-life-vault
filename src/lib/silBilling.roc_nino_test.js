// SIL billing for the Epping house (John and Nino), worked out from the roster as worked.
//
// Rule agreed with Kevin on 7 Dec 2026: every worker on the roster is billed ONCE, to the person they were with.
//   - one worker, both home, 7-9 am ............ Nino 1:1 (his funded hours), John not billed
//   - one worker, both home, John's 1:1 time ..... John 1:1, Nino not billed
//   - one worker, both home, 8-10 pm ............. both shared (showers and bedtime for both)
//   - one worker, both home, otherwise ........... both shared
//   - two workers, both home ..................... one each (John 1:1 or shared, Nino 1:1 or shared)
//   - John's 2:1 time, two workers his ........... John 2:1, Nino not billed in that time
//   - one of them out ............................ the one at home has the workers: John 1:1 (shared 6-9 am), Nino 1:1 only 7-9 am
//   - nobody on, or nobody home .................. nothing
//   - 10 pm to 6 am .............................. one sleepover per person home (shared; 1:1 when John is alone)
// It never bills more workers than were on, and never above what each person may be billed at that time.

const DAY = 1440;
const SLEEP_FROM = 22 * 60; // sleepover 10 pm to 6 am
const SLEEP_TO = 6 * 60;

// Victorian public holidays (check each year)
export const PUBLIC_HOLIDAYS = {
  '2026-12-25': 'Christmas Day',
  '2026-12-26': 'Boxing Day',
  '2026-12-28': 'Boxing Day (additional day)',
  '2027-01-01': "New Year's Day",
  '2027-01-26': 'Australia Day',
  '2027-03-08': 'Labour Day',
  '2027-03-26': 'Good Friday',
  '2027-03-27': 'Easter Saturday',
  '2027-03-28': 'Easter Sunday',
  '2027-03-29': 'Easter Monday',
  '2027-04-25': 'Anzac Day',
  '2027-06-14': "King's Birthday",
};

// Price per worker-hour at 1:1, and the shared (1:3) price, as on the invoices already sent.
export const PEOPLE = {
  John: {
    fullName: 'John Eric Ross',
    prefix: 'DISTINCT-ROSJR-',
    weeklyBudget: 9289.38, // plan from 11 Nov 2026: SIL regular $483,047.80 a year
    // 13 Dec 2026 (Kevin: bill to what the NDIS thinks is right): 1:1 capped at the Northern Health MDT report
    // (23 Dec 2025, the basis given to the NDIA for IPML0346): 3.5 h a day = 24.5 h a week. Past the cap = 1:3.
    oneToOneCap: 24.5,
    twoToOneCap: 42, // same report: 6 h 2:1 a day. Past the cap, 2:1 time drops to 1:1 (if room) or 1:3.
    // 10 Dec 2026: Distinctability (Soren): "Assistance with Daily Life codes have been used instead of Home and Living
    // codes". John's SIL sits in his Home and Living budget, so he is billed on the same SIL items and price limits as
    // Nino. Was 01_400-01_404_0104_1_1 at 79.60 / 87.70 / 112.01 / 144.42 / 176.84 (1:1) on every invoice to 028.
    rates: {
      weekday: { code: '01_801_0138_1_1', one: 73.58, shared: 24.53 },
      evening: { code: '01_802_0138_1_1', one: 81.07, shared: 27.02 },
      saturday: { code: '01_804_0138_1_1', one: 103.54, shared: 34.51 },
      sunday: { code: '01_805_0138_1_1', one: 133.5, shared: 44.5 },
      holiday: { code: '01_806_0138_1_1', one: 163.46, shared: 54.49 },
      sleepover: { code: '01_832_0138_1_1', one: 311.79, shared: 103.93 },
    },
  },
  Nino: {
    fullName: 'Antonino Fiorito',
    prefix: 'AF-INV-',
    weeklyBudget: 4236.57, // SIL $220,301.48 a year (Home and Living letter 1 Jun 2026)
    oneToOneCap: 14, // hours a week of individual support (same letter)
    rates: {
      weekday: { code: '01_801_0138_1_1', one: 73.58, shared: 24.53 },
      evening: { code: '01_802_0138_1_1', one: 81.07, shared: 27.02 },
      saturday: { code: '01_804_0138_1_1', one: 103.54, shared: 34.51 },
      sunday: { code: '01_805_0138_1_1', one: 133.5, shared: 44.5 },
      holiday: { code: '01_806_0138_1_1', one: 163.46, shared: 54.49 },
      sleepover: { code: '01_832_0138_1_1', one: 103.93, shared: 103.93 }, // only the shared sleepover is in his agreement
    },
  },
};
export const HOUSE = ['John', 'Nino'];

// ─── small helpers ───────────────────────────────────────────────────────────
const mins = (t) => { const [h, m] = String(t || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
export const addDays = (d, n) => { const x = new Date(`${d}T00:00:00`); x.setDate(x.getDate() + n); return x.toLocaleDateString('en-CA'); };
const weekday = (d) => new Date(`${d}T00:00:00`).getDay(); // 0 Sun .. 6 Sat
const round2 = (n) => Math.round(n * 100) / 100;
export const fmtTime = (m) => {
  const mm = ((m % DAY) + DAY) % DAY;
  const h = Math.floor(mm / 60); const min = mm % 60;
  return `${h % 12 || 12}:${String(min).padStart(2, '0')}${h < 12 ? 'AM' : 'PM'}`;
};
const nameOf = (s) => (s.staff_name || '').trim();
const isLabelRow = (s) => !s.staff_id && (/^out: /i.test(nameOf(s)) || /^day label$/i.test(nameOf(s)));
const isNoService = (s) => !s.staff_id && /^no service$/i.test(nameOf(s));
const isOpen = (s) => !s.staff_id && /^open shift$/i.test(nameOf(s));
const isMarker = (s) => s.status === 'cancelled';
const isWorker = (s) => !isMarker(s) && !isLabelRow(s) && !isNoService(s) && !isOpen(s);
function lengthOf(s) { const a = mins(s.start_time); let b = mins(s.end_time); if (b <= a) b += DAY; return b - a; }
// absolute minutes from the Monday 00:00 of the week
const absStart = (s, monday) => ((new Date(`${s.shift_date}T00:00:00`) - new Date(`${monday}T00:00:00`)) / 60000) + mins(s.start_time);

function bandFor(date, minuteOfDay) {
  if (PUBLIC_HOLIDAYS[date]) return 'holiday';
  const wd = weekday(date);
  if (wd === 6) return 'saturday';
  if (wd === 0) return 'sunday';
  return minuteOfDay >= 20 * 60 ? 'evening' : 'weekday';
}
const dayTag = (band) => ({ weekday: 'Mon-Fri', evening: 'Mon-Fri', saturday: 'Sat', sunday: 'Sun', holiday: 'Public Holiday' }[band]);

// What each person may be billed at a given time if a worker is theirs
// 2:1 only for the hour he gets home from dialysis and 12-1 pm on a weekday he is not at dialysis
function johnWant(m, dialysisReturn, middayTwo, dialDay) {
  // TEST 22 Dec 2026: exactly the Roster of Care OLF-ROC-JR-001 (sent to Marcela 22 Dec)
  if (dialDay) {
    if (m >= 10.5 * 60 && m < 12.5 * 60) return '2:1';
    if (m >= 12.5 * 60 && m < 13.5 * 60) return '1:1';
    if (m >= 13.5 * 60 && m < 14.5 * 60) return '2:1';
    if (m >= 19.5 * 60 && m < 20 * 60) return '1:1';
    if (m >= 20 * 60 && m < 22 * 60) return '2:1';
    return 'shared';
  }
  if (m >= 10 * 60 && m < 12 * 60) return '2:1';
  if (m >= 12 * 60 && m < 13 * 60) return '1:1';
  if (m >= 21 * 60 && m < 22 * 60) return '2:1';
  return 'shared';
}
const ninoWant = (m) => (m >= 7 * 60 && m < 9 * 60 ? '1:1' : 'shared');

/**
 * Work out the week's billing.
 * @param {Array} rows  shift_roster rows from the Sunday before the week to the Sunday of the week
 * @param {string} monday 'YYYY-MM-DD'
 * @param {{apportion?: boolean}} [opts] apportion: the NDIA (CRT IPML0346, 16 Dec 2026) method - when ONE worker supports
 *   both residents at the shared ratio, the hours are split equally between them instead of billed in full to each.
 */
export function buildWeek(rows, monday, opts = {}) {
  const APPORTION = !!opts.apportion;
  const weekEnd = addDays(monday, 6);
  const warnings = [];
  const blockers = []; // these stop the PDF being made
  const info = [];

  // workers and outs as absolute intervals (minutes from Monday 00:00); the Sunday before is included for its night shift
  const workers = [];
  const outs = { John: [], Nino: [] };
  const dayLabels = {};
  for (const s of rows) {
    if (isMarker(s)) continue;
    const a = absStart(s, monday);
    const iv = [a, a + lengthOf(s)];
    if (/^day label$/i.test(nameOf(s)) && !s.staff_id) { (dayLabels[s.shift_date] ||= []).push(s.notes || ''); continue; }
    const out = nameOf(s).match(/^out:\s*(.+)$/i);
    if (out && !s.staff_id) {
      const who = out[1].trim();
      const list = /^(both|everyone|all)$/i.test(who) ? HOUSE : HOUSE.filter((h) => h.toLowerCase() === who.toLowerCase());
      list.forEach((h) => outs[h].push({ iv, note: s.notes || '', date: s.shift_date, raw: s }));
      continue;
    }
    if (isOpen(s) && s.shift_date >= monday && s.shift_date <= weekEnd) warnings.push(`${s.shift_date}: an open shift ${fmtTime(mins(s.start_time))} to ${fmtTime(mins(s.end_time))} is still on the roster. It is not billed.`);
    if (!isWorker(s)) continue;
    workers.push({ iv, name: nameOf(s), sleepover: s.shift_type === 'sleepover' });
  }

  // dialysis days need John's real times
  for (let i = 0; i < 7; i++) {
    const d = addDays(monday, i);
    const isDialysis = (dayLabels[d] || []).some((t) => /dialysis/i.test(t) && !/normal day/i.test(t));
    const johnOut = outs.John.filter((o) => o.date === d);
    if (isDialysis && johnOut.length === 0) blockers.push(`${d}: marked as a dialysis day but there is no "Out: John" label, so John is counted as home all day. Add the time he was collected and got back.`);
    johnOut.forEach((o) => { if (/change to the real/i.test(o.note)) blockers.push(`${d}: John's dialysis label still has the planned times (${fmtTime(mins(o.raw.start_time))} to ${fmtTime(mins(o.raw.end_time))}). Change it to when he was really collected and got back.`); });
  }

  const outAt = (who, t) => outs[who].some((o) => o.iv[0] <= t && t < o.iv[1]);
  const onAt = (t) => workers.filter((w) => w.iv[0] <= t && t < w.iv[1]);
  // the hour after John gets home from dialysis (a "Dialysis" out that ends between 5 pm and 10 pm)
  const returns = outs.John.filter((o) => /dialysis/i.test(o.note)).map((o) => o.iv[1]).filter((e) => { const m = ((e % DAY) + DAY) % DAY; return m >= 17 * 60 && m <= 22 * 60; });
  const isReturnHour = (t) => returns.some((e) => t >= e && t < e + 60);

  // cut points: every 15 minutes is enough for the roster's times, but use exact change points
  const cuts = new Set();
  for (let d = 0; d < 7; d++) {
    const base = d * DAY;
    [SLEEP_TO, 7 * 60, 9 * 60, 12 * 60, 13 * 60, 17 * 60, 20 * 60, SLEEP_FROM].forEach((m) => cuts.add(base + m));
  }
  const inWeek = (t) => t >= 0 && t < 7 * DAY;
  workers.forEach((w) => w.iv.forEach((t) => inWeek(t) && cuts.add(t)));
  HOUSE.forEach((h) => outs[h].forEach((o) => o.iv.forEach((t) => inWeek(t) && cuts.add(t))));
  returns.forEach((e) => [e, e + 60].forEach((t) => inWeek(t) && cuts.add(t)));
  const pts = [...cuts].filter(inWeek).sort((x, y) => x - y);
  pts.push(7 * DAY);

  // pieces: { who, date, from, to (minute of day), ratio, band }
  const pieces = [];
  const ninoOneUsed = { min: 0 };
  const johnOneUsed = { min: 0 };
  const johnTwoUsed = { min: 0 };
  const gapsHome = [];
  let workerMinutesOn = 0;
  let workerMinutesBilled = 0;

  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]; const b = pts[i + 1];
    if (b <= a) continue;
    const dayIdx = Math.floor(a / DAY);
    const date = addDays(monday, dayIdx);
    const m = a - dayIdx * DAY;
    if (m < SLEEP_TO || m >= SLEEP_FROM) continue; // sleepover time is billed per night below
    const len = b - a;
    const W = onAt(a).length;
    const jHome = !outAt('John', a);
    const nHome = !outAt('Nino', a);
    workerMinutesOn += W * len;
    if (!jHome && !nHome) continue;
    if (W === 0) { gapsHome.push({ date, from: m, to: m + len, who: [jHome && 'John', nHome && 'Nino'].filter(Boolean) }); continue; }

    const middayTwo = weekday(date) >= 1 && weekday(date) <= 5 && !PUBLIC_HOLIDAYS[date] && !outs.John.some((o) => o.date === date);
    const jw = jHome ? johnWant(m, isReturnHour(a), middayTwo, outs.John.some((o) => o.date === date)) : null;
    let nw = nHome ? ninoWant(m) : null;
    if (nw === '1:1' && PEOPLE.Nino.oneToOneCap != null && ninoOneUsed.min + len > PEOPLE.Nino.oneToOneCap * 60) nw = 'shared';

    let J = null; let N = null; // what gets billed: '2:1' | '1:1' | 'shared' | null
    if (jHome && !nHome) {
      // alone in the house the worker is his: 1:1 except the early morning (6-9 am), which stays shared
      J = jw === '2:1' ? (W >= 2 ? '2:1' : '1:1') : (jw === 'shared' && m >= 9 * 60 ? '1:1' : jw);
    } else if (nHome && !jHome) {
      N = nw;
    } else if (W === 1) {
      const evening = m >= 20 * 60 && m < 22 * 60;
      if (evening) { J = 'shared'; N = 'shared'; }
      else if (nw === '1:1') { N = '1:1'; }
      else if (jw === '1:1' || jw === '2:1') { J = '1:1'; }
      else { J = 'shared'; N = 'shared'; }
    } else { // two or more workers, both home
      if (jw === '2:1') {
        // TEST 22 Dec 2026 (Kevin: 'has to match with nino', 'nothing to be questioned'): with Nino home, John 2:1 only if a 3rd worker is on for Nino;
        // with only 2 workers John gets 1:1 and the other worker is with Nino.
        if (W >= 3) { J = '2:1'; N = nw; } else { J = '1:1'; N = nw === '1:1' ? '1:1' : 'shared'; }
      } else {
        J = jw; N = nw;
      }
    }

    if (J === '2:1' && PEOPLE.John.twoToOneCap != null && johnTwoUsed.min + len > PEOPLE.John.twoToOneCap * 60) J = '1:1';
    if (J === '1:1' && PEOPLE.John.oneToOneCap != null && johnOneUsed.min + len > PEOPLE.John.oneToOneCap * 60) J = 'shared';

    const workersUsed = (J === '2:1' ? 2 : J === '1:1' ? 1 : 0) + (N === '1:1' ? 1 : 0) + ((J === 'shared' || N === 'shared') ? 1 : 0);
    if (workersUsed > W) throw new Error(`Internal check failed on ${date} at ${fmtTime(m)}: ${workersUsed} workers billed, ${W} on`);
    workerMinutesBilled += workersUsed * len;
    if (N === '1:1') ninoOneUsed.min += len;
    if (J === '1:1') johnOneUsed.min += len;
    if (J === '2:1') johnTwoUsed.min += len;
    const split = APPORTION && W === 1 && J === 'shared' && N === 'shared';
    if (J) pieces.push({ who: 'John', date, from: m, to: m + len, ratio: J, band: bandFor(date, m), split: split && J === 'shared' });
    if (N) pieces.push({ who: 'Nino', date, from: m, to: m + len, ratio: N, band: bandFor(date, m), split: split && N === 'shared' });
  }

  // sleepovers: a worker on through most of 10 pm-6 am, and who is home that night
  const nights = [];
  for (let d = 0; d < 7; d++) {
    const date = addDays(monday, d);
    const from = d * DAY + SLEEP_FROM; const to = (d + 1) * DAY + SLEEP_TO;
    const sleeper = workers.some((w) => w.iv[0] <= from + 60 && w.iv[1] >= to - 60);
    const mid = from + 120; // midnight-ish: who is home overnight
    const home = HOUSE.filter((h) => !outAt(h, mid) && !outAt(h, from + 30));
    if (!home.length) continue;
    if (!sleeper) { warnings.push(`${date}: nobody is rostered overnight but ${home.join(' and ')} ${home.length > 1 ? 'are' : 'is'} home. No sleepover is billed.`); continue; }
    for (const h of home) nights.push({ who: h, date, ratio: home.length === 1 && h === 'John' ? '1:1' : 'shared' });
  }

  gapsHome.forEach((g) => warnings.push(`${g.date}: no worker on ${fmtTime(g.from)} to ${fmtTime(g.to)} while ${g.who.join(' and ')} ${g.who.length > 1 ? 'are' : 'is'} home. Nothing is billed for that time.`));

  // merge pieces into invoice lines
  const invoices = {};
  for (const who of HOUSE) {
    const P = PEOPLE[who];
    const mine = pieces.filter((p) => p.who === who).sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : x.from - y.from));
    const merged = [];
    for (const p of mine) {
      const last = merged[merged.length - 1];
      if (last && last.date === p.date && last.to === p.from && last.ratio === p.ratio && last.band === p.band && !!last.split === !!p.split) last.to = p.to;
      else merged.push({ ...p });
    }
    const lines = [];
    for (const p of merged) {
      const r = P.rates[p.band];
      const hours = round2((p.to - p.from) / 60);
      const unit = p.ratio === 'shared' ? r.shared : r.one;
      const label = p.from < 12 * 60 ? 'Morning' : p.from < 20 * 60 ? 'Afternoon' : 'Evening';
      const ratioText = p.ratio === 'shared' ? '1:3' : p.ratio;
      const qty = p.split ? round2(hours / 2) : hours;
      const hoursText = p.split ? `${qty} Hours: ${hours} hours shared equally with 1 other participant` : `${hours} Hours`;
      const desc = `${longDate(p.date)} - ${label} Service ${fmtTime(p.from)} - ${fmtTime(p.to)} (${dayTag(p.band)}) (${ratioText} Support) (${hoursText}) [${r.code}]`;
      const copies = p.ratio === '2:1' ? 2 : 1;
      for (let c = 0; c < copies; c++) lines.push({ date: p.date, from: p.from, to: p.to, ratio: ratioText, code: r.code, description: desc + (APPORTION && p.ratio === '2:1' ? ` (worker ${c + 1} of 2)` : ''), qty, unit, total: round2(qty * unit), split: !!p.split });
    }
    for (const n of nights.filter((x) => x.who === who)) {
      const r = P.rates.sleepover;
      const unit = n.ratio === '1:1' ? r.one : r.shared;
      lines.push({ date: n.date, from: SLEEP_FROM, to: SLEEP_TO, ratio: n.ratio === '1:1' ? '1:1' : '1:3', code: r.code, description: `${longDate(n.date)} - Sleepover 10:00PM - 6:00AM (${dayTag(bandFor(n.date, 0))}) (${n.ratio === '1:1' ? '1:1' : '1:3'} Support) (8 Hours) [${r.code}]`, qty: 1, unit, total: round2(unit), sleepover: true });
    }
    lines.sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : (x.sleepover ? 1 : 0) - (y.sleepover ? 1 : 0) || x.from - y.from));
    const total = round2(lines.reduce((t, l) => t + l.total, 0));
    const hoursBy = {};
    lines.filter((l) => !l.sleepover).forEach((l) => { hoursBy[l.ratio] = round2((hoursBy[l.ratio] || 0) + l.qty); });
    invoices[who] = { who, lines, total, hoursBy, sleepovers: lines.filter((l) => l.sleepover).length };
    if (P.weeklyBudget && total > P.weeklyBudget) info.push(`${who}'s week comes to $${total.toFixed(2)}, above his usual weekly SIL amount of about $${P.weeklyBudget.toFixed(2)}.`);
  }
  const ninoOne = round2(ninoOneUsed.min / 60);
  if (PEOPLE.John.oneToOneCap != null) info.push(`John 1:1 this week: ${round2(johnOneUsed.min / 60)} of ${PEOPLE.John.oneToOneCap} funded hours.`);
  if (PEOPLE.John.twoToOneCap != null) info.push(`John 2:1 this week: ${round2(johnTwoUsed.min / 60)} of ${PEOPLE.John.twoToOneCap} funded hours.`);
  if (PEOPLE.Nino.oneToOneCap != null) info.push(`Nino 1:1 this week: ${ninoOne} of ${PEOPLE.Nino.oneToOneCap} funded hours.`);
  info.push(`Worker-hours on the roster (6 am to 10 pm): ${round2(workerMinutesOn / 60)}. Worker-hours billed: ${round2(workerMinutesBilled / 60)}.`);
  return { monday, sunday: weekEnd, invoices, warnings, blockers, info };
}

export function longDate(d) {
  return new Date(`${d}T00:00:00`).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' });
}
