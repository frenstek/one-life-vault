// 22 Dec 2026 (Kevin: 'make the roster for next week', OLF): fill open shifts from availability. Tue 29 2:30-10 -> (then) Avneet on open nights Tue 29 + Sun 3 (Kevin 'why not roster').
const B = 'https://onelifefoundationndis.app/api/time-clock'
const rows = await (await fetch(`${B}?action=roster&start_date=2026-12-21&end_date=2027-01-03`)).json()
const id = (n) => rows.find(r => r.staff_name === n && r.staff_id)?.staff_id
const want = [['2026-12-29', '19:00', 'Avneet Kaur'], ['2027-01-03', '19:00', 'Avneet Kaur']]
for (const [d, s, n] of want) {
  const r = rows.find(x => x.shift_date === d && x.start_time.startsWith(s) && x.staff_name === 'Open shift' && x.status !== 'cancelled')
  if (!r) { console.log('no open row', d, s); continue }
  const res = await fetch(B, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: r.id, action: 'update-roster', staff_id: id(n), staff_name: n }) })
  console.log(d, s, n, res.status, id(n) ? 'id ok' : 'NO ID')
}
