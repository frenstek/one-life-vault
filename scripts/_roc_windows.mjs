const [from, to] = process.argv.slice(2)
const pad = (d, k) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + k); return x.toISOString().slice(0, 10) }
const rows = await (await fetch(`https://onelifefoundationndis.app/api/time-clock?action=roster&start_date=${pad(from, -1)}&end_date=${to}`)).json()
const m = (t) => { const [h, mi] = t.split(':').map(Number); return h * 60 + mi }
const days = {}, labels = {}
for (const r of rows) {
  if (r.status === 'cancelled' || String(r.notes || '').startsWith('AVAIL')) continue
  if (r.staff_name === 'Day label') { labels[r.shift_date] = r.notes || ''; continue }
  const kind = r.staff_name === 'Out: John' ? 'outJ' : r.staff_id ? 'w' : null; if (!kind) continue
  const s = m(r.start_time), e0 = m(r.end_time), e = e0 <= s ? e0 + 1440 : e0
  ;(days[r.shift_date] ??= []).push([kind, s, Math.min(e, 1440)]); if (e > 1440) (days[pad(r.shift_date, 1)] ??= []).push([kind, 0, e - 1440])
}
const H = (h) => h * 60
const NORMAL = [[10, 13], [21, 22]], DIAL = [[10.5, 13.5], [13.5, 14.5], [19.5, 22]]
let need = 0, got = 0
for (let d = from; d <= to; d = pad(d, 1)) {
  const L = days[d] || [], dial = /Dialysis day/i.test(labels[d] || '')
  const parts = []
  for (const [a, b] of dial ? DIAL : NORMAL) {
    let ok = 0
    for (let x = H(a); x < H(b); x += 5) { const out = L.some(([k, s, e]) => k === 'outJ' && s <= x && x < e); const w = L.filter(([k, s, e]) => k === 'w' && s <= x && x < e).length; if (!out && w >= 2) ok += 5 }
    need += H(b) - H(a); got += ok; parts.push(`${a}-${b}: ${(ok / 60).toFixed(2)}/${b - a}`)
  }
  console.log(d, dial ? 'DIAL' : 'norm', parts.join('  '))
}
console.log('2:1 windows covered by two workers:', (got / 60).toFixed(2), 'of', (need / 60).toFixed(2), 'h')
