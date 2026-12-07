// Run the SIL billing on the week of 12-18 Oct 2026 (roster as sent to the NDIA + times from the notes)
import { buildWeek } from '../src/lib/silBilling.js';

const W = (date, name, start, end, sleep) => ({ staff_id: 'x', staff_name: name, shift_date: date, start_time: start, end_time: end, shift_type: sleep ? 'sleepover' : 'morning', status: 'scheduled' });
const OUT = (date, who, start, end, notes) => ({ staff_id: null, staff_name: `Out: ${who}`, shift_date: date, start_time: start, end_time: end, notes, status: 'scheduled' });
const DAYL = (date) => ({ staff_id: null, staff_name: 'Day label', shift_date: date, start_time: '00:00', end_time: '23:59', notes: 'Dialysis day', status: 'scheduled' });

const rows = [
  W('2026-10-11', 'Vishali', '21:00', '08:00', true),
  OUT('2026-10-11', 'Nino', '16:00', '23:59', 'At Bray Street'),
  // Mon 12
  W('2026-10-12', 'Divya', '08:00', '13:00'), W('2026-10-12', 'Sukhsimran', '10:15', '17:00'), W('2026-10-12', 'Gurpreet', '16:00', '22:00'), W('2026-10-12', 'Santosh', '21:00', '08:00', true),
  OUT('2026-10-12', 'Nino', '00:00', '12:30', 'At Bray Street / CP'),
  // Tue 13 dialysis
  DAYL('2026-10-13'), W('2026-10-13', 'Avneet', '08:00', '14:30'), W('2026-10-13', 'Vishali', '17:30', '22:00'), W('2026-10-13', 'Santosh', '19:00', '07:00', true),
  OUT('2026-10-13', 'John', '14:00', '19:30', 'Dialysis'), OUT('2026-10-13', 'Nino', '14:30', '17:30', 'CP hours'),
  // Wed 14
  W('2026-10-14', 'Vishali', '07:00', '13:00'), W('2026-10-14', 'Navdeep', '10:00', '17:30'), W('2026-10-14', 'Avneet', '16:00', '22:00'), W('2026-10-14', 'Santosh', '21:00', '08:00', true),
  OUT('2026-10-14', 'Nino', '09:00', '13:00', 'CP hours'),
  // Thu 15 dialysis
  DAYL('2026-10-15'), W('2026-10-15', 'Santosh', '08:00', '14:30'), W('2026-10-15', 'Santosh', '17:30', '22:00'), W('2026-10-15', 'Vishali', '19:00', '07:00', true),
  OUT('2026-10-15', 'John', '13:45', '19:30', 'Dialysis'), OUT('2026-10-15', 'Nino', '14:30', '17:30', 'CP hours'),
  // Fri 16
  W('2026-10-16', 'Santosh', '07:00', '13:00'), W('2026-10-16', 'Avneet', '10:00', '17:00'), W('2026-10-16', 'Gurpreet', '16:00', '22:00'), W('2026-10-16', 'Navdeep', '21:00', '06:00', true),
  OUT('2026-10-16', 'Nino', '09:15', '13:30', 'CP hours'),
  // Sat 17 dialysis
  DAYL('2026-10-17'), W('2026-10-17', 'Vishali', '06:00', '15:00'), W('2026-10-17', 'Vishali', '17:30', '22:00'), W('2026-10-17', 'Santosh', '19:00', '07:00', true),
  OUT('2026-10-17', 'John', '13:00', '20:00', 'Dialysis'), OUT('2026-10-17', 'Nino', '14:30', '17:30', 'CP hours'),
  // Sun 18
  W('2026-10-18', 'Avneet', '07:00', '13:00'), W('2026-10-18', 'Navdeep', '10:00', '16:00'), W('2026-10-18', 'Gurpreet', '16:00', '22:00'), W('2026-10-18', 'Vishali', '21:00', '08:00', true),
  OUT('2026-10-18', 'Nino', '13:15', '23:59', 'CP then Bray Street'),
];

const r = buildWeek(rows, '2026-10-12');
for (const who of ['John', 'Nino']) {
  const inv = r.invoices[who];
  console.log(`\n=== ${who}: $${inv.total.toFixed(2)} | hours by ratio ${JSON.stringify(inv.hoursBy)} | sleepovers ${inv.sleepovers}`);
  if (process.argv.includes('--lines')) inv.lines.forEach((l) => console.log(`  ${l.description} | ${l.qty} x $${l.unit} = $${l.total}`));
}
console.log(`\nWARNINGS:\n ${r.warnings.join('\n ') || 'none'}`);
console.log(`INFO:\n ${r.info.join('\n ')}`);
console.log('\nActually billed that week: John $8,745.23 (DISTINCT-ROSJR-021), Nino $4,217.97 (AF-INV-010) = $12,963.20');
