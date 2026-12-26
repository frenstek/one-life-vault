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
for(const r of base.filter(r=>!r.staff_id&&/^out/i.test(r.staff_name)))console.log(r.shift_date,r.staff_name,r.start_time.slice(0,5),r.end_time.slice(0,5),r.notes)
const days={'2026-12-29':[[14,22]],'2026-12-30':[[14,22]],'2026-12-31':[[14,22]],'2027-01-01':[[7,22]],'2027-01-02':[[7,22]],'2027-01-03':[[14,22]]}
const rate={'2027-01-01':80,'2027-01-02':50,'2027-01-03':60}
for(const d in days)for(const[f,t]of days[d]){ // stretches with exactly one other worker on
 let s=null;for(let m=f*60;m<=t*60;m+=15){const o=m<t*60?on(T(d,hh(m))):[];const ok=o.length===1&&!o[0].staff_name.startsWith('Avneet')
  if(ok&&s===null)s=m;if(!ok&&s!==null){const v=tot(add(base,d,s,m)),c=v[0]+v[1]-b0[0]-b0[1],h=(m-s)/60,pay=h*(rate[d]||42);console.log('ADD',d,hh(s),'-',hh(m),h+'h','claim +'+c.toFixed(2),'wages',pay,'left',(c-pay).toFixed(2));s=null}}}
for(const r of base.filter(r=>r.staff_id&&days[r.shift_date])){const[s]=span(r);console.log('ON',r.shift_date,r.start_time.slice(0,5),r.end_time.slice(0,5),r.staff_name,r.shift_type)}
const r=buildWeek(base,mon,{apportion:true});for(const k of['John','Nino']){const u={};for(const l of r.invoices[k].lines)u[l.ratio]=(u[l.ratio]||0)+((l.to-l.from)/60||0);console.log(k,u)}
console.log('\nBEST SHORT ADDS (2 h or more, on the half hour)')
const res=[]
for(const d in days)for(const[f,t]of days[d])for(let s=f*60;s<=t*60-120;s+=30)for(let e=s+120;e<=t*60;e+=30){let ok=true;for(let m=s;m<e;m+=15){const o=on(T(d,hh(m)));if(o.length>1||o.some(r=>r.staff_name.startsWith('Avneet'))){ok=false;break}}if(!ok)continue;const v=tot(add(base,d,s,e)),c=v[0]+v[1]-b0[0]-b0[1],p=(e-s)/60*(rate[d]||42);res.push([+(c-p).toFixed(2),d,hh(s),hh(e),c.toFixed(2),p])}
res.sort((a,b)=>b[0]-a[0]);console.log(res.slice(0,8).map(x=>x.join('  ')).join('\n'))
const sw=[['2026-12-30','Navdeep','17:30'],['2027-01-01','Sukhsimran','10:00']]
const n=base.map(r=>r.staff_id&&sw.some(([d,p,s])=>r.shift_date===d&&r.staff_name.startsWith(p)&&r.start_time.startsWith(s))?{...r,staff_id:A.staff_id,staff_name:A.staff_name}:r)
console.log('\nSWAP changed',n.filter((r,i)=>r!==base[i]).length,'claim',tot(n))
const H={};for(const r of n.filter(r=>r.staff_id&&r.shift_date>=mon&&r.shift_date<'2027-01-04')){const[s,e]=span(r),k=r.end_time<=r.start_time;let m=0;for(let t=s;t<e;t+=9e5){const x=new Date(t).getUTCHours();if(!(k&&(x>=22||x<6)))m+=.25}H[r.staff_name]??=[0,0];H[r.staff_name][0]+=m;H[r.staff_name][1]+=+k}
console.log(H)
