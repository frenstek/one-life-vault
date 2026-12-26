# 22 Dec 2026: Epping house weekly support plan from 11 Jan 2027 = John's Roster of Care (OLF-ROC-JR-001) + Nino's community participation (11 h/wk from 11 Jan)
# + wages vs claim (vault roster WE 20 Dec, billed to the ROC 2:1 times; scripts/_scenario_jan_roc.mjs). Internal.
import os
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib import colors
from reportlab.lib.units import mm
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image, PageBreak
BLUE, DARK, INK, GREY, LINE, TINT = [colors.HexColor(x) for x in ('#309EDD', '#1A7AB8', '#1A1A2E', '#6B6F76', '#D0D5DD', '#EAF5FC')]
C21, C11, CSH, COUT, CCP = [colors.HexColor(x) for x in ('#F6C9C4', '#FBE3B5', '#FFFFFF', '#E3E6EA', '#D6ECD2')]
def P(t, s=8.6, c=INK, b=False, l=None, a=0): return Paragraph(t, ParagraphStyle('x', fontName='Helvetica-Bold' if b else 'Helvetica', fontSize=s, leading=l or s * 1.3, textColor=c, alignment=a))
SLOTS = ['6-7', '7-9', '9-10', '10-12', '12-1', '1-1:30', '1:30-2:30', '2:30-5:30', '5:30-7:30', '7:30-8', '8-9', '9-10pm', '10pm-6am']
def john(day):
    dial = day in ('Tue', 'Thu', 'Sat')
    if dial: return ['1:3', '1:3', '1:3', '2:1 (from 10:30)', '2:1 to 12:30, then 1:1', '1:1', '2:1', 'At dialysis', 'At dialysis', '1:1', '2:1', '2:1', 'Sleepover']
    return ['1:3', '1:3', '1:3', '2:1', '1:1', '1:3', '1:3', '1:3', '1:3', '1:3', '1:3', '2:1', 'Sleepover']
def nino(day):
    base = ['Home', 'Home 1:1', 'Home', 'Home', 'Home', 'Home', 'Home', 'Home', 'Home', 'Home', 'Home', 'Home', 'Sleepover']
    if day == 'Mon': return ["At mum's", "At mum's", 'CP (9-1)', 'CP', 'CP', 'Home', 'Home', 'Home', 'Home', 'Home', 'Home', 'Home', 'Sleepover']
    if day == 'Thu': return base[:7] + ['CP (2:30-5:30)'] + base[8:]
    if day == 'Fri': return base[:2] + ['CP (9-1)', 'CP', 'CP'] + base[5:]
    if day == 'Sun': return base[:5] + ["To mum's from 1pm", "At mum's", "At mum's", "At mum's", "At mum's", "At mum's", "At mum's", "Away overnight"]
    return base
def colour(v):
    v = v.lower()
    if 'dialysis' in v or "mum" in v or 'away' in v: return COUT
    if v.startswith('cp'): return CCP
    if '2:1' in v: return C21
    if '1:1' in v: return C11
    return CSH
out = r'C:/Users/kevin/Downloads/Epping house - weekly support plan from Jan 2027 (John ROC + Nino CP).pdf'
doc = SimpleDocTemplate(out, pagesize=landscape(A4), leftMargin=12 * mm, rightMargin=12 * mm, topMargin=10 * mm, bottomMargin=12 * mm, title='Epping house weekly support plan', author='One Life Foundation Pty Ltd')
def footer(c, d):
    c.saveState(); c.setFont('Helvetica', 7); c.setFillColor(GREY)
    c.drawString(12 * mm, 7 * mm, 'One Life Foundation Pty Ltd  |  Internal - prepared 22 Dec 2026  |  John Eric Ross (NDIS 574 479 496) and Antonino Fiorito')
    c.drawRightString(landscape(A4)[0] - 12 * mm, 7 * mm, f'Page {d.page}'); c.restoreState()
e = [Image(os.path.join(os.path.dirname(__file__), 'public', 'logo.png'), width=34 * mm, height=17.4 * mm, hAlign='LEFT'),
     P('Epping house - weekly support plan from 11 January 2027', 15, DARK, True, 18),
     P("John's Roster of Care (OLF-ROC-JR-001) combined with Nino's new community participation (CP) hours: Mon 9am-1pm, Thu 2:30-5:30pm, Fri 9am-1pm (11 hours a week, from 11 Jan 2027). Nino stays at his mum's Sunday 1pm to Monday morning. John's dialysis Tue, Thu, Sat about 2:30-7:30pm.", 8.6, GREY), Spacer(1, 5)]
hdr = ['Day', ''] + SLOTS
rows = [[P(h, 7.2, colors.white, True, a=1) for h in hdr]]; style = [('BACKGROUND', (0, 0), (-1, 0), BLUE), ('GRID', (0, 0), (-1, -1), 0.4, LINE), ('VALIGN', (0, 0), (-1, -1), 'MIDDLE')]
r = 1
for day in ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']:
    for who, vals in (('John', john(day)), ('Nino', nino(day))):
        rows.append([P(day + (' (dialysis)' if day in ('Tue', 'Thu', 'Sat') and who == 'John' else ''), 7.4, INK, True) if who == 'John' else P('', 7), P(who, 7.4, INK, True)] + [P(v, 6.6, a=1) for v in vals])
        for i, v in enumerate(vals): style.append(('BACKGROUND', (i + 2, r), (i + 2, r), colour(v)))
        r += 1
    style.append(('LINEBELOW', (0, r - 1), (-1, r - 1), 1.1, DARK))
t = Table(rows, colWidths=[22 * mm, 11 * mm] + [18.5 * mm] * len(SLOTS), repeatRows=1); t.setStyle(TableStyle(style)); e += [t, Spacer(1, 4)]
leg = Table([[P('Key:', 7.4, INK, True), P('2:1 (two workers with John)', 7), P('1:1', 7), P('Shared (1:3, one worker split between them)', 7), P('CP (Aruma)', 7), P("Away (dialysis / mum's)", 7)]],
            colWidths=[12 * mm, 48 * mm, 18 * mm, 62 * mm, 24 * mm, 40 * mm])
leg.setStyle(TableStyle([('BACKGROUND', (1, 0), (1, 0), C21), ('BACKGROUND', (2, 0), (2, 0), C11), ('BACKGROUND', (4, 0), (4, 0), CCP), ('BACKGROUND', (5, 0), (5, 0), COUT), ('BOX', (1, 0), (-1, 0), 0.4, LINE), ('INNERGRID', (1, 0), (-1, 0), 0.4, LINE)]))
e += [leg, Spacer(1, 3), P("Nino's 1:1 is 7-9am daily when he is home (up to 14 h a week). In John's 2:1 times both workers are with John and Nino is not billed. Dialysis-day 12:30-1:30 is 1:1 for John, then 1:30-2:30 2:1 to get him ready for transport.", 7.6, GREY)]
e += [PageBreak(), P('Weekly hours and money', 13, DARK, True, 16), Spacer(1, 4)]
tw = Table([[P(x, 8.4, colors.white, True) for x in ['', 'John', 'Nino']],
            [P('2:1 (two workers)', 8.4), P('Roster of care 27 h; on the current roster 23 h (cap 42 h)', 8.4), P('-', 8.4)],
            [P('1:1', 8.4), P('Roster of care 8.5 h, plus when Nino is away: 20.75 h on the current roster (cap 24.5 h)', 8.4), P('Up to 14 h (7-9 am when home)', 8.4)],
            [P('Shared (1:3)', 8.4), P('61.5 h', 8.4), P('Rest of his time at home', 8.4)],
            [P('Away', 8.4), P('Dialysis about 15 h', 8.4), P("CP 11 h + at mum's Sun 1pm to Mon", 8.4)],
            [P('Sleepovers', 8.4), P('7', 8.4), P('6 (not Sunday night)', 8.4)]], colWidths=[50 * mm, 70 * mm, 90 * mm])
tw.setStyle(TableStyle([('BACKGROUND', (0, 0), (-1, 0), BLUE), ('GRID', (0, 0), (-1, -1), 0.4, LINE), ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, TINT])])); e += [tw, Spacer(1, 10)]
money = [['Per week (house roster of 14-20 Dec: 142.5 worker-hours + 7 sleepovers)', 'Now (Dec, billed to ROC)', 'From Jan (same roster, Nino CP 11 h)'],
         ['Staff cost (wages $42 wkday / $50 Sat / $60 Sun / $160 sleepover + 12% super for wage staff)', '$8,060.36', '$8,060.36'],
         ['Claim - John', '$7,636.54', '$7,775.74'], ['Claim - Nino', '$2,583.83', '$2,634.86'],
         ['<b>Total claim</b>', '<b>$10,220.37</b>', '<b>$10,410.60</b>'], ['<b>Left over after staff</b>', '<b>+$2,160.01</b>', '<b>+$2,350.24</b>']]
tm = Table([[P(c, 8.4, colors.white if i == 0 else INK, i == 0, a=0 if j == 0 else 2) for j, c in enumerate(row)] for i, row in enumerate(money)], colWidths=[140 * mm, 50 * mm, 60 * mm])
tm.setStyle(TableStyle([('BACKGROUND', (0, 0), (-1, 0), BLUE), ('GRID', (0, 0), (-1, -1), 0.4, LINE), ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, TINT])])); e += [tm, Spacer(1, 6)]
for t2 in ['Claims are worked out by the One Life Vault billing engine from the house roster: 2:1 only when two workers are on with John (within 42 h); one worker with both men home is shared and split between them; nothing is billed while John is at dialysis or Nino is at CP or his mum’s.',
           'Before overheads (management, food, utilities, WorkCover). Public holiday rates and staff penalty rates for public holidays are not included.',
           "John's funded 2:1 and 1:1 hours are to be confirmed by the NDIA funding breakdown (requested through his support coordinator). Nino's CP times are as advised by his support coordinator for January 2027."]:
    e.append(P('&bull;&nbsp;&nbsp;' + t2, 8.2, l=11.5))
doc.build(e, onFirstPage=footer, onLaterPages=footer); os.utime(out, None); print(out)
