// 23 Dec 2026 (Kevin: 'she said no'): Avneet Mon 28 Dec 4-9 pm marked cancelled
const B='https://onelifefoundationndis.app/api/time-clock',ID='0674640a-cba7-495c-98db-573f39ab5293'
const get=async()=>await (await fetch(`${B}?action=roster&start_date=2026-12-28&end_date=2027-01-03`)).json()
const b=await get(),t=b.find(r=>r.id===ID);if(!t||t.staff_name!=='Avneet Kaur'||t.shift_date!=='2026-12-28')throw new Error('not found')
const r=await fetch(B,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:ID,action:'update-roster',status:'cancelled',notes:'Cancelled 23 Dec: Avneet not available Monday'})})
const a=await get(),n=a.find(r=>r.id===ID);console.log(r.status,n?.status,'others unchanged',b.filter(x=>x.id!==ID).every(x=>a.some(y=>JSON.stringify(y)===JSON.stringify(x))))
