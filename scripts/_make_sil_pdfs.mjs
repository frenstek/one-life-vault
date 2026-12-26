// Make John's + Nino's SIL invoice PDFs in Node, using the SAME makePdf as the live SIL invoices page.
// node scripts/_make_sil_pdfs.mjs <monday> <invoiceDate> <JohnNo> <NinoNo>
import fs from 'node:fs'
import { jsPDF } from 'jspdf'
import { buildWeek, PEOPLE, addDays, longDate } from '../src/lib/silBilling.js'
const D = JSON.parse(fs.readFileSync(new URL('../src/lib/olfInvoiceDetails.json', import.meta.url), 'utf8'))
const BUSINESS = D.business, BANK = D.bank, PLAN_MANAGERS = D.plan_managers
const [monday, invoiceDate, JNo, NNo] = process.argv.slice(2)
const src = fs.readFileSync(new URL('../src/pages/SilInvoices.jsx', import.meta.url), 'utf8')
const fn = src.slice(src.indexOf('function makePdf('), src.indexOf('export default function SilInvoices'))
const money = (n) => `$${Number(n || 0).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const makePdf = new Function('jsPDF', 'PEOPLE', 'PLAN_MANAGERS', 'BUSINESS', 'BANK', 'longDate', 'money', fn + '; return makePdf')(jsPDF, PEOPLE, PLAN_MANAGERS, BUSINESS, BANK, longDate, money)
const rows = (await (await fetch(`https://onelifefoundationndis.app/api/time-clock?action=roster&start_date=${addDays(monday, -1)}&end_date=${addDays(monday, 7)}`)).json()).filter((x) => x.status !== 'cancelled')
const r = buildWeek(rows, monday, { apportion: process.argv.includes('--crt') })
if (r.blockers.length) { console.log('BLOCKERS', r.blockers); process.exit(1) }
const logo = 'data:image/png;base64,' + fs.readFileSync(new URL('../public/logo.png', import.meta.url)).toString('base64')
const NDIS = { John: '574479496', Nino: '430200387' } // read from DISTINCT-ROSJR-028 / AF-INV-018 PDFs
const sunday = addDays(monday, 6), dueDate = addDays(invoiceDate, 7)
for (const [who, number] of [['John', JNo], ['Nino', NNo]]) {
  const inv = r.invoices[who]
  const pdf = makePdf({ who, inv, number, invoiceDate, dueDate, monday, sunday, participant: { ndis_number: NDIS[who] }, logo })
  const out = `${process.env.USERPROFILE}/Downloads/${number} - ${PEOPLE[who].fullName} - ${monday} to ${sunday}.pdf`
  fs.writeFileSync(out, Buffer.from(pdf.output('arraybuffer')))
  console.log(who, number, money(inv.total), '->', out)
}
