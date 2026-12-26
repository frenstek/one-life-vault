// 22 Dec 2026 (Kevin: 'at any given time we cant have 3 staff members in the house'; John 2:1 only when Nino is away).
// 1) cancel tonight's 3rd-worker shifts  2) Navdeep Sun 3 back to the 2:45 start  3) any afternoon start that overlaps a 2:45 finish -> 2:45  4) report any time with 3+ staff
const B = 'https://onelifefoundationndis.app/api/time-clock'
const all = (await (await fetch(`${B}?action=roster&start_date=2026-12-21&end_date=2027-01-03`)).json())
const live = all.filter(r => r.status !== 'cancelled' && r.staff_id && !String(r.notes || '').startsWith('AVAIL'))
const patch = async (r, body, what) => { const x = await fetch(B, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: r.id, action: 'update-roster', ...body }) }); console.log(x.status, what) }
for (const r of live.filter(r => /^3rd worker/.test(r.notes || ''))) await patch(r, { status: 'cancelled', notes: 'Cancelled 22 Dec: max 2 staff in the house (Kevin). ' + r.notes }, `cancel ${r.staff_name.split(' ')[0]} ${r.shift_date} ${r.start_time.slice(0, 5)}-${r.end_time.slice(0, 5)}`)
const nav = live.find(r => r.staff_name === 'Navdeep Kaur Padda' && r.shift_date === '2027-01-03' && r.start_time.startsWith('10:30'))
if (nav) await patch(nav, { start_time: '14:45', notes: '' }, 'Navdeep Sun 3 back to 2:45-10 pm')
// afternoon shifts starting 14:30 on days where a day shift ends 14:45 -> start 14:45
const now = (await (await fetch(`${B}?action=roster&start_date=2026-12-21&end_date=2027-01-03`)).json()).filter(r => r.status !== 'cancelled' && r.staff_id && !String(r.notes || '').startsWith('AVAIL'))
for (const r of now.filter(r => r.start_time.startsWith('14:30') && r.shift_date >= '2026-12-28'))
  if (now.some(x => x.shift_date === r.shift_date && x.end_time.startsWith('14:45'))) await patch(r, { start_time: '14:45' }, `${r.staff_name.split(' ')[0]} ${r.shift_date} start 2:45`)
// count staff on at every 15 min
const fin = (await (await fetch(`${B}?action=roster&start_date=2026-12-20&end_date=2027-01-03`)).json()).filter(r => r.status !== 'cancelled' && r.staff_id && !String(r.notes || '').startsWith('AVAIL'))
const T = (d, t) => Date.parse(d + 'T' + t + ':00Z'); const iv = r => { const s = T(r.shift_date, r.start_time.slice(0, 5)); let e = T(r.shift_date, r.end_time.slice(0, 5)); if (e <= s) e += 864e5; return [s, e] }
let bad = []
for (let t = T('2026-12-21', '00:00'); t < T('2027-01-04', '00:00'); t += 15 * 6e4) { const on = fin.filter(r => { const [s, e] = iv(r); return t >= s && t < e }); if (on.length > 2) bad.push(new Date(t).toISOString().slice(0, 16) + ' ' + on.map(r => r.staff_name.split(' ')[0]).join('+')) }
console.log(bad.length ? 'TIMES WITH 3+ STAFF:\n' + bad.join('\n') : 'Never more than 2 staff on, 21 Dec - 3 Jan')
