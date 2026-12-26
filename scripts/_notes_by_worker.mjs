// list progress notes per worker per date (John + Nino), with any shift/time fields
const [from, to, who] = process.argv.slice(2)
const all = []
for (const p of ['John Eric Ross', 'Antonino Fiorito']) { const r = await (await fetch(`https://onelifefoundationndis.app/api/features?action=pn-list&participant_name=${encodeURIComponent(p)}&start_date=${from}&end_date=${to}`)).json(); for (const n of (r.notes || r)) all.push({ ...n, p: p.split(' ')[0] }) }
if (!all.length) { console.log('no notes'); process.exit() }
console.log('fields:', Object.keys(all[0]).join(','))
const by = {}
for (const n of all) { if (who && !(n.staff_name || '').toLowerCase().startsWith(who.toLowerCase())) continue; const k = (n.staff_name || '?').split(' ')[0]; (by[k] ||= []).push(`${n.note_date} ${n.p} ${n.shift || ''} ${n.start_time || ''}-${n.end_time || ''} ${(n.shift_time || n.time || '')}`.replace(/\s+/g, ' ')) }
for (const [k, l] of Object.entries(by)) { console.log('== ' + k, l.length); [...new Set(l)].sort().forEach(x => console.log('  ' + x)) }
