// Check a roster week against John's ROC (option 1) 2:1 / 1:1 windows: need 2 workers on in every 2:1 and 1:1 window (1:1 John + Nino/house).
const B = 'https://onelifefoundationndis.app/api/time-clock'
const [from, to] = process.argv.slice(2)
const rows = (await (await fetch(`${B}?action=roster&start_date=${from}&end_date=${to}`)).json()).filter(r => r.status !== 'cancelled' && r.staff_id)
const dial = new Set((await (await fetch(`${B}?action=roster&start_date=${from}&end_date=${to}`)).json()).filter(r => r.staff_name === 'Out: John' && /dialysis/i.test(r.notes || '')).map(r => r.shift_date))
const m = t => +t.slice(0, 2) * 60 + +t.slice(3, 5)
const add = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10) }
const on = (d, t) => rows.filter(r => { const s = m(r.start_time), e = m(r.end_time); if (r.shift_date === d) return t >= s && t < (e <= s ? 1440 : e); if (r.shift_date === add(d, -1) && e <= s) return t < e; return false }).map(r => r.staff_name.split(' ')[0])
const N = [['10:00', '12:00', '2:1'], ['12:00', '13:00', '1:1'], ['21:00', '22:00', '2:1']]
const D = [['10:30', '12:30', '2:1'], ['12:30', '13:30', '1:1'], ['13:30', '14:45', '2:1'], ['19:30', '20:00', '1:1'], ['20:00', '22:00', '2:1']]
for (let d = from; d <= to; d = add(d, 1)) {
  const win = dial.has(d) ? D : N; const bad = []
  for (const [a, b, k] of win) for (let t = m(a); t < m(b); t += 15) { const w = on(d, t); if (w.length < 2) { bad.push(`${k} ${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')} only ${w.join('+') || 'nobody'}`); break } }
  // long back-to-back shifts
  const day = new Date(d + 'T00:00:00Z').toUTCString().slice(0, 3)
  console.log(d, day, dial.has(d) ? 'DIALYSIS' : 'normal  ', bad.length ? 'GAPS: ' + bad.join('; ') : 'OK')
}
// back-to-back per worker
const byW = {}; for (const r of rows) (byW[r.staff_name] ||= []).push(r)
for (const [n, rs] of Object.entries(byW)) { const iv = rs.map(r => { const s = Date.parse(r.shift_date + 'T' + r.start_time.slice(0, 5) + 'Z'); let e = Date.parse(r.shift_date + 'T' + r.end_time.slice(0, 5) + 'Z'); if (e <= s) e += 864e5; return [s, e] }).sort((a, b) => a[0] - b[0]); for (let i = 0; i + 1 < iv.length; i++) if (iv[i + 1][0] - iv[i][1] < 8 * 36e5) console.log('SHORT BREAK', n, new Date(iv[i][1]).toISOString().slice(5, 16), '->', new Date(iv[i + 1][0]).toISOString().slice(5, 16), ((iv[i + 1][1] - iv[i][0]) / 36e5).toFixed(2) + ' h span') }
