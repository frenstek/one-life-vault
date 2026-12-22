import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import jsPDF from 'jspdf';
import { HiArrowDownTray, HiChevronLeft, HiChevronRight, HiExclamationTriangle, HiInformationCircle } from 'react-icons/hi2';
import { useAuth } from '../contexts/AuthContext';
import { PageHeader } from '../components/ui/FormComponents';
import { buildWeek, PEOPLE, HOUSE, addDays, longDate } from '../lib/silBilling';
import { BUSINESS, BANK, PLAN_MANAGERS } from '../lib/olfInvoiceDetails';

const money = (n) => `$${Number(n || 0).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const today = () => new Date().toLocaleDateString('en-CA');
function mondayOf(d) { const x = new Date(`${d}T00:00:00`); const wd = (x.getDay() + 6) % 7; x.setDate(x.getDate() - wd); return x.toLocaleDateString('en-CA'); }
const lastMonday = () => addDays(mondayOf(today()), -7);
const NUM_KEY = (who) => `olf_sil_last_invoice_${who}`;
function nextNumber(who) {
  try {
    const last = localStorage.getItem(NUM_KEY(who));
    const m = last && last.match(/^(.*?)(\d+)$/);
    if (m) return `${m[1]}${String(Number(m[2]) + 1).padStart(m[2].length, '0')}`;
  } catch { /* storage blocked */ }
  return PEOPLE[who].prefix;
}

async function logoData() {
  try {
    const blob = await (await fetch('/logo.png')).blob();
    return await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
  } catch { return null; }
}

// ─── PDF, laid out like the invoices OLF already sends ──────────────────────
function makePdf({ who, inv, number, invoiceDate, dueDate, monday, sunday, participant, logo }) {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  const L = 16; const R = 194; let y = 16;
  const pm = PLAN_MANAGERS[who] || {};
  if (logo) { try { pdf.addImage(logo, 'PNG', L, y, 34, 17); } catch { /* no logo */ } }
  pdf.setFontSize(8.5); pdf.setTextColor(40);
  [`${BUSINESS.name}`, BUSINESS.address, BUSINESS.email, BUSINESS.website, `ABN: ${BUSINESS.abn}`, `Registration Number: ${BUSINESS.registration}`]
    .forEach((t, i) => pdf.text(t, R, y + 3 + i * 4.2, { align: 'right' }));
  y = 48;
  pdf.setFont('helvetica', 'bold'); pdf.setFontSize(15); pdf.text('TAX INVOICE', 105, y, { align: 'center' });
  y += 9;
  pdf.setFontSize(9); pdf.setFont('helvetica', 'normal');
  const left = [['Invoice To:', pm.name || ''], ['', pm.email || ''], ['Service User:', PEOPLE[who].fullName], ['NDIS Participant Number:', participant?.ndis_number || ''], ['Period From:', longDate(monday)], ['Period To:', longDate(sunday)]];
  const right = [['Invoice Number:', number], ['Invoice Date:', longDate(invoiceDate)], ['Due Date:', longDate(dueDate)], ['TOTAL EXCLUDING GST:', money(inv.total)], ['GST TOTAL:', '$0.00']];
  left.forEach(([k, v], i) => { pdf.setFont('helvetica', 'bold'); pdf.text(k, L, y + i * 5); pdf.setFont('helvetica', 'normal'); pdf.text(String(v), L + 42, y + i * 5); });
  right.forEach(([k, v], i) => { pdf.setFont('helvetica', 'bold'); pdf.text(k, 120, y + i * 5); pdf.setFont('helvetica', 'normal'); pdf.text(String(v), R, y + i * 5, { align: 'right' }); });
  y += 33;
  pdf.setFont('helvetica', 'bold'); pdf.text('Please make payments to:', L, y);
  pdf.setFont('helvetica', 'normal');
  pdf.text(`Account Name: ${BANK.account_name}`, L, y + 5); pdf.text(`BSB: ${BANK.bsb}`, L, y + 10); pdf.text(`Account number: ${BANK.account_number}`, L, y + 15);
  pdf.setFont('helvetica', 'bold'); pdf.setFontSize(11); pdf.text(`Amount Due: ${money(inv.total)}`, R, y + 10, { align: 'right' });
  y += 24;
  const head = () => {
    pdf.setFillColor(230, 236, 232); pdf.rect(L, y - 4.5, R - L, 7, 'F');
    pdf.setFontSize(8.5); pdf.setFont('helvetica', 'bold');
    pdf.text('Description', L + 2, y); pdf.text('QTY', 150, y, { align: 'right' }); pdf.text('Unit$', 171, y, { align: 'right' }); pdf.text('Total$', R - 2, y, { align: 'right' });
    y += 6; pdf.setFont('helvetica', 'normal');
  };
  head();
  for (const l of inv.lines) {
    const wrapped = pdf.splitTextToSize(l.description, 122);
    const h = wrapped.length * 3.8 + 2.5;
    if (y + h > 280) { pdf.addPage(); y = 20; head(); }
    pdf.text(wrapped, L + 2, y);
    pdf.text(String(l.qty), 150, y, { align: 'right' }); pdf.text(money(l.unit), 171, y, { align: 'right' }); pdf.text(money(l.total), R - 2, y, { align: 'right' });
    y += h; pdf.setDrawColor(225); pdf.line(L, y - 1.5, R, y - 1.5);
  }
  if (y > 270) { pdf.addPage(); y = 20; }
  pdf.setFont('helvetica', 'bold'); pdf.setFontSize(10);
  pdf.text(`Total: ${money(inv.total)}`, R - 2, y + 4, { align: 'right' });
  return pdf;
}

export default function SilInvoices() {
  const { token } = useAuth();
  const [monday, setMonday] = useState(lastMonday());
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [invoiceDate, setInvoiceDate] = useState(today());
  const [numbers, setNumbers] = useState(() => ({ John: nextNumber('John'), Nino: nextNumber('Nino') }));
  const [open, setOpen] = useState({ John: false, Nino: false });

  useEffect(() => {
    if (!token) return;
    let stop = false;
    setLoading(true); setError(''); setData(null);
    fetch(`/api/sil-invoices?week=${monday}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || `Loading the roster failed (${r.status})`); return j; })
      .then((j) => { if (!stop) setData(j); })
      .catch((e) => { if (!stop) setError(e.message); })
      .finally(() => { if (!stop) setLoading(false); });
    return () => { stop = true; };
  }, [token, monday]);

  const result = useMemo(() => {
    if (!data) return null;
    try { return buildWeek(data.rows, monday); } catch (e) { return { error: e.message }; }
  }, [data, monday]);

  const dueDate = addDays(invoiceDate, 7);
  const sunday = addDays(monday, 6);
  const hasRoster = data && data.rows.some((r) => r.shift_date >= monday && r.staff_id);

  const download = async (who) => {
    const number = (numbers[who] || '').trim();
    if (result.blockers.length) { setError('Fix the red items on the roster first.'); return; }
    if (!number || number === PEOPLE[who].prefix) { setError(`Type ${who}'s invoice number first.`); return; }
    setError('');
    const pdf = makePdf({ who, inv: result.invoices[who], number, invoiceDate, dueDate, monday, sunday, participant: data.participants?.[who], logo: await logoData() });
    pdf.save(`${number} - ${PEOPLE[who].fullName} - ${monday} to ${sunday}.pdf`);
    try { localStorage.setItem(NUM_KEY(who), number); } catch { /* storage blocked */ }
  };

  return (
    <div className="space-y-6 p-6 lg:p-8">
      <PageHeader
        title="SIL invoices"
        subtitle="John's and Nino's weekly invoices, worked out from the roster as worked. Every worker on the roster is billed once, to the person they were with."
        actions={
          <div className="flex items-center gap-2">
            <button onClick={() => setMonday(addDays(monday, -7))} aria-label="Previous week" className="rounded-lg border border-slate-200 dark:border-[#263554] p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1e2d4a]"><HiChevronLeft className="h-5 w-5" /></button>
            <span className="min-w-[13rem] text-center text-sm font-semibold text-slate-800 dark:text-white">{longDate(monday)} to {longDate(sunday)}</span>
            <button onClick={() => setMonday(addDays(monday, 7))} aria-label="Next week" className="rounded-lg border border-slate-200 dark:border-[#263554] p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1e2d4a]"><HiChevronRight className="h-5 w-5" /></button>
            <Link to="/shift-roster" className="rounded-lg border border-slate-200 dark:border-[#263554] px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1e2d4a]">Open the roster</Link>
          </div>
        }
      />

      {error && <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300">{error}</div>}
      {loading && <div className="rounded-xl border border-slate-200 dark:border-[#263554] bg-white dark:bg-[#162036] p-6 text-sm text-slate-500">Loading the roster…</div>}
      {result?.error && <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">The invoices could not be worked out: {result.error}</div>}

      {data && !hasRoster && !loading && (
        <div className="rounded-xl border border-slate-200 dark:border-[#263554] bg-white dark:bg-[#162036] p-6 text-sm text-slate-600 dark:text-slate-300">
          There is no roster for this week yet. Put the week's shifts on the Shift Roster first; the invoices are made from it.
        </div>
      )}

      {result && !result.error && hasRoster && (
        <>
          {result.blockers.length > 0 && (
            <section className="rounded-xl border border-red-300 bg-red-50 p-5 dark:border-red-800/60 dark:bg-red-900/20">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-red-900 dark:text-red-200"><HiExclamationTriangle className="h-5 w-5" />The invoices can't be downloaded until these are fixed on the roster</h2>
              <ul className="list-disc space-y-1.5 pl-6 text-sm text-red-900 dark:text-red-100">{result.blockers.map((w) => <li key={w}>{w}</li>)}</ul>
            </section>
          )}
          {result.warnings.length > 0 && (
            <section className="rounded-xl border border-amber-300 bg-amber-50 p-5 dark:border-amber-700/60 dark:bg-amber-900/20">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200"><HiExclamationTriangle className="h-5 w-5" />Check these on the roster before sending</h2>
              <ul className="list-disc space-y-1.5 pl-6 text-sm text-amber-900 dark:text-amber-100">{result.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
            </section>
          )}
          <section className="rounded-xl border border-slate-200 dark:border-[#263554] bg-white dark:bg-[#162036] p-5">
            <div className="flex flex-wrap items-end gap-6">
              <label className="text-sm text-slate-700 dark:text-slate-200">Invoice date
                <input type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} className="mt-2.5 block" />
              </label>
              <p className="text-sm text-slate-500 dark:text-slate-400">Due {longDate(dueDate)} (7 days).</p>
              <ul className="flex-1 space-y-1 text-xs text-slate-500 dark:text-slate-400">{result.info.map((t) => <li key={t} className="flex items-start gap-1.5"><HiInformationCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />{t}</li>)}</ul>
            </div>
          </section>

          <div className="grid gap-6 xl:grid-cols-2">
            {HOUSE.map((who) => {
              const inv = result.invoices[who];
              const p = data.participants?.[who];
              return (
                <section key={who} className="rounded-xl border border-slate-200 dark:border-[#263554] bg-white dark:bg-[#162036] p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900 dark:text-white">{PEOPLE[who].fullName}</h2>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">NDIS {p?.ndis_number || 'number not found in Participants'} · to {PLAN_MANAGERS[who]?.name}</p>
                    </div>
                    <p className="text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">{money(inv.total)}</p>
                  </div>
                  <dl className="mt-5 grid grid-cols-4 gap-3 text-xs">
                    {['1:1', '2:1', '1:3'].map((r) => (
                      <div key={r} className="rounded-lg bg-slate-50 dark:bg-[#1e2d4a] px-3 py-2.5"><dt className="text-slate-500 dark:text-slate-400">{r === '1:3' ? 'Shared' : r} hours</dt><dd className="mt-1 font-semibold text-slate-800 dark:text-white">{inv.hoursBy[r] || 0}</dd></div>
                    ))}
                    <div className="rounded-lg bg-slate-50 dark:bg-[#1e2d4a] px-3 py-2.5"><dt className="text-slate-500 dark:text-slate-400">Sleepovers</dt><dd className="mt-1 font-semibold text-slate-800 dark:text-white">{inv.sleepovers}</dd></div>
                  </dl>
                  <div className="mt-5 flex flex-wrap items-end gap-3">
                    <label className="text-sm text-slate-700 dark:text-slate-200">Invoice number
                      <input value={numbers[who]} onChange={(e) => setNumbers({ ...numbers, [who]: e.target.value })} className="mt-2.5 block w-56 font-mono" />
                    </label>
                    <button onClick={() => download(who)} disabled={result.blockers.length > 0} className="disabled:cursor-not-allowed disabled:opacity-50 flex items-center gap-2 rounded-lg bg-accent-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-600"><HiArrowDownTray className="h-4 w-4" />Download PDF</button>
                    <button onClick={() => setOpen({ ...open, [who]: !open[who] })} className="rounded-lg border border-slate-200 dark:border-[#263554] px-3 py-2.5 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1e2d4a]">{open[who] ? 'Hide lines' : `Show ${inv.lines.length} lines`}</button>
                  </div>
                  {open[who] && (
                    <div className="mt-5 max-h-[32rem] overflow-auto rounded-lg border border-slate-200 dark:border-[#263554]">
                      <table className="min-w-full text-xs">
                        <thead className="sticky top-0 bg-slate-50 dark:bg-[#1e2d4a] text-left text-slate-500 dark:text-slate-400">
                          <tr><th className="px-4 py-3 font-medium">Line</th><th className="px-4 py-3 text-right font-medium">Qty</th><th className="px-4 py-3 text-right font-medium">Unit</th><th className="px-4 py-3 text-right font-medium">Total</th></tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-[#263554] text-slate-700 dark:text-slate-200">
                          {inv.lines.map((l, i) => (
                            <tr key={i}><td className="px-4 py-2.5">{l.description}</td><td className="px-4 py-2.5 text-right tabular-nums">{l.qty}</td><td className="px-4 py-2.5 text-right tabular-nums">{money(l.unit)}</td><td className="px-4 py-2.5 text-right tabular-nums">{money(l.total)}</td></tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            How it bills: one worker with both home is John 1:1 in his 1:1 hours (Nino not billed), Nino 1:1 from 7 to 9 am (John not billed), and both shared at other times and from 8 to 10 pm.
            Two workers give each his own. From 21 Dec 2026, John's 2:1 is only while Nino is away and two staff are with John (up to 42 hours a week); with Nino home, one worker is John's and one is Nino's. Never more than two staff in the house. Weeks before 21 Dec keep the rule their invoices were sent on.
            John and Nino's times out of the house come from the "Out:" labels on the roster, so keep those to the real times.
          </p>
        </>
      )}
    </div>
  );
}
