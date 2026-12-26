/* Two Schedules of Supports for Antonino (Nino) Fiorito, 17 Dec 2026, for SC Obeida Abou-Eid.
 *   A = roster of care agreed with the SC (Aug ROC, billed Oct e.g. AF-INV-010): 1:1 7-9am + 8-10pm
 *   B = current invoicing (AF-INV-018/019): 1:1 7-9am only, within NDIA letter 1 Jun 2026 (14 h 1:1)
 *     node generate-antonino-sos-two-versions.mjs
 */
import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, AlignmentType, BorderStyle, ImageRun, ShadingType, Footer,
} from 'docx';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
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


const R = { // 2026-27 1:1 rates
  wd: ['01_801_0138_1_1', 'Weekday Daytime', 73.58], ev: ['01_802_0138_1_1', 'Weekday Evening', 81.07],
  sa: ['01_804_0138_1_1', 'Saturday', 103.54], su: ['01_805_0138_1_1', 'Sunday', 133.50],
  so: ['01_832_0138_1_1', 'Inactive Sleepover (per night)', 311.79],
};
const third = (x) => Math.round((x / 3) * 100) / 100;
const rate = (k, ratio) => k === 'so' ? (ratio === '1:3' ? 103.93 : 311.79) : (ratio === '1:1' ? R[k][2] : third(R[k][2]));
// [time, hours, ratio, band]  band: wd/ev on weekdays, sa/su on weekends
const day = (b, rows) => rows.map(([t, h, r, k]) => [t, h, r, k || b]);
const V = {
  A: {
    file: 'Antonino Fiorito - Schedule of Supports - Version A.pdf',
    ref: 'OLF-SOS-AF-002A', title: 'Version A',
    intro: '1:1 support from 7:00 to 9:00 am and from 8:00 to 10:00 pm. All other home hours are shared at 1:3.',
    week: {
      Monday: day('wd', [['1:00 pm – 8:00 pm', 7, '1:3'], ['8:00 pm – 10:00 pm', 2, '1:1', 'ev'], ['Sleepover 10:00 pm – 6:00 am', 1, '1:3', 'so']]),
      Tuesday: day('wd', [['6:00 – 7:00 am', 1, '1:3'], ['7:00 – 9:00 am', 2, '1:1'], ['9:00 am – 2:30 pm', 5.5, '1:3'], ['5:30 – 8:00 pm', 2.5, '1:3'], ['8:00 – 10:00 pm', 2, '1:1', 'ev'], ['Sleepover 10:00 pm – 6:00 am', 1, '1:3', 'so']]),
      Wednesday: day('wd', [['6:00 – 7:00 am', 1, '1:3'], ['7:00 – 9:00 am', 2, '1:1'], ['1:00 – 8:00 pm', 7, '1:3'], ['8:00 – 10:00 pm', 2, '1:1', 'ev'], ['Sleepover 10:00 pm – 6:00 am', 1, '1:3', 'so']]),
      Thursday: day('wd', [['6:00 – 7:00 am', 1, '1:3'], ['7:00 – 9:00 am', 2, '1:1'], ['9:00 am – 2:30 pm', 5.5, '1:3'], ['5:30 – 8:00 pm', 2.5, '1:3'], ['8:00 – 10:00 pm', 2, '1:1', 'ev'], ['Sleepover 10:00 pm – 6:00 am', 1, '1:3', 'so']]),
      Friday: day('wd', [['6:00 – 7:00 am', 1, '1:3'], ['7:00 – 9:00 am', 2, '1:1'], ['2:00 – 8:00 pm', 6, '1:3'], ['8:00 – 10:00 pm', 2, '1:1', 'ev'], ['Sleepover 10:00 pm – 6:00 am', 1, '1:3', 'so']]),
      Saturday: day('sa', [['6:00 – 7:00 am', 1, '1:3'], ['7:00 – 9:00 am', 2, '1:1'], ['9:00 am – 2:30 pm', 5.5, '1:3'], ['5:30 – 8:00 pm', 2.5, '1:3'], ['8:00 – 10:00 pm', 2, '1:1'], ['Sleepover 10:00 pm – 6:00 am', 1, '1:3', 'so']]),
      Sunday: day('su', [['6:00 – 7:00 am', 1, '1:3'], ['7:00 – 9:00 am', 2, '1:1'], ['9:00 am – 1:00 pm', 4, '1:3']]),
    },
    note: 'The 1:1 hours in this roster (24 a week) are more than the 14 hours a week of individual support in the NDIA\'s Home and Living letter of 1 June 2026. This version depends on the NDIA funding that level of 1:1 support.',
  },
  B: {
    file: 'Antonino Fiorito - Schedule of Supports - Version B.pdf',
    ref: 'OLF-SOS-AF-002B', title: 'Version B',
    intro: '1:1 support from 7:00 to 9:00 am. All other home hours, including evenings, are shared at 1:3.',
    week: {
      Monday: day('wd', [['5:00 – 8:00 pm', 3, '1:3'], ['8:00 – 10:00 pm', 2, '1:3', 'ev'], ['Sleepover 10:00 pm – 6:00 am', 1, '1:3', 'so']]),
      Tuesday: day('wd', [['6:00 – 7:00 am', 1, '1:3'], ['7:00 – 9:00 am', 2, '1:1'], ['10:30 am – 2:30 pm', 4, '1:3'], ['5:30 – 8:00 pm', 2.5, '1:3'], ['8:00 – 10:00 pm', 2, '1:3', 'ev'], ['Sleepover 10:00 pm – 6:00 am', 1, '1:3', 'so']]),
      Wednesday: day('wd', [['6:00 – 7:00 am', 1, '1:3'], ['7:00 – 9:00 am', 2, '1:1'], ['5:00 – 8:00 pm', 3, '1:3'], ['8:00 – 10:00 pm', 2, '1:3', 'ev'], ['Sleepover 10:00 pm – 6:00 am', 1, '1:3', 'so']]),
      Thursday: day('wd', [['6:00 – 7:00 am', 1, '1:3'], ['7:00 – 9:00 am', 2, '1:1'], ['10:30 am – 2:30 pm', 4, '1:3'], ['5:30 – 8:00 pm', 2.5, '1:3'], ['8:00 – 10:00 pm', 2, '1:3', 'ev'], ['Sleepover 10:00 pm – 6:00 am', 1, '1:3', 'so']]),
      Friday: day('wd', [['6:00 – 7:00 am', 1, '1:3'], ['7:00 – 9:00 am', 2, '1:1'], ['5:00 – 8:00 pm', 3, '1:3'], ['8:00 – 10:00 pm', 2, '1:3', 'ev'], ['Sleepover 10:00 pm – 6:00 am', 1, '1:3', 'so']]),
      Saturday: day('sa', [['6:00 – 7:00 am', 1, '1:3'], ['7:00 – 9:00 am', 2, '1:1'], ['10:30 am – 2:30 pm', 4, '1:3'], ['5:30 – 10:00 pm', 4.5, '1:3'], ['Sleepover 10:00 pm – 6:00 am', 1, '1:3', 'so']]),
      Sunday: day('su', [['6:00 – 7:00 am', 1, '1:3'], ['7:00 – 9:00 am', 2, '1:1'], ['10:00 am – 1:00 pm', 3, '1:3']]),
    },
    note: 'If Nino\'s new plan (from 3 November 2026) funds more individual support, the evening hours can return to 1:1 in line with the agreed roster of care (Version A).',
  },
  C: {
    file: 'Antonino Fiorito - Schedule of Supports - Version C (June 2026 funding).pdf',
    ref: 'OLF-SOS-AF-002C', title: 'Version C',
    intro: '1:1 support from 7:00 to 9:00 am Tuesday to Sunday and from 8:00 to 10:00 pm on Monday (14 hours a week). All other home hours are shared at 1:3.',
    week: {
      Monday: day('wd', [['1:00 – 8:00 pm', 7, '1:3'], ['8:00 – 10:00 pm', 2, '1:1', 'ev'], ['Sleepover 10:00 pm – 6:00 am', 1, '1:3', 'so']]),
      Tuesday: day('wd', [['6:00 – 7:00 am', 1, '1:3'], ['7:00 – 9:00 am', 2, '1:1'], ['9:00 am – 2:30 pm', 5.5, '1:3'], ['5:30 – 8:00 pm', 2.5, '1:3'], ['8:00 – 10:00 pm', 2, '1:3', 'ev'], ['Sleepover 10:00 pm – 6:00 am', 1, '1:3', 'so']]),
      Wednesday: day('wd', [['6:00 – 7:00 am', 1, '1:3'], ['7:00 – 9:00 am', 2, '1:1'], ['1:00 – 8:00 pm', 7, '1:3'], ['8:00 – 10:00 pm', 2, '1:3', 'ev'], ['Sleepover 10:00 pm – 6:00 am', 1, '1:3', 'so']]),
      Thursday: day('wd', [['6:00 – 7:00 am', 1, '1:3'], ['7:00 – 9:00 am', 2, '1:1'], ['9:00 am – 2:30 pm', 5.5, '1:3'], ['5:30 – 8:00 pm', 2.5, '1:3'], ['8:00 – 10:00 pm', 2, '1:3', 'ev'], ['Sleepover 10:00 pm – 6:00 am', 1, '1:3', 'so']]),
      Friday: day('wd', [['6:00 – 7:00 am', 1, '1:3'], ['7:00 – 9:00 am', 2, '1:1'], ['1:00 – 8:00 pm', 7, '1:3'], ['8:00 – 10:00 pm', 2, '1:3', 'ev'], ['Sleepover 10:00 pm – 6:00 am', 1, '1:3', 'so']]),
      Saturday: day('sa', [['6:00 – 7:00 am', 1, '1:3'], ['7:00 – 9:00 am', 2, '1:1'], ['9:00 am – 2:30 pm', 5.5, '1:3'], ['5:30 – 10:00 pm', 4.5, '1:3'], ['Sleepover 10:00 pm – 6:00 am', 1, '1:3', 'so']]),
      Sunday: day('su', [['6:00 – 7:00 am', 1, '1:3'], ['7:00 – 9:00 am', 2, '1:1'], ['9:00 am – 1:00 pm', 4, '1:3']]),
    },
    note: '',
  },
};

V.NOW = { ...V.B, file: 'Antonino Fiorito - Schedule of Supports - what we bill now.pdf', ref: 'OLF-SOS-AF-003', title: 'Schedule as currently billed' };
V.JUNE = { ...V.C, file: 'Antonino Fiorito - Schedule of Supports - June 2026 funding.pdf', ref: 'OLF-SOS-AF-004', title: 'Schedule based on the NDIA Home and Living letter of 1 June 2026' };

V.FINAL = { ...V.B, file: 'Antonino Fiorito - Schedule of Supports (current).pdf', ref: 'OLF-SOS-AF-003', title: 'Current schedule' };
/* 17 Dec 2026, Obeida: June decision = 14 h 1:1; community access cut to 11 h (Mon 9-1, Thu 2:30-5:30, Fri 9-1).
   = Version C, with the dropped community access times (Tue 2:30-5:30, Wed 9-1, Sat 2:30-5:30) now at home, shared 1:3. */
V.D = { ...V.C, file: 'Antonino Fiorito - Schedule of Supports (updated).pdf', ref: 'OLF-SOS-AF-005', title: 'Updated schedule',
  intro: '1:1 support from 7:00 to 9:00 am Tuesday to Sunday and from 8:00 to 10:00 pm on Monday (14 hours a week). All other home hours are shared at 1:3.',
  cp: [['Monday', '9:00 am – 1:00 pm', '4'], ['Thursday', '2:30 pm – 5:30 pm', '3'], ['Friday', '9:00 am – 1:00 pm', '4'], ['Total', '', '11']],
  week: { ...V.C.week,
    Tuesday: day('wd', [['6:00 – 7:00 am', 1, '1:3'], ['7:00 – 9:00 am', 2, '1:1'], ['9:00 am – 8:00 pm', 11, '1:3'], ['8:00 – 10:00 pm', 2, '1:3', 'ev'], ['Sleepover 10:00 pm – 6:00 am', 1, '1:3', 'so']]),
    Wednesday: day('wd', [['6:00 – 7:00 am', 1, '1:3'], ['7:00 – 9:00 am', 2, '1:1'], ['9:00 am – 8:00 pm', 11, '1:3'], ['8:00 – 10:00 pm', 2, '1:3', 'ev'], ['Sleepover 10:00 pm – 6:00 am', 1, '1:3', 'so']]),
    Saturday: day('sa', [['6:00 – 7:00 am', 1, '1:3'], ['7:00 – 9:00 am', 2, '1:1'], ['9:00 am – 10:00 pm', 13, '1:3'], ['Sleepover 10:00 pm – 6:00 am', 1, '1:3', 'so']]),
  } };
/* 23 Dec 2026, Obeida's 22 Dec 6:28 pm request: 28 Dec 2026 - 3 Nov 2027. Family home 4 pm Sun, collected by 9 am Mon; Amir Fri 10-3 (not public holidays); One Life everything else.
   E = 14 h 1:1 (fits the SIL budget). E24 = the October 1:1 hours (7-9 am + 8-10 pm) on the same week, for the budget check only. */
const wk = (eve) => {
  const e = (d) => (eve.includes(d) ? '1:1' : '1:3'), so = ['Sleepover 10:00 pm – 6:00 am', 1, '1:3', 'so'], am = [['6:00 – 7:00 am', 1, '1:3'], ['7:00 – 9:00 am', 2, '1:1']];
  const full = (d) => day('wd', [...am, ['9:00 am – 8:00 pm', 11, '1:3'], ['8:00 – 10:00 pm', 2, e(d), 'ev'], so]);
  return {
    Monday: day('wd', [['9:00 am – 8:00 pm', 11, '1:3'], ['8:00 – 10:00 pm', 2, e('Mon'), 'ev'], so]),
    Tuesday: full('Tue'), Wednesday: full('Wed'), Thursday: full('Thu'),
    Friday: day('wd', [...am, ['9:00 – 10:00 am', 1, '1:3'], ['3:00 – 8:00 pm', 5, '1:3'], ['8:00 – 10:00 pm', 2, e('Fri'), 'ev'], so]),
    Saturday: day('sa', [...am, ['9:00 am – 8:00 pm', 11, '1:3'], ['8:00 – 10:00 pm', 2, e('Sat')], so]),
    Sunday: day('su', [...am, ['9:00 am – 4:00 pm', 7, '1:3']]),
  };
};
V.E = { file: 'Antonino Fiorito - Schedule of Supports (28 Dec 2026 to 3 Nov 2027).pdf', ref: 'OLF-SOS-AF-006', title: '28 December 2026 to 3 November 2027', issued: '23/12/2026',
  period: '28/12/2026 – 03/11/2027',
  intro: '1:1 support from 7:00 to 9:00 am Tuesday to Sunday and from 8:00 to 10:00 pm on Monday (14 hours a week). All other home hours are shared at 1:3.',
  cp: [['Friday (not public holidays)', '10:00 am – 3:00 pm', '5'], ['Total', '', '5']],
  away: 'Nino goes to his family home at 4:00 pm on Sunday and One Life Foundation collects him by 9:00 am on Monday. All other supports are provided by One Life Foundation. On a Friday public holiday, One Life Foundation also supports Nino from 10:00 am to 3:00 pm.',
  week: wk(['Mon']) };
V.E24 = { ...V.E, week: wk(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']) };
/* 23 Dec 2026 (midday), Obeida's reply: Amir Fridays 9 am-2 pm (Aruma's times), Stacey collects Nino at 4 pm on Sundays. Same hours and cost as E. */
V.F = { ...V.E, file: 'Antonino Fiorito - Schedule of Supports (28 Dec 2026 to 3 Nov 2027) - updated 23 Dec.pdf', ref: 'OLF-SOS-AF-007',
  cp: [['Friday (not public holidays)', '9:00 am – 2:00 pm', '5'], ['Total', '', '5']],
  away: 'Stacey collects Nino from the home at 4:00 pm on Sunday and One Life Foundation collects him from his family home by 9:00 am on Monday. All other supports are provided by One Life Foundation. On a Friday public holiday, One Life Foundation also supports Nino from 9:00 am to 2:00 pm.',
  week: { ...V.E.week, Friday: day('wd', [['6:00 – 7:00 am', 1, '1:3'], ['7:00 – 9:00 am', 2, '1:1'], ['2:00 – 8:00 pm', 6, '1:3'], ['8:00 – 10:00 pm', 2, '1:3', 'ev'], ['Sleepover 10:00 pm – 6:00 am', 1, '1:3', 'so']]) } };
const totals = {};
for (const key of (process.argv[2] ? process.argv[2].split(',') : ['A', 'B', 'C'])) {
  const v = V[key];
  let one = 0, shared = 0, nights = 0, total = 0;
  const rows = [];
  for (const [d, list] of Object.entries(v.week)) list.forEach(([t, h, r, k], i) => {
    const amt = k === 'so' ? rate('so', r) : h * rate(k, r);
    total += amt;
    if (k === 'so') nights += 1; else if (r === '1:1') one += h; else shared += h;
    rows.push([i === 0 ? d : '', t, r, R[k][0], k === 'so' ? '1 night' : String(h), money(amt)]);
  });
  totals[key] = total;
  rows.push(['Total', '', '', '', `${one + shared} h + ${nights} nights`, money(total)]);

  const doc = new Document({
    styles: { default: { document: { run: { font: 'Inter', size: 20, color: TEXT_PRIMARY } } } },
    sections: [{
      properties: { page: { margin: { top: 720, right: 720, bottom: 640, left: 720 } } },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER,
        children: [run(`One Life Foundation Pty Ltd  ·  ABN 55 643 227 061  ·  NDIS Registration 4050120437  ·  Schedule of Supports ${v.ref}  ·  Antonino Fiorito  ·  NDIS 430 200 387`, { size: 14, color: '8A8A9A' })] })] }) },
      children: [
        new Paragraph({ spacing: { after: 100 }, children: [new ImageRun({ data: logoBuffer, type: 'png', transformation: { width: 150, height: 77 } })] }),
        new Paragraph({ spacing: { after: 40 }, children: [run('SCHEDULE OF SUPPORTS', { bold: true, size: 36, color: OLF_BLUE_DARK })] }),
        p(v.title, { bold: true, size: 22, color: OLF_BLUE }),
        p('Forming part of Service Agreement OLF-SA-AF-002 between One Life Foundation Pty Ltd and Antonino Fiorito.', { size: 19, color: '4A4A5A' }),

        h(1, 'Participant and plan'),
        kv([
          ['Participant', 'Antonino Fiorito (known as Nino)'],
          ['NDIS number', '430 200 387'],
          ['Date of birth', '04/03/2005'],
          ['Address where supports are delivered', '59 Severn Street, Epping VIC 3076'],
          ['Participant\'s representative', 'Anastasia (Stacey) Fiorito (mother), Authorised Representative'],
          ['NDIS plan period', '03/11/2026 – 03/11/2027'],
          ['Plan management', 'Plan-managed — Awesome Plan Management'],
          ['Support coordinator', 'Obeida Abou-Eid / Sonia Muraca, Fundamental Community Supports'],
          ['Provider', 'One Life Foundation Pty Ltd, ABN 55 643 227 061, NDIS registration 4050120437'],
          ['Schedule reference', `${v.ref} — issued ${v.issued || '17/12/2026'}`],
          ...(v.period ? [['Period of this schedule', v.period]] : []),
        ]),

        h(2, 'Summary'),
        p(v.intro),
        grid(['Matter', 'Position'], [
          ['1:1 support', `${one} hours a week`],
          ['Shared support (1:3)', `${shared} hours a week`],
          ['Inactive sleepover (1:3)', `${nights} nights a week (Sunday night Nino stays at his ${v.away ? 'family' : 'mother\'s'} home)`],
          ['Support category', 'Core — Assistance with Daily Living (Supported Independent Living)'],
          ['Basis of claiming', 'Hourly against each item at the ratio delivered (sleepover per night). Not a weekly allocation.'],
          ['Estimated weekly cost', `${money(total)} for a standard week`],
        ], [30, 70]),

        h(3, 'Standard weekly roster'),
        ...(v.cp ? [
          p('Community access (Core, funded separately). These hours are not part of this schedule and are not claimed as SIL:', { size: 19 }),
          grid(['Day', 'Time', 'Hours'], v.cp, [30, 50, 20], { right: [2], boldLast: true }),
          p(v.away || 'Sunday afternoon and night Nino is at his mother\'s home. All other times shown below are SIL at the home.', { size: 19 }),
        ] : [p('Hours not shown are spent with his community access provider (Aruma) or at his family home. They are not delivered or claimed by One Life Foundation.', { size: 19 })]),
        grid(['Day', 'Time', 'Ratio', 'Support item', 'Hours', 'Amount'], rows, [13, 27, 9, 21, 14, 16], { right: [4, 5], boldLast: true }),

        h(4, 'Rates'),
        grid(['Support item', 'Support', '1:1', '1:3'], [
          ...['wd', 'ev', 'sa', 'su'].map(k => [R[k][0], R[k][1], money(R[k][2]), money(third(R[k][2]))]),
          ['01_806_0138_1_1', 'Public Holiday', money(163.46), money(54.49)],
          [R.so[0], R.so[1], money(311.79), money(103.93)],
        ], [26, 40, 17, 17], { right: [2, 3] }),
        p('2026-27 NDIS price limits, GST-free. The 1:3 rate is one third of the 1:1 rate. Invoices show the hours actually delivered each week, so actual amounts can differ slightly from the standard week.', { size: 18, color: '4A4A5A' }),


      ],
    }],
  });
  const buf = await Packer.toBuffer(doc);
  const out = path.join(__dirname, `sos_${key}.docx`);
  fs.writeFileSync(out, buf);
  console.log(key, out, 'oneToOne', one, 'shared', shared, 'nights', nights, money(total), '|', v.file);
}
