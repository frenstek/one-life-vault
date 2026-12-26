// Third check: pay recomputed from NOTES (shift text), vs invoice lines as transcribed from Harry's WhatsApp 22 Dec.
const get = async (from, to) => { const a = []; for (const p of ['John Eric Ross', 'Antonino Fiorito']) { const r = await (await fetch(`https://onelifefoundationndis.app/api/features?action=pn-list&participant_name=${encodeURIComponent(p)}&start_date=${from}&end_date=${to}`)).json(); for (const n of (r.notes || r)) a.push(n) } return a }
const notes = await get('2026-11-16', '2026-12-14')
const t24 = s => { const m = s.trim().match(/(\d{1,2}):(\d{2})\s*(am|pm)/i); let h = +m[1] % 12; if (/pm/i.test(m[3])) h += 12; return h * 60 + +m[2] }
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const pay = (date, s, e) => { if (e <= s) e += 1440; let p = 0, so = false; for (let t = s; t < e; t += 15) { const tod = t % 1440; if (tod >= 1320 || tod < 360) { so = true; continue } const d = new Date(date + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + Math.floor(t / 1440)); const w = d.getUTCDay(); p += (w === 6 ? 50 : w === 0 ? 60 : 42) / 4 } return p + (so ? 160 : 0) }
const fromNotes = (who, from, to) => { const seen = new Map(); for (const n of notes) { if (!(n.staff_name || '').toLowerCase().startsWith(who) || n.note_date < from || n.note_date > to) continue; const k = n.note_date; const sh = (n.shift || '').trim(); if (!seen.has(k + sh)) seen.set(k + sh, { d: k, sh }) } return [...seen.values()].sort((a, b) => (a.d + a.sh).localeCompare(b.d + b.sh)) }
const report = (who, from, to, inv) => {
  let tot = 0; const lines = []
  for (const { d, sh } of fromNotes(who, from, to)) { if (!sh) { lines.push(`${d} ${DOW[new Date(d + 'T00:00:00Z').getUTCDay()]} [blank shift in notes]`); continue } const [a, b] = sh.split('-'); const p = pay(d, t24(a), t24(b)); tot += p; lines.push(`${d} ${DOW[new Date(d + 'T00:00:00Z').getUTCDay()]} ${sh} = $${p}`) }
  const invSum = inv.lines.reduce((s, x) => s + x, 0)
  console.log(`== ${who} ${from}..${to} | from notes $${tot} | invoice lines add to $${invSum} | invoice says $${inv.total}`); lines.forEach(l => console.log('   ' + l))
}
report('vishali', '2026-11-16', '2026-11-29', { total: 2386, lines: [252, 126, 160, 42, 150, 160, 60, 210, 126, 160, 42, 168, 150, 160, 60, 360] })
report('vishali', '2026-11-30', '2026-12-13', { total: 1764, lines: [42, 160, 84, 126, 160, 42, 252, 126, 160, 42, 200, 150, 160, 60] })
report('avneet', '2026-11-16', '2026-11-29', { total: 2379, lines: [286, 189, 189, 304, 315, 189, 189, 189, 225, 304] })
report('avneet', '2026-11-30', '2026-12-13', { total: 1877, lines: [189, 189, 252, 225, 304, 189, 225, 304] })
report('gurpreet', '2026-11-30', '2026-12-13', { total: 2208, lines: [252, 42, 160, 84, 360, 252, 42, 160, 336, 360] })
report('navdeep', '2026-11-30', '2026-12-13', { total: 2555, lines: [315, 42, 160, 100, 360, 189, 126, 160, 189, 252, 42, 160, 100, 360] })
report('navdeep', '2026-11-16', '2026-11-29', { total: 0, lines: [] })
// who wrote notes 2 Dec daytime, 8 Dec evening, 4 Dec morning, 10 Dec morning
for (const d of ['2026-12-02', '2026-12-04', '2026-12-08', '2026-12-10']) console.log('ALL NOTES', d, [...new Set(notes.filter(n => n.note_date === d).map(n => `${n.staff_name.split(' ')[0]} ${(n.shift || '[blank]').trim()}`))].join(' | '))
