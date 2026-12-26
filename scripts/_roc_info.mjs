import { buildWeek } from '../src/lib/silBilling.roc_test.js';
const mon = process.argv[2]; const add=(d,n)=>{const x=new Date(d+'T00:00:00');x.setDate(x.getDate()+n);return x.toLocaleDateString('en-CA')};
const rows=(await (await fetch(`https://onelifefoundationndis.app/api/time-clock?action=roster&start_date=${add(mon,-1)}&end_date=${add(mon,7)}`)).json()).filter(x=>x.status!=='cancelled');
const r=buildWeek(rows,mon,{apportion:true}); console.log((r.info||[]).join('\n'));
const J=r.invoices.John; const by={}; for(const l of J.lines){const k=l.ratio+(l.split?' split':''); by[k]=(by[k]||0)+Number(l.qty)} console.log('John qty by ratio', JSON.stringify(by));
