// 22 Dec 2026 (Kevin 'please fix it'): add Santosh to Payroll Details (TFN casual, lowest SCHADS level, rates = rate card / his payslips); clear stray SCHADS fields on Gurpreet's ABN record.
const B = 'https://onelifefoundationndis.app/api/payroll'
let recs = await (await fetch(B)).json(); recs = recs.records || recs
if (!recs.some(r => /santosh/i.test(r.staff_name))) {
  const res = await fetch(B, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
    staff_name: 'Santosh Ojha', employment_type: 'tfn', employment_status: 'casual', status: 'active', pay_frequency: 'fortnightly', position: 'Support Worker',
    rate_base: '36.81', rate_afternoon: '40.49', rate_saturday: '51.54', rate_sunday: '66.26', rate_public_holiday: '80.99', rate_sleepover: '120.00',
    notes: 'Lowest SCHADS level, casual (base $29.45 x multipliers incl. 25% casual loading). Night rate $120 per night flat. Rates from payslips Sep-Nov 2026 and the Dec 2026 rate card. Super 12% (fund on payslips). Bank/TFN to be added by payroll. NB 15 Nov 2026 payslip paid public holiday at $92.03 vs $80.99.' }) })
  console.log('create Santosh', res.status, (await res.text()).slice(0, 120))
}
const g = recs.find(r => r.staff_name === 'Gurpreet Kaur' && r.employment_type === 'abn')
if (g) { const res = await fetch(B, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: g.id, schads_level: null, rate_base: null, rate_saturday: null, rate_sunday: null, rate_public_holiday: null, rate_afternoon: null, rate_night: null, rate_sleepover: null }) }); console.log('Gurpreet clear', res.status) }
let after = await (await fetch(B)).json(); after = after.records || after
for (const r of after.filter(x => /santosh|gurpreet/i.test(x.staff_name))) console.log('NOW', r.staff_name, r.employment_type, r.employment_status, [r.rate_base, r.rate_afternoon, r.rate_saturday, r.rate_sunday, r.rate_public_holiday, r.rate_sleepover], [r.abn_rate_weekday, r.abn_rate_sunday])
