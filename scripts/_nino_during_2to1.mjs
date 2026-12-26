// During John's ROC 2:1 windows: how many workers are on, is Nino home -> is anyone left for Nino?
const B = 'https://onelifefoundationndis.app/api/time-clock'
const rows = (await (await fetch(`${B}?action=roster&start_date=2026-12-27&end_date=2027-01-03`)).json()).filter(r => r.status !== 'cancelled')
const T = (d, t) => Date.parse(d + 'T' + t.slice(0, 5) + ':00Z')
const iv = r => { const s = T(r.shift_date, r.start_time); let e = T(r.shift_date, r.end_time); if (e <= s) e += 864e5; if (r.end_time.startsWith('23:59')) e += 6e4; return [s, e] }
const inn = (t, xs) => xs.some(([s, e]) => t >= s && t < e)
const W = rows.filter(r => r.staff_id).map(iv), NO = rows.filter(r => r.staff_name === 'Out: Nino').map(iv), JO = rows.filter(r => r.staff_name === 'Out: John').map(iv)
const dial = new Set(rows.filter(r => r.staff_name === 'Out: John').map(r => r.shift_date))
const N = [['10:00', '12:00'], ['21:00', '22:00']], D = [['10:30', '12:30'], ['13:30', '14:45'], ['20:00', '22:00']]
const one = { N: [['12:00', '13:00']], D: [['12:30', '13:30'], ['19:30', '20:00']] }
let tot = 0, tot3 = 0
for (let d = '2026-12-28'; d <= '2027-01-03'; d = new Date(Date.parse(d) + 864e5).toISOString().slice(0, 10)) {
  let alone = 0, three = 0
  for (const [a, b] of (dial.has(d) ? D : N)) for (let t = T(d, a); t < T(d, b); t += 15 * 6e4) {
    if (inn(t, NO) || inn(t, JO)) continue; const w = W.filter(([s, e]) => t >= s && t < e).length
    if (w <= 2) alone += .25; else three += .25 }
  tot += alone; tot3 += three
  console.log(d, dial.has(d) ? 'dialysis' : 'normal  ', 'John 2:1 with Nino home and NO 3rd worker:', alone, 'h', three ? `(3rd worker on ${three} h)` : '')
}
console.log('TOTAL', tot, 'h with Nino home but both workers on John 2:1;', tot3, 'h with a 3rd worker')
