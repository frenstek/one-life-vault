// 23 Dec 2026 (Avneet can't): Thu 31 night Avneet -> Gurpreet, Wed 30 night Gurpreet -> Vishali
const B='https://onelifefoundationndis.app/api/time-clock'
const get=async()=>(await (await fetch(`${B}?action=roster&start_date=2026-12-28&end_date=2027-01-03`)).json())
const b=await get(),P=n=>b.find(r=>r.staff_id&&r.staff_name===n)
const S=(d,n)=>{const m=b.filter(r=>r.shift_date===d&&r.status!=='cancelled'&&r.shift_type==='sleepover');if(m.length!==1||m[0].staff_name!==n)throw new Error('check '+d);return m[0]}
const C=[[S('2026-12-31','Avneet Kaur'),'Gurpreet Kaur','Swap 23 Dec - confirm with Gurpreet'],[S('2026-12-30','Gurpreet Kaur'),'Vishali Gill','Swap 23 Dec - confirm with Vishali']]
for(const[r,n,t]of C){const p=P(n);const x=await fetch(B,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:r.id,action:'update-roster',staff_id:p.staff_id,staff_name:n,notes:t})});console.log(x.status,r.shift_date,r.staff_name,'->',n)}
const a=await get(),ids=C.map(c=>c[0].id);console.log('others unchanged',b.filter(r=>!ids.includes(r.id)).every(r=>a.some(y=>JSON.stringify(y)===JSON.stringify(r))))
