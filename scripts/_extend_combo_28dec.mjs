// 23 Dec 2026: READ-ONLY. Combined stretch plan WE 3 Jan
import { buildWeek } from '../src/lib/silBilling.js'
const mon='2026-12-28'
const rows=(await (await fetch('https://onelifefoundationndis.app/api/time-clock?action=roster&start_date=2026-12-27&end_date=2027-01-04')).json()).filter(r=>r.status!=='cancelled')
const P=[['2026-12-28','Sukh','10:00','07:00',null],['2026-12-28','Gurp','16:00','13:00',null],['2026-12-30','Navd','17:30','13:00',null],['2026-12-31','Sant','10:30','08:00',null],['2027-01-01','Gurp','16:00','13:00',null],['2027-01-02','Sant','08:00',null,'16:00']]
const T=(d,t)=>Date.parse(d+'T'+t.slice(0,5)+':00Z')
const span=r=>{const s=T(r.shift_date,r.start_time);let e=T(r.shift_date,r.end_time);if(e<=s)e+=864e5;return[s,e]}
const f=rs=>{const i=buildWeek(rs,mon,{apportion:true}).invoices;return[i.John,i.Nino].map(x=>x.total??x.lines.reduce((a,l)=>a+l.total,0))}
const go=p=>{let add=0;const rs=rows.map(r=>{const h=p.find(x=>r.staff_id&&r.shift_date===x[0]&&r.staff_name.startsWith(x[1])&&r.start_time.startsWith(x[2]));if(!h)return r;const n={...r,start_time:(h[3]??r.start_time.slice(0,5))+':00',end_time:(h[4]??r.end_time.slice(0,5))+':00'};add+=((span(n)[1]-span(n)[0])-(span(r)[1]-span(r)[0]))/36e5;return n})
 let mx=0;const w=rs.filter(r=>r.staff_id);for(let t=T(mon,'00:00');t<T('2027-01-04','00:00');t+=9e5)mx=Math.max(mx,w.filter(r=>{const[s,e]=span(r);return s<=t&&t<e}).length)
 const v=f(rs),b=f(rows);console.log(p.map(x=>x[0].slice(5)+x[1]).join(' '),'| +'+add+'h max staff',mx,'claim',(v[0]+v[1]).toFixed(2),'change',(v[0]+v[1]-b[0]-b[1]).toFixed(2))}
go(P.slice(0,2));go(P.slice(2));go(P)
