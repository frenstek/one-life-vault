/*  SIL invoices (John and Nino, Epping house) — admin only.
 *  Returns the roster rows for one week (plus the Sunday before, for the night shift that ends on Monday morning)
 *  and the two participants' details. The billing itself is worked out in the browser by src/lib/silBilling.js,
 *  so the page and the checks use exactly the same rules. */
import { supabase } from './_lib/supabase.js';
import { setCors, handleOptions } from './_lib/cors.js';
import { verifyAuth } from './_lib/auth.js';

const addDays = (d, n) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

export default async function handler(req, res) {
  setCors(res, 'GET, OPTIONS');
  if (handleOptions(req, res)) return;
  const auth = await verifyAuth(req);
  if (!auth) return res.status(401).json({ error: 'Sign in required' });
  if (!['owner', 'admin'].includes(auth.profile?.role)) return res.status(403).json({ error: 'SIL invoices are for admins only' });
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const week = String(req.query.week || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(week) || new Date(`${week}T00:00:00Z`).getUTCDay() !== 1) {
    return res.status(400).json({ error: 'week must be a Monday, YYYY-MM-DD' });
  }
  try {
    const { data: rows, error } = await supabase
      .from('shift_roster')
      .select('id, staff_id, staff_name, shift_date, shift_type, start_time, end_time, notes, status')
      .gte('shift_date', addDays(week, -1))
      .lte('shift_date', addDays(week, 6))
      .order('shift_date')
      .order('start_time');
    if (error) throw error;
    const { data: people, error: pErr } = await supabase
      .from('participants')
      .select('id, first_name, last_name, ndis_number')
      .or('and(first_name.ilike.John*,last_name.ilike.Ross),and(first_name.ilike.Antonino,last_name.ilike.Fiorito)');
    if (pErr) throw pErr;
    const pick = (first, last) => (people || []).find((p) => (p.first_name || '').toLowerCase().startsWith(first) && (p.last_name || '').toLowerCase() === last) || null;
    return res.json({ week, rows: rows || [], participants: { John: pick('john', 'ross'), Nino: pick('antonino', 'fiorito') } });
  } catch (e) {
    console.error('sil-invoices', e);
    return res.status(500).json({ error: e.message || String(e) });
  }
}
