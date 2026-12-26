// 22 Dec 2026 (Kevin: 'they gave availability yes'): 3rd worker during John's 2:1 while Nino home (no Aruma), only where availability allows.
const B = 'https://onelifefoundationndis.app/api/time-clock'
const rows = (await (await fetch(`${B}?action=roster&start_date=2026-12-21&end_date=2027-01-03`)).json()).filter(r => r.status !== 'cancelled')
const id = n => rows.find(r => r.staff_name === n && r.staff_id)?.staff_id
const tmpl = rows.find(r => r.staff_id)
const add = [
  ['Sukhsimran Kaur Manhani', '2026-12-31', '10:30', '14:45', "3rd worker: John's 2:1 before dialysis while Nino home (no Aruma)"],
  ['Santosh Ojha', '2027-01-01', '10:00', '13:00', "3rd worker: John's 2:1 / 1:1 while Nino home (public holiday)"],
  ['Vishali Gill', '2026-12-30', '20:00', '22:00', "3rd worker: John's 9-10 pm 2:1 while Nino home"],
  ['Vishali Gill', '2027-01-01', '20:00', '22:00', "3rd worker: John's 9-10 pm 2:1 while Nino home (public holiday)"],
  ['Gurpreet Kaur', '2027-01-03', '20:00', '22:00', "3rd worker: John's 8-10 pm 2:1 after dialysis while Nino home"],
]
for (const [n, d, s, e, note] of add) {
  if (rows.some(r => r.staff_name === n && r.shift_date === d && r.start_time.startsWith(s))) { console.log('exists', n, d); continue }
  const x = await fetch(`${B}?action=create-roster-shift`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'create-roster-shift', staff_id: id(n), staff_name: n, property_id: tmpl.property_id, property_name: tmpl.property_name, shift_date: d, shift_type: 'afternoon', start_time: s, end_time: e, status: 'scheduled', notes: note }) })
  console.log(x.status, n.split(' ')[0], d, s + '-' + e)
}
