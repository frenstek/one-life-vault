/* Roster of Care - John Eric Ross (for Marcela, SC). Built 21 Dec 2026 from OLF-SOS-JR-001 / MDT report 23 Dec 2025.
 *  Ratios = Northern Health MDT report 23 Dec 2025 (per day 3.5 h 1:1, 6 h 2:1, rest 1:3),
 *  the caps the vault billing engine uses (1:1 24.5 h/wk, 2:1 42 h/wk). Budget = new plan SIL regular $483,047.80.
 *    node generate-john-schedule-of-supports.mjs
 */
import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, AlignmentType, BorderStyle, ImageRun, ShadingType, Footer,
} from 'docx';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FILE = 'Roster_of_Care_John_Ross.docx';
const logoBuffer = fs.readFileSync(path.join(__dirname, 'public', 'logo.png'));   // 522 × 267

const OLF_BLUE = '309EDD', OLF_BLUE_DARK = '1A7AB8', WHITE = 'FFFFFF',
      TEXT_PRIMARY = '1A1A2E', BORDER_COLOR = 'D0D5DD', TINT = 'EAF5FC';
const cellBorders = {
  top: { style: BorderStyle.SINGLE, size: 1, color: BORDER_COLOR },
  bottom: { style: BorderStyle.SINGLE, size: 1, color: BORDER_COLOR },
  left: { style: BorderStyle.SINGLE, size: 1, color: BORDER_COLOR },
  right: { style: BorderStyle.SINGLE, size: 1, color: BORDER_COLOR },
};
/* any text carrying "TO CONFIRM" is bold + yellow-highlighted */
const run = (text, o = {}) => new TextRun({ text, size: 20, color: TEXT_PRIMARY, font: 'Inter', ...o,
  ...(/TO CONFIRM/.test(text) ? { highlight: 'yellow', bold: true, color: TEXT_PRIMARY } : {}) });
const h = (num, text) => new Paragraph({
  spacing: { before: 340, after: 150 },
  border: { bottom: { style: BorderStyle.SINGLE, size: 2, color: OLF_BLUE } },
  children: [...(num ? [run(`${num}. `, { bold: true, size: 26, color: OLF_BLUE })] : []),
             run(text, { bold: true, size: 26, color: OLF_BLUE_DARK })],
});
const p = (text, o = {}) => new Paragraph({ spacing: { after: 140 }, children: [run(text, o)] });
const b = (text) => new Paragraph({ bullet: { level: 0 }, spacing: { after: 60 }, children: [run(text)] });
const cell = (text, o = {}) => new TableCell({
  borders: cellBorders, width: { size: o.w || 20, type: WidthType.PERCENTAGE },
  ...(o.shade ? { shading: { type: ShadingType.SOLID, color: o.shade } } : {}),
  verticalAlign: 'center', margins: { left: 80, right: 80 },
  children: [new Paragraph({
    alignment: o.right ? AlignmentType.RIGHT : o.center ? AlignmentType.CENTER : AlignmentType.LEFT,
    children: [run(text, { size: o.size || 18, bold: !!o.bold, color: o.color || TEXT_PRIMARY })],
  })],
});
const kv = (rows) => new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  rows: rows.map(([l, v]) => new TableRow({
    children: [cell(l, { w: 34, shade: OLF_BLUE, bold: true, color: WHITE, size: 19 }),
               cell(v, { w: 66, size: 19 })],
  })),
});
const grid = (head, rows, widths, opts = {}) => new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  rows: [
    new TableRow({ tableHeader: true, children: head.map((t, i) =>
      cell(t, { w: widths[i], shade: OLF_BLUE, bold: true, color: WHITE, size: 17, right: (opts.right || []).includes(i), center: (opts.center || []).includes(i) })) }),
    ...rows.map((r, ri) => new TableRow({ children: r.map((t, i) =>
      cell(t, { w: widths[i], size: 17, right: (opts.right || []).includes(i), center: (opts.center || []).includes(i),
                bold: opts.boldLast && ri === rows.length - 1,
                shade: opts.boldLast && ri === rows.length - 1 ? TINT : undefined })) })),
  ],
});
const money = (n) => '$' + n.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const TBC = (what) => `[${what} — TO CONFIRM]`;

const P = {
  name: 'John Eric Ross', ndis: '574 479 496', dob: '30/12/1961',
  address: '59 Severn Street, Epping VIC 3076', plan: '11/11/2026 – 10/11/2027',
  coordinator: 'Marcela Haralampidis, Empowering Growth Navigation — support@egnav.net',
  rep: 'Beverly Ross (wife), Authorised Representative',
  ref: 'OLF-ROC-JR-001', sos: 'OLF-SOS-JR-001', agreement: 'OLF-SIL-001', issue: '21/12/2026',
};

/* [from, to, ratio, what] ; hours worked out from the times */
/* 22 Dec 2026 (Kevin: option 1): 2:1 and 1:1 placed where the house roster has two workers on
   (normal days 10 am-1 pm and 9-10 pm; dialysis days 10:30 am-2:30 pm and from 7 pm). One worker = shared. */
const NORMAL = [
  ['6:00 am', '10:00 am', '1:3', 'Wake when ready (John usually sleeps in), observations, morning medication and insulin, breakfast set-up, emptying the SPC'],
  ['10:00 am', '12:00 pm', '2:1', 'Morning personal care: pad change, sponge wash or shower, dressing, skin and wound care, hoist transfer to the commode or wheelchair'],
  ['12:00 pm', '1:00 pm', '1:1', 'Lunch set-up and support, medication, fluids, sitting-out supervision (second worker supports the other resident)'],
  ['1:00 pm', '9:00 pm', '1:3', 'Rest, leisure, household tasks, afternoon pad checks, evening insulin and medication, dinner set-up, family contact'],
  ['9:00 pm', '10:00 pm', '2:1', 'Evening personal care: pad change, washing, getting ready for bed, hoist transfer and repositioning in bed'],
  ['10:00 pm', '6:00 am', 'Sleepover', 'Inactive sleepover (shared). See the overnight note below'],
];
const DIALYSIS = [
  ['6:00 am', '10:30 am', '1:3', 'Wake when ready, observations, morning medication and insulin, breakfast set-up, emptying the SPC'],
  ['10:30 am', '12:30 pm', '2:1', 'Morning personal care: pad change, sponge wash or shower, dressing, skin and wound care, hoist transfers'],
  ['12:30 pm', '1:30 pm', '1:1', 'Lunch set-up and support, medication and fluids (second worker supports the other resident)'],
  ['1:30 pm', '2:30 pm', '2:1', 'Pad change, dressing and two-person transfer onto the stretcher for dialysis transport'],
  ['2:30 pm', '7:30 pm', 'At dialysis', 'Northern Hospital dialysis (stretcher patient transport). Not claimed'],
  ['7:30 pm', '8:00 pm', '1:1', 'Return from dialysis: observations, blood sugar, meal and medication (two workers on)'],
  ['8:00 pm', '10:00 pm', '2:1', 'Evening personal care: pad change, washing, getting ready for bed, hoist transfer and repositioning in bed'],
  ['10:00 pm', '6:00 am', 'Sleepover', 'Inactive sleepover (shared). See the overnight note below'],
];
const toH = (t) => { const [hm, ap] = t.split(' '); let [hh, mm] = hm.split(':').map(Number); if (ap === 'pm' && hh !== 12) hh += 12; if (ap === 'am' && hh === 12) hh = 0; return hh + mm / 60; };
const dur = (a, b) => { let d = toH(b) - toH(a); if (d <= 0) d += 24; return d; };
const sum = (rows, r) => rows.filter((x) => x[2] === r).reduce((s, x) => s + dur(x[0], x[1]), 0);
const fmt = (n) => (Math.round(n * 100) / 100).toString();
const dayRows = (rows) => rows.map(([a, b2, r, w]) => [`${a} – ${b2}`, r, fmt(dur(a, b2)), w]);
const totals = ['1:1', '2:1', '1:3'].map((r) => [r, sum(NORMAL, r), sum(DIALYSIS, r)]);
const week = totals.map(([r, n, d]) => [r, n * 4 + d * 3]);
const W = Object.fromEntries(week);
if (W['1:1'] > 24.5 || W['2:1'] > 42) throw new Error('over the SOS caps ' + JSON.stringify(W));

const doc = new Document({
  styles: { default: { document: { run: { font: 'Inter', size: 20, color: TEXT_PRIMARY } } } },
  sections: [{
    properties: { page: { margin: { top: 720, right: 720, bottom: 640, left: 720 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [
      run(`One Life Foundation Pty Ltd  ·  ABN 55 643 227 061  ·  NDIS Registration 4050120437  ·  Roster of Care ${P.ref}  ·  ${P.name}  ·  NDIS ${P.ndis}`, { size: 14, color: '8A8A9A' })] })] }) },
    children: [
      new Paragraph({ spacing: { after: 100 }, children: [new ImageRun({ data: logoBuffer, type: 'png', transformation: { width: 150, height: 77 } })] }),
      new Paragraph({ spacing: { after: 40 }, children: [run('ROSTER OF CARE', { bold: true, size: 36, color: OLF_BLUE_DARK })] }),
      p(`Weekly support pattern for ${P.name}, read with Schedule of Supports ${P.sos} and SIL Service Agreement ${P.agreement}.`, { size: 19, color: '4A4A5A' }),

      h(1, 'Participant'),
      kv([
        ['Participant', P.name], ['NDIS number', P.ndis], ['Date of birth', P.dob],
        ['Where supports are delivered', `${P.address} (shared SIL home, two residents)`],
        ['Participant\'s representative', P.rep], ['NDIS plan period', P.plan],
        ['Plan management', 'Distinctability Services'], ['Support coordinator', P.coordinator],
        ['Roster of care reference', `${P.ref}, issued ${P.issue}, effective ${P.issue}`],
      ]),

      h(2, 'Basis'),
      p('This roster of care follows the Northern Health Multidisciplinary Team Report of 23 December 2025, which assesses John as needing two people for all transfers, pad changes, washing and dressing (hoist), with insulin, daily wound care and dialysis three times a week.'),
      b('1:1 = one worker with John alone.'),
      b('2:1 = two workers with John at the same time. Claimed only when two workers are rostered and on shift.'),
      b('1:3 = shared support in the home. Claimed at the shared ratio, apportioned with the other resident.'),
      b('Community participation (the report recommends 16 hours a week of 1:1) is a separate support and is not part of this roster.'),
      b('Sleepover = inactive sleepover, 10 pm to 6 am, shared.'),

      h(3, 'Non-dialysis day (Monday, Wednesday, Friday, Sunday)'),
      grid(['Time', 'Ratio', 'Hours', 'Support'], dayRows(NORMAL), [19, 13, 9, 59], { center: [1, 2] }),

      h(4, 'Dialysis day (Tuesday, Thursday, Saturday)'),
      grid(['Time', 'Ratio', 'Hours', 'Support'], dayRows(DIALYSIS), [19, 13, 9, 59], { center: [1, 2] }),
      p('Dialysis days and pick-up times are set by Northern Hospital and can change (for example over Christmas and New Year 2026-27 Saturday moves to Sunday). The pattern above moves with them. Times John is at dialysis, in hospital or away from the home are not claimed.', { size: 18, color: '4A4A5A' }),

      p('Overnight: the Northern Health report recommends up to 2 hours of 2:1 active support overnight (repositioning, pad changes and emptying the SPC) as well as inactive support. The home has one sleepover worker. When John needs help overnight, it is recorded in the progress notes and claimed as active overnight at the ratio delivered: 2:1 only when two workers attend.', { size: 18, color: '4A4A5A' }),

      h(5, 'Weekly totals'),
      grid(['Ratio', 'Non-dialysis day', 'Dialysis day', 'Per week (4 + 3 days)', 'Schedule of Supports limit'], [
        ...totals.map(([r, n, d]) => [r, fmt(n), fmt(d), fmt(n * 4 + d * 3), r === '1:1' ? '24.5' : r === '2:1' ? '42' : '—']),
        ['Sleepover', '1 night', '1 night', '7 nights', '7 nights'],
      ], [16, 18, 18, 24, 24], { right: [1, 2, 3, 4] }),
      p('The 1:1 and 2:1 hours are upper limits. Hours delivered above them, or delivered with only one worker on shift, are claimed at the shared ratio.'),

      h(6, 'Staffing in the home'),
      b('Normal days: a morning worker from 7 or 8 am, a second worker 10 am to 4 pm (two on 10 am to 1 pm), an afternoon worker 4 to 10 pm, and the night worker from 9 pm (two on 9 to 10 pm).'),
      b('Dialysis days: a morning worker from 8 am and a second worker 10:30 am to 2:30 pm (two on 10:30 am to 2:30 pm); an evening worker from 5:30 pm and the night worker from 7 pm (two on 7 to 10 pm).'),
      b('2:1 and 1:1 are only claimed when two workers are on. When one worker is on with both residents home, support is shared. When the other resident is away from the home (for example at community access or with family), support from one worker to John alone is 1:1.'),
      b('The weekly staff roster is kept in the One Life Vault and is available on request.'),

      h(7, 'Review'),
      p('This Roster of Care reflects the current house roster. Once the NDIA funding breakdown for John’s plan is received, the roster and this Roster of Care will be updated (early 2027) to deliver the 1:1 and 2:1 support he requires and his plan funds.'),
      p('Reviewed on any change to John\'s health, dialysis schedule, living arrangement or plan, and at his plan review. Requests for changes can be made by John, his representative or his support coordinator to support@olfndisservices.com.au.'),
    ],
  }],
});
const buf = await Packer.toBuffer(doc);
fs.writeFileSync(path.join(__dirname, FILE), buf);
console.log(FILE, JSON.stringify(W));
