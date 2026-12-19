// Check for the shared period 26 Jun - 16 Aug 2026: every 15 minutes, staff billed across John + Darrell <= staff on the roster.
// Same rules as _make_john_replacement_shared.mjs. Worker-equivalents: 1:1 = 1, 2:1 = 2, 1:3 with own worker = 1, split = 0.5 each.
import fs from 'node:fs'
const days = JSON.parse(fs.readFileSync(new URL('./john_shared_period_days.json', import.meta.url), 'utf8'))
const mm = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m }
const DOUT = JSON.parse(fs.readFileSync(new URL('./darrell_out_from_notes.json', import.meta.url), 'utf8'))
// rounded to the half hour the way that bills John less: leaving rounded later, returning rounded earlier
const darrellOut = (d) => (DOUT[d] && !d.startsWith('_') ? [[Math.ceil(DOUT[d][0][0] / 30) * 30, Math.floor(DOUT[d][0][1] / 30) * 30]] : [])
const inA = (m, a) => a.some(([f, t]) => m >= f && m < t)
let bad = 0, slots = 0, rosterMin = 0, billedMin = 0, cur, cap11, cap21, two = 0, one = 0
for (const day of days) {
  const dow = new Date(day.date + 'T12:00:00').getDay()
  const mon = new Date(day.date + 'T12:00:00'); mon.setDate(mon.getDate() - ((dow + 6) % 7)); const k = mon.toISOString().slice(0, 10)
  if (k !== cur) { cur = k; cap11 = 1470; cap21 = 2520 }
  let day21 = 360
  const ws = day.workers.map((w) => { let f = mm(w.from), t = mm(w.to); if (t <= f) t += 1440; return [f, Math.min(t, 1320)] })
  const JO = (day.johnOut || []).map((o) => [mm(o.from), mm(o.to)]), DO = darrellOut(day.date)
  for (let m = 360; m < 1320; m += 15) {
    const n = ws.filter(([f, t]) => m >= f && m < t).length; rosterMin += n * 15
    const J = !inA(m, JO), D = !inA(m, DO); let used = 0
    if (J && D) { if (n === 1) used = 1; else if (n >= 2) { used = 2; if (cap11 >= 15) { cap11 -= 15; one += 15 } } }
    else if (J && n) { if (n >= 2 && cap21 >= 15 && day21 >= 15) { cap21 -= 15; day21 -= 15; used = 2; two += 15 } else { used = 1; if (cap11 >= 15) { cap11 -= 15; one += 15 } } }
    else if (D && n) used = 1
    billedMin += used * 15; slots++
    if (used > n) { bad++; console.log('OVER', day.date, m, 'billed', used, 'roster', n) }
  }
}
console.log({ slots, overBilledSlots: bad, rosterWorkerHours: rosterMin / 60, billedWorkerHours: billedMin / 60 })
