// 23 Dec 2026: Vishali can't do Thu 31 Dec night (plans); Kevin: 'maybe give that to avneet'
const B='https://onelifefoundationndis.app/api/time-clock'
const get=async()=>(await (await fetch(`${B}?action=roster&start_date=2026-12-28&end_date=2027-01-03`)).json())
const b=await get(),av=b.find(r=>r.staff_id&&r.staff_name==='Avneet Kaur'),m=b.filter(r=>r.shift_date==='2026-12-31'&&r.status!=='cancelled'&&r.shift_type==='sleepover')
if(m.length!==1||m[0].staff_name!=='Vishali Gill')throw new Error('check '+JSON.stringify(m))
const x=await fetch(B,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:m[0].id,action:'update-roster',staff_id:av.staff_id,staff_name:av.staff_name,notes:'From Vishali 23 Dec - confirm with Avneet'})})
const a=await get();console.log(x.status,a.find(r=>r.id===m[0].id).staff_name,'others unchanged',b.filter(r=>r.id!==m[0].id).every(r=>a.some(y=>JSON.stringify(y)===JSON.stringify(r))))
