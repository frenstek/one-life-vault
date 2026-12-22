import { useEffect, useMemo, useState } from 'react';
import { HiArrowUpTray, HiCheckCircle, HiDocumentText } from 'react-icons/hi2';
import { lastFortnight, addDays } from '../lib/payRun';

// Public page (no login): staff upload their invoice for the fortnight. The pay run then checks it against the roster and notes.
const today = () => new Date().toLocaleDateString('en-CA');
const nice = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });

export default function InvoiceUpload() {
  const [names, setNames] = useState([]);
  const fortnights = useMemo(() => { const last = lastFortnight(today()); return [addDays(last, 14), last, addDays(last, -14), addDays(last, -28)]; }, []);
  const [name, setName] = useState('');
  const [fortnight, setFortnight] = useState(fortnights[1]);
  const [total, setTotal] = useState('');
  const [note, setNote] = useState('');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => { fetch('/api/staff-invoices?action=names').then((r) => r.json()).then((d) => setNames(d.names || [])).catch(() => setError('The staff list could not be loaded. Refresh the page.')); }, []);

  const submit = async (e) => {
    e.preventDefault(); setError('');
    if (!name) return setError('Choose your name.');
    if (!file) return setError('Choose your invoice file.');
    if (!(Number(String(total).replace(/[$,\s]/g, '')) > 0)) return setError('Type the total on your invoice.');
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('staff_name', name); fd.append('fortnight', fortnight); fd.append('total', total); fd.append('note', note); fd.append('file', file);
      const r = await fetch('/api/staff-invoices', { method: 'POST', body: fd });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'The upload did not go through. Try again.');
      setDone(true);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  const label = 'block text-sm font-medium text-slate-800';
  const field = 'mt-2 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20';
  return (
    <div className="min-h-screen bg-[#f3f6f4] px-4 py-8 sm:py-14">
      <div className="mx-auto max-w-md">
        <img src="/logo.png" alt="One Life Foundation" className="h-12 w-auto" />
        <h1 className="mt-6 text-2xl font-bold text-slate-900">Upload your invoice</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">For ABN staff. Upload your invoice for the fortnight on or before pay day. It's checked against the roster and your shift notes before it's paid.</p>

        {done ? (
          <div className="mt-8 rounded-2xl border border-emerald-200 bg-white p-6 text-center">
            <HiCheckCircle className="mx-auto h-12 w-12 text-emerald-600" />
            <p className="mt-3 text-lg font-semibold text-slate-900">Thanks, {name.split(' ')[0]}. Your invoice is in.</p>
            <p className="mt-1 text-sm text-slate-600">Fortnight {nice(fortnight)} to {nice(addDays(fortnight, 13))}. If anything doesn't match the roster, we'll message you.</p>
            <button onClick={() => { setDone(false); setFile(null); setTotal(''); setNote(''); }} className="mt-5 text-sm font-medium text-emerald-700 underline">Upload another invoice</button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-8 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <label className={label}>Your name
              <select value={name} onChange={(e) => setName(e.target.value)} className={field}>
                <option value="">Choose your name</option>
                {names.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <label className={label}>Fortnight
              <select value={fortnight} onChange={(e) => setFortnight(e.target.value)} className={field}>
                {fortnights.map((f) => <option key={f} value={f}>{nice(f)} to {nice(addDays(f, 13))}</option>)}
              </select>
            </label>
            <div>
              <span className={label}>Invoice (PDF or photo)</span>
              <label className="mt-2 flex cursor-pointer items-center gap-3 rounded-lg border-2 border-dashed border-slate-300 px-4 py-4 text-sm text-slate-600 hover:border-emerald-600 focus-within:border-emerald-600">
                {file ? <HiDocumentText className="h-6 w-6 flex-shrink-0 text-emerald-700" /> : <HiArrowUpTray className="h-6 w-6 flex-shrink-0" />}
                <span className="min-w-0 truncate">{file ? file.name : 'Tap to choose your invoice'}</span>
                <input type="file" accept="application/pdf,image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} className="sr-only" />
              </label>
            </div>
            <label className={label}>Total on your invoice
              <input inputMode="decimal" placeholder="$0.00" value={total} onChange={(e) => setTotal(e.target.value)} className={field} />
            </label>
            <label className={label}>Anything we should know? <span className="font-normal text-slate-500">(optional)</span>
              <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="For example: I covered Vishali's shift on Tue 8 Dec" className={field} />
            </label>
            {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <button type="submit" disabled={busy} className="w-full rounded-lg bg-emerald-700 px-4 py-3 text-base font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">{busy ? 'Uploading…' : 'Send invoice'}</button>
          </form>
        )}
      </div>
    </div>
  );
}
