// 23 Dec 2026 READ-ONLY: WE 3 Jan with Obeida's times (Nino collected 9 am Mon, to family home 4 pm Sun)
import { buildWeek } from '../src/lib/silBilling.js'
const mon='2026-12-28'
const base=(await (await fetch('https://onelifefoundationndis.app/api/time-clock?action=roster&start_date=2026-12-27&end_date=2027-01-04')).json()).filter(r=>r.status!=='cancelled')
const f=rs=>{const r=buildWeek(rs,mon,{apportion:true});return ['John','Nino'].map(k=>{const x=r.invoices[k];return +(x.total??x.lines.reduce((a,l)=>a+l.total,0)).toFixed(2)})}
const M=rs=>rs.map(r=>r.staff_name==='Out: Nino'&&r.shift_date===mon?{...r,end_time:'09:00:00'}:r)
const S=rs=>[...rs,{...rs.find(r=>r.staff_name==='Out: Nino'),id:'s',shift_date:'2027-01-03',start_time:'16:00:00',end_time:'23:59:00',notes:'family home'}]
const Avneet=rs=>rs.filter(r=>!(r.staff_name==='Avneet Kaur'&&r.shift_date==='2027-01-02'))
for(const[k,x]of[['roster now',base],['Mon back 9am',M(base)],['Sun leaves 4pm',S(base)],['both',S(M(base))]]){const v=f(x);console.log(k,v,(v[0]+v[1]).toFixed(2))}
