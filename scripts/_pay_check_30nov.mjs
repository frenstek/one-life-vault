// Expected ABN pay per worker from the vault roster (as updated), 30 Nov - 13 Dec 2026. Rates: 42 wkday / 50 Sat / 60 Sun / 80 PH; 10pm-6am inside a shift = $160 sleepover.
const B = 'https://onelifefoundationndis.app/api/time-clock'
const rows = (await (await fetch(`${B}?action=roster&start_date=${process.argv[3]||'2026-11-30'}&end_date=${process.argv[4]||'2026-12-13'}`)).json()).filter(r => r.status !== 'cancelled' && r.staff_id && !String(r.notes || '').startsWith('AVAIL'))
const who = process.argv[2]
const PH = new Set([])
const m = t => +t.slice(0, 2) * 60 + +t.slice(3, 5)
const per = {}
for (const r of rows.sort((a, b) => (a.shift_date + a.start_time).localeCompare(b.shift_date + b.start_time))) {
  const n = r.staff_name; if (who && !n.startsWith(who)) continue
  const s = m(r.start_time); let e = m(r.end_time); if (e <= s) e += 1440
  let pay = 0, h = 0, so = false
  for (let t = s; t < e; t += 15) { const tod = t % 1440; if (tod >= 1320 || tod < 360) { so = true; continue }
    const d = new Date(r.shift_date + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + Math.floor(t / 1440)); const dow = d.getUTCDay(); const ds = d.toISOString().slice(0, 10)
    pay += (PH.has(ds) ? 80 : dow === 6 ? 50 : dow === 0 ? 60 : 42) / 4; h += .25 }
  if (so) pay += 160
  ;(per[n] ||= []).push(`${r.shift_date} ${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date(r.shift_date + 'T00:00:00Z').getUTCDay()]} ${r.start_time.slice(0, 5)}-${r.end_time.slice(0, 5)} ${h}h${so ? '+SO' : ''} $${pay}`)
  per[n].tot = (per[n].tot || 0) + pay
}
for (const [n, l] of Object.entries(per)) { console.log(`== ${n}  TOTAL $${l.tot}`); l.forEach(x => console.log('  ' + x)) }
