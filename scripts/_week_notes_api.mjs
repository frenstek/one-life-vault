// node scripts/_week_notes_api.mjs <from> <to> - leave/return sentences from John + Nino notes, via the vault pn-list API (21 Dec 2026; service key invalid)
const [from, to] = process.argv.slice(2)
const pn = async (name) => (await (await fetch(`https://onelifefoundationndis.app/api/features?action=pn-list&participant_name=${encodeURIComponent(name)}&start_date=${from}&end_date=${to}`)).json())
const re = /\b(ambulance|paramedic|patient transport|dialysis|hospital|appointment|not (at )?home|away|came back|come back|returned|back from|back home|arrived (home|back)|pick(ed)? up|left (with|for|home|the house)|CP|community|mum|mother|parents|Bray|outing)\b/i
for (const [who, name] of [['John', 'John Eric Ross'], ['Nino', 'Antonino Fiorito']]) {
  const notes = (await pn(name)).sort((a, b) => (a.note_date + (a.shift || '')).localeCompare(b.note_date + (b.shift || '')))
  for (const n of notes) {
    const s = (n.content || '').replace(/\s+/g, ' ').split(/(?<=[.!?])\s+/).filter(x => re.test(x) && !/returned to (sleep|bed)/i.test(x))
    if (s.length) console.log(n.note_date, who, '[' + (n.shift || '') + ']', n.staff_name || '', '\n   - ' + s.map(x => x.slice(0, 220)).join('\n   - '))
  }
}
