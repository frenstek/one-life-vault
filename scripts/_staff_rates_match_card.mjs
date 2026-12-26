// 22 Dec 2026 (Kevin: 'match it with the rate card'): Staff page pay rates = 'Support worker rate card (December 2026)'. Before-copy _staff_before_rates_22dec.json
import fs from 'fs'
const B = 'https://onelifefoundationndis.app/api/staff'
const staff = JSON.parse(fs.readFileSync('_staff_before_rates_22dec.json', 'utf8'))
const ABN = { pay_rate_weekday: 42, pay_rate_saturday: 50, pay_rate_sunday: 60, sleepover_rate: 160 }
const L2 = { pay_rate_weekday: 43.23, pay_rate_saturday: 60.52, pay_rate_sunday: 77.81, sleepover_rate: 60.02 }
const LOW = { pay_rate_weekday: 36.81, pay_rate_saturday: 51.54, pay_rate_sunday: 66.26, sleepover_rate: 120 }
const want = { 'Avneet Kaur': ABN, 'Vishali Gill': ABN, 'Gurpreet Kaur': ABN, 'Navdeep Kaur Padda': ABN, 'Divya Karki': L2, 'Sukhsimran Kaur Manhani': L2, 'Santosh Ojha': LOW }
for (const [n, r] of Object.entries(want)) {
  const s = staff.find(x => `${x.first_name} ${x.last_name}`.trim() === n)
  if (!s) { console.log('NOT FOUND', n); continue }
  const res = await fetch(B, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: s.id, ...r }) })
  console.log(res.status, n, JSON.stringify(r))
}
const after = await (await fetch(`${B}?action=list`)).json()
for (const n of Object.keys(want)) { const s = after.find(x => `${x.first_name} ${x.last_name}`.trim() === n); console.log('NOW', n, s?.pay_rate_weekday, s?.pay_rate_saturday, s?.pay_rate_sunday, s?.sleepover_rate) }
