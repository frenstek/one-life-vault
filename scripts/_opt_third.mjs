// Option A: add a 3rd worker in every John 2:1 window where Nino is home (synthetic rows, NOT saved). Option B: claim John 2:1 only when Nino is out (= live-like when Nino home).
const B = 'https://onelifefoundationndis.app/api/time-clock'
const add=(d,n)=>{const x=new Date(d+'T00:00:00');x.setDate(x.getDate()+n);return x.toLocaleDateString('en-CA')}
const mon='2026-12-28'
const base = (await (await fetch(`${B}?action=roster&start_date=${add(mon,-1)}&end_date=${add(mon,7)}`)).json()).filter(x=>x.status!=='cancelled')
const dial = new Set(base.filter(r => r.staff_name === 'Out: John').map(r => r.shift_date))
const nOut = base.filter(r => r.staff_name === 'Out: Nino').map(r => r.shift_date)
const tmpl = base.find(r => r.staff_id)
const extra = []
for (let d = mon; d <= '2027-01-03'; d = add(d, 1)) { if (nOut.includes(d) && d === '2026-12-28') continue
  for (const [a, b] of (dial.has(d) ? [['10:30', '14:45'], ['20:00', '22:00']] : [['10:00', '13:00'], ['21:00', '22:00']]))
    extra.push({ ...tmpl, id: 'x' + d + a, staff_id: 'third', staff_name: 'Third worker', shift_date: d, start_time: a + ':00', end_time: b + ':00', notes: '' }) }
const hrs = extra.reduce((s, r) => s + ((+r.end_time.slice(0,2)*60 + +r.end_time.slice(3,5)) - (+r.start_time.slice(0,2)*60 + +r.start_time.slice(3,5))) / 60, 0)
const { buildWeek } = await import('../src/lib/silBilling.roc_test.js'); const L = await import('../src/lib/silBilling.js')
const show = (lab, r) => { const o = {}; for (const [w, inv] of Object.entries(r.invoices)) { const g = {}; for (const l of inv.lines) g[l.ratio] = +((g[l.ratio] || 0) + l.qty).toFixed(2); o[w] = [inv.total.toFixed(2), g] } console.log(lab, JSON.stringify(o), 'total $' + Object.values(r.invoices).reduce((s, i) => s + i.total, 0).toFixed(2), r.blockers?.length ? 'BLOCKERS ' + JSON.stringify(r.blockers).slice(0, 200) : '') }
show('LIVE now        ', L.buildWeek(base, mon, { apportion: true }))
show('ROC no 3rd      ', buildWeek(base, mon, { apportion: true }))
show('ROC + 3rd worker', buildWeek([...base, ...extra], mon, { apportion: true }))
console.log('3rd worker hours', hrs)
