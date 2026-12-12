const mon=process.argv[2];const add=(d,n)=>{const x=new Date(d+'T00:00:00');x.setDate(x.getDate()+n);return x.toLocaleDateString('en-CA')};
const r=await fetch(`https://onelifefoundationndis.app/api/features?action=pn-list&start_date=${mon}&end_date=${add(mon,7)}`);const t=await r.text();let notes;try{notes=JSON.parse(t)}catch{console.log(r.status,t.slice(0,200));process.exit()}
notes=notes.notes||notes.data||notes;
const ros=(await (await fetch(`https://onelifefoundationndis.app/api/time-clock?action=roster&start_date=${add(mon,-1)}&end_date=${add(mon,6)}`)).json()).filter(x=>x.staff_id&&x.status!=='cancelled');
const k=Object.keys(notes[0]||{});console.log('fields',k.join(','));
for(let i=0;i<7;i++){const d=add(mon,i);
 const rs=ros.filter(x=>x.shift_date===d).map(x=>`${x.staff_name.split(' ')[0]} ${x.start_time.slice(0,5)}-${x.end_time.slice(0,5)}`);
 const ns=notes.filter(n=>n.note_date===d).map(n=>`${(n.staff_name||n.author_name||n.created_by_name||'?').split(' ')[0]}[${(n.participant_name||'').split(' ')[0]} ${n.shift||n.shift_time||''}]`);
 console.log(`\n${d}\n  ROSTER: ${rs.join(' | ')}\n  NOTES : ${[...new Set(ns)].join(' | ')}`)}
