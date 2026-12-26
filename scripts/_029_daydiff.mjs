import { buildWeek } from '../src/lib/silBilling.js';
const mon='2026-12-07'; const add=(d,n)=>{const x=new Date(d+'T00:00:00');x.setDate(x.getDate()+n);return x.toLocaleDateString('en-CA')};
const rows=(await (await fetch(`https://onelifefoundationndis.app/api/time-clock?action=roster&start_date=${add(mon,-1)}&end_date=${add(mon,7)}`)).json()).filter(x=>x.status!=='cancelled');
const A=buildWeek(rows,mon,{}).invoices.John, B=buildWeek(rows,mon,{apportion:true}).invoices.John;
const byDay=(inv)=>{const o={}; for(const l of inv.lines){const d=(l.description||l.desc||'').match(/^\d+ \w+ \d{4}/)?.[0]||'?'; o[d]=(o[d]||0)+Number(l.total||l.amount||0)} return o}
const a=byDay(A), b=byDay(B); console.log('keys', Object.keys(A.lines[0]||{}).join(','));
for(const d of Object.keys(a)) console.log(d.padEnd(18), a[d].toFixed(2).padStart(9), (b[d]||0).toFixed(2).padStart(9), (a[d]-(b[d]||0)).toFixed(2).padStart(8));
console.log('TOTAL', A.total.toFixed(2), B.total.toFixed(2), (A.total-B.total).toFixed(2));
