// 22 Dec 2026: does the house roster deliver the ROC (2:1 38 h, 1:1 21.5 h a week)? roster API, 6am-10pm only
const [from, to] = process.argv.slice(2)
const rows = await (await fetch(`https://onelifefoundationndis.app/api/time-clock?action=roster&start_date=${from}&end_date=${to}`)).json()
const m = (t) => { const [h, mi] = t.split(':').map(Number); return h * 60 + mi }
const days = {}
for (const r of rows) {
  if (r.status === 'cancelled' || String(r.notes || '').startsWith('AVAIL')) continue
  const d = r.shift_date, s = m(r.start_time), e0 = m(r.end_time), e = e0 <= s ? e0 + 1440 : e0
  const kind = r.staff_name === 'Out: John' ? 'outJ' : r.staff_name === 'Out: Nino' ? 'outN' : r.staff_id ? 'w' : null
  if (!kind) continue
  const add = (day, a, b) => { (days[day] ??= []).push([kind, a, b]) }
  add(d, s, Math.min(e, 1440)); if (e > 1440) { const nd = new Date(d + 'T00:00:00Z'); nd.setUTCDate(nd.getUTCDate() + 1); add(nd.toISOString().slice(0, 10), 0, e - 1440) }
}
let T = { two: 0, oneAlone: 0, oneShared: 0, none: 0, out: 0 }
for (const d of Object.keys(days).sort()) {
  if (d < from || d > to) continue
  const L = days[d]; const t = { two: 0, oneAlone: 0, oneShared: 0, none: 0, out: 0 }
  for (let x = 360; x < 1320; x += 5) {
    const on = (k) => L.filter(([kk, a, b]) => kk === k && a <= x && x < b).length
    if (on('outJ')) { t.out += 5; continue }
    const w = on('w'), ninoOut = on('outN') > 0
    if (w >= 2) t.two += 5; else if (w === 1) (ninoOut ? t.oneAlone += 5 : t.oneShared += 5); else t.none += 5
  }
  for (const k in t) T[k] += t[k]
  console.log(d, Object.entries(t).map(([k, v]) => `${k} ${(v / 60).toFixed(2)}`).join('  '))
}
console.log('WEEK', Object.entries(T).map(([k, v]) => `${k} ${(v / 60).toFixed(2)}`).join('  '))
