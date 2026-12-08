/*  MISSED PROGRESS NOTE REMINDER (8 Dec 2026, Kevin: "send email as a reminder to staff if they missed a progress note entry").
 *
 *  Runs every hour (Vercel cron, vercel.json). Looks at the roster shifts that finished between 1 and 2 hours ago
 *  (so every shift is checked once, and staff have had an hour to write up). For each worker on such a shift it checks
 *  that they wrote a progress note for each watched resident they support. If any is missing, it emails that worker.
 *
 *  - Watched residents = NOTES_WATCH (same list as the Notes Check page; default John Ross + Antonino Fiorito).
 *  - The residents a worker "supports" = the watched residents that worker has written for in the last 28 days.
 *    A worker with no notes in 28 days (new staff) is expected to write for every watched resident.
 *  - A note counts when the staff name matches the roster name and the note date is the shift's date
 *    (or the next day, for a shift that ends after midnight).
 *  - Open shifts, labels ("Out: John", "Day label"), "No service" and cancelled shifts are skipped.
 *
 *  Sending is OFF until NOTES_REMINDER_SEND=on and RESEND_API_KEY are set; until then it only reports what it would send.
 *  Manual check:  GET /api/notes-reminder?dry=1&hours=48   with header  Authorization: Bearer <CRON_SECRET>
 *  (hours = look back this many hours instead of the normal 1-2 hour window).
 */
import { supabase } from './_lib/supabase.js';

const SITE = 'https://onelifefoundationndis.app';
const LOOKBACK_DAYS = 28;

const mins = (t) => { const [h, m] = String(t || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
const fmt = (m) => { const mm = ((m % 1440) + 1440) % 1440; const h = Math.floor(mm / 60); return `${h % 12 || 12}:${String(mm % 60).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}`; };
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
const addDays = (d, n) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const nice = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// same person? first names equal and, when both have a last name, last names equal (or one starts with the other)
function samePerson(a, b) {
  const x = norm(a).split(' '), y = norm(b).split(' ');
  if (!x[0] || x[0] !== y[0]) return false;
  if (x.length < 2 || y.length < 2) return true;
  const lx = x[x.length - 1], ly = y[y.length - 1];
  return lx === ly || lx.startsWith(ly) || ly.startsWith(lx);
}

// Melbourne wall-clock minutes since a fixed day, for comparing shift end times with "now"
function melbNow() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Melbourne', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, min: Number(p.hour) * 60 + Number(p.minute) };
}
const dayIndex = (d) => Math.round(new Date(`${d}T12:00:00Z`).getTime() / 86400000);

async function sendEmail(to, subject, html) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${(process.env.RESEND_API_KEY || '').trim()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: (process.env.NOTES_REMINDER_FROM || '').trim() || 'One Life Foundation <notes@onelifefoundationndis.app>',
      to: [to],
      // sent from the vault's own domain (we can't change the records on olfndisservices.com.au); replies go to the support inbox
      reply_to: (process.env.NOTES_REMINDER_REPLY_TO || '').trim() || 'support@olfndisservices.com.au',
      ...(process.env.NOTES_REMINDER_CC ? { cc: process.env.NOTES_REMINDER_CC.split(',').map((x) => x.trim()).filter(Boolean) } : {}),
      subject, html,
    }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.message || `Resend said ${r.status}`);
  return j.id;
}

function emailBody(first, shift, missing) {
  const list = missing.map((p) => `<li style="margin:4px 0">${esc(p)}</li>`).join('');
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#1f2937;line-height:1.5;max-width:560px">
<p>Hi ${esc(first)},</p>
<p>This is a reminder that we have no progress note from you yet for your shift on <b>${esc(nice(shift.date))}, ${esc(shift.time)}</b> for:</p>
<ul>${list}</ul>
<p>Please write it today in the One Life Vault: <a href="${SITE}/progress-notes">${SITE}/progress-notes</a>. Every resident needs their own note for every shift.</p>
<p>If you already wrote it, check the date, shift time and resident on the note are right. If you did not work this shift, please tell the office.</p>
<p style="color:#6b7280;font-size:13px">One Life Foundation. This is an automatic reminder.</p>
</div>`;
}

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ error: 'Not allowed' });

  // ?test=support sends ONE sample reminder to the support inbox (reply-to address) so the office can see what staff get
  if (req.query.test === 'support') {
    const to = (process.env.NOTES_REMINDER_REPLY_TO || '').trim() || 'support@olfndisservices.com.au';
    try {
      const id = await sendEmail(to, '[TEST] Progress note missing: example shift', emailBody('Team', { date: melbNow().date, time: '6:00am to 2:00pm' }, ['John Eric Ross', 'Antonino Fiorito'])
        .replace('<p>Hi Team,</p>', '<p style="background:#fef3c7;padding:8px;border-radius:6px"><b>Test copy.</b> This is what a support worker receives when they miss a progress note. The shift and residents below are an example.</p><p>Hi Team,</p>'));
      return res.json({ test: 'sent', to, id });
    } catch (e) { return res.status(500).json({ test: 'failed', error: e.message }); }
  }
  const dry = req.query.dry === '1' || (process.env.NOTES_REMINDER_SEND || '').trim() !== 'on' || !(process.env.RESEND_API_KEY || '').trim();
  const hours = Math.min(Math.max(parseInt(req.query.hours, 10) || 0, 0), 24 * 14);
  try {
    const now = melbNow();
    const nowAbs = dayIndex(now.date) * 1440 + now.min;
    // window of shift END times to check, in absolute Melbourne minutes
    const winFrom = hours ? nowAbs - hours * 60 : nowAbs - 120;
    const winTo = nowAbs - 60;

    const firstDay = addDays(now.date, -Math.ceil((nowAbs - winFrom) / 1440) - 1);
    const { data: roster, error: rErr } = await supabase.from('shift_roster')
      .select('id, staff_id, staff_name, shift_date, start_time, end_time, status')
      .gte('shift_date', firstDay).lte('shift_date', now.date);
    if (rErr) throw rErr;

    const ended = (roster || []).filter((s) => s.staff_id && s.status !== 'cancelled' && !/^(open shift|no service|day label|out: )/i.test((s.staff_name || '').trim()))
      .map((s) => {
        const a = mins(s.start_time); let b = mins(s.end_time); if (b <= a) b += 1440;
        return { ...s, endAbs: dayIndex(s.shift_date) * 1440 + b, overnight: b > 1440, time: `${fmt(a)} to ${fmt(b)}` };
      })
      .filter((s) => s.endAbs > winFrom && s.endAbs <= winTo);

    const pinned = (process.env.NOTES_WATCH || 'John Eric Ross, Antonino Fiorito').split(',').map((x) => x.trim()).filter(Boolean);
    const { data: parts, error: pErr } = await supabase.from('participants').select('id, first_name, last_name').eq('status', 'active');
    if (pErr) throw pErr;
    const watched = (parts || []).map((p) => ({ id: p.id, name: `${p.first_name || ''} ${p.last_name || ''}`.trim() }))
      .filter((p) => pinned.some((n) => n.toLowerCase() === p.name.toLowerCase()));

    const result = { now: `${now.date} ${fmt(now.min)} Melbourne`, dry, shifts_checked: ended.length, watched: watched.map((w) => w.name), reminders: [] };
    if (!ended.length || !watched.length) return res.json(result);

    const since = addDays(now.date, -LOOKBACK_DAYS - 2);
    const notes = [];
    for (let from = 0; from < 20000; from += 1000) {
      const { data, error } = await supabase.from('progress_notes').select('participant_id, participant_name, note_date, staff_name').gte('note_date', since).order('id').range(from, from + 999);
      if (error) throw error;
      notes.push(...(data || []));
      if (!data || data.length < 1000) break;
    }
    const pidOf = (n) => n.participant_id || watched.find((w) => w.name.toLowerCase() === (n.participant_name || '').trim().toLowerCase())?.id || null;

    const staffIds = [...new Set(ended.map((s) => s.staff_id))];
    const { data: staff, error: sErr } = await supabase.from('staff').select('id, first_name, last_name, email').in('id', staffIds);
    if (sErr) throw sErr;

    for (const s of ended) {
      const person = (staff || []).find((x) => x.id === s.staff_id);
      const name = person ? `${person.first_name || ''} ${person.last_name || ''}`.trim() : s.staff_name;
      const mine = notes.filter((n) => samePerson(n.staff_name, name) || samePerson(n.staff_name, s.staff_name));
      const supports = new Set(mine.map(pidOf).filter(Boolean));
      const expected = watched.filter((w) => !supports.size || supports.has(w.id) || ![...supports].some((id) => watched.some((x) => x.id === id)));
      const dates = s.overnight ? [s.shift_date, addDays(s.shift_date, 1)] : [s.shift_date];
      const missing = expected.filter((w) => !mine.some((n) => pidOf(n) === w.id && dates.includes(String(n.note_date).slice(0, 10))));
      if (!missing.length) continue;
      const row = { staff: name, email: person?.email || null, date: s.shift_date, time: s.time, missing: missing.map((m) => m.name) };
      if (!row.email) { row.result = 'no email on the staff list'; result.reminders.push(row); continue; }
      if (dry) { row.result = 'would send'; result.reminders.push(row); continue; }
      try {
        row.id = await sendEmail(row.email, `Progress note missing: ${nice(s.shift_date)} shift`, emailBody((person?.first_name || name).split(' ')[0], { date: s.shift_date, time: s.time }, row.missing));
        row.result = 'sent';
      } catch (e) { row.result = `failed: ${e.message}`; }
      result.reminders.push(row);
    }
    // never return email addresses in the response
    result.reminders = result.reminders.map(({ email, ...r }) => ({ ...r, has_email: !!email }));
    console.log('notes-reminder', JSON.stringify(result));
    return res.json(result);
  } catch (e) {
    console.error('notes-reminder', e);
    return res.status(500).json({ error: e.message || String(e) });
  }
}
