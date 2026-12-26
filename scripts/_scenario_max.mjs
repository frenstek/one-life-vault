// 22 Dec 2026: roster built to use John's plan in full (2:1 cap 42, 1:1 cap 24.5) + Nino 1:1 (cap 14), Jan CP. Same wage/claim model as _scenario_jan.mjs
import { buildWeek } from '../src/lib/silBilling.js';
const add = (d, n) => { const x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() + n); return x.toLocaleDateString('en-CA') }
const m = t => { const [h, x] = t.split(':').map(Number); return h * 60 + x }
const R = (d, a, b, name, id) => ({ shift_date: d, start_time: a + ':00', end_time: b + ':00', staff_name: name, staff_id: id || null, status: 'scheduled', notes: '' })
function wages(rows, tfnShare) { let tot = 0, hrs = 0, so = 0
  for (const r of rows.filter(r => r.staff_id)) { const s = m(r.start_time), e0 = m(r.end_time), e = e0 <= s ? e0 + 1440 : e0; let pay = 0, sleep = false
    for (let x = s; x < e; x += 15) { const mm = x % 1440; const day = new Date(r.shift_date + 'T00:00:00'); day.setDate(day.getDate() + Math.floor(x / 1440)); const dow = day.getDay()
      if (mm >= 1320 || mm < 360) { sleep = true; continue } pay += (dow === 6 ? 50 : dow === 0 ? 60 : 42) / 4; hrs += 0.25 }
    if (sleep) { pay += 160; so++ } tot += pay }
  return { hrs, so, wages: tot, sup: tot * tfnShare * 0.12 } }
const MON = '2027-01-11'
const out = [R(add(MON, -1), '13:00', '23:59', 'Out: Nino'), R(MON, '00:00', '13:00', 'Out: Nino'), R(add(MON, 3), '14:30', '17:30', 'Out: Nino'), R(add(MON, 4), '09:00', '13:00', 'Out: Nino'), R(add(MON, 6), '13:00', '23:59', 'Out: Nino'),
  R(add(MON, 1), '14:30', '19:30', 'Out: John'), R(add(MON, 3), '14:30', '19:30', 'Out: John'), R(add(MON, 5), '14:30', '19:30', 'Out: John')]
const rows = []; let k = 0; const W = (d, a, b) => rows.push(R(d, a, b, 'W' + (++k), 'w' + k))
for (let i = -1; i < 7; i++) { const d = add(MON, i), dow = new Date(d + 'T00:00:00').getDay(), dial = [2, 4, 6].includes(dow)
  W(d, '07:00', '13:00'); W(d, '07:00', '13:00'); W(d, '07:00', '13:00')          // 3 on 7am-1pm: John 2:1/1:1 + Nino 1:1/shared
  if (dial) { W(d, '13:00', '14:30'); W(d, '13:00', '14:30')                       // 2 on for John's dialysis prep
              if (dow !== 4) W(d, '14:30', '17:30')                                 // Nino home during dialysis (Tue, Sat)
              W(d, '17:30', '22:00'); W(d, '19:30', '22:00'); W(d, '19:30', '07:00') } // evening: 3 on 7:30-10pm
  else { W(d, '13:00', '22:00'); W(d, '15:00', '17:00'); W(d, '20:00', '22:00'); W(d, '20:00', '07:00') } }  // 2:1 15-16 + 9-10pm with Nino covered
const b = buildWeek(rows.concat(out), MON, { apportion: true }), J = b.invoices.John, N = b.invoices.Nino
const wk = rows.filter(r => r.shift_date >= MON && r.shift_date <= add(MON, 6)); const w = wages(wk, 0.45)
const sumq = (inv, rx) => inv.lines.filter(l => rx.test(l.description || '')).reduce((s, l) => s + Number(l.qty || 0), 0)
console.log(JSON.stringify({ shifts: wk.length, workerHours: w.hrs, sleepovers: w.so, wages: w.wages, super: +w.sup.toFixed(2), cost: +(w.wages + w.sup).toFixed(2),
  john: J.total, nino: N.total, claim: +(J.total + N.total).toFixed(2), margin: +(J.total + N.total - w.wages - w.sup).toFixed(2),
  john21_lines_qty: sumq(J, /2:1/), john11_qty: sumq(J, /\(1:1/), nino11_qty: sumq(N, /\(1:1/),
  johnWeeklyBudget: +(483047.80 / 52).toFixed(2), ninoWeeklyBudget: +(217988.53 / 52).toFixed(2) }, null, 1))
