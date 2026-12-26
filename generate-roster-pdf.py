# 22 Dec 2026 (Kevin: 'wheres the pdf'): staff roster PDF for a week, from the vault roster. Usage: python generate-roster-pdf.py 2026-12-28
import os, sys, json, urllib.request, datetime as dt
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib import colors
from reportlab.lib.units import mm
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Table, TableStyle, Spacer, Image
BLUE, INK, GREY, LINE, TINT, PH = [colors.HexColor(x) for x in ('#309EDD', '#1A1A2E', '#6B6F76', '#D0D5DD', '#EAF5FC', '#FFF4DC')]
def P(t, s=8.8, c=INK, b=False, a=0): return Paragraph(t, ParagraphStyle('x', fontName='Helvetica-Bold' if b else 'Helvetica', fontSize=s, leading=s * 1.3, textColor=c, alignment=a))
mon = dt.date.fromisoformat(sys.argv[1] if len(sys.argv) > 1 else '2026-12-28'); sun = mon + dt.timedelta(6)
rows = json.load(urllib.request.urlopen(f'https://onelifefoundationndis.app/api/time-clock?action=roster&start_date={mon}&end_date={sun}'))
rows = [r for r in rows if r['status'] != 'cancelled' and not (r.get('notes') or '').startswith('AVAIL')]
PHS = {'2026-12-25': 'Christmas Day', '2026-12-26': 'Boxing Day', '2026-12-28': 'Public holiday (Boxing Day additional day)', '2027-01-01': "Public holiday (New Year's Day)", '2027-01-26': 'Australia Day'}
f = lambda t: dt.datetime.strptime(t[:5], '%H:%M').strftime('%I:%M %p').lstrip('0').replace(':00 ', ' ').lower()
def mins(r):
    s = int(r['start_time'][:2]) * 60 + int(r['start_time'][3:5]); e = int(r['end_time'][:2]) * 60 + int(r['end_time'][3:5]); e += 1440 if e <= s else 0
    so = e > 1440; worked = sum(1 for t in range(s, e, 15) if not (so and (t % 1440 >= 1320 or t % 1440 < 360))) * 15
    return worked / 60, so
out = os.path.join(os.path.expanduser('~'), 'Downloads', f"Epping roster {mon.strftime('%d %b')} - {sun.strftime('%d %b %Y')}.pdf")
doc = SimpleDocTemplate(out, pagesize=landscape(A4), leftMargin=12 * mm, rightMargin=12 * mm, topMargin=9 * mm, bottomMargin=9 * mm, title=f'Epping roster {mon} to {sun}', author='One Life Foundation')
e = [Table([[Image(os.path.join(os.path.dirname(__file__), 'public', 'logo.png'), width=26 * mm, height=13.3 * mm), [P(f"Epping house roster", 15, INK, True), P(f"{mon.strftime('%A %d %B')} to {sun.strftime('%A %d %B %Y')}", 9.5, GREY)]]], colWidths=[32 * mm, 200 * mm], style=[('VALIGN', (0, 0), (-1, -1), 'MIDDLE'), ('LEFTPADDING', (0, 0), (-1, -1), 0)]), Spacer(1, 5)]
hdr = [P(h, 8.6, colors.white, True) for h in ['Day', 'Morning', 'Afternoon / evening', 'Night', 'Notes']]
data = [hdr]; st = [('BACKGROUND', (0, 0), (-1, 0), BLUE), ('GRID', (0, 0), (-1, -1), 0.4, LINE), ('VALIGN', (0, 0), (-1, -1), 'TOP'), ('TOPPADDING', (0, 0), (-1, -1), 4), ('BOTTOMPADDING', (0, 0), (-1, -1), 4)]
hours = {}
for i in range(7):
    d = mon + dt.timedelta(i); ds = d.isoformat(); day = sorted([r for r in rows if r['shift_date'] == ds], key=lambda r: r['start_time'])
    staff = [r for r in day if r.get('staff_id')]
    for r in staff:
        h, so = mins(r); n = r['staff_name']; hours.setdefault(n, [0, 0]); hours[n][0] += h; hours[n][1] += 1 if so else 0
    slot = lambda r: 'night' if int(r['end_time'][:2]) * 60 + int(r['end_time'][3:5]) <= int(r['start_time'][:2]) * 60 + int(r['start_time'][3:5]) else ('morning' if int(r['start_time'][:2]) < 12 else 'pm')
    cell = lambda k: P('<br/>'.join(f"<b>{r['staff_name'].split()[0]}</b> {f(r['start_time'])} to {f(r['end_time'])}" for r in staff if slot(r) == k) or '-', 8.6)
    notes = []
    if ds in PHS: notes.append(f"<b>{PHS[ds]}</b>")
    jo = [r for r in day if r['staff_name'] == 'Out: John']
    if jo: notes.append(f"John at dialysis: pick-up {f(jo[0]['start_time'])}, back about {f(jo[0]['end_time'])}")
    no = [r for r in day if r['staff_name'] == 'Out: Nino']
    for r in no: notes.append(f"Nino away {f(r['start_time'])} to {f(r['end_time'])}" if not r['start_time'].startswith('00:00') or not r['end_time'].startswith('23:59') else ("Nino at his mum's (back time to confirm)" if 'mum' in (r.get('notes') or '') else 'Nino away all day'))
    if any('Nino at his mum' in n or n == 'Nino away all day' for n in notes): notes.append('Nino away all day') if False else None
    lab = next((r.get('notes') or '' for r in day if r['staff_name'] == 'Day label'), '')
    if 'No Aruma' in lab and not any(n.startswith('Nino at his mum') or n == 'Nino away all day' for n in notes): notes.append('No Aruma (holidays): Nino home, staff cover his CP time')
    if 'NO dialysis Saturday' in lab: notes.append('No dialysis today (moved to Sunday)')
    data.append([P(f"<b>{d.strftime('%a %d %b')}</b>", 9), cell('morning'), cell('pm'), cell('night'), P('<br/>'.join(notes), 8.2, GREY)])
    if ds in PHS: st.append(('BACKGROUND', (0, i + 1), (0, i + 1), PH))
t = Table(data, colWidths=[24 * mm, 58 * mm, 62 * mm, 52 * mm, 77 * mm], repeatRows=1); t.setStyle(TableStyle(st + [('ROWBACKGROUNDS', (1, 1), (-1, -1), [colors.white, TINT])]))
e += [t, Spacer(1, 6)]
hrows = [[P(h, 8.4, colors.white, True) for h in ['Worker', 'Hours', 'Sleepovers']]] + [[P(n, 8.6), P(f"{v[0]:g}", 8.6, a=2), P(str(v[1] or ''), 8.6, a=2)] for n, v in sorted(hours.items(), key=lambda x: -x[1][0])]
hrows.append([P('Total', 8.6, INK, True), P(f"{sum(v[0] for v in hours.values()):g}", 8.6, INK, True, 2), P(str(sum(v[1] for v in hours.values())), 8.6, INK, True, 2)])
ht = Table(hrows, colWidths=[50 * mm, 20 * mm, 22 * mm]); ht.setStyle(TableStyle([('BACKGROUND', (0, 0), (-1, 0), BLUE), ('GRID', (0, 0), (-1, -1), 0.4, LINE), ('ROWBACKGROUNDS', (0, 1), (-1, -2), [colors.white, TINT])]))
rules = P('<b>Reminders</b><br/>Dialysis days: morning staff stay until John is picked up; write the real pick-up time in your notes.<br/>Never more than two staff in the house. When Nino is out and two of you are with John, both notes say you supported John together.<br/>Hours do not count 10 pm to 6 am on a sleepover; that is the sleepover rate.<br/>Can\'t make a shift? Tell Kevin straight away so the roster can be changed.', 8.4, INK)
e.append(Table([[ht, rules]], colWidths=[98 * mm, 175 * mm], style=[('VALIGN', (0, 0), (-1, -1), 'TOP'), ('LEFTPADDING', (0, 0), (-1, -1), 0)]))
doc.build(e); print(out)
