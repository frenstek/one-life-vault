// 22 Dec 2026: wages vs claim (CRT method) - now (WE 20 Dec), Jan same roster, Jan plan-based roster. Nino CP from 11 Jan: Mon 9-13, Thu 14:30-17:30, Fri 9-13; Nino at mum's Sun 13:00 to Mon 9:00 (then CP to 13:00).
import { buildWeek } from '../src/lib/silBilling.ninoA_test.js';
const add = (d, n) => { const x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() + n); return x.toLocaleDateString('en-CA') }
const m = t => { const [h, x] = t.split(':').map(Number); return h * 60 + x }
const TFN = /Divya|Sukhsimran|Santosh|TFN/i
function wages(rows) { let tot = 0, hrs = 0, so = 0, tfn = 0
  for (const r of rows.filter(r => r.staff_id)) { const s = m(r.start_time), e0 = m(r.end_time), e = e0 <= s ? e0 + 1440 : e0; let pay = 0, sleep = false
    for (let x = s; x < e; x += 15) { const mm = x % 1440; const day = new Date(r.shift_date + 'T00:00:00'); day.setDate(day.getDate() + Math.floor(x / 1440)); const dow = day.getDay()
      if (mm >= 1320 || mm < 360) { sleep = true; continue } pay += (dow === 6 ? 50 : dow === 0 ? 60 : 42) / 4; hrs += 0.25 }
    if (sleep) { pay += 160; so++ } tot += pay; if (TFN.test(r.staff_name)) tfn += pay }
  return { hrs, so, wages: tot, sup: tfn * 0.12 } }
const R = (d, a, b, name, id) => ({ shift_date: d, start_time: a + ':00', end_time: b + ':00', staff_name: name, staff_id: id || null, status: 'scheduled', notes: '' })
function janOut(mon) { const d = i => add(mon, i); return [
  R(add(mon, -1), '13:00', '23:59', 'Out: Nino'), R(d(0), '00:00', '13:00', 'Out: Nino'), R(d(3), '14:30', '17:30', 'Out: Nino'), R(d(4), '09:00', '13:00', 'Out: Nino'), R(d(6), '13:00', '23:59', 'Out: Nino'),
  R(d(1), '14:30', '19:30', 'Out: John'), R(d(3), '14:30', '19:30', 'Out: John'), R(d(5), '14:30', '19:30', 'Out: John')] }
async function run(label, mon, rows) { const b = buildWeek(rows, mon, { apportion: true }); const w = wages(rows.filter(r => r.shift_date >= mon && r.shift_date <= add(mon, 6)))
  const J = b.invoices.John, N = b.invoices.Nino; const claim = J.total + N.total, cost = w.wages + w.sup
  const h = (inv, rx) => inv.lines.filter(l => rx.test(l.description || '')).reduce((s, l) => s + Number(l.qty || 0) * (/(worker \d of 2)/.test(l.description) ? 1 : 1), 0)
  return { label, workerHours: w.hrs, sleepovers: w.so, wages: w.wages, super: w.sup, cost, john: J.total, nino: N.total, claim, margin: claim - cost,
    j21: h(J, /2:1/), j11: h(J, /1:1 Support/), n11: h(N, /1:1 Support/) } }
const out = []
// 1. NOW: actual roster WE 20 Dec
const now = (await (await fetch('https://onelifefoundationndis.app/api/time-clock?action=roster&start_date=2026-12-13&end_date=2026-12-21')).json()).filter(x => x.status !== 'cancelled' && !String(x.notes||'').startsWith('AVAIL'))
out.push(await run('Now: roster WE 20 Dec (actual)', '2026-12-14', now))
// 2. JAN same roster: shift WE 20 Dec staff rows by 28 days, Jan out-times
const MON = '2027-01-11'
const same = now.filter(r => r.staff_id).map(r => ({ ...r, shift_date: add(r.shift_date, 28) })).concat(janOut(MON))
out.push(await run('Jan, same roster, Nino CP 11 h', MON, same))
// 3. JAN plan-based roster: two workers 7am-1pm every day + 9 or 8-10pm; cover Nino when home during dialysis
const nr = []; const id = n => 'x' + n
for (let i = -1; i < 7; i++) { const d = add(MON, i), dow = new Date(d + 'T00:00:00').getDay(), dial = [2, 4, 6].includes(dow)
  nr.push(R(d, '07:00', '13:00', 'Worker A TFN', id('a'))); nr.push(R(d, '07:00', '13:00', 'Worker B', id('b')))
  if (dial) { nr.push(R(d, '13:00', '14:30', 'Worker A2 TFN', id('a2'))); if (dow !== 4) nr.push(R(d, '14:30', '17:30', 'Worker C', id('c')))
              nr.push(R(d, '17:30', '22:00', 'Worker C2', id('c2'))); nr.push(R(d, '19:30', '07:00', 'Night', id('n'))) }
  else { nr.push(R(d, '13:00', '20:00', 'Worker C TFN', id('c'))); nr.push(R(d, '15:00', '16:00', 'Worker B2', id('b2'))); nr.push(R(d, '20:00', '22:00', 'Worker C2', id('c2'))); nr.push(R(d, '20:00', '07:00', 'Night', id('n'))) } }
out.push(await run('Jan, plan-based roster (John 2:1 + 1:1)', MON, nr.concat(janOut(MON))))
console.log(JSON.stringify(out, null, 1))
