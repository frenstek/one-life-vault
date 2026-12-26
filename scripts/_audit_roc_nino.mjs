// Independent audit: every billed minute must be backed by the roster. Rules checked (what the NDIA flagged):
//  A person billed only while home (Out labels) and while at least one worker is on.
//  Worker-minutes billed never exceed workers on: John 2:1 counts 2, any 1:1 counts 1, shared (1:3) for both counts 1 total.
//  2:1 only with 2+ workers on. Sleepover only 10pm-6am with a worker on and the person home. No line with nobody rostered.
import { buildWeek } from '../src/lib/silBilling.roc_nino_test.js';
const mon=process.argv[2]; const add=(d,n)=>{const x=new Date(d+'T00:00:00');x.setDate(x.getDate()+n);return x.toLocaleDateString('en-CA')};
const rows=(await (await fetch(`https://onelifefoundationndis.app/api/time-clock?action=roster&start_date=${add(mon,-1)}&end_date=${add(mon,7)}`)).json()).filter(x=>x.status!=='cancelled');
const r=buildWeek(rows,mon,{apportion:process.argv.includes('--crt')});
const D0=new Date(mon+'T00:00:00'); const di=d=>Math.round((new Date(d+'T00:00:00')-D0)/864e5);
const m=t=>{const[a,b]=t.split(':').map(Number);return a*60+b};
const span=x=>{let s=di(x.shift_date)*1440+m(x.start_time),e=di(x.shift_date)*1440+m(x.end_time); if(x.end_time.startsWith('23:59'))e+=1; if(e<=s)e+=1440; return[s,e]};
const W=rows.filter(x=>x.staff_id), O=rows.filter(x=>/^Out: /.test(x.staff_name||''));
const workers=t=>W.filter(x=>{const[s,e]=span(x);return s<=t&&t<e}).length;
const home=(p,t)=>!O.some(o=>(o.staff_name==='Out: '+p||o.staff_name==='Out: Both')&&span(o)[0]<=t&&t<span(o)[1]);
// minute map of billing
const bill={}; const bad=[];
for(const who of ['John','Nino']) for(const l of r.invoices[who].lines){
  const base=di(l.date)*1440; let a=base+l.from, b=base+l.to; if(b<=a) b+=1440;
  const sleep=/Sleepover/.test(l.description);
  if(sleep){ if(l.from!==1320) bad.push(`${who} sleepover not 10pm ${l.description}`); for(let t=a;t<b;t+=15){ if(!workers(t)) bad.push(`${who} sleepover with nobody on ${l.date} ${t%1440}`); if(!home(who,t)) {bad.push(`${who} sleepover while out ${l.date}`);break} } continue }
  for(let t=a;t<b;t+=15){ (bill[t]??=[]).push({who,ratio:l.ratio,l}); }
}
let mins=0;
for(const [t,list] of Object.entries(bill)){ const T=+t; const w=workers(T); mins+=15;
  for(const x of list){ if(!home(x.who,T)) bad.push(`${x.who} billed while OUT ${x.l.description}`); }
  if(!w) bad.push(`billed with NOBODY on: ${list.map(x=>x.l.description).join(' + ')}`);
  // worker demand
  let need=0; const shared=list.filter(x=>x.ratio==='1:3').length?1:0;
  for(const x of list){ if(x.ratio==='2:1') need+=1; if(x.ratio==='1:1') need+=1; }
  need+=shared;
  if(need>w) bad.push(`${new Date(D0.getTime()+Math.floor(T/1440)*864e5).toLocaleDateString('en-CA')} ${String(Math.floor(T%1440/60)).padStart(2,'0')}:${String(T%60).padStart(2,'0')} needs ${need} workers, ${w} on: ${list.map(x=>x.who+' '+x.ratio).join(', ')}`);
  const twoOne=list.filter(x=>x.ratio==='2:1'); if(twoOne.length && w<2) bad.push('2:1 with <2 workers '+twoOne[0].l.description);
  if(twoOne.length && w<3 && list.some(x=>x.who==='Nino')) bad.push('2:1 while Nino also billed with <3 workers '+twoOne[0].l.description);
}
// Nino 1:1 cap
const n11=r.invoices.Nino.lines.filter(l=>l.ratio==='1:1').reduce((a,l)=>a+l.qty,0);
const uniq=[...new Set(bad)];
console.log('John $'+r.invoices.John.total.toFixed(2),'Nino $'+r.invoices.Nino.total.toFixed(2),'| Nino 1:1 hours',n11,'(cap 14) | billed minutes checked',mins);
console.log(uniq.length? 'PROBLEMS:\n '+uniq.slice(0,40).join('\n ') : 'NO PROBLEMS');
