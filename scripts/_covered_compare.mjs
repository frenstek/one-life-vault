import fs from 'fs'
import { splitShift } from '../src/lib/payRun.js'
const B = 'https://onelifefoundationndis.app/api/time-clock'
const prev = (await (await fetch(`${B}?action=roster&start_date=2026-12-27&end_date=2026-12-27`)).json())
const snap = f => [...prev, ...JSON.parse(fs.readFileSync(f, 'utf8'))]
const live = (await (await fetch(`${B}?action=roster&start_date=2026-12-27&end_date=2027-01-03`)).json())
const T = (d, t) => Date.parse(d + 'T' + t + ':00Z')
function measure(all) {
  const rows = all.filter(r => r.status !== 'cancelled' && !String(r.notes || '').startsWith('AVAIL'))
  const iv = r => { const s = T(r.shift_date, r.start_time.slice(0, 5)); let e = T(r.shift_date, r.end_time.slice(0, 5)); if (e <= s) e += 864e5; if (r.end_time.startsWith('23:59')) e += 6e4; return [s, e] }
  const W = rows.filter(r => r.staff_id && r.staff_name !== 'Open shift'), JO = rows.filter(r => r.staff_name === 'Out: John').map(iv), NO = rows.filter(r => r.staff_name === 'Out: Nino').map(iv)
  const dial = new Set(rows.filter(r => r.staff_name === 'Out: John' && r.shift_date >= '2026-12-28').map(r => r.shift_date))
  const want = (d, m) => dial.has(d) ? ((m >= 630 && m < 750) || (m >= 810 && m < 870) || (m >= 1200 && m < 1320) ? 2 : (m >= 750 && m < 810) || (m >= 1170 && m < 1200) ? 1 : 0) : ((m >= 600 && m < 720) || (m >= 1260 && m < 1320) ? 2 : (m >= 720 && m < 780) ? 1 : 0)
  const CP = [['2026-12-29', '14:30', '17:30'], ['2026-12-30', '09:00', '13:00'], ['2026-12-31', '14:30', '17:30'], ['2027-01-02', '14:30', '17:30'], ['2027-01-03', '13:00', '16:00']]
  const inCP = t => CP.some(([d, a, b]) => t >= T(d, a) && t < T(d, b))
  let two = 0, one = 0, cp = 0, cpNeed = 0, nobody = 0
  for (let t = T('2026-12-28', '00:00'); t < T('2027-01-04', '00:00'); t += 15 * 6e4) {
    const d = new Date(t).toISOString().slice(0, 10), m = (t / 6e4) % 1440
    const w = W.filter(r => { const [s, e] = iv(r); return t >= s && t < e }).length
    const jHome = !JO.some(([s, e]) => t >= s && t < e), nHome = !NO.some(([s, e]) => t >= s && t < e)
    const need = jHome ? want(d, m) : 0
    if (need === 2 && w >= 2) two += .25
    if (need === 1 && w >= 1) one += .25
    if (nHome && inCP(t)) { cpNeed += .25; if (w - (need === 2 ? 2 : need === 1 ? 1 : 0) >= 1) cp += .25 }
    if ((jHome || nHome) && w === 0) nobody += .25
  }
  let hrs = 0, so = 0; for (const r of W.filter(r => r.shift_date >= '2026-12-28')) { const x = splitShift(r.shift_date, r.start_time.slice(0, 5), r.end_time.slice(0, 5)); hrs += x.hours; so += x.sleepover }
  return { john2to1: two, john1to1: one, ninoCP: `${cp}/${cpNeed}`, noWorker: nobody, staffHours: hrs, sleepovers: so, open: rows.filter(r => r.staff_name === 'Open shift' && r.shift_date >= '2026-12-28').length }
}
console.log('BEFORE tonight (17 Dec roster + 4 open shifts):', JSON.stringify(measure(snap('_before_roc_28dec.json'))))
console.log('NOW:', JSON.stringify(measure(live)))
