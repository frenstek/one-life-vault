// node week_notes.mjs <from> <to>  (run from one-life-vault) - prints leave/return sentences from John + Nino notes
import { createClient } from '@supabase/supabase-js'
import fs from 'node:fs'
const env = Object.fromEntries(fs.readFileSync('.env.prod', 'utf8').split('\n').filter(l => l.includes('=')).map(l => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, '').replace(/\n$/, '')] }))
const sb = createClient(env.SUPABASE_URL || env.VITE_SUPABASE_URL, env.SUPABASE_SERVICE_KEY)
const [from, to] = process.argv.slice(2)
const { data, error } = await sb.from('progress_notes').select('participant_name,note_date,shift,staff_name,content').gte('note_date', from).lte('note_date', to).order('note_date')
if (error) { console.log(error); process.exit(1) }
const re = /\b(ambulance|paramedic|patient transport|dialysis|hospital|appointment|not (at )?home|not at the house|away|gone|came back|come back|returned|back from|back home|pick(ed)? up|left (with|for|home)|CP|community|mum|mother|Bray|day program|outing)\b/i
for (const n of data.filter(n => /ross|fiorito|nino|antonino|john/i.test(n.participant_name || ''))) {
  const s = (n.content || '').replace(/\s+/g, ' ').split(/(?<=[.!?])\s+/).filter(x => re.test(x) && !/returned to (sleep|bed)/i.test(x))
  if (s.length) console.log(n.note_date, (n.participant_name || '').split(' ')[0], '[' + (n.shift || '') + ']', n.staff_name || '', '\n   - ' + s.map(x => x.slice(0, 200)).join('\n   - '))
}
