import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  fetchRoster,
  createRosterShifts,
  updateRosterShift,
  deleteRosterShift,
  clearRosterRange,
} from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import Modal, { ModalBody, ModalFooter, ButtonPrimary, ButtonSecondary, ButtonDanger, ModalError } from '../ui/Modal';
import { FormInput, FormSelect, FormTextarea, FormRow } from '../ui/FormComponents';
import {
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlinePlus,
  HiOutlineDocumentDuplicate,
  HiOutlineClipboardDocument,
  HiOutlinePrinter,
  HiOutlineExclamationTriangle,
  HiOutlineCalendarDays,
  HiOutlineNoSymbol,
  HiOutlineHandRaised,
  HiOutlineCheckCircle,
} from 'react-icons/hi2';
import { Link } from 'react-router-dom';
import { fetchStaff } from '../../lib/api';

// One roster for the house. Each day is a 24-hour column. Shifts that overlap sit side by
// side, so the hours with two staff are easy to see. "No service" blocks mark hours when
// nobody is needed. "Open shift" blocks are shifts a worker can pick up themselves.
//
// Everything is kept in the shift_roster table:
//   staff shift   staff_id set (or a typed name), status scheduled
//   open shift    no staff_id, staff_name "Open shift"
//   no service    no staff_id, staff_name "No service"
//   can't work    staff_id set, status "cancelled", notes start with "UNAVAILABLE"
//   availability  one row per worker per week on the Monday, status "cancelled",
//                 notes = "AVAILABILITY " + JSON { days: { date: ['m','a','n'] }, note }

const NO_SERVICE = 'No service';
const OPEN = 'Open shift';
const UNAVAILABLE = 'UNAVAILABLE';
const AVAIL = 'AVAILABILITY';
const DAY_LABEL = 'Day label';
const OUT_PREFIX = 'Out: ';
// the two people who live in the house; used to say who is home in each part of the day
const HOUSE = ['John', 'Nino'];
const LABEL_PRESETS = [
  { label: 'Dialysis day', type: 'day', text: 'Dialysis day' },
  { label: 'Nino CP hours', type: 'out', who: 'Nino', text: 'CP hours', start: '09:00', end: '16:00' },
  { label: 'John at dialysis', type: 'out', who: 'John', text: 'Dialysis', start: '14:30', end: '19:30' },
  { label: 'Nino at his mum\'s', type: 'out', who: 'Nino', text: 'At his mum\'s', start: '13:00', end: '16:00' },
];
const OUT_COLOUR = { Nino: 'bg-fuchsia-500', John: 'bg-orange-500' };
const SLOTS = [
  { id: 'm', label: 'Morning', hours: '7am to 2:30pm' },
  { id: 'a', label: 'Afternoon', hours: '2pm to 10pm' },
  { id: 'n', label: 'Night', hours: '7pm to 8am' },
];
const HOUR_PX = 30;
const DAY_MIN = 1440;

// The times the house actually runs on (from the weekly roster sent to the team)
const PRESETS = [
  { label: 'Morning', start: '07:00', end: '13:00' },
  { label: 'Midday', start: '10:00', end: '16:00' },
  { label: 'Afternoon', start: '16:00', end: '22:00' },
  { label: 'Night', start: '21:00', end: '08:00', sleepover: true },
  { label: 'Dialysis morning', start: '08:00', end: '14:30' },
  { label: 'Dialysis midday', start: '10:30', end: '14:30' },
  { label: 'Dialysis evening', start: '17:30', end: '22:00' },
  { label: 'Dialysis night', start: '19:00', end: '07:00', sleepover: true },
];
const OFF_PRESETS = [
  { label: 'Dialysis afternoon', start: '14:30', end: '17:30' },
  { label: 'Afternoon', start: '14:00', end: '18:00' },
];

// One colour per worker so two people on together are easy to tell apart
const COLOURS = [
  'bg-sky-100 border-sky-400 text-sky-950 dark:bg-sky-900/50 dark:border-sky-500 dark:text-sky-100',
  'bg-emerald-100 border-emerald-500 text-emerald-950 dark:bg-emerald-900/50 dark:border-emerald-500 dark:text-emerald-100',
  'bg-amber-100 border-amber-500 text-amber-950 dark:bg-amber-900/50 dark:border-amber-500 dark:text-amber-100',
  'bg-violet-100 border-violet-400 text-violet-950 dark:bg-violet-900/50 dark:border-violet-500 dark:text-violet-100',
  'bg-rose-100 border-rose-400 text-rose-950 dark:bg-rose-900/50 dark:border-rose-500 dark:text-rose-100',
  'bg-teal-100 border-teal-500 text-teal-950 dark:bg-teal-900/50 dark:border-teal-500 dark:text-teal-100',
  'bg-orange-100 border-orange-400 text-orange-950 dark:bg-orange-900/50 dark:border-orange-500 dark:text-orange-100',
  'bg-indigo-100 border-indigo-400 text-indigo-950 dark:bg-indigo-900/50 dark:border-indigo-500 dark:text-indigo-100',
  'bg-lime-100 border-lime-500 text-lime-950 dark:bg-lime-900/50 dark:border-lime-500 dark:text-lime-100',
  'bg-fuchsia-100 border-fuchsia-400 text-fuchsia-950 dark:bg-fuchsia-900/50 dark:border-fuchsia-500 dark:text-fuchsia-100',
];

// ─── Date and time helpers (local dates only, never toISOString) ─────────────

function toDateStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function fromDateStr(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}
function addDays(dateStr, n) {
  const d = fromDateStr(dateStr);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}
function mondayOf(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay();
  d.setDate(d.getDate() + (day === 0 ? -6 : 1 - day));
  return toDateStr(d);
}
function mins(t) {
  if (!t) return 0;
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m || 0);
}
function hhmm(t) {
  return (t || '').slice(0, 5);
}
function fmtTime(t) {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  const ap = h >= 12 ? 'pm' : 'am';
  const h12 = h % 12 || 12;
  return m ? `${h12}:${String(m).padStart(2, '0')}${ap}` : `${h12}${ap}`;
}
function fmtMin(m) {
  const mm = ((m % DAY_MIN) + DAY_MIN) % DAY_MIN;
  return fmtTime(`${String(Math.floor(mm / 60)).padStart(2, '0')}:${String(mm % 60).padStart(2, '0')}`);
}
function fmtDay(dateStr, long) {
  return fromDateStr(dateStr).toLocaleDateString('en-AU', long
    ? { weekday: 'long', day: 'numeric', month: 'short' }
    : { weekday: 'short', day: 'numeric', month: 'short' });
}
function shiftLength(s) {
  const a = mins(s.start_time);
  let b = mins(s.end_time);
  if (b <= a) b += DAY_MIN;
  return b - a;
}
// A sleepover is paid as one block for 10pm to 6am, not by the hour: only the time outside that window counts as hours
const SLEEP_FROM = 22 * 60;
const SLEEP_TO = 30 * 60; // 6am next day
function sleepMinutes(s) {
  if (s.shift_type !== 'sleepover') return 0;
  const a = mins(s.start_time);
  const b = a + shiftLength(s);
  let over = 0;
  for (const off of [-DAY_MIN, 0]) over += Math.max(0, Math.min(b, SLEEP_TO + off) - Math.max(a, SLEEP_FROM + off));
  return over;
}
const paidMinutes = (s) => shiftLength(s) - sleepMinutes(s);
function fmtHours(m) {
  const h = m / 60;
  return Number.isInteger(h) ? String(h) : h.toFixed(2).replace(/0$/, '');
}
function typeFromStart(start) {
  const m = mins(start);
  if (m >= 5 * 60 && m < 12 * 60) return 'morning';
  if (m >= 12 * 60 && m < 18 * 60) return 'afternoon';
  return 'night';
}
const nameIs = (s, n) => !s.staff_id && (s.staff_name || '').trim().toLowerCase() === n.toLowerCase();
const isUnavailable = (s) => s.status === 'cancelled' && (s.notes || '').startsWith(UNAVAILABLE);
const isAvail = (s) => s.status === 'cancelled' && (s.notes || '').startsWith(AVAIL);
function readAvail(s) {
  try {
    const j = JSON.parse((s.notes || '').slice(AVAIL.length));
    return { days: j.days || {}, note: j.note || '' };
  } catch {
    return { days: {}, note: '' };
  }
}
const slotOf = (start) => { const m = mins(start); return m >= 5 * 60 && m < 12 * 60 ? 'm' : m >= 12 * 60 && m < 18 * 60 ? 'a' : 'n'; };
const upcomingMonday = () => addDays(mondayOf(new Date()), 7);
const isSupportWorker = (p) => /support|nurse|carer/i.test(p.role || '');
const isMarker = (s) => isUnavailable(s) || isAvail(s);
const isNoService = (s) => !isMarker(s) && nameIs(s, NO_SERVICE);
const isOpen = (s) => !isMarker(s) && nameIs(s, OPEN);
// labels: a whole-day label ("Dialysis day") or a participant being out ("Out: Nino", notes "CP hours")
const isDayLabel = (s) => !isMarker(s) && nameIs(s, DAY_LABEL);
const isOut = (s) => !isMarker(s) && !s.staff_id && (s.staff_name || '').startsWith(OUT_PREFIX);
const outWho = (s) => (s.staff_name || '').slice(OUT_PREFIX.length).trim();
const isLabel = (s) => isDayLabel(s) || isOut(s);
const isWorked = (s) => !isMarker(s) && !isNoService(s) && !isOpen(s) && !isLabel(s);
const unavailableReason = (s) => (s.notes || '').slice(UNAVAILABLE.length).replace(/^[:\s]+/, '');
const staffKey = (s) => s.staff_id || (s.staff_name || '').trim().toLowerCase();
function absRange(s) {
  const start = fromDateStr(s.shift_date).getTime() / 60000 + mins(s.start_time);
  return [start, start + shiftLength(s)];
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function WeekRoster({ staff }) {
  const { profile, isAdmin, isManager } = useAuth();
  const canEdit = isAdmin || isManager;

  // the signed-in worker's own row in the staff list (email first, then name)
  const me = useMemo(() => {
    if (!profile) return null;
    const email = (profile.email || '').toLowerCase();
    const name = (profile.full_name || '').trim().toLowerCase();
    return (staff || []).find((s) => email && (s.email || '').toLowerCase() === email)
      || (staff || []).find((s) => name && `${s.first_name} ${s.last_name}`.trim().toLowerCase() === name)
      || null;
  }, [profile, staff]);
  const myName = me ? `${me.first_name} ${me.last_name}`.trim() : '';

  const [weekStart, setWeekStart] = useState(() => mondayOf(new Date()));
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState('');
  const [view, setView] = useState('sheet'); // sheet = laid out like the weekly roster sheet, timeline = hour by hour
  const [modal, setModal] = useState(null); // { shift } | { date, start, kind } | { away: true } | { pick: shift }

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);
  const weekEnd = days[6];
  const today = toDateStr(new Date());

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      // one day earlier too, so a Sunday night shift shows on Monday morning
      const data = await fetchRoster(addDays(weekStart, -1), addDays(weekStart, 6));
      setRows((data || []).filter((s) => s.status !== 'cancelled' || isMarker(s)));
    } catch (err) {
      setLoadError(err.message || 'Could not load the roster.');
    } finally {
      setLoading(false);
    }
  }, [weekStart]);

  useEffect(() => { load(); }, [load]);

  // arriving from the dashboard prompt opens the availability form straight away
  useEffect(() => {
    if (!me) return;
    const q = new URLSearchParams(window.location.search);
    const w = q.get('availability');
    if (w) {
      setModal({ avail: /^\d{4}-\d{2}-\d{2}$/.test(w) ? w : upcomingMonday() });
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, [me]);

  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(''), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  const shifts = useMemo(() => rows.filter((s) => !isMarker(s)), [rows]);
  // who said they are free this week: { byDay: { date: { m: [names], a: [], n: [] } }, answered: Set(staff_id), notes: [] }
  const availability = useMemo(() => {
    const byDay = {};
    const answered = new Set();
    const notes = [];
    for (const r of rows) {
      if (!isAvail(r) || r.shift_date !== weekStart) continue;
      answered.add(r.staff_id);
      const a = readAvail(r);
      if (a.note) notes.push({ name: r.staff_name, note: a.note });
      for (const [d, slots] of Object.entries(a.days)) {
        byDay[d] = byDay[d] || { m: [], a: [], n: [] };
        for (const sl of slots) if (byDay[d][sl]) byDay[d][sl].push({ id: r.staff_id, name: r.staff_name });
      }
    }
    return { byDay, answered, notes };
  }, [rows, weekStart]);
  const notAnswered = useMemo(
    () => (staff || []).filter((p) => isSupportWorker(p) && !availability.answered.has(p.id)).map((p) => p.first_name),
    [staff, availability],
  );
  const away = useMemo(() => rows.filter(isUnavailable), [rows]);
  const inWeek = useCallback((s) => s.shift_date >= weekStart && s.shift_date <= weekEnd, [weekStart, weekEnd]);
  const weekShifts = useMemo(() => shifts.filter(inWeek), [shifts, inWeek]);
  const weekAway = useMemo(() => away.filter(inWeek).sort((a, b) => a.shift_date.localeCompare(b.shift_date) || mins(a.start_time) - mins(b.start_time)), [away, inWeek]);
  const openCount = weekShifts.filter(isOpen).length;

  const colourFor = useMemo(() => {
    const names = [...new Set(shifts.filter(isWorked).map((s) => s.staff_name))].sort();
    const map = {};
    names.forEach((n, i) => { map[n] = COLOURS[i % COLOURS.length]; });
    return (name) => map[name] || COLOURS[0];
  }, [shifts]);

  // Pieces of shifts that fall inside each day (a night shift is cut in two at midnight)
  const perDay = useMemo(() => {
    const out = {};
    days.forEach((d) => { out[d] = { blocks: [], off: [], outs: [], tags: [] }; });
    for (const s of shifts) {
      if (isDayLabel(s)) { if (out[s.shift_date]) out[s.shift_date].tags.push(s); continue; }
      const a = mins(s.start_time);
      const len = shiftLength(s);
      const pieces = [{ date: s.shift_date, from: a, to: Math.min(a + len, DAY_MIN), head: true }];
      if (a + len > DAY_MIN) pieces.push({ date: addDays(s.shift_date, 1), from: 0, to: a + len - DAY_MIN, head: false });
      for (const p of pieces) {
        if (!out[p.date] || p.to <= p.from) continue;
        const bucket = isOut(s) ? out[p.date].outs : isNoService(s) ? out[p.date].off : out[p.date].blocks;
        bucket.push({ ...p, shift: s, open: isOpen(s) });
      }
    }
    for (const d of days) {
      const day = out[d];
      // lanes: people on at the same time sit side by side
      day.blocks.sort((x, y) => x.from - y.from || y.to - x.to);
      const laneEnds = [];
      for (const p of day.blocks) {
        let lane = laneEnds.findIndex((e) => e <= p.from);
        if (lane === -1) { lane = laneEnds.length; laneEnds.push(p.to); } else laneEnds[lane] = p.to;
        p.lane = lane;
      }
      day.lanes = Math.max(1, laneEnds.length);
      // how many staff are on through the day
      const worked = day.blocks.filter((p) => !p.open);
      const cuts = new Set([0, DAY_MIN]);
      [...worked, ...day.off, ...day.outs].forEach((p) => { cuts.add(p.from); cuts.add(p.to); });
      const pts = [...cuts].sort((x, y) => x - y);
      const bands = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const on = worked.filter((p) => p.from <= a && p.to >= b);
        const off = day.off.some((p) => p.from <= a && p.to >= b);
        let kind;
        if (on.length >= 2) kind = 'two';
        else if (on.length === 1) kind = on[0].shift.shift_type === 'sleepover' && (a >= 22 * 60 || b <= 8 * 60) ? 'sleep' : 'one';
        else kind = off ? 'off' : 'gap';
        // who is out of the house in this part of the day
        const away = day.outs.filter((p) => p.from <= a && p.to >= b);
        const names = [...new Set(away.flatMap((p) => { const w = outWho(p.shift); return /^(both|everyone|all)$/i.test(w) ? HOUSE : [w]; }))];
        const reason = away.map((p) => `${outWho(p.shift)}: ${p.shift.notes || 'out'}`).join(', ');
        const home = HOUSE.filter((n) => !names.some((x) => x.toLowerCase() === n.toLowerCase()));
        const key = `${kind}|${reason}`;
        const last = bands[bands.length - 1];
        if (last && last.key === key && last.to === a) last.to = b;
        else bands.push({ kind, key, from: a, to: b, reason, home, anyOut: away.length > 0 });
      }
      day.bands = bands;
      day.gaps = bands.filter((x) => x.kind === 'gap');
      day.twoStaffMin = bands.filter((x) => x.kind === 'two').reduce((t, x) => t + x.to - x.from, 0);
      day.hasStaff = worked.length > 0;
    }
    return out;
  }, [shifts, days]);

  // Same worker in two places at once, or rostered when they said they can't work
  const { clashIds, awayIds } = useMemo(() => {
    const clash = new Set();
    const off = new Set();
    const list = shifts.filter(isWorked).map((s) => ({ s, r: absRange(s), key: staffKey(s) }));
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        if (list[i].key === list[j].key && list[i].r[0] < list[j].r[1] && list[j].r[0] < list[i].r[1]) {
          clash.add(list[i].s.id);
          clash.add(list[j].s.id);
        }
      }
      for (const a of away) {
        const r = absRange(a);
        if (a.staff_id && a.staff_id === list[i].s.staff_id && list[i].r[0] < r[1] && r[0] < list[i].r[1]) off.add(list[i].s.id);
      }
    }
    return { clashIds: clash, awayIds: off };
  }, [shifts, away]);

  const hoursByStaff = useMemo(() => {
    const map = {};
    for (const s of weekShifts) {
      if (!isWorked(s)) continue;
      if (!map[s.staff_name]) map[s.staff_name] = { name: s.staff_name, minutes: 0, count: 0, sleeps: 0 };
      map[s.staff_name].minutes += paidMinutes(s);
      map[s.staff_name].count += 1;
      if (sleepMinutes(s) > 0) map[s.staff_name].sleeps += 1;
    }
    return Object.values(map).sort((a, b) => b.minutes - a.minutes);
  }, [weekShifts]);

  const totalMinutes = hoursByStaff.reduce((t, r) => t + r.minutes, 0);
  const totalSleeps = hoursByStaff.reduce((t, r) => t + r.sleeps, 0);
  const sleepText = (n) => (n ? ` + ${n} sleepover${n === 1 ? '' : 's'}` : '');
  const workedCount = weekShifts.filter(isWorked).length;
  const gapCount = days.reduce((t, d) => t + perDay[d].gaps.length, 0);
  const weekClashes = weekShifts.filter((s) => clashIds.has(s.id)).length;
  const weekAwayClashes = weekShifts.filter((s) => awayIds.has(s.id)).length;
  const myShifts = me ? weekShifts.filter((s) => s.staff_id === me.id).sort((a, b) => a.shift_date.localeCompare(b.shift_date) || mins(a.start_time) - mins(b.start_time)) : [];

  // ─── Actions ────────────────────────────────────────────────────────────────

  const moveWeek = (n) => setWeekStart((w) => addDays(w, n * 7));

  const copyLastWeek = async () => {
    setBusy('copy');
    try {
      const prev = await fetchRoster(addDays(weekStart, -7), addDays(weekStart, -1));
      const source = (prev || []).filter((s) => s.status !== 'cancelled');
      if (!source.length) { setNotice('Last week has no shifts to copy.'); return; }
      if (weekShifts.length) {
        const ok = window.confirm(`This week already has ${weekShifts.length} entr${weekShifts.length === 1 ? 'y' : 'ies'}. Replace them with last week's ${source.length}?`);
        if (!ok) return;
        await clearRosterRange(weekStart, weekEnd);
      }
      await createRosterShifts(source.map((s) => ({
        staff_id: s.staff_id,
        staff_name: s.staff_name,
        shift_date: addDays(s.shift_date, 7),
        shift_type: s.shift_type,
        start_time: s.start_time,
        end_time: s.end_time,
        notes: s.notes,
      })));
      await load();
      setNotice(`Copied ${source.length} entries from last week. Change what is different.`);
    } catch (err) {
      setNotice(err.message || 'Could not copy last week.');
    } finally {
      setBusy('');
    }
  };

  const dayList = (d) => weekShifts.filter((s) => s.shift_date === d).sort((a, b) => mins(a.start_time) - mins(b.start_time) || mins(a.end_time) - mins(b.end_time));
  const who = (s) => (isNoService(s) ? 'No service' : isOpen(s) ? 'OPEN, needs someone' : s.staff_name);
  // A shift that starts one day and runs past 8am the next (e.g. 7pm to 1pm) also shows on the next day, first in the row
  const CARRY_AFTER = 8 * 60;
  const carryIns = (d) => shifts
    .filter((s) => !isMarker(s) && !isNoService(s) && !isLabel(s) && s.shift_date === addDays(d, -1) && mins(s.end_time) <= mins(s.start_time) && mins(s.end_time) > CARRY_AFTER)
    .map((s) => ({ ...s, carry: true }));
  const fromNight = (x) => `${fromDateStr(x.shift_date).toLocaleDateString('en-AU', { weekday: 'long' })} night`;
  const sheetList = (d) => [...carryIns(d), ...dayList(d).filter((x) => !isNoService(x) && !isLabel(x))];
  const cellTime = (x) => (x.carry ? `Until ${fmtTime(x.end_time)} (from ${fromNight(x)})` : `${fmtTime(x.start_time)} - ${fmtTime(x.end_time)}${x.shift_type === 'sleepover' ? ' (sleepover)' : ''}`);
  const sheetCols = Math.max(4, ...days.map((d) => sheetList(d).length));
  const sheetHeads = Array.from({ length: sheetCols }, (_, i) => (sheetCols === 4 ? ['Morning shift', 'Afternoon shift', 'Afternoon shift', 'Night shift (sleepover)'][i] : `Shift ${i + 1}`));
  const tagText = (d) => perDay[d].tags.map((t) => t.notes || 'Label').join(', ');
  const outText = (s) => `${outWho(s)} out ${fmtTime(s.start_time)} to ${fmtTime(s.end_time)}${s.notes ? ` (${s.notes})` : ''}`;

  const rosterText = () => {
    const lines = [`*Roster ${fmtDay(weekStart)} to ${fmtDay(weekEnd)}*`];
    for (const d of days) {
      const all = dayList(d);
      const list = all.filter((s) => !isLabel(s));
      lines.push('', `*${fmtDay(d, true)}${tagText(d) ? ` - ${tagText(d).toUpperCase()}` : ''}*`);
      if (!list.length && !carryIns(d).length) lines.push('Nothing rostered');
      for (const s of all.filter(isOut)) lines.push(`_${outText(s)}_`);
      for (const s of carryIns(d)) lines.push(`Until ${fmtTime(s.end_time)}  ${who(s)} (from ${fromNight(s)})`);
      for (const s of list) {
        const extra = isNoService(s) ? (s.notes ? ` (${s.notes})` : '') : `${s.shift_type === 'sleepover' ? ' (sleepover)' : ''}${s.notes ? ` - ${s.notes}` : ''}`;
        lines.push(`${fmtTime(s.start_time)} to ${fmtTime(s.end_time)}  ${who(s)}${extra}`);
      }
    }
    return lines.join('\n');
  };

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(rosterText());
      setNotice('Roster copied. Paste it into the WhatsApp group.');
    } catch {
      setNotice('Could not copy. Use Print instead.');
    }
  };

  // Printed the way the team already knows it: one row per day, the shifts across
  const printRoster = () => {
    const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const cols = Math.max(1, ...days.map((d) => sheetList(d).length));
    const body = days.map((d) => {
      const list = sheetList(d);
      const off = dayList(d).filter(isNoService);
      const outs = dayList(d).filter(isOut);
      const tag = tagText(d);
      const cells = Array.from({ length: cols }, (_, i) => list[i]);
      const time = cells.map((s) => `<td class="time">${s ? esc(cellTime(s).replace(' - ', ' to ')) : ''}</td>`).join('');
      const name = cells.map((s) => `<td class="${s && isOpen(s) ? 'open' : ''}">${s ? esc(isOpen(s) ? 'OPEN' : s.staff_name.toUpperCase()) : ''}${s && s.notes ? `<div class="n">${esc(s.notes)}</div>` : ''}</td>`).join('');
      const offRow = off.length
        ? `<tr><td colspan="${cols}" class="off">${off.map((s) => `No service ${esc(fmtTime(s.start_time))} to ${esc(fmtTime(s.end_time))}${s.notes ? ` (${esc(s.notes)})` : ''}. Staff need to start exactly on time.`).join(' ')}</td></tr>`
        : '';
      const outRow = outs.length ? `<tr><td colspan="${cols}" class="out">${outs.map((x) => esc(outText(x))).join(' &nbsp;|&nbsp; ')}</td></tr>` : '';
      const span = 2 + (off.length ? 1 : 0) + (outs.length ? 1 : 0);
      const d0 = fromDateStr(d);
      return `<tr class="${tag ? 'tagged' : ''}"><td rowspan="${span}" class="day">${tag ? `<div class="tag">${esc(tag.toUpperCase())}</div>` : ''}${esc(d0.toLocaleDateString('en-AU', { weekday: 'long' }))}</td><td rowspan="${span}" class="date">${esc(d0.toLocaleDateString('en-AU'))}</td>${time}</tr><tr>${name}</tr>${outRow}${offRow}`;
    }).join('');
    const totals = hoursByStaff.map((r) => `<tr><td>${esc(r.name)}</td><td class="h">${r.count}</td><td class="h">${fmtHours(r.minutes)}</td><td class="h">${r.sleeps || ''}</td></tr>`).join('');
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Roster ${esc(fmtDay(weekStart))} to ${esc(fmtDay(weekEnd))}</title>
<style>
@page{size:A4 landscape;margin:12mm}
*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;color-adjust:exact!important}
body{font-family:Arial,Helvetica,sans-serif;color:#111;font-size:12px}
h1{font-size:18px;margin:0 0 2px}p.sub{margin:0 0 14px;color:#555}
table{border-collapse:collapse;width:100%;margin-bottom:18px}
td,th{border:1px solid #777;padding:5px 8px;text-align:center;vertical-align:middle}
th{background:#92d050}td.time{background:#ffff66;font-weight:bold}
td.day,td.date{font-weight:bold;background:#f4f4f4;white-space:nowrap}
td.off{background:#9ed8f5;font-weight:bold}td.out{background:#f3e8ff;font-style:italic}
tr.tagged td.time{background:#ffc000}div.tag{background:#ffc000;font-size:10px;padding:1px 4px;margin-bottom:3px}td.open{color:#b00020;font-weight:bold}
div.n{font-size:10px;color:#555}
table.tot{width:320px}table.tot td{text-align:left}td.h,th.h{text-align:right!important;width:60px}
tr{page-break-inside:avoid}
</style></head><body>
<h1>One Life Foundation roster</h1><p class="sub">Week ${esc(fmtDay(weekStart, true))} to ${esc(fmtDay(weekEnd, true))} ${fromDateStr(weekEnd).getFullYear()}</p>
<table><tr><th>Day</th><th>Date</th>${Array.from({ length: cols }, (_, i) => `<th>Shift ${i + 1}</th>`).join('')}</tr>${body}</table>
<table class="tot"><tr><th>Staff</th><th class="h">Shifts</th><th class="h">Hours</th><th class="h">Sleepovers</th></tr>${totals}<tr><th>Total</th><th class="h">${workedCount}</th><th class="h">${fmtHours(totalMinutes)}</th><th class="h">${totalSleeps}</th></tr></table><p>Sleepovers (10pm to 6am) are paid as one block each and are not counted in the hours.</p>
<script>window.onload=function(){window.print()}</script></body></html>`;
    const w = window.open('', '_blank');
    if (!w) { setNotice('Allow pop-ups for this site to print.'); return; }
    w.document.write(html);
    w.document.close();
  };

  const openAdd = (date, start, kind = 'staff') => setModal({ date, start, kind });
  const defaultDay = days.includes(today) ? today : weekStart;

  const onColumnClick = (e, date) => {
    if (!canEdit) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const hour = Math.max(0, Math.min(23, Math.floor((e.clientY - rect.top) / HOUR_PX)));
    openAdd(date, `${String(hour).padStart(2, '0')}:00`);
  };

  const onBlockClick = (shift) => {
    if (canEdit) setModal({ shift });
    else if (isOpen(shift)) setModal({ pick: shift });
  };

  const afterSave = async (message) => {
    setModal(null);
    await load();
    if (message) setNotice(message);
  };

  const removeAway = async (a) => {
    if (!window.confirm('Remove this "can\'t work" time?')) return;
    try {
      await deleteRosterShift(a.id);
      await load();
    } catch (err) {
      setNotice(err.message || 'Could not remove.');
    }
  };

  // ─── Render ─────────────────────────────────────────────────────────────────

  const btn = 'inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-[#263554] bg-white dark:bg-[#162036] px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1e2d4a] disabled:opacity-50 transition-colors';
  const card = 'rounded-2xl border border-slate-200 dark:border-[#263554] bg-white dark:bg-[#162036] p-6 lg:p-8';
  const BAND = {
    two: { label: '2 staff', cls: 'bg-emerald-600 text-white' },
    one: { label: '1 staff', cls: 'bg-sky-100 text-sky-900 dark:bg-sky-900/50 dark:text-sky-100' },
    sleep: { label: 'Sleepover', cls: 'bg-violet-100 text-violet-900 dark:bg-violet-900/50 dark:text-violet-100' },
    off: { label: 'No service', cls: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200' },
    gap: { label: 'Nobody', cls: 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100' },
  };

  return (
    <div className="space-y-8">
      {/* Week bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button onClick={() => moveWeek(-1)} className={`${btn} px-3`} aria-label="Previous week"><HiOutlineChevronLeft className="h-4 w-4" /></button>
          <button onClick={() => moveWeek(1)} className={`${btn} px-3`} aria-label="Next week"><HiOutlineChevronRight className="h-4 w-4" /></button>
          <div className="ml-1">
            <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">{fmtDay(weekStart)} to {fmtDay(weekEnd)}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {weekStart === mondayOf(new Date()) ? 'This week' : (
                <button onClick={() => setWeekStart(mondayOf(new Date()))} className="underline underline-offset-2 hover:text-slate-700 dark:hover:text-slate-200">Back to this week</button>
              )}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {canEdit && <button onClick={copyLastWeek} disabled={!!busy} className={btn}><HiOutlineDocumentDuplicate className="h-4 w-4" />{busy === 'copy' ? 'Copying…' : 'Copy last week'}</button>}
          {canEdit && <button onClick={copyText} disabled={!weekShifts.length} className={btn}><HiOutlineClipboardDocument className="h-4 w-4" />Copy for WhatsApp</button>}
          <button onClick={printRoster} disabled={!weekShifts.length} className={btn}><HiOutlinePrinter className="h-4 w-4" />Print</button>
          {me && <button onClick={() => setModal({ avail: weekStart > mondayOf(new Date()) ? weekStart : upcomingMonday() })} className={btn}><HiOutlineCheckCircle className="h-4 w-4" />My availability</button>}
          {me && <button onClick={() => setModal({ away: true })} className={btn}><HiOutlineHandRaised className="h-4 w-4" />I can't work</button>}
          {canEdit && <button onClick={() => openAdd(defaultDay, '14:30', 'off')} className={btn}><HiOutlineNoSymbol className="h-4 w-4" />No service</button>}
          {canEdit && <button onClick={() => openAdd(defaultDay, '07:00')} className="inline-flex items-center gap-2 rounded-lg bg-brand-600 hover:bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors"><HiOutlinePlus className="h-4 w-4" />Add shift</button>}
        </div>
      </div>

      {notice && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-900/20 px-5 py-4 text-sm text-emerald-900 dark:text-emerald-200">{notice}</div>
      )}
      {loadError && (
        <div className="rounded-xl border border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20 px-5 py-4 text-sm text-red-800 dark:text-red-200">
          {loadError} <button onClick={load} className="ml-2 underline">Try again</button>
        </div>
      )}

      {/* Ask every worker for next week's availability */}
      {me && !canEdit && <AvailabilityPrompt me={me} onOpen={(w) => setModal({ avail: w })} refreshKey={rows} />}

      {/* The signed-in worker's own week */}
      {me && !canEdit && (
        <div className={card}>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-6">Your shifts this week</h3>
          {myShifts.length ? (
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {myShifts.map((s) => (
                <li key={s.id} className={`rounded-xl border-l-4 px-4 py-3 ${colourFor(s.staff_name)}`}>
                  <p className="text-sm font-semibold">{fmtDay(s.shift_date, true)}</p>
                  <p className="text-sm opacity-80">{fmtTime(s.start_time)} to {fmtTime(s.end_time)}{s.shift_type === 'sleepover' ? ', sleepover' : ''}</p>
                  {s.notes && <p className="text-sm opacity-80 mt-1">{s.notes}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">You have no shifts this week.{openCount > 0 ? ' There are open shifts below you can pick up.' : ''}</p>
          )}
        </div>
      )}

      {openCount > 0 && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-900/20 px-5 py-4 text-sm text-emerald-900 dark:text-emerald-200">
          {openCount} open shift{openCount === 1 ? '' : 's'} this week (green dashed boxes). {canEdit ? 'Staff can pick these up themselves.' : 'Click one to pick it up.'}
        </div>
      )}

      {canEdit && (weekClashes > 0 || weekAwayClashes > 0 || (gapCount > 0 && workedCount > 0)) && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-900/20 px-5 py-4 text-sm text-amber-900 dark:text-amber-200 flex items-start gap-3">
          <HiOutlineExclamationTriangle className="h-5 w-5 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            {weekClashes > 0 && <p>{weekClashes} shifts overlap for the same worker. They are outlined in red.</p>}
            {weekAwayClashes > 0 && <p>{weekAwayClashes} shift{weekAwayClashes === 1 ? ' is' : 's are'} at a time the worker said they can't work. Outlined in amber.</p>}
            {gapCount > 0 && workedCount > 0 && <p>Some hours have nobody rostered (amber stripes). If no support is given then, mark them No service.</p>}
          </div>
        </div>
      )}

      {/* Sheet or timeline */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-1 rounded-xl bg-slate-100 dark:bg-[#0f172a] p-1">
          {[['sheet', 'Roster sheet'], ['timeline', 'Hour by hour']].map(([id, label]) => (
            <button
              key={id}
              onClick={() => setView(id)}
              className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${view === id ? 'bg-white dark:bg-[#162036] text-slate-900 dark:text-slate-100 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700'}`}
            >{label}</button>
          ))}
        </div>
        <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600 dark:text-slate-300">
          <li className="flex items-center gap-2"><span className="h-3 w-5 rounded-sm bg-yellow-300" />Normal day</li>
          <li className="flex items-center gap-2"><span className="h-3 w-5 rounded-sm bg-amber-500" />Dialysis day</li>
          <li className="flex items-center gap-2"><span className="h-3 w-5 rounded-sm bg-fuchsia-300" />Participant out (Nino's CP hours)</li>
          <li className="flex items-center gap-2"><span className="h-3 w-5 rounded-sm bg-sky-400" />No staff (shift gap)</li>
          <li className="flex items-center gap-2"><span className="h-3 w-5 rounded-sm border-2 border-dashed border-emerald-500" />Open shift</li>
        </ul>
      </div>

      {view === 'sheet' && (
        <div className={`rounded-2xl border border-slate-200 dark:border-[#263554] bg-white dark:bg-[#162036] overflow-x-auto ${loading ? 'opacity-50' : ''}`}>
          <table className="w-full min-w-[900px] border-collapse text-sm text-slate-900">
            <thead>
              <tr className="bg-lime-500 text-slate-900">
                <th className="border border-slate-400 px-3 py-2.5 font-semibold w-28" />
                <th className="border border-slate-400 px-3 py-2.5 font-semibold w-28">Day</th>
                <th className="border border-slate-400 px-3 py-2.5 font-semibold w-28">Date</th>
                {sheetHeads.map((h, i) => <th key={i} className="border border-slate-400 px-3 py-2.5 font-semibold">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {days.map((d) => {
                const day = perDay[d];
                const list = sheetList(d);
                const offs = dayList(d).filter(isNoService);
                const outs = dayList(d).filter(isOut);
                const dialysis = day.tags.some((t) => (t.notes || '').toLowerCase().includes('dialysis'));
                const band = dialysis ? 'bg-amber-500' : 'bg-yellow-300';
                const cells = Array.from({ length: sheetCols }, (_, i) => list[i]);
                const span = 2 + offs.length + outs.length;
                const d0 = fromDateStr(d);
                return [
                  <tr key={`${d}t`} className="border-t-4 border-white dark:border-[#162036]">
                    <td rowSpan={span} className={`border border-slate-400 px-2 py-2 text-center text-xs font-bold uppercase ${day.tags.length ? 'bg-amber-500' : 'bg-white dark:bg-[#162036]'}`}>
                      {day.tags.map((t) => (
                        <button key={t.id} onClick={() => canEdit && setModal({ shift: t })} className={`block w-full uppercase font-bold ${canEdit ? 'hover:underline' : 'cursor-default'}`}>{t.notes || 'Label'}</button>
                      ))}
                      {!day.tags.length && canEdit && (
                        <button onClick={() => setModal({ date: d, start: '09:00', kind: 'label' })} className="text-[11px] font-medium normal-case text-slate-400 hover:text-slate-600">Add label</button>
                      )}
                    </td>
                    <td rowSpan={span} className={`border border-slate-400 px-3 py-2 text-center font-medium bg-white dark:bg-[#162036] dark:text-slate-100 ${d === today ? 'underline decoration-2 decoration-brand-600 underline-offset-4' : ''}`}>{d0.toLocaleDateString('en-AU', { weekday: 'long' })}</td>
                    <td rowSpan={span} className="border border-slate-400 px-3 py-2 text-center bg-white dark:bg-[#162036] dark:text-slate-100">{d0.toLocaleDateString('en-AU')}</td>
                    {cells.map((x, i) => (
                      <td key={i} className={`border border-slate-400 px-3 py-1.5 text-center font-semibold ${band}`}>
                        {x ? cellTime(x).toUpperCase() : ''}
                      </td>
                    ))}
                  </tr>,
                  <tr key={`${d}n`}>
                    {cells.map((x, i) => {
                      if (!x) {
                        return (
                          <td key={i} className="border border-slate-400 bg-white dark:bg-[#162036] px-3 py-1.5 text-center">
                            {canEdit && <button onClick={() => openAdd(d, list.length ? hhmm(list[list.length - 1].end_time) : '07:00')} className="text-xs text-slate-400 hover:text-slate-600">Add shift</button>}
                          </td>
                        );
                      }
                      const open = isOpen(x);
                      const ring = clashIds.has(x.id) ? 'ring-2 ring-inset ring-red-500' : awayIds.has(x.id) && canEdit ? 'ring-2 ring-inset ring-amber-500' : '';
                      const mine = me && x.staff_id === me.id;
                      return (
                        <td key={i} className={`border border-slate-400 p-0 text-center ${open ? 'bg-emerald-50' : 'bg-white dark:bg-[#162036]'} ${ring}`}>
                          <button
                            onClick={() => onBlockClick(x)}
                            className={`block w-full px-3 py-2 uppercase tracking-wide ${open ? 'font-bold text-emerald-700 border-2 border-dashed border-emerald-500' : 'text-slate-900 dark:text-slate-100'} ${mine ? 'font-bold' : ''} ${canEdit || open ? 'hover:bg-slate-100 dark:hover:bg-[#1e2d4a]' : 'cursor-default'}`}
                            title={x.notes || undefined}
                          >
                            {open ? (canEdit ? 'Open shift' : 'Open shift, pick up') : x.staff_name.split(' ').slice(0, x.staff_name.split(' ').length > 2 ? 1 : 2).join(' ')}
                            {x.notes && <span className="block text-[11px] normal-case tracking-normal text-slate-500">{x.notes}</span>}
                          </button>
                        </td>
                      );
                    })}
                  </tr>,
                  ...outs.map((x) => (
                    <tr key={x.id}>
                      <td colSpan={sheetCols} className="border border-slate-400 bg-fuchsia-300 p-0 text-center">
                        <button onClick={() => canEdit && setModal({ shift: x })} className={`block w-full px-3 py-1.5 font-medium ${canEdit ? 'hover:bg-fuchsia-400' : 'cursor-default'}`}>
                          {outWho(x)}: {x.notes || 'out'}, {fmtTime(x.start_time)} to {fmtTime(x.end_time)}
                        </button>
                      </td>
                    </tr>
                  )),
                  ...offs.map((x) => (
                    <tr key={x.id}>
                      <td colSpan={sheetCols} className="border border-slate-400 bg-sky-400 p-0 text-center">
                        <button onClick={() => canEdit && setModal({ shift: x })} className={`block w-full px-3 py-1.5 font-medium ${canEdit ? 'hover:bg-sky-500' : 'cursor-default'}`}>
                          No staff {fmtTime(x.start_time)} to {fmtTime(x.end_time)}. Staff need to start exactly on time as there is a shift gap.
                        </button>
                      </td>
                    </tr>
                  )),
                ];
              })}
            </tbody>
          </table>
        </div>
      )}

      {view === 'timeline' && (
      <div className="rounded-2xl border border-slate-200 dark:border-[#263554] bg-white dark:bg-[#162036] overflow-x-auto">
        <div className="min-w-[980px]">
          <div className="grid grid-cols-[56px_repeat(7,minmax(0,1fr))] border-b border-slate-200 dark:border-[#263554]">
            <div />
            {days.map((d) => (
              <div key={d} className={`px-3 py-4 border-l border-slate-200 dark:border-[#263554] ${d === today ? 'bg-brand-50 dark:bg-brand-900/20' : ''}`}>
                <p className={`text-sm font-semibold ${d === today ? 'text-brand-700 dark:text-brand-300' : 'text-slate-900 dark:text-slate-100'}`}>{fmtDay(d)}</p>
                {perDay[d].tags.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => canEdit && setModal({ shift: t })}
                    className={`mt-1 mr-1 inline-block rounded bg-orange-400 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-orange-950 ${canEdit ? 'hover:bg-orange-500' : 'cursor-default'}`}
                  >{t.notes || 'Label'}</button>
                ))}
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {perDay[d].twoStaffMin > 0 ? `2 staff for ${fmtHours(perDay[d].twoStaffMin)} h` : perDay[d].hasStaff ? '1 staff at a time' : 'Nothing rostered'}
                </p>
              </div>
            ))}
          </div>

          <div className={`grid grid-cols-[56px_repeat(7,minmax(0,1fr))] ${loading ? 'opacity-50' : ''}`}>
            <div className="relative" style={{ height: 24 * HOUR_PX }}>
              {Array.from({ length: 12 }, (_, i) => i * 2).map((h) => (
                <span key={h} className="absolute right-2 text-[11px] text-slate-400 dark:text-slate-500 -translate-y-1/2" style={{ top: h * HOUR_PX || 8 }}>{fmtMin(h * 60)}</span>
              ))}
            </div>
            {days.map((d) => {
              const day = perDay[d];
              return (
                <div
                  key={d}
                  onClick={(e) => { if (e.target === e.currentTarget) onColumnClick(e, d); }}
                  className={`relative border-l border-slate-200 dark:border-[#263554] ${canEdit ? 'cursor-pointer' : ''}`}
                  style={{
                    height: 24 * HOUR_PX,
                    backgroundImage: 'linear-gradient(to bottom, rgba(148,163,184,0.22) 1px, transparent 1px)',
                    backgroundSize: `100% ${HOUR_PX * 2}px`,
                  }}
                  title={canEdit ? 'Click an empty hour to add a shift' : undefined}
                >
                  {/* nobody rostered */}
                  {workedCount > 0 && day.gaps.map((g) => (
                    <div
                      key={`g${g.from}`}
                      className="absolute inset-x-0 pointer-events-none"
                      style={{
                        top: (g.from / 60) * HOUR_PX,
                        height: ((g.to - g.from) / 60) * HOUR_PX,
                        backgroundImage: 'repeating-linear-gradient(135deg, rgba(245,158,11,0.16) 0 6px, transparent 6px 12px)',
                      }}
                    />
                  ))}
                  {/* no service */}
                  {day.off.map((p) => (
                    <button
                      key={`o${p.shift.id}${p.from}`}
                      onClick={(e) => { e.stopPropagation(); onBlockClick(p.shift); }}
                      className={`absolute inset-x-1 rounded-md border border-dashed border-slate-400 dark:border-slate-500 text-left px-2 py-1 overflow-hidden text-slate-600 dark:text-slate-300 ${canEdit ? 'hover:border-slate-600' : 'cursor-default'}`}
                      style={{
                        top: (p.from / 60) * HOUR_PX + 1,
                        height: Math.max(((p.to - p.from) / 60) * HOUR_PX - 2, 16),
                        backgroundImage: 'repeating-linear-gradient(135deg, rgba(100,116,139,0.20) 0 5px, rgba(100,116,139,0.07) 5px 10px)',
                      }}
                    >
                      <span className="block text-xs font-semibold leading-tight">No service</span>
                      <span className="block text-[11px] leading-tight">{fmtMin(p.from)} to {fmtMin(p.to)}</span>
                      {p.shift.notes && <span className="block text-[11px] leading-tight truncate">{p.shift.notes}</span>}
                    </button>
                  ))}
                  {/* a participant is out (CP hours, dialysis) */}
                  {day.outs.map((p) => {
                    const w = outWho(p.shift);
                    const col = Math.max(0, HOUSE.findIndex((n) => n.toLowerCase() === w.toLowerCase()));
                    return (
                      <button
                        key={`a${p.shift.id}${p.from}`}
                        onClick={(e) => { e.stopPropagation(); if (canEdit) setModal({ shift: p.shift }); }}
                        className={`absolute rounded-sm text-[10px] font-bold leading-none text-white pt-1 text-center overflow-hidden ${OUT_COLOUR[HOUSE[col]] || 'bg-slate-500'} ${canEdit ? 'hover:brightness-110' : 'cursor-default'}`}
                        style={{ top: (p.from / 60) * HOUR_PX + 1, height: Math.max(((p.to - p.from) / 60) * HOUR_PX - 2, 10), right: 2 + col * 13, width: 11 }}
                        title={`${w} out, ${fmtTime(p.shift.start_time)} to ${fmtTime(p.shift.end_time)}${p.shift.notes ? `: ${p.shift.notes}` : ''}`}
                      >{w.slice(0, 1).toUpperCase()}</button>
                    );
                  })}
                  {/* staff and open shifts */}
                  {day.blocks.map((p) => {
                    const w = 100 / day.lanes;
                    const gutter = day.outs.length ? 28 : 0;
                    const h = ((p.to - p.from) / 60) * HOUR_PX;
                    const s = p.shift;
                    const ring = clashIds.has(s.id) ? 'ring-2 ring-red-500' : awayIds.has(s.id) && canEdit ? 'ring-2 ring-amber-500' : '';
                    const mine = me && s.staff_id === me.id;
                    const look = p.open
                      ? 'border-2 border-dashed border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-900/30 dark:text-emerald-100'
                      : `border-l-4 ${colourFor(s.staff_name)}`;
                    return (
                      <button
                        key={`s${s.id}${p.from}`}
                        onClick={(e) => { e.stopPropagation(); onBlockClick(s); }}
                        className={`absolute rounded-md text-left px-2 py-1 overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-600 ${look} ${ring} ${canEdit || p.open ? 'hover:brightness-95' : 'cursor-default'} ${mine && !canEdit ? 'ring-2 ring-brand-600' : ''}`}
                        style={{ top: (p.from / 60) * HOUR_PX + 1, height: Math.max(h - 2, 16), left: `calc((100% - ${gutter}px) * ${(p.lane * w) / 100} + 2px)`, width: `calc((100% - ${gutter}px) * ${w / 100} - 4px)` }}
                        title={`${p.open ? 'Open shift' : s.staff_name}, ${fmtTime(s.start_time)} to ${fmtTime(s.end_time)}${s.notes ? `. ${s.notes}` : ''}`}
                      >
                        <span className="block text-xs font-semibold leading-tight truncate">{p.open ? 'Open shift' : s.staff_name}</span>
                        {h >= 34 && (
                          <span className="block text-[11px] leading-tight opacity-80">
                            {p.head ? `${fmtTime(s.start_time)} to ${fmtTime(s.end_time)}` : `until ${fmtTime(s.end_time)}`}
                          </span>
                        )}
                        {h >= 52 && s.shift_type === 'sleepover' && <span className="block text-[11px] leading-tight opacity-80">Sleepover</span>}
                        {h >= 52 && p.open && !canEdit && <span className="block text-[11px] leading-tight font-semibold">Pick up</span>}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      )}

      {!loading && !weekShifts.length && !loadError && (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-[#263554] px-8 py-10 text-center">
          <HiOutlineCalendarDays className="h-8 w-8 mx-auto text-slate-400" />
          <p className="mt-3 text-base font-semibold text-slate-900 dark:text-slate-100">No shifts this week yet</p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {canEdit ? 'Click an hour in any day to add a shift, or copy last week and change what is different.' : 'The roster for this week has not been posted yet.'}
          </p>
        </div>
      )}

      {/* Who said they are free this week */}
      {canEdit && (
        <div className={card}>
          <div className="flex flex-wrap items-baseline justify-between gap-3 mb-6">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Who is available this week</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">{availability.answered.size} answered{notAnswered.length ? `, ${notAnswered.length} still to answer` : ''}</p>
          </div>
          {availability.answered.size === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">Nobody has shared their availability for this week yet. Staff are asked for it when they open the vault.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="text-left text-slate-500 dark:text-slate-400">
                    <th className="px-5 py-4 font-medium w-36">Day</th>
                    {SLOTS.map((sl) => <th key={sl.id} className="px-5 py-4 font-medium">{sl.label} <span className="font-normal">{sl.hours}</span></th>)}
                  </tr>
                </thead>
                <tbody>
                  {days.map((d) => (
                    <tr key={d} className="border-t border-slate-200 dark:border-[#263554] align-top">
                      <td className="px-5 py-4 font-medium text-slate-700 dark:text-slate-300">{fmtDay(d)}</td>
                      {SLOTS.map((sl) => {
                        const list = availability.byDay[d]?.[sl.id] || [];
                        return (
                          <td key={sl.id} className="px-5 py-4 text-slate-700 dark:text-slate-200">
                            {list.length ? list.map((x) => x.name.split(' ')[0]).join(', ') : <span className="text-slate-400">Nobody</span>}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {availability.notes.length > 0 && (
            <ul className="mt-6 space-y-2 text-sm text-slate-600 dark:text-slate-300">
              {availability.notes.map((n) => <li key={n.name}><span className="font-semibold">{n.name}:</span> {n.note}</li>)}
            </ul>
          )}
          {notAnswered.length > 0 && (
            <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">No answer yet: {notAnswered.join(', ')}</p>
          )}
        </div>
      )}

      {/* How many staff are on, hour by hour */}
      {canEdit && workedCount > 0 && (
        <div className={card}>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Staff on through each day</h3>
          <p className="mt-1 mb-6 text-sm text-slate-500 dark:text-slate-400 max-w-3xl">
            The SIL invoices page bills from this. Each worker on is billed once, to the person they were with: with 1 staff on and both home it is John 1:1 or Nino 1:1 (7 to 9 am), not both, and both shared in the evening. When a label says one of them is out (CP hours, dialysis), the staff on are with the one at home, so keep the Out labels to the real times. No service hours are not billed.
          </p>
          <div className="space-y-4">
            {days.map((d) => (
              <div key={d} className="grid gap-3 sm:grid-cols-[130px_1fr] sm:items-start">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300 sm:pt-1.5">{fmtDay(d)}</p>
                <div className="flex flex-wrap gap-2">
                  {perDay[d].bands.map((b) => (
                    <span key={`${b.key}${b.from}`} className={`rounded-md px-3 py-1.5 text-xs font-medium ${BAND[b.kind].cls}`}>
                      {fmtMin(b.from)} to {b.to === DAY_MIN ? 'midnight' : fmtMin(b.to)} · {BAND[b.kind].label}{b.anyOut ? ` · ${b.reason}${b.home.length ? `, ${b.home.join(' and ')} home` : ', nobody home'}` : ''}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Times staff said they can't work */}
      {(canEdit ? weekAway.length > 0 : weekAway.some((a) => me && a.staff_id === me.id)) && (
        <div className={card}>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-6">{canEdit ? 'Staff who can\'t work this week' : 'Times you said you can\'t work'}</h3>
          <ul className="space-y-3">
            {weekAway.filter((a) => canEdit || (me && a.staff_id === me.id)).map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-[#0f172a] px-4 py-3">
                <p className="text-sm text-slate-700 dark:text-slate-200">
                  {canEdit && <span className="font-semibold">{a.staff_name}: </span>}
                  {fmtDay(a.shift_date, true)}, {fmtTime(a.start_time)} to {fmtTime(a.end_time)}
                  {unavailableReason(a) && <span className="text-slate-500 dark:text-slate-400"> ({unavailableReason(a)})</span>}
                </p>
                {(canEdit || (me && a.staff_id === me.id)) && (
                  <button onClick={() => removeAway(a)} className="text-sm text-slate-500 underline underline-offset-2 hover:text-red-600">Remove</button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Hours */}
      {canEdit && hoursByStaff.length > 0 && (
        <div className={card}>
          <div className="flex flex-wrap items-baseline justify-between gap-3 mb-6">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Hours this week</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">{fmtHours(totalMinutes)} hours{sleepText(totalSleeps)} across {hoursByStaff.length} staff. Sleepovers (10pm to 6am) are one block each, not hours.</p>
          </div>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {hoursByStaff.map((r) => (
              <li key={r.name} className={`rounded-xl border-l-4 px-4 py-3 ${colourFor(r.name)}`}>
                <p className="text-sm font-semibold truncate">{r.name}</p>
                <p className="text-sm opacity-80">{fmtHours(r.minutes)} hours{sleepText(r.sleeps)}, {r.count} shift{r.count === 1 ? '' : 's'}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {modal && (modal.shift || modal.date) && (
        <ShiftForm
          key={modal.shift?.id || `${modal.date}${modal.start}${modal.kind}`}
          modal={modal}
          staff={staff}
          days={days}
          away={away}
          availability={availability}
          onClose={() => setModal(null)}
          onDone={afterSave}
        />
      )}
      {modal?.away && me && (
        <AwayForm me={me} myName={myName} days={days} defaultDay={defaultDay} onClose={() => setModal(null)} onDone={afterSave} />
      )}
      {modal?.avail && me && (
        <AvailabilityForm me={me} myName={myName} firstWeek={modal.avail} onClose={() => setModal(null)} onDone={afterSave} />
      )}
      {modal?.pick && (
        <PickUp shift={modal.pick} me={me} myName={myName} mine={shifts.filter((s) => me && s.staff_id === me.id)} onClose={() => setModal(null)} onDone={afterSave} />
      )}
    </div>
  );
}

// ─── Add / edit a shift (managers) ────────────────────────────────────────────

function ShiftForm({ modal, staff, days, away, availability, onClose, onDone }) {
  const editing = modal.shift || null;
  const startDefault = editing ? hhmm(editing.start_time) : (modal.start || '07:00');
  const endDefault = editing ? hhmm(editing.end_time) : (() => {
    const len = modal.kind === 'off' ? 3 * 60 : 6 * 60;
    const m = (mins(startDefault) + len) % DAY_MIN;
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  })();

  const [kind, setKind] = useState(editing ? (isLabel(editing) ? 'label' : isNoService(editing) ? 'off' : isOpen(editing) ? 'open' : 'staff') : (modal.kind || 'staff'));
  const [labelType, setLabelType] = useState(editing && isOut(editing) ? 'out' : 'day');
  const [labelWho, setLabelWho] = useState(editing && isOut(editing) ? outWho(editing) : 'Nino');
  const [staffId, setStaffId] = useState(editing ? (editing.staff_id || (isWorked(editing) ? 'other' : '')) : '');
  const [otherName, setOtherName] = useState(editing && !editing.staff_id && isWorked(editing) ? editing.staff_name : '');
  const [date, setDate] = useState(editing ? editing.shift_date : modal.date);
  const [start, setStart] = useState(startDefault);
  const [end, setEnd] = useState(endDefault);
  const [sleepover, setSleepover] = useState(editing ? editing.shift_type === 'sleepover' : false);
  const [notes, setNotes] = useState(editing?.notes || '');
  const [extraDays, setExtraDays] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const sortedStaff = useMemo(
    () => [...(staff || [])].sort((a, b) => `${a.first_name} ${a.last_name}`.localeCompare(`${b.first_name} ${b.last_name}`)),
    [staff],
  );
  // a worker who has since been made inactive still shows on an old shift
  const missing = editing?.staff_id && !sortedStaff.some((s) => s.id === editing.staff_id);

  const overnight = mins(end) <= mins(start);
  const lengthMin = ((mins(end) - mins(start) + DAY_MIN) % DAY_MIN) || DAY_MIN;

  // does the chosen worker have a "can't work" time over this shift?
  const awayHit = useMemo(() => {
    if (kind !== 'staff' || !staffId || staffId === 'other' || !date || !start || !end) return null;
    const r = absRange({ shift_date: date, start_time: start, end_time: end });
    return (away || []).find((a) => {
      if (a.staff_id !== staffId) return false;
      const x = absRange(a);
      return r[0] < x[1] && x[0] < r[1];
    }) || null;
  }, [kind, staffId, date, start, end, away]);

  const toggleDay = (d) => setExtraDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));

  // workers who ticked this day and time of day as free
  const free = useMemo(() => (availability?.byDay?.[date]?.[slotOf(start)] || []), [availability, date, start]);
  const freeIds = useMemo(() => new Set(free.map((x) => x.id)), [free]);

  const save = async (e) => {
    e.preventDefault();
    setError('');
    let staff_id = null;
    let staff_name = kind === 'off' ? NO_SERVICE : OPEN;
    if (kind === 'staff') {
      if (staffId === 'other') {
        staff_name = otherName.trim();
        if (!staff_name) { setError('Type the worker\'s name.'); return; }
      } else if (staffId) {
        staff_id = staffId;
        const s = sortedStaff.find((x) => x.id === staffId);
        staff_name = s ? `${s.first_name} ${s.last_name}`.trim() : editing?.staff_name || 'Staff';
      } else { setError('Choose who is working, or make it an open shift.'); return; }
    }
    if (kind === 'label') {
      if (!notes.trim()) { setError('Type what the label should say.'); return; }
      staff_name = labelType === 'day' ? DAY_LABEL : `${OUT_PREFIX}${labelWho}`;
    }
    if (!date || !start || !end) { setError('Date, start and finish are needed.'); return; }
    const wholeDay = kind === 'label' && labelType === 'day';
    const base = {
      staff_id,
      staff_name,
      shift_type: kind !== 'off' && kind !== 'label' && sleepover ? 'sleepover' : typeFromStart(start),
      start_time: wholeDay ? '00:00' : start,
      end_time: wholeDay ? '23:59' : end,
      notes: notes.trim() || null,
    };
    setSaving(true);
    try {
      if (editing) {
        await updateRosterShift(editing.id, { ...base, shift_date: date });
        await onDone('Saved.');
      } else {
        const dates = [...new Set([date, ...extraDays])].sort();
        await createRosterShifts(dates.map((d) => ({ ...base, shift_date: d })));
        await onDone(dates.length > 1 ? `Added to ${dates.length} days.` : (kind === 'off' ? 'No service block added.' : kind === 'open' ? 'Open shift added.' : kind === 'label' ? 'Label added.' : 'Shift added.'));
      }
    } catch (err) {
      setError(err.message || 'Could not save.');
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!window.confirm('Remove this from the roster?')) return;
    setSaving(true);
    try {
      await deleteRosterShift(editing.id);
      await onDone('Removed.');
    } catch (err) {
      setError(err.message || 'Could not remove.');
      setSaving(false);
    }
  };

  const tab = (id, label) => (
    <button
      type="button"
      onClick={() => setKind(id)}
      className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${kind === id ? 'bg-white dark:bg-[#162036] text-slate-900 dark:text-slate-100 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700'}`}
    >{label}</button>
  );

  return (
    <Modal isOpen onClose={onClose} title={editing ? 'Change roster entry' : 'Add to roster'} icon={HiOutlineCalendarDays} size="lg">
      <form onSubmit={save}>
        <ModalBody>
          <div className="space-y-6">
            {error && <ModalError message={error} />}

            <div className="flex gap-1 rounded-xl bg-slate-100 dark:bg-[#0f172a] p-1">
              {tab('staff', 'Staff shift')}
              {tab('open', 'Open shift')}
              {tab('off', 'No service')}
              {tab('label', 'Label')}
            </div>

            {kind === 'staff' && (
              <>
                <FormSelect label="Who is working" required value={staffId} onChange={(e) => setStaffId(e.target.value)}>
                  <option value="">Choose a worker</option>
                  {missing && <option value={editing.staff_id}>{editing.staff_name}</option>}
                  {sortedStaff.map((s) => (
                    <option key={s.id} value={s.id}>{s.first_name} {s.last_name}{freeIds.has(s.id) ? ' (said they are free)' : ''}</option>
                  ))}
                  <option value="other">Someone not in the list</option>
                </FormSelect>
                {free.length > 0 && (
                  <p className="text-sm text-emerald-800 dark:text-emerald-200">Free at this time: {free.map((x) => x.name.split(' ')[0]).join(', ')}</p>
                )}
                {staffId === 'other' && (
                  <FormInput label="Worker's name" required value={otherName} onChange={(e) => setOtherName(e.target.value)} placeholder="First and last name" />
                )}
                {awayHit && (
                  <p className="rounded-lg bg-amber-50 dark:bg-amber-900/20 px-4 py-3 text-sm text-amber-900 dark:text-amber-200">
                    This worker said they can't work {fmtTime(awayHit.start_time)} to {fmtTime(awayHit.end_time)} that day{unavailableReason(awayHit) ? ` (${unavailableReason(awayHit)})` : ''}.
                  </p>
                )}
              </>
            )}
            {kind === 'open' && (
              <p className="text-sm text-slate-600 dark:text-slate-300">Nobody is on this shift yet. Staff see it on the roster and can pick it up themselves.</p>
            )}
            {kind === 'off' && (
              <p className="text-sm text-slate-600 dark:text-slate-300">Hours when no support is given, so they do not show as a gap and are not billed.</p>
            )}
            {kind === 'label' && (
              <>
                <p className="text-sm text-slate-600 dark:text-slate-300">A label explains the day. It is not a shift. Use it for a dialysis day, or for the hours a participant is out with another provider.</p>
                <div className="flex flex-wrap gap-2">
                  {LABEL_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => { setLabelType(p.type); setNotes(p.text); if (p.who) setLabelWho(p.who); if (p.start) { setStart(p.start); setEnd(p.end); } }}
                      className="rounded-lg border border-slate-200 dark:border-[#263554] px-3 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1e2d4a]"
                    >{p.label}</button>
                  ))}
                </div>
                <FormRow cols={2}>
                  <FormSelect label="Kind of label" value={labelType} onChange={(e) => setLabelType(e.target.value)}>
                    <option value="day">Whole day (shows at the top of the day)</option>
                    <option value="out">A participant is out for some hours</option>
                  </FormSelect>
                  {labelType === 'out' && (
                    <FormSelect label="Who is out" value={labelWho} onChange={(e) => setLabelWho(e.target.value)}>
                      {[...new Set([...HOUSE, 'Both', labelWho])].map((n) => <option key={n} value={n}>{n}</option>)}
                    </FormSelect>
                  )}
                </FormRow>
              </>
            )}

            {kind !== 'label' && <div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2.5">Usual times</p>
              <div className="flex flex-wrap gap-2">
                {(kind === 'off' ? OFF_PRESETS : PRESETS).map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => { setStart(p.start); setEnd(p.end); setSleepover(!!p.sleepover); }}
                    className="rounded-lg border border-slate-200 dark:border-[#263554] px-3 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1e2d4a]"
                  >{p.label} <span className="text-slate-400">{fmtTime(p.start)} to {fmtTime(p.end)}</span></button>
                ))}
              </div>
            </div>}

            {kind === 'label' && labelType === 'day' ? (
              <FormInput label="Date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
            ) : (
              <FormRow cols={3}>
                <FormInput label="Date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
                <FormInput label="Start" type="time" required value={start} onChange={(e) => setStart(e.target.value)} />
                <FormInput label="Finish" type="time" required value={end} onChange={(e) => setEnd(e.target.value)} hint={`${fmtHours(lengthMin)} hours${overnight ? ', ends next day' : ''}`} />
              </FormRow>
            )}

            {kind !== 'off' && kind !== 'label' && (
              <label className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300">
                <input type="checkbox" checked={sleepover} onChange={(e) => setSleepover(e.target.checked)} className="h-4 w-4 rounded border-slate-300" />
                Sleepover shift
              </label>
            )}

            {!editing && (
              <div>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2.5">Also on these days</p>
                <div className="flex flex-wrap gap-2">
                  {days.filter((d) => d !== date).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => toggleDay(d)}
                      aria-pressed={extraDays.includes(d)}
                      className={`rounded-lg border px-3 py-2 text-sm transition-colors ${extraDays.includes(d) ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 dark:border-[#263554] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1e2d4a]'}`}
                    >{fmtDay(d)}</button>
                  ))}
                  <button type="button" onClick={() => setExtraDays(days.filter((d) => d !== date))} className="rounded-lg px-3 py-2 text-sm text-slate-500 underline underline-offset-2">Every day</button>
                </div>
              </div>
            )}

            <FormTextarea
              label={kind === 'off' ? 'Reason' : kind === 'label' ? 'What the label says' : 'Notes'}
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={kind === 'off' ? 'For example: dialysis, day program' : kind === 'label' ? 'For example: Dialysis day, CP hours' : 'Anything the worker needs to know'}
            />
          </div>
        </ModalBody>
        <ModalFooter>
          {editing && <ButtonDanger onClick={remove} disabled={saving}>Remove</ButtonDanger>}
          <ButtonSecondary onClick={onClose} disabled={saving}>Cancel</ButtonSecondary>
          <ButtonPrimary type="submit" loading={saving}>{editing ? 'Save changes' : 'Add to roster'}</ButtonPrimary>
        </ModalFooter>
      </form>
    </Modal>
  );
}

// ─── "I can't work" (any worker, for themselves) ──────────────────────────────

function AwayForm({ me, myName, days, defaultDay, onClose, onDone }) {
  const [date, setDate] = useState(defaultDay);
  const [allDay, setAllDay] = useState(true);
  const [start, setStart] = useState('16:00');
  const [end, setEnd] = useState('19:00');
  const [reason, setReason] = useState('');
  const [extraDays, setExtraDays] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const toggleDay = (d) => setExtraDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));

  const save = async (e) => {
    e.preventDefault();
    if (!date) { setError('Choose the day.'); return; }
    setSaving(true);
    setError('');
    try {
      const dates = [...new Set([date, ...extraDays])].sort();
      await createRosterShifts(dates.map((d) => ({
        staff_id: me.id,
        staff_name: myName,
        shift_date: d,
        shift_type: 'morning',
        start_time: allDay ? '00:00' : start,
        end_time: allDay ? '23:59' : end,
        notes: `${UNAVAILABLE}${reason.trim() ? `: ${reason.trim()}` : ''}`,
        status: 'cancelled',
      })));
      await onDone('Saved. Whoever does the roster can see it.');
    } catch (err) {
      setError(err.message || 'Could not save.');
      setSaving(false);
    }
  };

  return (
    <Modal isOpen onClose={onClose} title="I can't work" icon={HiOutlineHandRaised} size="lg">
      <form onSubmit={save}>
        <ModalBody>
          <div className="space-y-6">
            {error && <ModalError message={error} />}
            <p className="text-sm text-slate-600 dark:text-slate-300">Tell the roster when you are not free, {me.first_name}. It shows a warning if someone puts you on at that time.</p>
            <FormInput label="Day" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
            <label className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300">
              <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} className="h-4 w-4 rounded border-slate-300" />
              The whole day
            </label>
            {!allDay && (
              <FormRow cols={2}>
                <FormInput label="From" type="time" required value={start} onChange={(e) => setStart(e.target.value)} />
                <FormInput label="Until" type="time" required value={end} onChange={(e) => setEnd(e.target.value)} />
              </FormRow>
            )}
            <div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2.5">Also on these days</p>
              <div className="flex flex-wrap gap-2">
                {days.filter((d) => d !== date).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleDay(d)}
                    aria-pressed={extraDays.includes(d)}
                    className={`rounded-lg border px-3 py-2 text-sm transition-colors ${extraDays.includes(d) ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 dark:border-[#263554] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1e2d4a]'}`}
                  >{fmtDay(d)}</button>
                ))}
              </div>
            </div>
            <FormInput label="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="For example: class, other job" />
          </div>
        </ModalBody>
        <ModalFooter>
          <ButtonSecondary onClick={onClose} disabled={saving}>Cancel</ButtonSecondary>
          <ButtonPrimary type="submit" loading={saving}>Save</ButtonPrimary>
        </ModalFooter>
      </form>
    </Modal>
  );
}

// ─── Pick up an open shift (any worker) ───────────────────────────────────────

function PickUp({ shift, me, myName, mine, onClose, onDone }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const r = absRange(shift);
  const clash = (mine || []).find((s) => { const x = absRange(s); return r[0] < x[1] && x[0] < r[1]; });

  const take = async () => {
    setSaving(true);
    setError('');
    try {
      await updateRosterShift(shift.id, { staff_id: me.id, staff_name: myName });
      await onDone('The shift is yours. It now shows under your name.');
    } catch (err) {
      setError(err.message || 'Could not pick up the shift.');
      setSaving(false);
    }
  };

  return (
    <Modal isOpen onClose={onClose} title="Pick up this shift" icon={HiOutlineCalendarDays} size="md">
      <ModalBody>
        <div className="space-y-6">
          {error && <ModalError message={error} />}
          <div>
            <p className="text-base font-semibold text-slate-900 dark:text-slate-100">{fmtDay(shift.shift_date, true)}</p>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              {fmtTime(shift.start_time)} to {fmtTime(shift.end_time)}, {fmtHours(paidMinutes(shift))} hours{sleepMinutes(shift) ? ' + sleepover' : ''}
            </p>
            {shift.notes && <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">{shift.notes}</p>}
          </div>
          {!me && <p className="text-sm text-amber-800 dark:text-amber-200">Your login is not linked to a name in the staff list, so you can't pick up shifts yet. Ask the office to fix it.</p>}
          {clash && <p className="text-sm text-amber-800 dark:text-amber-200">You already have a shift at this time ({fmtTime(clash.start_time)} to {fmtTime(clash.end_time)}).</p>}
        </div>
      </ModalBody>
      <ModalFooter>
        <ButtonSecondary onClick={onClose} disabled={saving}>Cancel</ButtonSecondary>
        <ButtonPrimary onClick={take} loading={saving} disabled={!me || !!clash}>Pick up shift</ButtonPrimary>
      </ModalFooter>
    </Modal>
  );
}

// ─── "Please share your availability" ─────────────────────────────────────────

// Shown to every worker until they have answered for next week. Also used on the dashboard.
export function AvailabilityPrompt({ me: meProp, onOpen, refreshKey }) {
  const { profile } = useAuth();
  const [me, setMe] = useState(meProp || null);
  const [state, setState] = useState('loading'); // loading | ask | done
  const [week, setWeek] = useState(upcomingMonday());

  useEffect(() => {
    if (meProp) { setMe(meProp); return; }
    if (!profile) return;
    let live = true;
    fetchStaff('active').then((list) => {
      if (!live) return;
      const email = (profile.email || '').toLowerCase();
      const name = (profile.full_name || '').trim().toLowerCase();
      setMe((list || []).find((s) => email && (s.email || '').toLowerCase() === email)
        || (list || []).find((s) => name && `${s.first_name} ${s.last_name}`.trim().toLowerCase() === name) || null);
    }).catch(() => {});
    return () => { live = false; };
  }, [meProp, profile]);

  useEffect(() => {
    if (!me) return undefined;
    let live = true;
    // ask about the first coming week that has no roster yet
    const first = upcomingMonday();
    fetchRoster(first, addDays(first, 13))
      .then((data) => {
        if (!live) return;
        const list = data || [];
        const rostered = list.some((r) => r.status !== 'cancelled' && r.shift_date <= addDays(first, 6));
        const w = rostered ? addDays(first, 7) : first;
        setWeek(w);
        setState(list.some((r) => isAvail(r) && r.staff_id === me.id && r.shift_date === w) ? 'done' : 'ask');
      })
      .catch(() => { if (live) setState('done'); });
    return () => { live = false; };
  }, [me, refreshKey]);

  if (!me || state !== 'ask') return null;
  const text = (
    <>
      <p className="text-base font-semibold text-slate-900 dark:text-slate-100">Please share your availability, {me.first_name}</p>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Tick the days and times you can work for the week of {fmtDay(week)} to {fmtDay(addDays(week, 6))}. It takes a minute and the roster is built from it.</p>
    </>
  );
  const cls = 'inline-flex items-center gap-2 rounded-lg bg-brand-600 hover:bg-brand-700 px-5 py-3 text-sm font-semibold text-white transition-colors';
  return (
    <div className="rounded-2xl border-2 border-brand-600 bg-brand-50 dark:bg-brand-900/20 p-6 lg:p-8 flex flex-wrap items-center justify-between gap-5">
      <div className="max-w-2xl">{text}</div>
      {onOpen
        ? <button onClick={() => onOpen(week)} className={cls}><HiOutlineCheckCircle className="h-5 w-5" />Share my availability</button>
        : <Link to={`/shift-roster?availability=${week}`} className={cls}><HiOutlineCheckCircle className="h-5 w-5" />Share my availability</Link>}
    </div>
  );
}

function AvailabilityForm({ me, myName, firstWeek, onClose, onDone }) {
  const [week, setWeek] = useState(firstWeek);
  const [picked, setPicked] = useState({}); // { date: Set of slot ids }
  const [note, setNote] = useState('');
  const [existing, setExisting] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(week, i)), [week]);
  const thisMonday = mondayOf(new Date());
  const weeks = [thisMonday, addDays(thisMonday, 7), addDays(thisMonday, 14), addDays(thisMonday, 21)];

  useEffect(() => {
    let live = true;
    setLoading(true);
    fetchRoster(week, week).then((data) => {
      if (!live) return;
      const mine = (data || []).filter((r) => isAvail(r) && r.staff_id === me.id);
      setExisting(mine);
      const a = mine.length ? readAvail(mine[mine.length - 1]) : { days: {}, note: '' };
      const p = {};
      Object.entries(a.days).forEach(([d, slots]) => { p[d] = new Set(slots); });
      setPicked(p);
      setNote(a.note);
    }).catch((err) => { if (live) setError(err.message || 'Could not load.'); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [week, me.id]);

  const toggle = (d, sl) => setPicked((prev) => {
    const next = { ...prev, [d]: new Set(prev[d] || []) };
    if (next[d].has(sl)) next[d].delete(sl); else next[d].add(sl);
    return next;
  });
  const setDay = (d, on) => setPicked((prev) => ({ ...prev, [d]: new Set(on ? SLOTS.map((x) => x.id) : []) }));
  const count = days.reduce((t, d) => t + (picked[d]?.size || 0), 0);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const out = {};
      days.forEach((d) => { if (picked[d]?.size) out[d] = SLOTS.map((x) => x.id).filter((x) => picked[d].has(x)); });
      await createRosterShifts([{
        staff_id: me.id,
        staff_name: myName,
        shift_date: week,
        shift_type: 'morning',
        start_time: '00:00',
        end_time: '23:59',
        notes: `${AVAIL} ${JSON.stringify({ days: out, note: note.trim() })}`,
        status: 'cancelled',
      }]);
      for (const old of existing) await deleteRosterShift(old.id);
      await onDone(count ? 'Thank you. Your availability is saved.' : 'Saved. You are marked as not available that week.');
    } catch (err) {
      setError(err.message || 'Could not save.');
      setSaving(false);
    }
  };

  return (
    <Modal isOpen onClose={onClose} title="My availability" icon={HiOutlineCheckCircle} size="lg">
      <form onSubmit={save}>
        <ModalBody>
          <div className="space-y-6">
            {error && <ModalError message={error} />}
            <FormSelect label="Week" value={week} onChange={(e) => setWeek(e.target.value)}>
              {[...new Set([...weeks, firstWeek])].sort().map((w) => (
                <option key={w} value={w}>{fmtDay(w)} to {fmtDay(addDays(w, 6))}{w === thisMonday ? ' (this week)' : w === weeks[1] ? ' (next week)' : ''}</option>
              ))}
            </FormSelect>
            <p className="text-sm text-slate-600 dark:text-slate-300">Tick every time you can work. Leave a day empty if you can't work it.</p>
            <div className={`space-y-3 ${loading ? 'opacity-50' : ''}`}>
              {days.map((d) => (
                <div key={d} className="grid gap-3 sm:grid-cols-[120px_1fr] sm:items-center">
                  <button type="button" onClick={() => setDay(d, (picked[d]?.size || 0) < SLOTS.length)} className="text-left text-sm font-medium text-slate-700 dark:text-slate-300 hover:underline" title="Tick or clear the whole day">{fmtDay(d)}</button>
                  <div className="grid grid-cols-3 gap-2">
                    {SLOTS.map((sl) => {
                      const on = !!picked[d]?.has(sl.id);
                      return (
                        <button
                          key={sl.id}
                          type="button"
                          aria-pressed={on}
                          onClick={() => toggle(d, sl.id)}
                          className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${on ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 dark:border-[#263554] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1e2d4a]'}`}
                        >
                          <span className="block text-sm font-semibold">{sl.label}</span>
                          <span className={`block text-[11px] ${on ? 'text-white/80' : 'text-slate-400'}`}>{sl.hours}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <FormInput label="Anything else (optional)" value={note} onChange={(e) => setNote(e.target.value)} placeholder="For example: not free 4pm to 7pm, want more hours" />
          </div>
        </ModalBody>
        <ModalFooter>
          <ButtonSecondary onClick={onClose} disabled={saving}>Cancel</ButtonSecondary>
          <ButtonPrimary type="submit" loading={saving} disabled={loading}>Save my availability</ButtonPrimary>
        </ModalFooter>
      </form>
    </Modal>
  );
}
