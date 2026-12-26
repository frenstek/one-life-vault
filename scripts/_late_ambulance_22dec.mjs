// 22 Dec 2026 (Kevin: 'they stayed til 2:45 today again'): ambulance late - Santosh + Sukhsimran to 14:45, Out: John from 14:45
const B = 'https://onelifefoundationndis.app/api/time-clock'
const rows = (await (await fetch(`${B}?action=roster&start_date=2026-12-22&end_date=2026-12-22`)).json()).filter(r => r.status !== 'cancelled')
const patch = async (body) => { const r = await fetch(B, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); if (!r.ok) throw new Error(await r.text()) }
for (const r of rows) {
  if (/Santosh|Sukhsimran/.test(r.staff_name) && r.end_time.startsWith('14:30')) await patch({ id: r.id, action: 'update-roster', end_time: '14:45' })
  if (r.staff_name === 'Out: John') await patch({ id: r.id, action: 'update-roster', start_time: '14:45', notes: 'Dialysis (ambulance late, picked up ~2:45 pm; back ~7:30 pm standard)' })
  if (r.staff_name === 'No service') await patch({ id: r.id, action: 'update-roster', start_time: '14:45' })
}
const after = (await (await fetch(`${B}?action=roster&start_date=2026-12-22&end_date=2026-12-22`)).json()).filter(r => r.status !== 'cancelled' && !String(r.notes||'').startsWith('AVAIL')).sort((a, b) => a.start_time.localeCompare(b.start_time))
console.log(after.map(r => `${r.start_time.slice(0, 5)}-${r.end_time.slice(0, 5)} ${r.staff_name} ${r.notes ? '(' + r.notes.slice(0, 50) + ')' : ''}`).join('\n'))
