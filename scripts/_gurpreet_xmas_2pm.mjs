// 24 Dec 2026 (Kevin): Gurpreet starts 2 pm Christmas Day, goes straight to Doncaster to collect Nino at 3 pm
import fs from 'fs'
import { buildWeek } from '../src/lib/silBilling.js'
const B='https://onelifefoundationndis.app/api/time-clock',H={'Content-Type':'application/json'}
const get=async()=>(await (await fetch(`${B}?action=roster&start_date=2026-12-20&end_date=2026-12-27`)).json()).filter(r=>r.status!=='cancelled')
const rows=await get(),ID='663b454a-d60c-44e1-ba1d-7fcd76bf86cb',g=rows.find(r=>r.id===ID)
if(!g||!g.staff_name.startsWith('Gurpreet')||g.shift_date!=='2026-12-25')throw new Error('row')
const N={start_time:'14:00',notes:'Collect Nino at 3 pm from the Doncaster address Kevin sends you (NOT the family home). Go straight there, not to the house first.'}
const show=rs=>rs.filter(r=>['2026-12-24','2026-12-25','2026-12-26'].includes(r.shift_date)).sort((a,b)=>(a.shift_date+a.start_time).localeCompare(b.shift_date+b.start_time)).forEach(r=>console.log(r.shift_date,r.start_time,r.end_time,r.staff_name,r.shift_type,'|',r.notes))
const rep=(k,rs)=>{const inv=buildWeek(rs,'2026-12-21',{apportion:true}).invoices;for(const n of ['John','Nino']){const i=inv[n];console.log(k,n,(i.total??i.lines.reduce((a,l)=>a+l.total,0)).toFixed(2));fs.writeFileSync(`${process.env.S}/${k}_${n}.json`,JSON.stringify(i.lines,null,1))}}
show(rows);console.log('updated_at',g.updated_at,g.created_at)
rep('BEFORE',rows);rep('AFTER',rows.map(r=>r.id===ID?{...r,...N,start_time:'14:00:00'}:r))
if(process.argv.includes('--apply')){fs.writeFileSync('scripts/_before_gurpreet_xmas_2pm.json',JSON.stringify(g,null,1),{flag:'wx'})
 const x=await fetch(B,{method:'PATCH',headers:H,body:JSON.stringify({id:ID,action:'update-roster',...N})});console.log('PATCH',x.status)
 const l=await get();show(l);rep('LIVE',l);fs.writeFileSync(`${process.env.S}/live.json`,JSON.stringify(l))}
