// node scripts/_shift_notes_check.mjs <monday>  - every rostered shift vs the progress notes for John + Nino (21 Dec 2026)
import fs from 'node:fs'
const mon = process.argv[2]; const add = (d, n) => { const x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() + n); return x.toLocaleDateString('en-CA') }
const rows = (await (await fetch(`https://onelifefoundationndis.app/api/time-clock?action=roster&start_date=${mon}&end_date=${add(mon, 6)}`)).json()).filter(x => x.status !== 'cancelled')
const pn = async (name) => (await (await fetch(`https://onelifefoundationndis.app/api/features?action=pn-list&participant_name=${encodeURIComponent(name)}&start_date=${add(mon, -1)}&end_date=${add(mon, 7)}`)).json())
const raw = [...(await pn('John Eric Ross')).map(n => ({ ...n, participant_name: n.participant_name || 'John Ross' })), ...(await pn('Antonino Fiorito')).map(n => ({ ...n, participant_name: n.participant_name || 'Antonino Fiorito' }))]
const notes = Array.isArray(raw) ? raw : []
console.log('notes fetched', notes.length)
const first = s => (s || '').trim().split(/\s+/)[0].toLowerCase()
for (let i = 0; i < 7; i++) {
  const d = add(mon, i)
  const day = rows.filter(r => r.shift_date === d).sort((a, b) => a.start_time.localeCompare(b.start_time))
  console.log('==', d, new Date(d + 'T00:00:00').toLocaleDateString('en-AU', { weekday: 'short' }))
  for (const r of day) {
    if (!r.staff_id) { console.log('   ', r.start_time.slice(0, 5) + '-' + r.end_time.slice(0, 5), r.staff_name, r.notes ? '(' + r.notes.slice(0, 80) + ')' : ''); continue }
    const nm = first(r.staff_name)
    const mine = notes.filter(n => n.note_date === d && first(n.staff_name) === nm)
    const j = mine.filter(n => /ross|john/i.test(n.participant_name)), n = mine.filter(n => /fiorito|nino|antonino/i.test(n.participant_name))
    console.log('   ', (r.start_time.slice(0, 5) + '-' + r.end_time.slice(0, 5)).padEnd(12), (r.staff_name || '').padEnd(26), 'John:', j.length ? j.map(x => x.shift).join(',') : 'NONE', '| Nino:', n.length ? n.map(x => x.shift).join(',') : 'NONE')
  }
}
