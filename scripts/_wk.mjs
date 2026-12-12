import { buildWeek } from '../src/lib/silBilling.js';
const mon=process.argv[2];
const add=(d,n)=>{const x=new Date(d+'T00:00:00');x.setDate(x.getDate()+n);return x.toLocaleDateString('en-CA')};
const rows=(await (await fetch(`https://onelifefoundationndis.app/api/time-clock?action=roster&start_date=${add(mon,-1)}&end_date=${add(mon,6)}`)).json());
const r=buildWeek(rows,mon);
for(const who of ['John','Nino']){const inv=r.invoices[who];console.log(`\n=== ${who}: $${inv.total.toFixed(2)} | ${JSON.stringify(inv.hoursBy)} | sleepovers ${inv.sleepovers}`);if(process.argv.includes('--lines'))inv.lines.forEach(l=>console.log(`  ${l.description} | ${l.qty} x $${l.unit} = $${l.total}`))}
console.log('\nBLOCKERS:',JSON.stringify(r.blockers||[]));console.log('WARNINGS:\n '+(r.warnings||[]).join('\n '));
