// Nino's usual CP times that Aruma isn't covering next week: who's on, and how many are tied up with John's 2:1 (ROC) / John out.
const B = 'https://onelifefoundationndis.app/api/time-clock'
const rows = (await (await fetch(`${B}?action=roster&start_date=2026-12-27&end_date=2027-01-03`)).json()).filter(r => r.status !== 'cancelled')
const T = (d, t) => Date.parse(d + 'T' + t + ':00Z')
const iv = r => { const s = T(r.shift_date, r.start_time.slice(0, 5)); let e = T(r.shift_date, r.end_time.slice(0, 5)); if (e <= s) e += 864e5; if (r.end_time.startsWith('23:59')) e += 6e4; return [s, e] }
const W = rows.filter(r => r.staff_id), JO = rows.filter(r => r.staff_name === 'Out: John').map(iv), NO = rows.filter(r => r.staff_name === 'Out: Nino').map(iv)
const dial = new Set(rows.filter(r => r.staff_name === 'Out: John').map(r => r.shift_date))
const in2 = (d, m) => dial.has(d) ? (m >= 630 && m < 750) || (m >= 810 && m < 870) || (m >= 1200 && m < 1320) : (m >= 600 && m < 720) || (m >= 1260 && m < 1320)
const CP = [['2026-12-29', '14:30', '17:30'], ['2026-12-30', '09:00', '13:00'], ['2026-12-31', '14:30', '17:30'], ['2027-01-02', '14:30', '17:30'], ['2027-01-03', '13:00', '16:00']]
let tot = 0, gap = 0
for (const [d, a, b] of CP) {
  const bad = []
  for (let t = T(d, a); t < T(d, b); t += 15 * 6e4) {
    const m = (t / 6e4) % 1440; const on = W.filter(r => { const [s, e] = iv(r); return t >= s && t < e }).map(r => r.staff_name.split(' ')[0])
    const nOut = NO.some(([s, e]) => t >= s && t < e); if (nOut) continue
    const jHome = !JO.some(([s, e]) => t >= s && t < e)
    const forJohn = jHome ? (in2(d, m) ? 2 : 0) : 0
    tot += .25; if (on.length - forJohn < 1) { gap += .25; bad.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')} (${on.join('+')} both with John 2:1)`) }
  }
  console.log(d, a + '-' + b, bad.length ? 'NOBODY FOR NINO: ' + bad[0] + ' to ' + bad[bad.length - 1].slice(0, 5) + ' +15m' : 'covered')
}
console.log('CP hours to cover', tot, '| hours with nobody free for Nino', gap)
