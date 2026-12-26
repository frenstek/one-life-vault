// 23 Dec 2026 READ-ONLY: extra claimable hours for Avneet, WE 3 Jan, never more than 2 staff on
import { buildWeek } from '../src/lib/silBilling.js'
const mon='2026-12-28'
const base=(await (await fetch('https://onelifefoundationndis.app/api/time-clock?action=roster&start_date=2026-12-27&end_date=2027-01-04')).json()).filter(r=>r.status!=='cancelled')
const T=(d,t)=>Date.parse(d+'T'+t.slice(0,5)+':00Z'),span=r=>{const s=T(r.shift_date,r.start_time);let e=T(r.shift_date,r.end_time);if(e<=s)e+=864e5;return[s,e]}
const tot=rs=>{const r=buildWeek(rs,mon,{apportion:true});return ['John','Nino'].map(k=>{const x=r.invoices[k];return x.total??x.lines.reduce((a,l)=>a+l.total,0)})}
const hh=m=>String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
const A=base.find(r=>r.staff_id&&r.staff_name.startsWith('Avneet'))
const add=(rs,d,a,b)=>[...rs,{...A,id:'x'+d+a,shift_date:d,start_time:hh(a)+':00',end_time:hh(b)+':00',shift_type:'standard',notes:''}]
const w=base.filter(r=>r.staff_id),on=t=>w.filter(r=>{const[s,e]=span(r);return s<=t&&t<e})
const b0=tot(base);console.log('now',b0)
const back=(rs,t)=>rs.map(r=>r.staff_name==='Out: Nino'&&r.shift_date===mon?{...r,end_time:t+':00'}:r)
for(const nb of ['23:59','21:00','18:00','16:00'])for(const[a,b]of[[960,1260],[1020,1260],[1080,1260]]){
 const B=back(base,nb),x=tot(B),v=tot(add(B,mon,a,b)),c=v[0]+v[1]-x[0]-x[1],h=(b-a)/60;let mx=0;for(let m=a;m<b;m+=15)mx=Math.max(mx,on(T(mon,hh(m))).length+1)
 console.log('Nino back',nb,'| Avneet Mon',hh(a),hh(b),h+'h max staff',mx,'claim +'+c.toFixed(2),'wages',h*80,'left',(c-h*80).toFixed(2))}
