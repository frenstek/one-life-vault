// 22 Dec 2026 (Obeida 22 Dec, Stacey's Christmas request): Nino away from the house 24 Dec 5:30 pm (to family home after CP) until 25 Dec 7 pm (Amir returns him). Labels only; staff shifts unchanged (roster already sent to staff).
const B = 'https://onelifefoundationndis.app/api/time-clock'
const rows = await (await fetch(`${B}?action=roster&start_date=2026-12-24&end_date=2026-12-25`)).json()
const tmpl = rows.find(r => r.staff_name === 'Out: John')
const have = rows.filter(r => r.staff_name === 'Out: Nino' && r.status !== 'cancelled')
if (have.length) { console.log('already there', have.map(r => r.shift_date + ' ' + r.start_time + '-' + r.end_time)); process.exit(0) }
for (const [d, s, e] of [['2026-12-24', '17:30', '23:59'], ['2026-12-25', '00:00', '19:00']]) {
  const r = await fetch(`${B}?action=create-roster-shift`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'create-roster-shift', staff_name: 'Out: Nino', property_id: tmpl.property_id, property_name: tmpl.property_name, shift_date: d, shift_type: 'afternoon', start_time: s, end_time: e, notes: 'With family', status: 'scheduled' }) })
  if (!r.ok) throw new Error(await r.text())
}
const after = (await (await fetch(`${B}?action=roster&start_date=2026-12-24&end_date=2026-12-25`)).json()).filter(r => /^Out: /.test(r.staff_name))
console.log(after.map(r => `${r.shift_date} ${r.start_time}-${r.end_time} ${r.staff_name} (${r.notes})`).join('\n'))
