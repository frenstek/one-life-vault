// John Ross replacement SIL invoices for the shared period 26 Jun - 16 Aug 2026 (NDIA review IPML0346).
// Method agreed 16 Dec 2026 (Kevin) = the NDIA's method: roster only; one worker with both men = shift hours
// apportioned equally at the 1:3 rate; John 1:1 up to 24.5 h/week and 2:1 (two workers on John while Darrell is out)
// up to 42 h/week per the Northern Health report; sleepover 1:3 shared each night.
// node scripts/_make_john_replacement_shared.mjs <invoiceDate> [--dry]
import fs from 'node:fs'
import { jsPDF } from 'jspdf'
import { PEOPLE, addDays, longDate, fmtTime } from '../src/lib/silBilling.js'
const D = JSON.parse(fs.readFileSync(new URL('../src/lib/olfInvoiceDetails.json', import.meta.url), 'utf8'))
const days = JSON.parse(fs.readFileSync(new URL('./john_shared_period_days.json', import.meta.url), 'utf8'))
const invoiceDate = process.argv[2], dry = process.argv.includes('--dry')
const src = fs.readFileSync(new URL('../src/pages/SilInvoices.jsx', import.meta.url), 'utf8')
const fn = src.slice(src.indexOf('function makePdf('), src.indexOf('export default function SilInvoices'))
const money = (n) => `$${Number(n || 0).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const makePdf = new Function('jsPDF', 'PEOPLE', 'PLAN_MANAGERS', 'BUSINESS', 'BANK', 'longDate', 'money', fn + '; return makePdf')(jsPDF, PEOPLE, D.plan_managers, D.business, D.bank, longDate, money)
// 1 Jul 2026 onwards = 2026-27 Home and Living items (_0138_). Before that = 2025-26 SIL items (_0115_) at the 2025-26
// price limits (NDIS Pricing Arrangements and Price Limits 2025-26, p50): 70.23 / 77.38 / 98.83 / 127.43, sleepover 297.60.
// Shared (1:3) = 1:1 price / 3, the same way the 2026-27 shared prices are worked out.
const R26 = PEOPLE.John.rates
const R25 = {
  weekday: { code: '01_801_0115_1_1', one: 70.23, shared: 23.41 },
  evening: { code: '01_802_0115_1_1', one: 77.38, shared: 25.79 },
  saturday: { code: '01_804_0115_1_1', one: 98.83, shared: 32.94 },
  sunday: { code: '01_805_0115_1_1', one: 127.43, shared: 42.48 },
  sleepover: { code: '01_832_0115_1_1', one: 297.6, shared: 99.2 },
}
// 22 Dec 2026 (Soren, Distinctability): John's plan 29/01/26 - 10/11/26 funds SIL under Assistance with Daily Life, so use the
// standard self-care items instead of the Home and Living ones. Same price limits, only the codes change.
const ADL = { weekday: '01_011_0107_1_1', evening: '01_015_0107_1_1', saturday: '01_013_0107_1_1', sunday: '01_014_0107_1_1', holiday: '01_012_0107_1_1', sleepover: '01_010_0107_1_1' }
const recode = (R) => Object.fromEntries(Object.entries(R).map(([k, v]) => [k, { ...v, code: ADL[k] }]))
const A25 = recode(R25), A26 = recode(R26)
const ratesFor = (d) => (d < '2026-07-01' ? A25 : A26)
const r2 = (n) => Math.round(n * 100 + 1e-6) / 100
const mm = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m }
const DOUT = JSON.parse(fs.readFileSync(new URL('./darrell_out_from_notes.json', import.meta.url), 'utf8'))
// rounded to the half hour the way that bills John less: leaving rounded later, returning rounded earlier
const darrellOut = (d) => (DOUT[d] && !d.startsWith('_') ? [[Math.ceil(DOUT[d][0][0] / 30) * 30, Math.floor(DOUT[d][0][1] / 30) * 30]] : [])
// 23 Dec 2026: NINO (Antonino Fiorito) moved in 4 pm Tue 11 Aug 2026. Home times (minutes) = his roster sent to the NDIA (external CP
// hours, Sunday at his mum's) and AF-INV-001. one = the 1:1 hours AF-INV-001 already claims: that worker is not available to John.
const NINO = {
  '2026-08-11': { home: [[960, 1440]], one: [[1200, 1320]] },
  '2026-08-12': { home: [[0, 540], [960, 1440]], one: [[420, 540], [1200, 1320]] },
  '2026-08-13': { home: [[0, 540], [840, 1440]], one: [[420, 540], [1200, 1320]] },
  '2026-08-14': { home: [[0, 540], [840, 1440]], one: [[420, 540], [1200, 1320]] },
  '2026-08-15': { home: [[0, 780], [1020, 1440]], one: [[420, 540], [1200, 1320]] },
  '2026-08-16': { home: [[0, 780]], one: [[420, 540]] },
}
const inA = (m, a) => a.some(([f, t]) => m >= f && m < t)
const tag = { weekday: 'Mon-Fri', evening: 'Mon-Fri', saturday: 'Sat', sunday: 'Sun' }

// Hours already claimed in the same week on invoices that stand (DISTINCT-ROSJR-005, 22-25 Jun: 1:1 34 h, 2:1 24 h),
// so the weekly caps (1:1 24.5 h, 2:1 42 h) count them too.
const USED = {} // whole week 22-28 Jun now rebilled on 005R (22-25 Jun cancelled too)
const weeks = {}
let cap11, cap21, cur
for (const day of days) {
  const dt = new Date(day.date + 'T12:00:00'), dow = dt.getDay()
  const mon = addDays(day.date, -((dow + 6) % 7))
  if (mon !== cur) { cur = mon; cap11 = 24.5 * 60 - (USED[mon]?.one || 0) * 60; cap21 = 42 * 60 - (USED[mon]?.two || 0) * 60; if (cap11 < 0) cap11 = 0; if (cap21 < 0) cap21 = 0 }
  const W = (weeks[mon] ||= { slots: [], nights: [], dates: [] })
  let day21 = 6 * 60 // Northern Health report: 2:1 up to 6 h a day
  W.dates.push(day.date)
  if (!day.workers.length) throw new Error('no roster ' + day.date)
  const ws = day.workers.map((w) => { let f = mm(w.from), t = mm(w.to); if (t <= f) t += 1440; return [f, Math.min(t, 1320)] })
  const JO = (day.johnOut || []).map((o) => [mm(o.from), mm(o.to)]), DO = darrellOut(day.date)
  const band = (m) => (dow === 6 ? 'saturday' : dow === 0 ? 'sunday' : m >= 1200 ? 'evening' : 'weekday')
  for (let m = 360; m < 1320; m += 15) {
    const nino = NINO[day.date], N1 = !!nino && inA(m, nino.one), NH = !!nino && inA(m, nino.home) && !N1
    const n = ws.filter(([f, t]) => m >= f && m < t).length - (N1 ? 1 : 0)
    if (n < 1) continue
    const J = !inA(m, JO), D2 = !inA(m, DO)
    const others = (D2 ? 1 : 0) + (NH ? 1 : 0)
    let kind = null
    if (J && others) { if (n === 1) kind = 'split'; else if (cap11 >= 15) { cap11 -= 15; kind = '1:1' } else kind = '1:3' }
    else if (J) { if (n >= 2 && cap21 >= 15 && day21 >= 15) { cap21 -= 15; day21 -= 15; kind = '2:1' } else if (cap11 >= 15) { cap11 -= 15; kind = '1:1' } else kind = '1:3' }
    if (kind) W.slots.push({ date: day.date, from: m, to: m + 15, kind, share: kind === 'split' ? others + 1 : 1, band: band(m) })
  }
  if (day.workers.some((w) => mm(w.to) <= mm(w.from))) W.nights.push(day.date)
}

const NUM =['005R', '006R', '007R', '008R', '009R', '010R', '011R', '012R']
let grand = 0, i = 0
for (const [mon, W] of Object.entries(weeks)) {
  const merged = []
  for (const s of W.slots) { const l = merged[merged.length - 1]; if (l && l.date === s.date && l.to === s.from && l.kind === s.kind && l.share === s.share && l.band === s.band) l.to = s.to; else merged.push({ ...s }) }
  const lines = []
  for (const p of merged) {
    const r = ratesFor(p.date)[p.band], hrs = r2((p.to - p.from) / 60), label = p.from < 720 ? 'Morning' : p.from < 1200 ? 'Afternoon' : 'Evening'
    const head = `${longDate(p.date)} - ${label} Service ${fmtTime(p.from)} - ${fmtTime(p.to)} (${tag[p.band]})`
    if (p.kind === 'split') { const q = Math.floor((hrs / p.share) * 100 + 1e-6) / 100; lines.push({ date: p.date, from: p.from, description: `${head} (1:3 Support) (${q} Hours: ${hrs} hours shared equally with ${p.share - 1} other participant${p.share > 2 ? 's' : ''}) [${r.code}]`, qty: q, unit: r.shared, total: r2(q * r.shared) }) }
    else if (p.kind === '1:3') lines.push({ date: p.date, from: p.from, description: `${head} (1:3 Support) (${hrs} Hours) [${r.code}]`, qty: hrs, unit: r.shared, total: r2(hrs * r.shared) })
    else { const copies = p.kind === '2:1' ? 2 : 1; for (let c = 0; c < copies; c++) lines.push({ date: p.date, from: p.from, description: `${head} (${p.kind} Support) (${hrs} Hours)${copies === 2 ? ` (worker ${c + 1} of 2)` : ""} [${r.code}]`, qty: hrs, unit: r.one, total: r2(hrs * r.one) }) }
  }
  for (const d of W.nights) { const s = ratesFor(d).sleepover, dow = new Date(d + 'T12:00:00').getDay(); lines.push({ date: d, from: 9999, description: `${longDate(d)} - Sleepover 10:00PM - 6:00AM (${dow === 6 ? 'Sat' : dow === 0 ? 'Sun' : 'Mon-Fri'}) (1:3 Support) (8 Hours) [${s.code}]`, qty: 1, unit: s.shared, total: r2(s.shared) }) }
  lines.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.from - b.from))
  const total = r2(lines.reduce((t, l) => t + l.total, 0)); grand += total
  const first = W.dates[0], last = W.dates[W.dates.length - 1], number = `DISTINCT-ROSJR-${NUM[i++]}`
  console.log(number, first, 'to', last, money(total), lines.length, 'lines')
  if (dry) continue
  const logo = 'data:image/png;base64,' + fs.readFileSync(new URL('../public/logo.png', import.meta.url)).toString('base64')
  const pdf = makePdf({ who: 'John', inv: { lines, total }, number, invoiceDate, dueDate: addDays(invoiceDate, 7), monday: first, sunday: last, participant: { ndis_number: '574479496' }, logo })
  const out = `${process.env.USERPROFILE}/Downloads/${number} - John Eric Ross - ${first} to ${last} (amended codes).pdf`
  fs.writeFileSync(out, Buffer.from(pdf.output('arraybuffer')))
}
console.log('TOTAL', money(grand))
