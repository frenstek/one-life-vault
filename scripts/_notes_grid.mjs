const [from, to, ...who] = process.argv.slice(2)
const all = []
for (const p of ['John Eric Ross', 'Antonino Fiorito']) { const r = await (await fetch(`https://onelifefoundationndis.app/api/features?action=pn-list&participant_name=${encodeURIComponent(p)}&start_date=${from}&end_date=${to}`)).json(); for (const n of (r.notes || r)) all.push({ ...n, p: p.split(' ')[0] }) }
for (const w of who) { const g = {}
  for (const n of all) if ((n.staff_name || '').toLowerCase().startsWith(w.toLowerCase())) { const k = n.note_date + ' ' + ((n.shift || '[blank shift]').trim()); (g[k] ||= new Set()).add(n.p) }
  console.log('== ' + w); Object.keys(g).sort().forEach(k => console.log('   ' + k + '  (' + [...g[k]].join('/') + ')')) }
