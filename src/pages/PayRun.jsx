import { useState, useEffect, useMemo, Fragment } from 'react';
import { Link } from 'react-router-dom';
import jsPDF from 'jspdf';
import { HiArrowDownTray, HiChevronLeft, HiChevronRight, HiChevronDown, HiExclamationTriangle, HiClipboardDocument, HiCheckCircle, HiInformationCircle } from 'react-icons/hi2';
import { useAuth } from '../contexts/AuthContext';
import { PageHeader } from '../components/ui/FormComponents';
import { buildPayRun, lastFortnight, fortnightOf, addDays, dayName, time12 } from '../lib/payRun';
import { PEOPLE, HOUSE } from '../lib/silBilling';

const money = (n) => `$${Number(n || 0).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const h = (n) => (n ? String(Math.round(n * 100) / 100) : '');
const today = () => new Date().toLocaleDateString('en-CA');
const nice = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });
const INV_KEY = (start) => `olf_payrun_invoices_${start}`;
const readInv = (start) => { try { return JSON.parse(localStorage.getItem(INV_KEY(start)) || '{}'); } catch { return {}; } };

const STATUS = {
  match: { text: 'Notes match', cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' },
  'notes-vary': { text: 'Notes vary', cls: 'bg-amber-50 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300' },
  'notes-no-times': { text: 'Notes, no times', cls: 'bg-amber-50 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300' },
  'times-differ': { text: 'Times differ', cls: 'bg-amber-50 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300' },
  upcoming: { text: 'Coming up', cls: 'bg-slate-100 text-slate-600 dark:bg-[#1e2d4a] dark:text-slate-300' },
  swapped: { text: 'Covered this shift', cls: 'bg-amber-50 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300' },
  covered: { text: 'Someone else worked it', cls: 'bg-slate-100 text-slate-600 dark:bg-[#1e2d4a] dark:text-slate-300' },
  'no-notes': { text: 'No notes', cls: 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300' },
  'not-on-roster': { text: 'Not on roster', cls: 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300' },
  'notes-only': { text: 'From notes', cls: 'bg-slate-100 text-slate-600 dark:bg-[#1e2d4a] dark:text-slate-300' },
};

function ShiftRows({ w, cols, showPay }) {
  return (
    <tr className="bg-slate-50/70 dark:bg-[#121b2e]">
      <td colSpan={cols} className="px-4 pb-4 pt-1">
        <ul className="divide-y divide-slate-200/70 dark:divide-[#263554] rounded-lg border border-slate-200 dark:border-[#263554] bg-white dark:bg-[#162036] text-xs text-slate-600 dark:text-slate-300">
          {w.shifts.map((x, i) => {
            const st = STATUS[x.status] || STATUS.match;
            return (
              <li key={i} className="grid grid-cols-[6.5rem_1fr_auto] items-start gap-x-4 gap-y-1 px-4 py-2.5 sm:grid-cols-[6.5rem_15rem_1fr_4rem_5.5rem]">
                <span className="font-medium text-slate-800 dark:text-slate-100">{dayName(x.date)} {nice(x.date)}</span>
                <span>{time12(x.start)} to {time12(x.end)}{x.split.sleepover ? ' + sleepover' : ''}</span>
                <span className="col-span-3 sm:col-span-1"><span className={`inline-block rounded-full px-2 py-0.5 font-medium ${st.cls}`}>{st.text}</span>{x.change && <span className="ml-2 text-slate-500 dark:text-slate-400">{x.change}</span>}</span>
                <span className="text-right tabular-nums">{x.status === 'covered' ? '0 h' : `${x.split.hours} h`}</span>
                <span className="text-right tabular-nums">{showPay ? money(x.pay) : ''}</span>
              </li>
            );
          })}
        </ul>
      </td>
    </tr>
  );
}

export default function PayRun({ pinMode = false }) {
  const { token: authToken } = useAuth();
  const token = pinMode ? null : authToken;
  const [pin, setPin] = useState(() => { try { return pinMode ? sessionStorage.getItem('olf_pay_pin') || '' : ''; } catch { return ''; } });
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [uploads, setUploads] = useState([]);
  const [start, setStart] = useState(lastFortnight(today()));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [open, setOpen] = useState({});
  const [inv, setInv] = useState(() => readInv(start));
  const [copied, setCopied] = useState(false);
  const end = addDays(start, 13);

  useEffect(() => { setInv(readInv(start)); setOpen({}); }, [start]);
  useEffect(() => {
    let live = true; setLoading(true); setError('');
    const H = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
    const j = (u) => fetch(u, H).then((r) => { if (!r.ok) throw new Error(`${u.split('?')[0]} ${r.status}`); return r.json(); });
    Promise.all([
      j(`/api/time-clock?action=roster&start_date=${addDays(start, -1)}&end_date=${end}`),
      ...HOUSE.map((who) => j(`/api/features?action=pn-list&participant_name=${encodeURIComponent(PEOPLE[who].fullName)}&start_date=${start}&end_date=${end}`)),
      j('/api/payroll'), j('/api/staff?action=list'),
    ]).then(([roster, ...rest]) => {
      if (!live) return;
      const staff = rest.pop(); const payroll = rest.pop();
      setData({ roster, notes: rest.flatMap((r) => r.notes || r), payroll: payroll.records || payroll, staff: staff.staff || staff });
    }).catch((e) => live && setError(`The pay run could not be loaded: ${e.message}`)).finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [token, start, end]);

  useEffect(() => {
    if (pinMode && !pin) return;
    const headers = pinMode ? { 'x-pay-pin': pin } : token ? { Authorization: `Bearer ${token}` } : {};
    fetch(`/api/staff-invoices?action=list&fortnight=${start}`, { headers })
      .then(async (r) => { const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'error'); return d; })
      .then((d) => setUploads(d.uploads || []))
      .catch((e) => { setUploads([]); if (pinMode) { setPin(''); setPinError(e.message === 'Wrong PIN' ? 'That PIN is not right.' : e.message); try { sessionStorage.removeItem('olf_pay_pin'); } catch { /* */ } } });
  }, [pinMode, pin, token, start]);

  const run = useMemo(() => (data ? buildPayRun({ start, ...data }) : null), [data, start]);
  const firstOf = (s) => String(s || '').toLowerCase().split(/\s+/)[0];
  const uploadFor = (w) => uploads.filter((u) => firstOf(u.staff_name) === w.key || (w.key.length >= 5 && firstOf(u.staff_name).startsWith(w.key.slice(0, 5))));
  const missing = run ? run.abn.filter((w) => !uploadFor(w).length) : [];
  const abnTotal = run ? run.abn.reduce((s, w) => s + w.pay, 0) : 0;
  const tfnHours = run ? run.tfn.reduce((s, w) => s + w.totals.hours, 0) : 0;
  const setInvoice = (k, v) => { const next = { ...inv, [k]: v }; setInv(next); try { localStorage.setItem(INV_KEY(start), JSON.stringify(next)); } catch { /* storage blocked */ } };
  const invValue = (w) => inv[w.key] || (uploadFor(w)[0] ? String(uploadFor(w)[0].total) : '');
  const diff = (w) => { const v = parseFloat(String(invValue(w)).replace(/[$,]/g, '')); return Number.isFinite(v) ? Math.round((v - w.pay) * 100) / 100 : null; };

  const summary = () => {
    if (!run) return '';
    const L = [`Pay run ${nice(start)} to ${nice(end)} ${end.slice(0, 4)}`, ...(run.upcoming ? [`NOT FINISHED: ${run.upcoming} shifts still to come`] : []), '', 'ABN (pay on invoice):'];
    run.abn.forEach((w) => { const d = diff(w); L.push(`- ${w.name}: ${money(w.pay)}${!uploadFor(w).length && !inv[w.key] ? ' (no invoice yet)' : ''}${d === null ? '' : d === 0 ? ' (invoice matches)' : ` (invoice says ${money(w.pay + d)}, ${d > 0 ? `${money(d)} too much` : `${money(-d)} short`})`}`); });
    L.push(`Total ABN: ${money(abnTotal)}`, '', 'TFN hours for payroll:');
    run.tfn.forEach((w) => { const t = w.totals; L.push(`- ${w.name}${w.level ? ` (${w.level})` : ''}: ordinary ${h(t.ordinary) || 0}, evening ${h(t.evening) || 0}, Sat ${h(t.saturday) || 0}, Sun ${h(t.sunday) || 0}, public holiday ${h(t.ph) || 0}, sleepovers ${t.sleepover}; total ${h(t.hours)} h`); });
    if (run.issues.length) { L.push('', 'To check:'); run.issues.forEach((i) => L.push(`- ${i}`)); }
    return L.join('\n');
  };
  const copy = async () => { try { await navigator.clipboard.writeText(summary()); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard blocked */ } };
  const pdf = () => {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' }); let y = 16;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.text(`Pay run ${nice(start)} to ${nice(end)} ${end.slice(0, 4)}`, 16, y); y += 8;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
    summary().split('\n').slice(1).forEach((line) => {
      const parts = doc.splitTextToSize(line || ' ', 178);
      parts.forEach((p) => { if (y > 282) { doc.addPage(); y = 16; } if (/^(ABN|TFN|To check|Total)/.test(line)) doc.setFont('helvetica', 'bold'); doc.text(p, 16, y); doc.setFont('helvetica', 'normal'); y += 5; });
    });
    doc.save(`Pay run ${start} to ${end}.pdf`);
  };

  const th = 'px-3 py-3 font-medium';
  if (pinMode && !pin) {
    return (
      <div className="min-h-screen bg-[#f3f6f4] px-4 py-16">
        <form onSubmit={(e) => { e.preventDefault(); setPinError(''); setPin(pinInput); try { sessionStorage.setItem('olf_pay_pin', pinInput); } catch { /* */ } }} className="mx-auto max-w-xs rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <img src="/logo.png" alt="One Life Foundation" className="h-10 w-auto" />
          <h1 className="mt-5 text-xl font-bold text-slate-900">Pays</h1>
          <label className="mt-4 block text-sm font-medium text-slate-800">PIN
            <input type="password" inputMode="numeric" autoFocus value={pinInput} onChange={(e) => setPinInput(e.target.value)} className="mt-2 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base" />
          </label>
          {pinError && <p className="mt-3 text-sm text-red-700">{pinError}</p>}
          <button className="mt-5 w-full rounded-lg bg-emerald-700 px-4 py-2.5 font-semibold text-white hover:bg-emerald-800">Open</button>
        </form>
      </div>
    );
  }
  return (
    <div className={pinMode ? 'min-h-screen space-y-6 bg-[#f3f6f4] px-4 py-8 sm:px-8' : 'space-y-6'}>
      <PageHeader
        title="Pay run"
        subtitle="Every worker's hours and pay for the fortnight, from the roster with its changes, checked against their progress notes."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => setStart(addDays(start, -14))} aria-label="Previous fortnight" className="rounded-lg border border-slate-200 dark:border-[#263554] p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1e2d4a]"><HiChevronLeft className="h-5 w-5" /></button>
            <span className="min-w-[11rem] text-center text-sm font-semibold text-slate-800 dark:text-white">{nice(start)} to {nice(end)} {end.slice(0, 4)}</span>
            <button onClick={() => setStart(addDays(start, 14))} disabled={start >= fortnightOf(today())} aria-label="Next fortnight" className="rounded-lg border border-slate-200 dark:border-[#263554] p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1e2d4a] disabled:opacity-40"><HiChevronRight className="h-5 w-5" /></button>
            <button onClick={copy} disabled={!run} className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-[#263554] px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1e2d4a] disabled:opacity-40">{copied ? <HiCheckCircle className="h-4 w-4 text-emerald-600" /> : <HiClipboardDocument className="h-4 w-4" />}{copied ? 'Copied' : 'Copy for Harry'}</button>
            <button onClick={pdf} disabled={!run} className="flex items-center gap-2 rounded-lg bg-accent-500 px-3 py-2 text-sm font-semibold text-white hover:bg-accent-600 disabled:opacity-40"><HiArrowDownTray className="h-4 w-4" />Download PDF</button>
          </div>
        }
      />

      {error && <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300">{error}</div>}
      {loading && <div className="rounded-xl border border-slate-200 dark:border-[#263554] bg-white dark:bg-[#162036] p-6 text-sm text-slate-500">Loading the roster and notes…</div>}

      {run && !loading && (
        <>
          {!run.rosterKept && (
            <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600 dark:border-[#263554] dark:bg-[#162036] dark:text-slate-300">
              <HiInformationCircle className="mt-0.5 h-5 w-5 flex-shrink-0" />The roster wasn't kept in the vault for this fortnight, so the hours come from the progress notes.
            </div>
          )}

          {run.upcoming > 0 && (
            <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600 dark:border-[#263554] dark:bg-[#162036] dark:text-slate-300">
              <HiInformationCircle className="mt-0.5 h-5 w-5 flex-shrink-0" />This fortnight isn't finished. {run.upcoming} {run.upcoming === 1 ? 'shift is' : 'shifts are'} still to come, counted as rostered, so don't pay from these totals yet.
            </div>
          )}

          <dl className="grid gap-4 sm:grid-cols-3">
            {[['ABN to pay', money(abnTotal), `${run.abn.length} contractors`], ['TFN hours for payroll', `${h(tfnHours) || 0} h`, `${run.tfn.length} employees`], ['To check before paying', String(run.issues.length), run.issues.length ? 'listed below' : 'nothing to check']].map(([k, v, s]) => (
              <div key={k} className="rounded-xl border border-slate-200 dark:border-[#263554] bg-white dark:bg-[#162036] p-5">
                <dt className="text-sm text-slate-500 dark:text-slate-400">{k}</dt>
                <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">{v}</dd>
                <dd className="mt-1 text-xs text-slate-500 dark:text-slate-400">{s}</dd>
              </div>
            ))}
          </dl>

          {run.issues.length > 0 && (
            <section className="rounded-xl border border-amber-300 bg-amber-50 p-5 dark:border-amber-700/60 dark:bg-amber-900/20">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200"><HiExclamationTriangle className="h-5 w-5" />Check these before paying</h2>
              <ul className="list-disc space-y-1.5 pl-6 text-sm text-amber-900 dark:text-amber-100">{run.issues.map((t) => <li key={t}>{t}</li>)}</ul>
            </section>
          )}

          <section className="rounded-xl border border-slate-200 dark:border-[#263554] bg-white dark:bg-[#162036] p-5 text-sm text-slate-700 dark:text-slate-200">
            <p><span className="font-semibold">Invoices uploaded:</span> {run.abn.length - missing.length} of {run.abn.length}. {missing.length ? <>Still to upload: {missing.map((w) => w.name.split(' ')[0]).join(', ')}.</> : 'Everyone has uploaded.'}</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Staff upload at <span className="font-mono">onelifefoundationndis.app/upload-invoice</span></p>
          </section>

          <section className="overflow-hidden rounded-xl border border-slate-200 dark:border-[#263554] bg-white dark:bg-[#162036]">
            <div className="border-b border-slate-200 dark:border-[#263554] px-5 py-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">ABN contractors</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Type the total from each worker's invoice to see if it matches. Weekday, Saturday, Sunday and public holiday hours at their own rates; $160 a sleepover.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 dark:bg-[#1e2d4a] text-left text-xs text-slate-500 dark:text-slate-400">
                  <tr><th className={th}>Worker</th><th className={`${th} text-right`}>Weekday h</th><th className={`${th} text-right`}>Sat h</th><th className={`${th} text-right`}>Sun h</th><th className={`${th} text-right`}>Public hol. h</th><th className={`${th} text-right`}>Sleepovers</th><th className={`${th} text-right`}>Pay</th><th className={th}>Invoice says</th><th className={th}>Result</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#263554] text-slate-800 dark:text-slate-100">
                  {run.abn.map((w) => {
                    const t = w.totals; const d = diff(w);
                    return (
                      <Fragment key={w.key}>
                        <tr>
                          <td className="px-3 py-3"><button onClick={() => setOpen({ ...open, [w.key]: !open[w.key] })} className="flex items-center gap-1.5 whitespace-nowrap font-medium hover:text-accent-600"><HiChevronDown className={`h-4 w-4 transition-transform ${open[w.key] ? '' : '-rotate-90'}`} />{w.name}</button>
                            {uploadFor(w).map((u) => (
                              <div key={u.id} className="ml-6 mt-1 text-xs text-slate-500 dark:text-slate-400">
                                {u.url ? <a href={u.url} target="_blank" rel="noreferrer" className="font-medium text-accent-600 underline">Invoice uploaded ({money(u.total)})</a> : `Invoice uploaded (${money(u.total)})`}
                                {u.note && <span className="block whitespace-normal text-slate-600 dark:text-slate-300">&ldquo;{u.note}&rdquo;</span>}
                              </div>
                            ))}
                          </td>
                          <td className="px-3 py-3 text-right tabular-nums">{h(t.ordinary + t.evening)}</td><td className="px-3 py-3 text-right tabular-nums">{h(t.saturday)}</td><td className="px-3 py-3 text-right tabular-nums">{h(t.sunday)}</td><td className="px-3 py-3 text-right tabular-nums">{h(t.ph)}</td><td className="px-3 py-3 text-right tabular-nums">{t.sleepover || ''}</td>
                          <td className="px-3 py-3 text-right font-semibold tabular-nums">{money(w.pay)}</td>
                          <td className="px-3 py-3"><input inputMode="decimal" placeholder="$0.00" value={invValue(w)} onChange={(e) => setInvoice(w.key, e.target.value)} aria-label={`Invoice total for ${w.name}`} className="w-28 tabular-nums" /></td>
                          <td className="px-3 py-3 text-xs">{d === null ? <span className="text-slate-400">—</span> : d === 0 ? <span className="font-medium text-emerald-700 dark:text-emerald-300">Matches</span> : <span className="font-medium text-red-700 dark:text-red-300">{d > 0 ? `${money(d)} too much` : `${money(-d)} short`}</span>}</td>
                        </tr>
                        {open[w.key] && <ShiftRows w={w} cols={9} showPay />}
                      </Fragment>
                    );
                  })}
                  <tr className="bg-slate-50 dark:bg-[#1e2d4a] font-semibold"><td className="px-3 py-3" colSpan={6}>Total</td><td className="px-3 py-3 text-right tabular-nums">{money(abnTotal)}</td><td colSpan={2} /></tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className="overflow-hidden rounded-xl border border-slate-200 dark:border-[#263554] bg-white dark:bg-[#162036]">
            <div className="border-b border-slate-200 dark:border-[#263554] px-5 py-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">TFN employees: hours for payroll</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Same columns as the payroll table. Evening is weekday hours after 8 pm; overnight 10 pm to 6 am counts as one sleepover.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 dark:bg-[#1e2d4a] text-left text-xs text-slate-500 dark:text-slate-400">
                  <tr><th className={th}>Worker</th><th className={th}>Pay level</th><th className={`${th} text-right`}>Ordinary</th><th className={`${th} text-right`}>Public hol.</th><th className={`${th} text-right`}>Evening</th><th className={`${th} text-right`}>Sleepovers</th><th className={`${th} text-right`}>Sat</th><th className={`${th} text-right`}>Sun</th><th className={`${th} text-right`}>Total h</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#263554] text-slate-800 dark:text-slate-100">
                  {run.tfn.map((w) => {
                    const t = w.totals;
                    return (
                      <Fragment key={w.key}>
                        <tr>
                          <td className="px-3 py-3"><button onClick={() => setOpen({ ...open, [w.key]: !open[w.key] })} className="flex items-center gap-1.5 whitespace-nowrap font-medium hover:text-accent-600"><HiChevronDown className={`h-4 w-4 transition-transform ${open[w.key] ? '' : '-rotate-90'}`} />{w.name}</button></td>
                          <td className="px-3 py-3 text-slate-500 dark:text-slate-400">{w.level || '—'}</td>
                          <td className="px-3 py-3 text-right tabular-nums">{h(t.ordinary)}</td><td className="px-3 py-3 text-right tabular-nums">{h(t.ph)}</td><td className="px-3 py-3 text-right tabular-nums">{h(t.evening)}</td><td className="px-3 py-3 text-right tabular-nums">{t.sleepover || ''}</td><td className="px-3 py-3 text-right tabular-nums">{h(t.saturday)}</td><td className="px-3 py-3 text-right tabular-nums">{h(t.sunday)}</td>
                          <td className="px-3 py-3 text-right font-semibold tabular-nums">{h(t.hours)}</td>
                        </tr>
                        {open[w.key] && <ShiftRows w={w} cols={9} showPay={false} />}
                      </Fragment>
                    );
                  })}
                  <tr className="bg-slate-50 dark:bg-[#1e2d4a] font-semibold"><td className="px-3 py-3" colSpan={8}>Total</td><td className="px-3 py-3 text-right tabular-nums">{h(tfnHours)}</td></tr>
                </tbody>
              </table>
            </div>
          </section>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Shift changes go on the <Link to="/shift-roster" className="underline">Shift Roster</Link> (who actually worked, stayed late, swapped), so the pay run stays right.
            {run.holidays.length > 0 && ` Public holidays in this fortnight: ${run.holidays.map(([d, n]) => `${n} (${nice(d)})`).join(', ')}.`}
          </p>
        </>
      )}
    </div>
  );
}
