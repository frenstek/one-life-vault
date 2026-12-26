// 23 Dec 2026 (Kevin 'yes'): Obeida's 22 Dec times. Fri 25 Dec Gurpreet 2:30 pm collects Nino 3 pm; Mon 28 Sukhsimran 8 am, Nino collected by 9; Sun 3 Jan Nino to family 4 pm
import fs from 'fs'
import { buildWeek } from '../src/lib/silBilling.js'
const B='https://onelifefoundationndis.app/api/time-clock',H={'Content-Type':'application/json'}
const get=async(a='2026-12-20',b='2027-01-04')=>(await (await fetch(`${B}?action=roster&start_date=${a}&end_date=${b}`)).json()).filter(r=>r.status!=='cancelled')
const rows=await get(),one=(d,n,s)=>{const m=rows.filter(r=>r.shift_date===d&&r.staff_name.startsWith(n)&&r.start_time.startsWith(s)&&!String(r.notes||'').startsWith('AVAIL'));if(m.length!==1)throw new Error('find '+d+n+m.length);return m[0]}
const C=[[one('2026-12-25','Gurpreet','16:00'),{start_time:'14:30',notes:'Collect Nino from the family home at 3 pm'}],
[one('2026-12-25','Out: Nino','00:00'),{end_time:'15:00'}],
[one('2026-12-28','Sukhsimran','10:00'),{start_time:'08:00',notes:'Collect Nino from the family home by 9 am'}],
[one('2026-12-28','Out: Nino','00:00'),{end_time:'09:00',notes:'At the family home, collected by 9 am'}],
[one('2026-12-28','Day label','00:00'),{notes:'PUBLIC HOLIDAY. Nino collected from the family home by 9 am. No Aruma - Nino home.'}]]
const o=rows.find(r=>r.staff_name==='Out: Nino')
const N={staff_name:'Out: Nino',shift_date:'2027-01-03',shift_type:'afternoon',start_time:'16:00',end_time:'23:59',notes:'To the family home'}
if(rows.some(r=>r.staff_name==='Out: Nino'&&r.shift_date==='2027-01-03'))throw new Error('Sun out exists')
const T=(d,t)=>Date.parse(d+'T'+t.slice(0,5)+':00Z'),span=r=>{const s=T(r.shift_date,r.start_time);let e=T(r.shift_date,r.end_time);if(e<=s)e+=864e5;return[s,e]}
const rep=(k,rs)=>{const w=rs.filter(r=>r.staff_id&&!String(r.notes||'').startsWith('AVAIL'));let mx=0;for(let t=T('2026-12-24','00:00');t<T('2027-01-04','00:00');t+=9e5)mx=Math.max(mx,w.filter(r=>{const[s,e]=span(r);return s<=t&&t<e}).length)
 for(const[m,a,b]of[['2026-12-21','2026-12-20','2026-12-27'],['2026-12-28','2026-12-27','2027-01-03']]){const i=buildWeek(rs.filter(r=>r.shift_date>=a&&r.shift_date<=b),m,{apportion:true}).invoices,v=[i.John,i.Nino].map(x=>x.total??x.lines.reduce((a,l)=>a+l.total,0));console.log(k,m,v,(v[0]+v[1]).toFixed(2))}console.log(k,'max staff',mx);if(mx>2)throw new Error('3 staff')}
const p=x=>x.length===5?x+':00':x
const next=rows.map(r=>{const c=C.find(x=>x[0]===r);return c?{...r,...c[1],start_time:p(c[1].start_time||r.start_time),end_time:p(c[1].end_time||r.end_time)}:r}).concat({...o,id:'n',...N,start_time:'16:00:00',end_time:'23:59:00'})
rep('BEFORE',rows);rep('AFTER',next)
if(process.argv.includes('--apply')){fs.writeFileSync('scripts/_before_nino_times_23dec.json',JSON.stringify(C.map(x=>x[0]),null,1),{flag:'wx'})
 for(const[r,b]of C){const x=await fetch(B,{method:'PATCH',headers:H,body:JSON.stringify({id:r.id,action:'update-roster',...b})});console.log(x.status,r.shift_date,r.staff_name)}
 const x=await fetch(B,{method:'POST',headers:H,body:JSON.stringify({action:'create-roster-shift',...N})});console.log(x.status,'Sun 3 Jan Nino out');rep('LIVE',await get())}
