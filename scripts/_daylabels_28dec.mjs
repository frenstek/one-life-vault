// 23 Dec 2026: day notices WE 3 Jan - drop the old 'John: 2:1 ...' times on days Nino is home (Kevin's 22 Dec rule: max 2 staff, 2:1 only when Nino is away)
import fs from 'fs'
const B = 'https://onelifefoundationndis.app/api/time-clock'
const get = async () => (await (await fetch(`${B}?action=roster&start_date=2026-12-28&end_date=2027-01-03`)).json())
const all = await get()
const L = all.filter(r => r.staff_name === 'Day label' && r.status !== 'cancelled' && r.shift_date >= '2026-12-29' && r.shift_date <= '2027-01-03' && / John: 2:1 .*$/.test(r.notes || ''))
fs.writeFileSync('scripts/_before_daylabels_28dec.json', JSON.stringify(L, null, 1), { flag: 'wx' })
for (const r of L) { const notes = r.notes.replace(/ John: 2:1 .*$/, ''); const x = await fetch(B, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: r.id, action: 'update-roster', notes }) }); console.log(x.status, r.shift_date) }
const after = await get()
for (const r of after.filter(r => r.staff_name === 'Day label')) console.log(r.shift_date, r.status, r.start_time, r.end_time, r.notes)
const sig = a => JSON.stringify(a.filter(r => r.staff_name !== 'Day label').map(r => [r.id, r.shift_date, r.start_time, r.end_time, r.staff_name, r.status, r.notes]).sort())
console.log('shifts unchanged:', sig(all) === sig(after))
const T = (d, t) => Date.parse(d + 'T' + t.slice(0, 5) + ':00Z'), prev = (await (await fetch(`${B}?action=roster&start_date=2026-12-27&end_date=2027-01-03`)).json()).filter(r => r.status !== 'cancelled' && r.staff_id)
let c = {}; for (let t = T('2026-12-28', '00:00'); t < T('2027-01-04', '00:00'); t += 9e5) { const n = prev.filter(r => { const s = T(r.shift_date, r.start_time); let e = T(r.shift_date, r.end_time); if (e <= s) e += 864e5; return t >= s && t < e }).length; c[n] = (c[n] || 0) + 1 }
console.log('15-min slots by number of staff on:', c)
