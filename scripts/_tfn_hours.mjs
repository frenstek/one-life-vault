// TFN hours for a fortnight from NOTES, cross-checked with the vault roster.
const [from, to] = process.argv.slice(2)
const notes = []; for (const p of ['John Eric Ross', 'Antonino Fiorito']) { const r = await (await fetch(`https://onelifefoundationndis.app/api/features?action=pn-list&participant_name=${encodeURIComponent(p)}&start_date=${from}&end_date=${to}`)).json(); for (const n of (r.notes || r)) notes.push(n) }
const roster = (await (await fetch(`https://onelifefoundationndis.app/api/time-clock?action=roster&start_date=${from}&end_date=${to}`)).json()).filter(r => r.status !== 'cancelled' && r.staff_id)
const t24 = s => { const m = s.trim().match(/(\d{1,2}):(\d{2})\s*(am|pm)/i); let h = +m[1] % 12; if (/pm/i.test(m[3])) h += 12; return h * 60 + +m[2] }
const hm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
for (const who of ['Divya', 'Sukhsimran', 'Santosh']) {
  const shifts = new Map()
  for (const r of roster.filter(r => r.staff_name.startsWith(who))) shifts.set(r.shift_date + r.start_time.slice(0, 5), { d: r.shift_date, s: r.start_time.slice(0, 5), e: r.end_time.slice(0, 5), src: 'roster' })
  const dayNotes = {}
  for (const n of notes.filter(n => (n.staff_name || '').toLowerCase().startsWith(who.toLowerCase()))) { const sh = (n.shift || '').trim(); let v = 'blank'; if (sh) { const [a, b] = sh.split('-'); v = `${hm(t24(a))}-${hm(t24(b))}` } (dayNotes[n.note_date] ||= new Set()).add(v)
    if (v !== 'blank' && ![...shifts.values()].some(x => x.d === n.note_date && `${x.s}-${x.e}` === v)) shifts.set(n.note_date + v.slice(0, 5), { d: n.note_date, s: v.slice(0, 5), e: v.slice(6), src: 'NOTES ONLY (not on roster)' }) }
  for (const x of shifts.values()) x.notes = dayNotes[x.d] || new Set()
  const T = { wk: 0, sat: 0, sun: 0, after8: 0, nights: 0 }
  console.log(`== ${who}`)
  for (const x of [...shifts.values()].sort((a, b) => a.d.localeCompare(b.d))) {
    const ns = x.notes ? [...x.notes] : []
    // use roster times; if no roster use the note
    let s = x.s, e = x.e; if (!s && ns.length) { [s, e] = ns.find(v => v !== 'blank').split('-') }
    let a = +s.slice(0, 2) * 60 + +s.slice(3), b = +e.slice(0, 2) * 60 + +e.slice(3); if (b <= a) b += 1440
    let h = 0, night = false; const split = { wk: 0, sat: 0, sun: 0 }; let a8 = 0
    for (let t = a; t < b; t += 15) { const tod = t % 1440; if (b > 1440 && (tod >= 1320 || tod < 360)) { night = true; continue } const d = new Date(x.d + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + Math.floor(t / 1440)); const w = d.getUTCDay(); split[w === 6 ? 'sat' : w === 0 ? 'sun' : 'wk'] += .25; h += .25; if (tod >= 1200 && w > 0 && w < 6) a8 += .25 }
    T.wk += split.wk; T.sat += split.sat; T.sun += split.sun; T.after8 += a8; if (night) T.nights++
    const match = (x.src !== 'roster' ? x.src + '; ' : '') + (!ns.length ? 'NO NOTE' : ns.has ? '' : '') + (!ns.length ? '' : ns.some(v => v === `${s}-${e}`) ? 'notes match' : 'notes say: ' + ns.join(', '))
    console.log(`   ${x.d} ${DOW[new Date(x.d + 'T00:00:00Z').getUTCDay()]} ${s}-${e}  ${h} h${night ? ' + night (10pm-6am)' : ''}  [${match}]`)
  }
  console.log(`   TOTAL: weekday ${T.wk} h (of which after 8 pm ${T.after8}), Saturday ${T.sat} h, Sunday ${T.sun} h, nights ${T.nights}  => ${T.wk + T.sat + T.sun} h worked`)
}
