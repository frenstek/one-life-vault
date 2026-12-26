// 22 Dec 2026 quadruple check: roster shift vs notes by the SAME worker on the same date (shift field may be blank)
const add = (d, n) => { const x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() + n); return x.toLocaleDateString('en-CA') }
const rows = (await (await fetch('https://onelifefoundationndis.app/api/time-clock?action=roster&start_date=2026-12-07&end_date=2026-12-13')).json()).filter(r => r.status !== 'cancelled' && r.staff_id && !String(r.notes||'').startsWith('AVAIL'))
const out = {}; for (const r of (await (await fetch('https://onelifefoundationndis.app/api/time-clock?action=roster&start_date=2026-12-07&end_date=2026-12-13')).json())) if (/^Out: /.test(r.staff_name)) (out[r.shift_date] ??= []).push(r.staff_name + ' ' + r.start_time.slice(0,5) + '-' + r.end_time.slice(0,5))
const N = {}
for (const p of ['John Eric Ross', 'Antonino Fiorito']) N[p] = await (await fetch(`https://onelifefoundationndis.app/api/features?action=pn-list&participant_name=${encodeURIComponent(p)}&start_date=2026-12-06&end_date=2026-12-14`)).json()
const first = (s) => (s || '').toLowerCase().split(/\s+/)[0]
let issues = 0
for (const r of rows.sort((a, b) => (a.shift_date + a.start_time).localeCompare(b.shift_date + b.start_time))) {
  const res = []
  for (const p of ['John Eric Ross', 'Antonino Fiorito']) {
    const hits = N[p].filter(n => first(n.staff_name) === first(r.staff_name) && (n.note_date === r.shift_date || (n.note_date === add(r.shift_date, 1) && r.end_time < r.start_time)))
    res.push(p.split(' ')[0] + ':' + (hits.length ? hits.map(h => (h.shift || '[blank]') + ' @' + h.note_date.slice(5)).join(',') : 'NONE'))
  }
  if (res.some(x => x.includes('NONE'))) issues++
  console.log(r.shift_date, r.start_time.slice(0, 5) + '-' + r.end_time.slice(0, 5), r.staff_name.padEnd(24), res.join('  |  '), (out[r.shift_date] || []).filter(x => /Nino/.test(x)).join(';'))
}
console.log('shifts', rows.length, 'with a NONE:', issues)
