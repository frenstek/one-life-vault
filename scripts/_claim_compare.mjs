const [mon] = process.argv.slice(2)
const B = 'https://onelifefoundationndis.app/api/time-clock'
const add=(d,n)=>{const x=new Date(d+'T00:00:00');x.setDate(x.getDate()+n);return x.toLocaleDateString('en-CA')}
const rows = (await (await fetch(`${B}?action=roster&start_date=${add(mon,-1)}&end_date=${add(mon,7)}`)).json()).filter(x=>x.status!=='cancelled')
for (const [lab, f] of [['LIVE', '../src/lib/silBilling.js'], ['ROC ', '../src/lib/silBilling.roc_test.js']]) {
  const { buildWeek } = await import(f); const r = buildWeek(rows, mon, { apportion: true })
  for (const [who, inv] of Object.entries(r.invoices)) { const g = {}
    for (const l of inv.lines) g[l.ratio] = (g[l.ratio] || 0) + l.qty
    console.log(lab, who, JSON.stringify(Object.fromEntries(Object.entries(g).map(([k, v]) => [k, +v.toFixed(2)]))), '$' + inv.total.toFixed(2)) }
}
