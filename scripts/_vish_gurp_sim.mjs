// 23 Dec 2026 READ-ONLY: more hours for Vishali + Gurpreet, WE 3 Jan, max 2 staff
import { buildWeek } from '../src/lib/silBilling.js'
const mon='2026-12-28'
const base=(await (await fetch('https://onelifefoundationndis.app/api/time-clock?action=roster&start_date=2026-12-27&end_date=2027-01-04')).json()).filter(r=>r.status!=='cancelled')
const T=(d,t)=>Date.parse(d+'T'+t.slice(0,5)+':00Z'),span=r=>{const s=T(r.shift_date,r.start_time);let e=T(r.shift_date,r.end_time);if(e<=s)e+=864e5;return[s,e]}
const f=rs=>{const i=buildWeek(rs,mon,{apportion:true}).invoices;return[i.John,i.Nino].map(x=>x.total??x.lines.reduce((a,l)=>a+l.total,0))}
const st=(rs,d,n,from,to)=>{let hit=0;const o=rs.map(r=>r.staff_id&&r.shift_date===d&&r.staff_name.startsWith(n)&&r.start_time.startsWith(from)?(hit++,{...r,start_time:to+':00'}):r);if(hit!==1)throw d+n;return o}
const add=(rs,d,n,a,b)=>[...rs,{...rs.find(r=>r.staff_id&&r.staff_name.startsWith(n)),id:'x'+d+a,shift_date:d,start_time:a+':00',end_time:b+':00',shift_type:'standard',notes:''}]
const ninoBack=(rs,t)=>rs.map(r=>r.staff_name==='Out: Nino'&&r.shift_date===mon?{...r,end_time:t+':00'}:r)
const show=(k,rs,ref=base)=>{let mx=0;const w=rs.filter(r=>r.staff_id);for(let t=T(mon,'00:00');t<T('2027-01-04','00:00');t+=9e5)mx=Math.max(mx,w.filter(r=>{const[s,e]=span(r);return s<=t&&t<e}).length);const v=f(rs),b=f(ref);console.log(k,'max',mx,'claim',(v[0]+v[1]).toFixed(2),'change',(v[0]+v[1]-b[0]-b[1]).toFixed(2))}
const G=st(base,mon,'Gurp','16:00','13:00'), GV=st(G,mon,'Vish','21:00','16:00')
show('A Mon Gurpreet 1pm +3h',G);show('B Mon Gurpreet 1pm + Vishali 4pm +8h',GV)
for(const t of ['13:00','16:00','18:00'])show('  B if Nino back '+t,ninoBack(GV,t),ninoBack(base,t))
const FG=st(base,'2027-01-01','Gurp','16:00','13:00');show('C Fri Gurpreet 1pm +3h',FG);show('D Fri Vishali 4-9pm +5h',add(base,'2027-01-01','Vish','16:00','21:00'))
show('E Sat Gurpreet 1pm +3h',st(base,'2027-01-02','Gurp','16:00','13:00'));show('F Sat Vishali 4pm +5h',st(base,'2027-01-02','Vish','21:00','16:00'))
show('G Wed Vishali 1-5:30pm +4.5h',add(base,'2026-12-30','Vish','13:00','17:30'));show('H Thu Vishali 8-10:30 +2.5h',add(base,'2026-12-31','Vish','08:00','10:30'))
show('B+C+D',add(st(GV,'2027-01-01','Gurp','16:00','13:00'),'2027-01-01','Vish','16:00','21:00'))
