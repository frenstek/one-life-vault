// 22 Dec 2026: day-label notices said John 2:1 1:30-2:45; ROC OLF-ROC-JR-001 + billing = 1:30-2:30
const B = 'https://onelifefoundationndis.app/api/time-clock'
const rows = (await (await fetch(`${B}?action=roster&start_date=2026-12-28&end_date=2027-01-03`)).json()).filter(r => r.staff_name === 'Day label' && r.status !== 'cancelled' && /1:30-2:45/.test(r.notes || ''))
for (const r of rows) { const x = await fetch(B, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: r.id, action: 'update-roster', notes: r.notes.replace('1:30-2:45', '1:30-2:30') }) }); console.log(x.status, r.shift_date) }
