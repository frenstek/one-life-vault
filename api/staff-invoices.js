// Staff invoice uploads (22 Dec 2026, Kevin: 'create a link where staff upload their invoices ... then u match it with the roster').
// Public: GET ?action=names (names of active ABN staff only, nothing else), POST multipart upload (same names only).
// TFN staff are paid through payroll and do not invoice (Kevin 23 Dec 2026: 'abn staff to send').
// Admin only: GET ?action=list&fortnight=YYYY-MM-DD (records + short-lived file links).
// Files go to the 'documents' bucket under 'Staff Invoices/<fortnight>/'; metadata rides in payroll_files with a label
// starting 'STAFF_INVOICE ' + JSON (no new table needed). The payroll-files list hides these.
import { supabase } from './_lib/supabase.js';
import { setCors, handleOptions } from './_lib/cors.js';
import { verifyAuth } from './_lib/auth.js';
import { randomUUID } from 'node:crypto';

export const config = { api: { bodyParser: false } };
const BUCKET = 'documents';
const FOLDER = 'Staff Invoices';
const PREFIX = 'STAFF_INVOICE ';
const MAX = 10 * 1024 * 1024;
const OK_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/heic', 'image/heif', 'image/webp'];

function parseMultipart(buffer, contentType) {
  const m = String(contentType || '').match(/boundary=(.+)$/);
  if (!m) return null;
  const out = { fields: {}, file: null };
  for (const part of buffer.toString('latin1').split('--' + m[1].replace(/^"|"$/g, ''))) {
    const head = part.indexOf('\r\n\r\n'); if (head < 0) continue;
    const headers = part.slice(0, head); let body = part.slice(head + 4); if (body.endsWith('\r\n')) body = body.slice(0, -2);
    const name = (headers.match(/name="([^"]+)"/) || [])[1]; if (!name) continue;
    const filename = (headers.match(/filename="([^"]*)"/) || [])[1];
    if (filename !== undefined) out.file = { name: filename || 'invoice', type: ((headers.match(/Content-Type:\s*([^\r\n]+)/i) || [])[1] || '').trim(), data: Buffer.from(body, 'latin1') };
    else out.fields[name] = Buffer.from(body, 'latin1').toString('utf8').trim();
  }
  return out;
}

async function abnNames() {
  const [{ data: pay, error: e1 }, { data: staff, error: e2 }] = await Promise.all([
    supabase.from('payroll_details').select('staff_name, employment_type, status').eq('employment_type', 'abn').eq('status', 'active'),
    supabase.from('staff').select('first_name, last_name, status'),
  ]);
  if (e1 || e2) throw e1 || e2;
  const first = (n) => String(n || '').trim().toLowerCase().split(/\s+/)[0];
  const current = new Set((staff || []).filter((s) => (s.status || 'active').toLowerCase() === 'active').map((s) => first(s.first_name)));
  return (pay || []).map((p) => p.staff_name.trim()).filter((n) => current.has(first(n))).sort((a, b) => a.localeCompare(b));
}

export default async function handler(req, res) {
  setCors(res);
  if (handleOptions(req, res)) return;
  try {
    const action = req.query?.action;
    if (req.method === 'GET' && action === 'names') {
      const names = await abnNames();
      return res.status(200).json({ names });
    }

    if (req.method === 'GET' && action === 'list') {
      // Harry's pays link uses a PIN (PAY_PIN env); the vault page uses an admin login
      const pin = String(req.headers['x-pay-pin'] || '');
      const pinOk = !!process.env.PAY_PIN && pin === String(process.env.PAY_PIN).trim();
      if (!pinOk) {
        const auth = await verifyAuth(req);
        if (!auth) return res.status(401).json({ error: pin ? 'Wrong PIN' : 'Log in first' });
        if (!['owner', 'admin'].includes(auth.profile?.role)) return res.status(403).json({ error: 'Admins only' });
      }
      const { data, error } = await supabase.from('payroll_files').select('*').like('label', `${PREFIX}%`).order('uploaded_at', { ascending: false });
      if (error) throw error;
      const fortnight = req.query.fortnight;
      const rows = [];
      for (const r of data || []) {
        let meta = {}; try { meta = JSON.parse(r.label.slice(PREFIX.length)); } catch { /* old label */ }
        if (fortnight && meta.fortnight !== fortnight) continue;
        const { data: signed } = await supabase.storage.from(BUCKET).createSignedUrl(r.storage_path, 60 * 60);
        rows.push({ id: r.id, ...meta, file_name: r.file_name, file_type: r.file_type, uploaded_at: r.uploaded_at, url: signed?.signedUrl || null });
      }
      return res.status(200).json({ uploads: rows });
    }

    if (req.method === 'POST') {
      const chunks = []; let size = 0;
      for await (const c of req) { size += c.length; if (size > MAX + 200000) return res.status(413).json({ error: 'The file is too big (10 MB at most). Take a photo or save it as a smaller PDF.' }); chunks.push(c); }
      const form = parseMultipart(Buffer.concat(chunks), req.headers['content-type']);
      if (!form?.file || !form.file.data.length) return res.status(400).json({ error: 'Choose your invoice file first.' });
      const { staff_name: staffName, fortnight, total, note } = form.fields;
      if (!staffName) return res.status(400).json({ error: 'Choose your name.' });
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fortnight || '')) return res.status(400).json({ error: 'Choose the fortnight.' });
      const amount = Number(String(total || '').replace(/[$,\s]/g, ''));
      if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ error: 'Type the total on your invoice.' });
      const type = form.file.type || 'application/octet-stream';
      if (!OK_TYPES.includes(type)) return res.status(400).json({ error: 'Upload a PDF or a photo (JPG or PNG).' });
      if (!(await abnNames()).includes(staffName)) return res.status(400).json({ error: 'Choose your name from the list.' });

      const safe = (s) => String(s).replace(/[^A-Za-z0-9._ -]/g, '').slice(0, 80) || 'invoice';
      const path = `${FOLDER}/${fortnight}/${randomUUID()}_${safe(staffName)}_${safe(form.file.name)}`;
      const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, form.file.data, { contentType: type, upsert: false });
      if (upErr) throw upErr;
      const meta = { kind: 'staff-invoice', staff_name: staffName, fortnight, total: Math.round(amount * 100) / 100, note: String(note || '').slice(0, 1000) };
      const { error: dbErr } = await supabase.from('payroll_files').insert({ file_name: form.file.name, label: PREFIX + JSON.stringify(meta), storage_path: path, public_url: '', file_type: type, file_size: form.file.data.length });
      if (dbErr) { await supabase.storage.from(BUCKET).remove([path]); throw dbErr; }
      return res.status(201).json({ ok: true });
    }
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    return res.status(500).json({ error: e.message || 'Upload failed' });
  }
}
