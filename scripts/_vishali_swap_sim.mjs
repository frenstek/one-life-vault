// 23 Dec 2026 READ-ONLY: Vishali can't do Thu 31 Dec night
import { buildWeek } from '../src/lib/silBilling.js'
const mon='2026-12-28',base=(await (await fetch('https://onelifefoundationndis.app/api/time-clock?action=roster&start_date=2026-12-27&end_date=2027-01-04')).json()).filter(r=>r.status!=='cancelled')
const T=(d,t)=>Date.parse(d+'T'+t.slice(0,5)+':00Z'),span=r=>{const s=T(r.shift_date,r.start_time);let e=T(r.shift_date,r.end_time);if(e<=s)e+=864e5;return[s,e]}
const P=n=>base.find(r=>r.staff_id&&r.staff_name.startsWith(n))
const set=(rs,d,s,n)=>rs.map(r=>r.staff_id&&r.shift_type==='sleepover'&&r.shift_date===d?{...r,staff_id:P(n).staff_id,staff_name:P(n).staff_name}:r)
const show=(k,rs)=>{const i=buildWeek(rs,mon,{apportion:true}).invoices,t=['John','Nino'].reduce((a,p)=>a+(i[p].total??i[p].lines.reduce((x,l)=>x+l.total,0)),0),H={}
 for(const r of rs.filter(r=>r.staff_id&&r.shift_date>=mon&&r.shift_date<'2027-01-04'&&!String(r.notes||'').startsWith('AVAIL'))){const[s,e]=span(r),n=r.end_time<=r.start_time;let m=0;for(let x=s;x<e;x+=9e5){const h=new Date(x).getUTCHours();if(!(n&&(h>=22||h<6)))m+=.25}const f=r.staff_name.split(' ')[0];H[f]??=[0,0,[]];H[f][0]+=m;H[f][1]+=+n;H[f][2].push([s,e])}
 console.log('\n'+k,t.toFixed(2),Object.entries(H).map(([n,h])=>n+' '+h[0]+'+'+h[1]).join(', '));for(const[n,h]of Object.entries(H)){const q=h[2].sort((a,b)=>a[0]-b[0]);for(let j=1;j<q.length;j++){const g=(q[j][0]-q[j-1][1])/36e5;if(g<9)console.log('  short gap',n,g+'h before',new Date(q[j][0]).toISOString().slice(5,16))}}}
show('now',base);show('Gurpreet Thu night, Vishali Wed night',set(set(base,'2026-12-31',0,'Gurpreet'),'2026-12-30',0,'Vishali'))
show('Navdeep Thu night, Vishali Fri night',set(set(base,'2026-12-31',0,'Navdeep'),'2027-01-01',0,'Vishali'))
