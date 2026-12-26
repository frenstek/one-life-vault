// 22 Dec 2026 (Kevin: 'stretch the pick up time to 2:45 ... like dialysis days'): on dialysis days the day shifts that end 14:30 now end 14:45; Out: John and No service start 14:45.
const B = 'https://onelifefoundationndis.app/api/time-clock'
const [from, to] = process.argv.slice(2)
const rows = (await (await fetch(`${B}?action=roster&start_date=${from}&end_date=${to}`)).json()).filter(r => r.status !== 'cancelled' && !String(r.notes || '').startsWith('AVAIL'))
const dial = new Set(rows.filter(r => r.staff_name === 'Out: John' && /dialysis/i.test(r.notes || '')).map(r => r.shift_date))
const patch = async (body) => { const r = await fetch(B, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); if (!r.ok) throw new Error(await r.text()) }
const log = []
for (const r of rows) {
  if (!dial.has(r.shift_date)) continue
  if (r.staff_id && r.end_time.startsWith('14:30')) { await patch({ id: r.id, action: 'update-roster', end_time: '14:45' }); log.push(`${r.shift_date} ${r.staff_name} ${r.start_time.slice(0, 5)}-14:45`) }
  if (r.staff_name === 'Out: John' && r.start_time.startsWith('14:30')) { await patch({ id: r.id, action: 'update-roster', start_time: '14:45', notes: 'Dialysis (standard pick-up 2:45 pm, back 7:30 pm)' }); log.push(`${r.shift_date} Out: John 14:45-${r.end_time.slice(0, 5)}`) }
  if (r.staff_name === 'No service' && r.start_time.startsWith('14:30')) { await patch({ id: r.id, action: 'update-roster', start_time: '14:45' }); log.push(`${r.shift_date} No service from 14:45`) }
}
console.log([...dial].sort().join(', ') + '\n' + log.join('\n'))
