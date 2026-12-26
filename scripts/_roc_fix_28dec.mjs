// 22 Dec 2026 (Kevin: roster next week 'with the proper breakdown, utilising the hours for john' + 'notices like johns dialysis changes and nino CP').
// Before-copy: _before_roc_28dec.json
const B = 'https://onelifefoundationndis.app/api/time-clock'
const all = await (await fetch(`${B}?action=roster&start_date=2026-12-21&end_date=2027-01-03`)).json()
const rows = all.filter(r => r.status !== 'cancelled')
const id = n => all.find(r => r.staff_name === n && r.staff_id)?.staff_id
const tmpl = rows.find(r => r.staff_name === 'Day label')
const find = (d, n, s) => rows.find(r => r.shift_date === d && r.staff_name === n && r.start_time.startsWith(s))
const patch = async (r, body, what) => { if (!r) { console.log('MISSING', what); return } const x = await fetch(B, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: r.id, action: 'update-roster', ...body }) }); console.log(x.status, what) }
const create = async (o, what) => { const x = await fetch(`${B}?action=create-roster-shift`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'create-roster-shift', property_id: tmpl.property_id, property_name: tmpl.property_name, status: 'scheduled', shift_type: 'afternoon', ...o }) }); console.log(x.status, what) }
// staff
await patch(find('2026-12-28', 'Santosh Ojha', '21:00'), { staff_id: id('Vishali Gill'), staff_name: 'Vishali Gill' }, 'Mon 28 night -> Vishali (Santosh had 17.75 h straight into Tue)')
await patch(find('2026-12-29', 'Sukhsimran Kaur Manhani', '10:30'), { end_time: '17:30' }, 'Tue 29 Sukh 10:30-5:30 pm')
await patch(find('2026-12-29', 'Vishali Gill', '14:30'), { start_time: '17:30' }, 'Tue 29 Vishali 5:30-10 pm')
await patch(find('2026-12-30', 'Santosh Ojha', '05:30'), { end_time: '13:00' }, 'Wed 30 Santosh 5:30 am-1 pm')
if (!find('2027-01-02', 'Gurpreet Kaur', '19:00')) await create({ staff_id: id('Gurpreet Kaur'), staff_name: 'Gurpreet Kaur', shift_date: '2027-01-02', start_time: '19:00', end_time: '22:00' }, 'Sat 2 Gurpreet 7-10 pm')
// notices (Day label)
const N = {
  '2026-12-28': "PUBLIC HOLIDAY. Nino at his mum's from Sun 27 - return time to confirm. No Aruma. John: 2:1 10-12 and 9-10 pm, 1:1 12-1.",
  '2026-12-29': 'Dialysis day: pick-up 2:45 pm, back ~7:30 pm. No Aruma (Robert on leave) - Nino home all day. John: 2:1 10:30-12:30, 1:30-2:45, 8-10 pm; 1:1 12:30-1:30, 7:30-8 pm.',
  '2026-12-30': 'No Aruma (Robert on leave) - Nino home all day. John: 2:1 10-12 and 9-10 pm, 1:1 12-1.',
  '2026-12-31': "NEW YEAR'S EVE. Dialysis day: pick-up 2:45 pm, back ~7:30 pm. No Aruma - Nino home. John: 2:1 10:30-12:30, 1:30-2:45, 8-10 pm; 1:1 12:30-1:30, 7:30-8 pm.",
  '2027-01-01': "PUBLIC HOLIDAY (New Year's Day). No Aruma - Nino home. John: 2:1 10-12 and 9-10 pm, 1:1 12-1.",
  '2027-01-02': 'Normal day - John has NO dialysis Saturday this week (moved to SUNDAY). No Aruma - Nino home. John: 2:1 10-12 and 9-10 pm, 1:1 12-1.',
  '2027-01-03': 'Dialysis day (SUNDAY this week): pick-up 2:45 pm, back ~7:30 pm. No Aruma - Nino home. John: 2:1 10:30-12:30, 1:30-2:45, 8-10 pm; 1:1 12:30-1:30, 7:30-8 pm.',
}
for (const [d, note] of Object.entries(N)) { const r = rows.find(x => x.shift_date === d && x.staff_name === 'Day label'); if (r) await patch(r, { notes: note }, 'label ' + d); else await create({ staff_name: 'Day label', shift_date: d, start_time: '00:00', end_time: '23:59', notes: note }, 'label new ' + d) }
