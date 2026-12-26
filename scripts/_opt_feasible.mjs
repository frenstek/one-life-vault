const B = 'https://onelifefoundationndis.app/api/time-clock'
const add=(d,n)=>{const x=new Date(d+'T00:00:00');x.setDate(x.getDate()+n);return x.toLocaleDateString('en-CA')}
const mon='2026-12-28'
const base = (await (await fetch(`${B}?action=roster&start_date=${add(mon,-1)}&end_date=${add(mon,7)}`)).json()).filter(x=>x.status!=='cancelled')
const id = n => base.find(r => r.staff_name === n && r.staff_id)?.staff_id
const t = base.find(r => r.staff_id)
const mk = (n, d, s, e) => ({ ...t, id: 'x' + n + d + s, staff_id: id(n), staff_name: n, shift_date: d, start_time: s + ':00', end_time: e + ':00', notes: '' })
const extra = [mk('Sukhsimran Kaur Manhani', '2026-12-31', '10:30', '14:45'), mk('Vishali Gill', '2026-12-31', '19:30', '22:00'), mk('Santosh Ojha', '2027-01-01', '10:00', '13:00'), mk('Gurpreet Kaur', '2027-01-03', '20:00', '22:00')]
const { buildWeek } = await import('../src/lib/silBilling.roc_nino_test.js')
for (const [lab, rows] of [['safe rule, roster as is ', base], ['safe rule + 4 extra shifts', [...base, ...extra]]]) {
  const r = buildWeek(rows, mon, { apportion: true }); const o = {}
  for (const [w, inv] of Object.entries(r.invoices)) { const g = {}; for (const l of inv.lines) g[l.ratio] = +((g[l.ratio] || 0) + l.qty).toFixed(2); o[w] = [inv.total.toFixed(2), g] }
  console.log(lab, JSON.stringify(o), 'TOTAL $' + Object.values(r.invoices).reduce((s, i) => s + i.total, 0).toFixed(2)) }
