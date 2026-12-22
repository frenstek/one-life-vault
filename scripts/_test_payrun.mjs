import { buildPayRun } from '../src/lib/payRun.js'
const [start] = process.argv.slice(2)
const end = new Date(Date.parse(start + 'T00:00:00Z') + 13 * 864e5).toISOString().slice(0, 10)
const roster = await (await fetch(`https://onelifefoundationndis.app/api/time-clock?action=roster&start_date=${start}&end_date=${end}`)).json()
const notes = []; for (const p of ['John Eric Ross', 'Antonino Fiorito']) { const r = await (await fetch(`https://onelifefoundationndis.app/api/features?action=pn-list&participant_name=${encodeURIComponent(p)}&start_date=${start}&end_date=${end}`)).json(); notes.push(...(r.notes || r)) }
const payroll = (await (await fetch('https://onelifefoundationndis.app/api/payroll')).json()).records
const staff = await (await fetch('https://onelifefoundationndis.app/api/staff?action=list')).json()
const r = buildPayRun({ start, roster, notes, payroll, staff })
console.log('roster kept:', r.rosterKept)
for (const w of r.abn) console.log('ABN', w.name.padEnd(22), '$' + w.pay, JSON.stringify(w.totals))
for (const w of r.tfn) console.log('TFN', w.name.padEnd(22), w.level, JSON.stringify(w.totals))
console.log('ISSUES:'); r.issues.forEach(i => console.log('  - ' + i))
