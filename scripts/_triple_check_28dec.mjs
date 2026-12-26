const B = 'https://onelifefoundationndis.app/api/time-clock'
const all = await (await fetch(`${B}?action=roster&start_date=2026-12-27&end_date=2027-01-04`)).json()
const live = all.filter(r => r.status !== 'cancelled')
const staff = live.filter(r => r.staff_id && !String(r.notes || '').startsWith('AVAIL'))
const T = (d, t) => Date.parse(d + 'T' + t.slice(0, 5) + ':00Z')
const iv = r => { const s = T(r.shift_date, r.start_time); let e = T(r.shift_date, r.end_time); if (e <= s) e += 864e5; if (r.end_time.startsWith('23:59')) e += 6e4; return [s, e] }
const W0 = T('2026-12-28', '00:00'), W1 = T('2027-01-04', '00:00')
const fmt = t => new Date(t).toISOString().slice(5, 16).replace('T', ' ')
const out = n => live.filter(r => r.staff_name === 'Out: ' + n).map(iv)
const isOut = (n, t) => out(n).some(([s, e]) => t >= s && t < e)
const workers = t => staff.filter(r => { const [s, e] = iv(r); return t >= s && t < e }).map(r => r.staff_name.split(' ')[0])
let p = []
// 1. cover: whenever anyone is home, >=1 worker; both home -> note count
let gap = null
for (let t = W0; t < W1; t += 15 * 6e4) {
  const home = ['John', 'Nino'].filter(n => !isOut(n, t)); const w = workers(t)
  if (home.length && !w.length) { if (!gap) gap = t } else if (gap) { p.push(`NO WORKER ${fmt(gap)} to ${fmt(t)} (home: ${home})`); gap = null }
}
// 2. availability
const av = {}; for (const r of all) if (String(r.notes || '').startsWith('AVAILABILITY') && r.shift_date === '2026-12-28') av[r.staff_name] = JSON.parse(r.notes.slice(13)).days
const slot = s => { const h = +s.slice(0, 2); return h < 12 ? (h < 6 ? 'n' : 'm') : h < 19 ? 'a' : 'n' }
for (const r of staff) { if (r.shift_date < '2026-12-28' || r.shift_date > '2027-01-03') continue; const a = av[r.staff_name]; const s = slot(r.start_time)
  if (!a) p.push(`NO AVAILABILITY GIVEN: ${r.staff_name} ${r.shift_date} ${r.start_time.slice(0, 5)}-${r.end_time.slice(0, 5)}`)
  else if (!(a[r.shift_date] || []).includes(s)) p.push(`NOT IN AVAILABILITY: ${r.staff_name} ${r.shift_date} ${r.start_time.slice(0, 5)}-${r.end_time.slice(0, 5)} (slot ${s}, gave ${JSON.stringify(a[r.shift_date] || [])})`) }
// 3. overlaps + rest < 10h
const byW = {}; for (const r of staff) (byW[r.staff_name] ||= []).push(iv(r))
for (const [n, xs] of Object.entries(byW)) { xs.sort((a, b) => a[0] - b[0]); for (let i = 0; i + 1 < xs.length; i++) { const g = (xs[i + 1][0] - xs[i][1]) / 36e5; if (xs[i + 1][0] < W0 - 864e5) continue; if (g < 0) p.push(`DOUBLE BOOKED ${n} ${fmt(xs[i + 1][0])}`); else if (g < 10) p.push(`REST ${g.toFixed(1)} h ${n}: ends ${fmt(xs[i][1])}, starts ${fmt(xs[i + 1][0])}`) } }
// 4. Santosh 4-6 pm
for (const r of staff.filter(r => r.staff_name.startsWith('Santosh'))) { const [s, e] = iv(r); const f = T(r.shift_date, '16:00'), g = T(r.shift_date, '18:00'); if (s < g && e > f) p.push(`SANTOSH 4-6 pm clash ${r.shift_date}`) }
// 5. dialysis days: day shifts end 14:45, Out: John 14:45-19:30
for (const r of live.filter(r => r.staff_name === 'Out: John' && r.shift_date >= '2026-12-28' && r.shift_date <= '2027-01-03')) {
  if (!r.start_time.startsWith('14:45') || !r.end_time.startsWith('19:30')) p.push(`Out: John times ${r.shift_date} ${r.start_time}-${r.end_time}`)
  const label = live.find(x => x.staff_name === 'Day label' && x.shift_date === r.shift_date); if (!/dialysis/i.test(label?.notes || '')) p.push('label missing dialysis ' + r.shift_date) }
const dialDays = live.filter(r => r.staff_name === 'Out: John').map(r => r.shift_date).filter(d => d >= '2026-12-28' && d <= '2027-01-03')
// 6. Nino out markers in week
const nino = live.filter(r => r.staff_name === 'Out: Nino' && r.shift_date >= '2026-12-27').map(r => `${r.shift_date} ${r.start_time.slice(0, 5)}-${r.end_time.slice(0, 5)}`)
// hours per worker
const hrs = {}; for (const r of staff) { if (r.shift_date < '2026-12-28' || r.shift_date > '2027-01-03') continue; const [s, e] = iv(r); hrs[r.staff_name.split(' ')[0]] = (hrs[r.staff_name.split(' ')[0]] || 0) + (e - s) / 36e5 }
console.log('dialysis days:', dialDays.join(', ')); console.log('Nino out markers:', nino.join(' | ') || 'none'); console.log('hours:', JSON.stringify(hrs))
console.log(p.length ? p.join('\n') : 'ALL CHECKS PASSED')
