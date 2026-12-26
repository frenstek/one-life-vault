// 22 Dec 2026: Gurpreet (WA 21 Dec 'keep me on same days: Mon 4-10, Wed sleepover, Fri 4-10, Sun 4-10'). Wed 30 night Vishali -> Gurpreet; Thu 31 night Gurpreet -> Vishali (to confirm with Vishali). Sun 3 stays Navdeep; Gurpreet has Sat 2 4-10 this week.
const B = 'https://onelifefoundationndis.app/api/time-clock'
const rows = (await (await fetch(`${B}?action=roster&start_date=2026-12-21&end_date=2027-01-03`)).json()).filter(r => r.status !== 'cancelled')
const id = n => rows.find(r => r.staff_name === n && r.staff_id)?.staff_id
const find = (d, n, s) => rows.find(r => r.shift_date === d && r.staff_name === n && r.start_time.startsWith(s))
const patch = async (r, body, what) => { if (!r) return console.log('MISSING', what); const x = await fetch(B, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: r.id, action: 'update-roster', ...body }) }); console.log(x.status, what) }
await patch(find('2026-12-30', 'Vishali Gill', '21:00'), { staff_id: id('Gurpreet Kaur'), staff_name: 'Gurpreet Kaur', notes: 'Gurpreet usual Wed sleepover (her request 21 Dec)' }, 'Wed 30 night -> Gurpreet')
await patch(find('2026-12-31', 'Gurpreet Kaur', '19:00'), { staff_id: id('Vishali Gill'), staff_name: 'Vishali Gill', notes: 'Swapped with Gurpreet (Wed night) - confirm with Vishali' }, 'Thu 31 night -> Vishali')
