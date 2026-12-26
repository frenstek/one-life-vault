// 23 Dec 2026: READ-ONLY. What can existing shifts be stretched by, WE 3 Jan, keeping max 2 staff?
import { buildWeek } from '../src/lib/silBilling.js'
const mon='2026-12-28'
const rows=(await (await fetch('https://onelifefoundationndis.app/api/time-clock?action=roster&start_date=2026-12-27&end_date=2027-01-04')).json()).filter(r=>r.status!=='cancelled')
const T=(d,t)=>Date.parse(d+'T'+t.slice(0,5)+':00Z'), H=36e5
const iv=r=>{const s=T(r.shift_date,r.start_time);let e=T(r.shift_date,r.end_time);if(e<=s)e+=24*H;return[s,e]}
const W=rs=>rs.filter(r=>r.staff_id)
const on=(rs,t)=>W(rs).filter(r=>{const[s,e]=iv(r);return s<=t&&t<e}).length
const out=(who,t)=>rows.some(r=>r.staff_name==='Out: '+who&&iv(r)[0]<=t&&t<iv(r)[1])
const lab=t=>new Date(t).toUTCString().slice(0,11)+' '+new Date(t).toISOString().slice(11,16)
const tot=rs=>{const r=buildWeek(rs,mon,{apportion:true});const f=w=>r.invoices[w].lines.reduce((a,l)=>a+(l.total??l.amount??0),0);return[r.invoices.John.total??f('John'),r.invoices.Nino.total??f('Nino')]}
const base=tot(rows); console.log('base',base,'line keys',Object.keys(buildWeek(rows,mon,{apportion:true}).invoices.John.lines[0]))
let a=null; const win=[]
for(let t=T(mon,'06:00');t<=T('2027-01-04','00:00');t+=H/4){const h=new Date(t).getUTCHours();const one=h>=6&&h<22&&on(rows,t)===1;const k=one?(out('John',t)?'John at dialysis':out('Nino',t)?'Nino away':'both home'):null
 if(a&&a.k!==k){win.push([a.t,t,a.k]);a=null} if(k&&!a)a={t,k}}
for(const[s,e,k]of win)console.log('one worker',lab(s),'-',new Date(e).toISOString().slice(11,16),(e-s)/H+'h',k)
const PH=['2026-12-28','2027-01-01']
console.log('--- each possible stretch (John home only)')
for(const r of W(rows)){ if(r.shift_date<mon||r.shift_date>'2027-01-03')continue; const[s,e]=iv(r)
 for(const dir of ['earlier','later']){ let n=0; while(n<16){const t=dir==='earlier'?s-(n+1)*H/4:e+n*H/4;const h=new Date(t).getUTCHours();if(on(rows,t)!==1||h<6||h>=22||out('John',t)||new Date(t).toISOString().slice(0,10)!==(new Date(dir==='earlier'?s:e-1)).toISOString().slice(0,10))break;n++}
  if(!n)continue; const x=dir==='earlier'?s-n*H/4:s,y=dir==='later'?e+n*H/4:e; const hm=t=>new Date(t).toISOString().slice(11,16)
  const rs=rows.map(q=>q===r?{...q,start_time:hm(x)+':00',end_time:hm(y)+':00'}:q); const v=tot(rs)
  let rest=99;for(const q of W(rows)){if(q===r||q.staff_name!==r.staff_name)continue;const[a1,b1]=iv(q);rest=Math.min(rest,a1>=y?(a1-y)/H:(x-b1)/H)}
  const we=new Date(r.shift_date).getUTCDay(),rate=we===6?50:we===0?60:42
  console.log(r.shift_date.slice(5),r.staff_name.split(' ')[0],hm(s)+'-'+hm(e),'->',hm(x)+'-'+hm(y),'+'+n/4+'h','shift',(y-x)/H+'h','rest',rest,'claim +$'+(v[0]+v[1]-base[0]-base[1]).toFixed(0),'wage ~$'+(n/4*rate).toFixed(0)+(PH.includes(r.shift_date)?' (PH rate extra)':'')) } }
