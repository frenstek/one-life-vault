// 21 Dec 2026: Sun 20 Dec 9pm-8am was worked by GURPREET (her 10pm-8am notes for John + Nino 'home leave'; group msg 'I confirm sleepover tonight').
// Roster row said Avneet. Swap the worker on that row only (times unchanged).
const B = 'https://onelifefoundationndis.app/api/time-clock'
const rows = (await (await fetch(`${B}?action=roster&start_date=2026-12-20&end_date=2026-12-20`)).json()).filter(r => r.status !== 'cancelled')
const night = rows.filter(r => /avneet/i.test(r.staff_name || '') && r.start_time.startsWith('21:00'))
const gur = rows.find(r => /gurpreet/i.test(r.staff_name || ''))
if (night.length !== 1 || !gur) throw new Error('unexpected rows ' + night.length)
const before = `${night[0].staff_name} ${night[0].start_time}-${night[0].end_time}`
const r = await fetch(B, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: night[0].id, action: 'update-roster', staff_id: gur.staff_id, staff_name: gur.staff_name, notes: 'Worked by Gurpreet (her notes 20 Dec 10pm-8am; confirmed in the group). Was Avneet on the roster.' }) })
if (!r.ok) throw new Error(await r.text())
const after = (await (await fetch(`${B}?action=roster&start_date=2026-12-20&end_date=2026-12-20`)).json()).filter(x => x.status !== 'cancelled' && x.staff_id).map(x => `${x.staff_name} ${x.start_time.slice(0,5)}-${x.end_time.slice(0,5)}`)
console.log('BEFORE', before, '\nAFTER Sun 20:', after)
