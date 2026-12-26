// 23 Dec 2026 midday: Obeida's reply. Notes only, no times change.
import fs from 'fs'
const B='https://onelifefoundationndis.app/api/time-clock',H={'Content-Type':'application/json'}
const get=async()=>(await (await fetch(`${B}?action=roster&start_date=2026-12-24&end_date=2027-01-04`)).json()).filter(r=>r.status!=='cancelled')
const N={'663b454a-d60c-44e1-ba1d-7fcd76bf86cb':'Collect Nino at 3 pm from the Doncaster address Kevin sends you (NOT the family home)','9e2a2f7a-1c79-48e2-b253-7fa4aaff2abd':'Stacey collects Nino from the home at 4 pm'}
const rows=(await get()).filter(r=>N[r.id]);if(rows.length!==2)throw new Error('rows')
fs.writeFileSync('scripts/_before_nino_notes_23dec_pm.json',JSON.stringify(rows,null,1),{flag:'wx'})
for(const r of rows){const x=await fetch(B,{method:'PATCH',headers:H,body:JSON.stringify({id:r.id,action:'update-roster',notes:N[r.id]})});console.log(x.status)}
for(const r of (await get()).filter(r=>N[r.id]))console.log(r.shift_date,r.staff_name,r.start_time,r.end_time,r.notes)
