/* Schedule of Supports — John Eric Ross (new plan 11 Nov 2026 – 10 Nov 2027).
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
const FILE = 'Schedule_of_Supports_John_Ross.docx';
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
  verticalAlign: 'center',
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
      cell(t, { w: widths[i], shade: OLF_BLUE, bold: true, color: WHITE, size: 17, right: (opts.right || []).includes(i) })) }),
    ...rows.map((r, ri) => new TableRow({ children: r.map((t, i) =>
      cell(t, { w: widths[i], size: 17, right: (opts.right || []).includes(i),
                bold: opts.boldLast && ri === rows.length - 1,
                shade: opts.boldLast && ri === rows.length - 1 ? TINT : undefined })) })),
  ],
});
const money = (n) => '$' + n.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const TBC = (what) => `[${what} — TO CONFIRM]`;

/* ── the participant ─────────────────────────────────────────────────── */
const P = {
  name: 'John Eric Ross', pref: 'John', ndis: '574 479 496', dob: '30/12/1961',
  address: '59 Severn Street, Epping VIC 3076',
  plan: '11/11/2026 – 10/11/2027',
  coordinator: 'Marcela Haralampidis, Empowering Growth Navigation — support@egnav.net',
  rep: 'Beverly Ross (wife), Authorised Representative — 0416 104 301',
  ref: 'OLF-SOS-JR-001', agreement: 'OLF-SIL-001', issue: '17/12/2026', version: '1.0',
  start: '11/11/2026',
};

/* ── assessed support need (Northern Health MDT report, 23 Dec 2025) ──── */
const FUNDED = [
  ['Individual support — personal care, health and daily living', '1:1', '3.5', 24.5],
  ['Two-person support — transfers, pad changes, washing, dressing', '2:1 (two workers)', '6', 42],
  ['Shared support — all other daytime and evening support', '1:3 — shared with other residents', '6.5', 45.5],
  ['Overnight — inactive sleepover, 10 pm to 6 am', '1:3 — shared', '8', 56],
];
const HOURS = FUNDED.reduce((s, f) => s + f[3], 0);   // 168

const third = (x) => Math.round((x / 3) * 100) / 100;
const BANDS = [
  ['01_801_0138_1_1', 'Weekday Daytime',  73.58],
  ['01_802_0138_1_1', 'Weekday Evening',  81.07],
  ['01_803_0138_1_1', 'Active Overnight', 82.57],
  ['01_804_0138_1_1', 'Saturday',         103.54],
  ['01_805_0138_1_1', 'Sunday',           133.50],
  ['01_806_0138_1_1', 'Public Holiday',   163.46],
];
const RATES = BANDS.flatMap(([item, band, one]) => [
  [item, band, '1:1 (and each worker at 2:1)', money(one)],
  [item, band, '1:3', money(third(one))],
]).concat([
  ['01_832_0138_1_1', 'Inactive Sleepover (per night)', '1:1', money(311.79)],
  ['01_832_0138_1_1', 'Inactive Sleepover (per night)', '1:3', money(103.93)],
]);

const doc = new Document({
  styles: { default: { document: { run: { font: 'Inter', size: 20, color: TEXT_PRIMARY } } } },
  sections: [{
    properties: { page: { margin: { top: 720, right: 720, bottom: 640, left: 720 } } },
    footers: { default: new Footer({ children: [new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [run('One Life Foundation Pty Ltd  ·  ABN 55 643 227 061  ·  NDIS Registration 4050120437  ·  ' +
                     `Schedule of Supports ${P.ref}  ·  ${P.name}  ·  NDIS ${P.ndis}`,
                     { size: 14, color: '8A8A9A' })],
    })] }) },
    children: [
      new Paragraph({ spacing: { after: 100 }, children: [
        new ImageRun({ data: logoBuffer, type: 'png', transformation: { width: 150, height: 77 } })] }),
      new Paragraph({ spacing: { after: 40 }, children: [
        run('SCHEDULE OF SUPPORTS', { bold: true, size: 36, color: OLF_BLUE_DARK })] }),
      p(`Attached to and forming part of SIL Service Agreement ${P.agreement} between One Life Foundation Pty Ltd and the participant named below.`,
        { size: 19, color: '4A4A5A' }),

      h(1, 'Participant and plan'),
      kv([
        ['Participant', P.name],
        ['NDIS number', P.ndis],
        ['Date of birth', P.dob],
        ['Address where supports are delivered', P.address],
        ['Participant\'s representative', P.rep],
        ['NDIS plan period', P.plan],
        ['Plan management', 'Plan-managed — Distinctability Services (planmanagers@distinctability.org.au)'],
        ['Support coordinator', P.coordinator],
        ['Provider', 'One Life Foundation Pty Ltd, 23 Grammar Avenue, Donnybrook VIC 3064'],
        ['Provider ABN / NDIS registration', 'ABN 55 643 227 061 / Registration 4050120437'],
        ['Schedule reference', `${P.ref} — version ${P.version}, issued ${P.issue}, effective ${P.start}`],
      ]),

      h(2, 'Summary'),
      grid(['Matter', 'Position'], [
        ['Support ratio',
         'Up to 3.5 hours a day 1:1 and up to 6 hours a day 2:1 for high-intensity personal care; all other support shared at 1:3; inactive sleepover each night. See section 3.'],
        ['Support hours each week',
         `${HOURS} hours per week (24-hour supported independent living).`],
        ['Funding in the plan',
         'Home and Living — SIL regular supports $483,047.80 a year (about $9,289.38 a week), plus irregular SIL supports $20,460.47.'],
        ['Support category and items',
         'Core — Assistance with Daily Living. Items 01_801 / 01_802 / 01_803 / 01_804 / 01_805 / 01_806 / 01_832 _0138_1_1, each at the rate for the ratio delivered (section 4).'],
        ['Basis of claiming',
         'Hourly (sleepover per night), against each support item at the applicable ratio rate. Not a weekly allocation.'],
      ], [30, 70]),

      h(3, 'Support ratio and hours'),
      p(`${P.name} lives in a shared supported independent living arrangement at ${P.address}. He has complex health needs, including dialysis three times a week, and needs two people for all transfers, pad changes, washing and dressing. His support is set out in the Northern Health Multidisciplinary Team Report of 23 December 2025, on which his roster of care is based:`),
      grid(['Support', 'Ratio', 'Hrs/day', 'Hrs/wk'],
        [...FUNDED.map(([t, rt, d, hr]) => [t, rt, d, String(hr)]), ['Total', '', '24', String(HOURS)]],
        [44, 30, 12, 14], { right: [2, 3], boldLast: true }),
      p('The 1:1 and 2:1 hours are upper limits. Hours above them are delivered and claimed at 1:3. At 2:1, each of the two workers is claimed at the 1:1 rate for the time they are both providing support.'),
      p('Where John needs active assistance during the night beyond what a sleepover covers, that time is claimed hourly under Active Overnight at the ratio delivered. Irregular SIL supports (for example when he is unwell and cannot attend his usual activities) are claimed only when used.', { size: 19 }),

      h(4, 'Support items and rates'),
      p('Rates are the 2026-27 NDIS price limits and are GST-free.'),
      grid(['Support item', 'Support', 'Ratio', 'Rate'],
        RATES.map(([item, band, ratio, rate]) => [item, band, ratio, rate]),
        [24, 34, 26, 16], { right: [3] }),
      p('Rates shown are per hour (sleepover per night). The amount claimed each week is the hours actually delivered, itemised on the invoice.',
        { size: 18, color: '4A4A5A' }),

      h(5, 'Weekly routine'),
      b('Dialysis three times a week (Tuesday, Thursday, Saturday afternoons). Time John is at dialysis is not claimed.'),
      b('Morning personal care, showering and dressing — 2:1.'),
      b('Daytime and evening meals, medication, household tasks, appointments and community — 1:1 or 1:3 depending on need and who else is home.'),
      b('Evening personal care and getting ready for bed — 2:1.'),
      b('Overnight 10 pm to 6 am — inactive sleepover.'),

      h(6, 'Basis of claiming'),
      b('Supports are claimed hourly against the items in section 4, at the rate for the ratio each hour is delivered.'),
      b('Invoices go weekly to Distinctability Services, itemised by date, time, ratio, hours and support item.'),
      b('All supports are GST-free. No travel or non-face-to-face claims are made against this schedule.'),
      b('Where a support is not delivered it is not claimed.'),

      h(7, 'Review'),
      p(`This schedule takes effect from the start of John's current plan on ${P.start}. It will be reviewed on any change to his assessed need, the shared living arrangement or the NDIS price limits, and in any case at his plan review.`),
    ],
  }],
});

const buf = await Packer.toBuffer(doc);
fs.writeFileSync(path.join(__dirname, FILE), buf);
fs.writeFileSync(path.join('C:', 'Users', 'kevin', 'Downloads', FILE), buf);
console.log(`${FILE}`);
console.log(`  ${HOURS} h/week · ${RATES.length} rate lines`);
