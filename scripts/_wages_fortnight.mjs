// wages from the vault roster: $42 weekday, $50 Sat, $60 Sun per hour outside 10pm-6am; sleepover (any shift covering 10pm-6am) = $160 flat
const [from, to] = process.argv.slice(2)
const rows = (await (await fetch(`https://onelifefoundationndis.app/api/time-clock?action=roster&start_date=${from}&end_date=${to}`)).json()).filter(r => r.staff_id && r.status !== 'cancelled' && !String(r.notes||'').startsWith('AVAIL'))
const m = t => { const [h, x] = t.split(':').map(Number); return h * 60 + x }
const TFN = /Divya|Sukhsimran|Santosh/i
let tot = 0, hrs = 0, so = 0, tfnPay = 0; const per = {}
for (const r of rows) {
  const s = m(r.start_time), e0 = m(r.end_time), e = e0 <= s ? e0 + 1440 : e0
  let pay = 0, h = 0, sleep = false
  for (let x = s; x < e; x += 15) { const mm = x % 1440, day = new Date(r.shift_date + 'T00:00:00'); day.setDate(day.getDate() + Math.floor(x / 1440)); const dow = day.getDay()
    if (mm >= 1320 || mm < 360) { sleep = true; continue }
    const rate = dow === 6 ? 50 : dow === 0 ? 60 : 42; pay += rate / 4; h += 0.25 }
  if (sleep) { pay += 160; so++ }
  tot += pay; hrs += h; if (TFN.test(r.staff_name)) tfnPay += pay
  per[r.staff_name] = (per[r.staff_name] || 0) + pay
}
console.log(JSON.stringify({ shifts: rows.length, hours: hrs, sleepovers: so, wages: tot.toFixed(2), tfnPay: tfnPay.toFixed(2), super12: (tfnPay * 0.12).toFixed(2), per }))
