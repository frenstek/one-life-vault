// 22 Dec 2026 (Kevin 'triple check' + 'share some to the rest as long as they are available'). Before-copy _before_share_28dec.json
const B = 'https://onelifefoundationndis.app/api/time-clock'
const all = await (await fetch(`${B}?action=roster&start_date=2026-12-21&end_date=2027-01-03`)).json()
const rows = all.filter(r => r.status !== 'cancelled')
const id = n => all.find(r => r.staff_name === n && r.staff_id)?.staff_id
const tmpl = rows.find(r => r.staff_name === 'Day label')
const find = (d, n, s) => rows.find(r => r.shift_date === d && r.staff_name === n && r.start_time.startsWith(s))
const patch = async (r, body, what) => { if (!r) { console.log('MISSING', what); return } const x = await fetch(B, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: r.id, action: 'update-roster', ...body }) }); console.log(x.status, what) }
await patch(find('2026-12-28', 'Divya Karki', '08:00'), { start_time: '07:00' }, 'Mon 28 Divya 7 am-1 pm (7-8 am gap)')
await patch(find('2027-01-01', 'Santosh Ojha', '07:00'), { staff_id: id('Divya Karki'), staff_name: 'Divya Karki' }, 'Fri 1 7 am-1 pm Santosh -> Divya')
await patch(find('2026-12-30', 'Vishali Gill', '17:30'), { start_time: '21:00' }, 'Wed 30 Vishali 9 pm-8 am (Navdeep covers 5:30-9)')
await patch(find('2027-01-02', 'Vishali Gill', '16:00'), { start_time: '21:00' }, 'Sat 2 Vishali 9 pm-8 am')
await patch(find('2027-01-02', 'Gurpreet Kaur', '19:00'), { start_time: '16:00' }, 'Sat 2 Gurpreet 4-10 pm')
if (!rows.find(r => r.staff_name === 'Out: Nino' && r.shift_date === '2026-12-28')) {
  const x = await fetch(`${B}?action=create-roster-shift`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'create-roster-shift', staff_name: 'Out: Nino', property_id: tmpl.property_id, property_name: tmpl.property_name, shift_date: '2026-12-28', shift_type: 'afternoon', start_time: '00:00', end_time: '23:59', status: 'scheduled', notes: "At mum's (public holiday) - return time TBC, set from the notes before invoicing" }) }); console.log(x.status, 'Out: Nino Mon 28 (provisional)') }
