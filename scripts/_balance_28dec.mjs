// 23 Dec 2026 (Kevin: more shifts for Vishali + Gurpreet, Santosh needs a sleepover, 'it should be balanced'). WE 3 Jan. Max 2 staff.
import fs from 'fs'
import { buildWeek } from '../src/lib/silBilling.js'
const B='https://onelifefoundationndis.app/api/time-clock',mon='2026-12-28'
const get=async()=>(await (await fetch(`${B}?action=roster&start_date=2026-12-27&end_date=2027-01-04`)).json()).filter(r=>r.status!=='cancelled')
const rows=await get(), full={V:'Vishali Gill',S:'Santosh Ojha',K:'Sukhsimran Kaur Manhani',G:'Gurpreet Kaur'}
const id=n=>rows.find(r=>r.staff_name===n&&r.staff_id).staff_id
const who=n=>({staff_id:id(full[n]),staff_name:full[n],notes:''})
const C=[[mon,'V','21:00',who('S')],[mon,'G','16:00',{start_time:'14:00:00'}],['2026-12-31','S','10:30',who('V')],['2026-12-31','V','19:00',{notes:'Night not on her availability - confirm with Vishali'}],['2027-01-02','K','10:00',who('V')]]
const ch=C.map(([d,n,s,b])=>{const m=rows.filter(r=>r.shift_date===d&&r.staff_name===full[n]&&r.start_time.startsWith(s));if(m.length!==1)throw new Error('find '+d+n+s);return[m[0],b]})
const next=rows.map(r=>{const c=ch.find(x=>x[0]===r);return c?{...r,...c[1]}:r})
const T=(d,t)=>Date.parse(d+'T'+t.slice(0,5)+':00Z'),span=r=>{const s=T(r.shift_date,r.start_time);let e=T(r.shift_date,r.end_time);if(e<=s)e+=864e5;return[s,e]}
const rep=(k,rs)=>{const w=rs.filter(r=>r.staff_id);const c={};for(let t=T(mon,'00:00');t<T('2027-01-04','00:00');t+=9e5){const n=w.filter(r=>{const[s,e]=span(r);return s<=t&&t<e}).length;c[n]=(c[n]||0)+1}
 const h={};for(const r of w.filter(r=>r.shift_date>=mon&&r.shift_date<='2027-01-03')){const[s,e]=span(r);const n=r.end_time<=r.start_time;let m=0;for(let t=s;t<e;t+=9e5){const x=new Date(t).getUTCHours();if(!(n&&(x>=22||x<6)))m+=.25}h[r.staff_name]??=[0,0,0];h[r.staff_name][0]++;h[r.staff_name][1]+=m;h[r.staff_name][2]+=+n}
 for(const n of new Set(w.map(r=>r.staff_name))){const q=w.filter(r=>r.staff_name===n).map(span).sort((a,b)=>a[0]-b[0]);for(let i=1;i<q.length;i++){const g=(q[i][0]-q[i-1][1])/36e5;if(g<9)console.log('  short gap',n,g+'h before',new Date(q[i][0]).toISOString().slice(5,16))}}
 const i=buildWeek(rs,mon,{apportion:true}).invoices;console.log(k,'staff-on slots',c,'claim',[i.John,i.Nino].map(x=>x.total??x.lines.reduce((a,l)=>a+l.total,0)),'hours',Object.values(h).reduce((a,x)=>a+x[1],0));console.table(h);return c}
rep('BEFORE',rows);const c=rep('AFTER',next);if(c[0]||c[3])throw new Error('gap or 3 staff')
if(process.argv.includes('--apply')){fs.writeFileSync('scripts/_before_balance_28dec.json',JSON.stringify(ch.map(x=>x[0]),null,1),{flag:'wx'})
 for(const[r,b]of ch){const x=await fetch(B,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:r.id,action:'update-roster',...b})});console.log(x.status,r.shift_date,r.staff_name,r.start_time,'->',b.staff_name||'',b.start_time||'')}
 rep('LIVE NOW',await get())}
