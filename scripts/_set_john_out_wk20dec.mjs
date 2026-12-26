// 21 Dec 2026: set 'Out: John' rows for WE 20 Dec to the real times in the progress notes (CRT rule: no claims while out; bill less when unsure).
//  15 Dec: ambulance ~2:30 pm (Santosh), back 7:40 pm (Sukhsimran)            -> 14:30-19:45
//  17 Dec: dental, ambulance 8:30 am (Divya), back ~11:45-12 (Santosh/Divya) -> NEW 08:30-12:00
//          dialysis pick-up ~2:20 pm (Divya), home ~7:45 pm (Navdeep)          -> 14:15-19:45
//  19 Dec: paramedics took him 1:30 pm (Santosh); home by 7 pm (Vishali)       -> 13:30-19:00
const B = 'https://onelifefoundationndis.app/api/time-clock'
const rows = await (await fetch(`${B}?action=roster&start_date=2026-12-14&end_date=2026-12-20`)).json()
const out = rows.filter(r => r.staff_name === 'Out: John' && r.status !== 'cancelled')
console.log('BEFORE', out.map(r => `${r.shift_date} ${r.start_time}-${r.end_time} ${r.notes}`))
const set = { '2026-12-15': ['14:30', '19:45', 'Dialysis (ambulance ~2:30 pm, back 7:40 pm, per notes)'],
              '2026-12-17': ['14:15', '19:45', 'Dialysis (picked up ~2:20 pm, home ~7:45 pm, per notes)'],
              '2026-12-19': ['13:30', '19:00', 'Dialysis (paramedics 1:30 pm, home by 7 pm, per notes)'] }
const patch = async (body) => { const r = await fetch(B, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); if (!r.ok) throw new Error(await r.text()); return r.json() }
for (const [d, [s, e, n]] of Object.entries(set)) {
  const r = out.filter(x => x.shift_date === d)
  if (r.length !== 1) throw new Error(`${d}: ${r.length} Out: John rows`)
  await patch({ id: r[0].id, action: 'update-roster', start_time: s, end_time: e, notes: n })
}
const tmpl = out.find(x => x.shift_date === '2026-12-17')
if (!out.some(x => x.shift_date === '2026-12-17' && x.start_time.startsWith('08:30'))) {
  const r = await fetch(`${B}?action=create-roster-shift`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'create-roster-shift', staff_name: 'Out: John', property_id: tmpl.property_id, property_name: tmpl.property_name, shift_date: '2026-12-17', shift_type: tmpl.shift_type, start_time: '08:30', end_time: '12:00', notes: 'Dental appointment, Royal Dental Hospital (ambulance 8:30 am, back ~11:45 am, with Santosh, per notes)' }) })
  if (!r.ok) throw new Error(await r.text())
}
const after = (await (await fetch(`${B}?action=roster&start_date=2026-12-14&end_date=2026-12-20`)).json()).filter(r => r.staff_name === 'Out: John' && r.status !== 'cancelled')
console.log('AFTER', after.map(r => `${r.shift_date} ${r.start_time}-${r.end_time} ${r.notes}`))
