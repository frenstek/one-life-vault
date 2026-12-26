// 23 Dec 2026 (Kevin: 'santosh said ok'): Thu 31 night -> Santosh 10 pm-7 am; Wed 30 night back to Gurpreet
import { buildWeek } from '../src/lib/silBilling.js'
const B='https://onelifefoundationndis.app/api/time-clock',mon='2026-12-28'
const get=async(s=mon,e='2027-01-03')=>(await (await fetch(`${B}?action=roster&start_date=${s}&end_date=${e}`)).json())
const b=await get(),P=n=>b.find(r=>r.staff_id&&r.staff_name===n)
const S=(d,n)=>{const m=b.filter(r=>r.shift_date===d&&r.status!=='cancelled'&&r.shift_type==='sleepover');if(m.length!==1||m[0].staff_name!==n)throw new Error('check '+d);return m[0]}
const C=[[S('2026-12-31','Gurpreet Kaur'),'Santosh Ojha',{start_time:'22:00',end_time:'07:00',notes:'Santosh confirmed 23 Dec'}],[S('2026-12-30','Vishali Gill'),'Gurpreet Kaur',{notes:''}]]
for(const[r,n,t]of C){const p=P(n);const x=await fetch(B,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:r.id,action:'update-roster',staff_id:p.staff_id,staff_name:n,...t})});console.log(x.status,r.shift_date,r.staff_name,'->',n)}
const a=await get(),ids=C.map(c=>c[0].id);console.log('others unchanged',b.filter(r=>!ids.includes(r.id)).every(r=>a.some(y=>JSON.stringify(y)===JSON.stringify(r))))
const w=(await get('2026-12-27','2027-01-04')).filter(r=>r.status!=='cancelled'),f=rs=>{const i=buildWeek(rs,mon,{apportion:true}).invoices;return ['John','Nino'].reduce((s,k)=>s+(i[k].total??i[k].lines.reduce((q,l)=>q+l.total,0)),0)}
const x={...w.find(r=>r.staff_name==='Avneet Kaur'),id:'x',shift_date:'2026-12-31',start_time:'19:00:00',end_time:'22:00:00',shift_type:'afternoon',notes:''}
console.log('claim',f(w).toFixed(2),'| with a 2nd worker 7-10 pm Thu',f([...w,x]).toFixed(2),'(wages 126)')
