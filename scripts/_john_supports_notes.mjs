// 22 Dec 2026: health/allied visits mentioned in John's notes (for Marcela, SC) - vault pn-list API
const [from, to] = process.argv.slice(2)
const notes = await (await fetch(`https://onelifefoundationndis.app/api/features?action=pn-list&participant_name=${encodeURIComponent('John Eric Ross')}&start_date=${from}&end_date=${to}`)).json()
const re = /\b(physio\w*|OT|occupational|podiatr\w*|nurse|wound|GP|doctor|dr\.?|pharmac\w*|chemist|dentist|dental|optom\w*|dietitian|continence|district nurse|RDNS|bolton|silver ?chain|hospital|clinic|appointment|specialist|renal|nephro\w*|wheelchair|hoist|equipment|Virginia|Alana|Bev\w*|wife|visit\w*|telehealth|review)\b/i
const out = []
for (const n of notes.sort((a, b) => (a.note_date + (a.shift || '')).localeCompare(b.note_date + (b.shift || '')))) {
  const s = (n.content || '').replace(/\s+/g, ' ').split(/(?<=[.!?])\s+/).filter(x => re.test(x) && !/\bdialysis\b/i.test(x))
  if (s.length) out.push(n.note_date + ' [' + (n.staff_name || '') + '] ' + s.map(x => x.slice(0, 260)).join(' | '))
}
console.log(notes.length, 'notes'); console.log(out.join('\n'))
