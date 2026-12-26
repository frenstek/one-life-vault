// 23 Dec 2026 (Kevin: 'just do the one with a 31 bucks loss'; no one else loses hours): Avneet Sat 2 Jan 6-8 pm added
const B='https://onelifefoundationndis.app/api/time-clock'
const get=async()=>await (await fetch(`${B}?action=roster&start_date=2026-12-28&end_date=2027-01-03`)).json()
const b=await get(),av=b.find(r=>r.staff_id&&r.staff_name==='Avneet Kaur')
if(b.some(r=>r.staff_name==='Avneet Kaur'&&r.shift_date==='2027-01-02'&&r.start_time.startsWith('18')))throw new Error('already added')
const r=await fetch(B,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'create-roster-shift',staff_id:av.staff_id,staff_name:av.staff_name,shift_date:'2027-01-02',shift_type:'afternoon',start_time:'18:00',end_time:'20:00',notes:''})})
console.log(r.status,JSON.stringify(await r.json()))
const a=await get(),k=x=>JSON.stringify(x);console.log('others unchanged',b.every(x=>a.some(y=>k(y)===k(x))),'rows',b.length,'->',a.length)
