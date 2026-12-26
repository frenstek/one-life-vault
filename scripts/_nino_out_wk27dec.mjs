// 22 Dec 2026 (Kevin: 'just make sure we dont bill'): Nino's away times for 21-27 Dec. Labels only, no staff changes. Check against notes before invoicing.
const B = 'https://onelifefoundationndis.app/api/time-clock'
const rows = await (await fetch(`${B}?action=roster&start_date=2026-12-21&end_date=2026-12-27`)).json()
const tmpl = rows.find(r => r.staff_name === 'Out: John')
const want = [['2026-12-22', '14:30', '20:00', 'CP (Aruma, Gyan)'], ['2026-12-23', '09:00', '13:00', 'CP hours'], ['2026-12-24', '14:30', '17:30', 'CP hours'], ['2026-12-27', '13:00', '23:59', "CP then at mum's"]]
for (const [d, s, e, n] of want) {
  if (rows.some(r => r.staff_name === 'Out: Nino' && r.shift_date === d && r.start_time.startsWith(s) && r.status !== 'cancelled')) { console.log('exists', d, s); continue }
  const r = await fetch(`${B}?action=create-roster-shift`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'create-roster-shift', staff_name: 'Out: Nino', property_id: tmpl.property_id, property_name: tmpl.property_name, shift_date: d, shift_type: 'afternoon', start_time: s, end_time: e, notes: n, status: 'scheduled' }) })
  if (!r.ok) throw new Error(await r.text())
}
const after = (await (await fetch(`${B}?action=roster&start_date=2026-12-21&end_date=2026-12-27`)).json()).filter(r => r.staff_name === 'Out: Nino' && r.status !== 'cancelled').sort((a, b) => (a.shift_date + a.start_time).localeCompare(b.shift_date + b.start_time))
console.log(after.map(r => `${r.shift_date} ${r.start_time.slice(0, 5)}-${r.end_time.slice(0, 5)} (${r.notes})`).join('\n'))
