// 22 Dec 2026 (Kevin: 'make the roster, we just need to add more hours'): 3rd worker for every remaining John 2:1 window while Nino is home. Staff to CONFIRM (outside their stated availability).
const B = 'https://onelifefoundationndis.app/api/time-clock'
const rows = (await (await fetch(`${B}?action=roster&start_date=2026-12-21&end_date=2027-01-03`)).json()).filter(r => r.status !== 'cancelled')
const id = n => rows.find(r => r.staff_name === n && r.staff_id)?.staff_id
const tmpl = rows.find(r => r.staff_id)
const add = [
  ['Divya Karki', '2026-12-29', '10:30', '14:45', "3rd worker: John's 2:1 while Nino home - TO CONFIRM"],
  ['Gurpreet Kaur', '2026-12-29', '20:00', '22:00', "3rd worker: John's 8-10 pm 2:1 after dialysis - TO CONFIRM"],
  ['Divya Karki', '2026-12-30', '10:00', '13:00', "3rd worker: John's 2:1 + Nino's CP time (no Aruma) - TO CONFIRM"],
  ['Avneet Kaur', '2026-12-31', '20:00', '22:00', "3rd worker: John's 8-10 pm 2:1 after dialysis - TO CONFIRM"],
  ['Avneet Kaur', '2027-01-02', '10:00', '13:00', "3rd worker: John's 2:1 while Nino home - TO CONFIRM"],
  ['Navdeep Kaur Padda', '2027-01-02', '20:00', '22:00', "3rd worker: John's 9-10 pm 2:1 - TO CONFIRM"],
]
for (const [n, d, s, e, note] of add) {
  if (rows.some(r => r.staff_name === n && r.shift_date === d && r.start_time.startsWith(s))) { console.log('exists', n, d); continue }
  const x = await fetch(`${B}?action=create-roster-shift`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'create-roster-shift', staff_id: id(n), staff_name: n, property_id: tmpl.property_id, property_name: tmpl.property_name, shift_date: d, shift_type: 'afternoon', start_time: s, end_time: e, status: 'scheduled', notes: note }) })
  console.log(x.status, n.split(' ')[0], d, s + '-' + e)
}
// Sun 3 morning: Navdeep starts 10:30 (was 1:30)
const nav = rows.find(r => r.staff_name === 'Navdeep Kaur Padda' && r.shift_date === '2027-01-03' && r.start_time.startsWith('13:30'))
if (nav) { const x = await fetch(B, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: nav.id, action: 'update-roster', start_time: '10:30', notes: "Starts 10:30: 3rd worker for John's 2:1 + Nino (no Aruma) - TO CONFIRM" }) }); console.log(x.status, 'Navdeep Sun 3 10:30-10 pm') }
