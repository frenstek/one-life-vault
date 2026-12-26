// 22 Dec 2026 (Kevin 'match it with the rate card'): Payroll Details ABN records Gurpreet + Navdeep get the ABN rate card rates. Before-copy _payroll_before_22dec.json (contains bank/TFN - do not share)
import fs from 'fs'
const B = 'https://onelifefoundationndis.app/api/payroll'
let recs = JSON.parse(fs.readFileSync('_payroll_before_22dec.json', 'utf8')); recs = recs.records || recs
const ABN = { abn_rate_weekday: '42.00', abn_rate_saturday: '50.00', abn_rate_sunday: '60.00', abn_rate_public_holiday: '80.00', abn_sleepover: '160.00', abn_active_overnight: '220.00', abn_inactive_overnight: '160.00' }
for (const n of ['Gurpreet Kaur', 'Navdeep Kaur']) {
  const r = recs.find(x => x.staff_name === n && x.employment_type === 'abn')
  if (!r) { console.log('NOT FOUND', n); continue }
  const res = await fetch(B, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: r.id, ...ABN }) })
  console.log(res.status, n)
}
let after = await (await fetch(B)).json(); after = after.records || after
for (const r of after.filter(x => x.status === 'active')) console.log('NOW', r.staff_name, r.employment_type, r.employment_type === 'abn' ? [r.abn_rate_weekday, r.abn_rate_saturday, r.abn_rate_sunday, r.abn_rate_public_holiday, r.abn_sleepover] : [r.schads_level, r.rate_base, r.rate_saturday, r.rate_sunday, r.rate_public_holiday])
