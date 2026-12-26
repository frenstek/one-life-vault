# 22 Dec 2026 (Kevin: 'lets show this first'): one-page view of claiming John's 2:1 without questions, week 28 Dec 2026 - 3 Jan 2027.
import os, json, urllib.request, datetime as dt
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib import colors
from reportlab.lib.units import mm
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Table, TableStyle, Spacer, Image, KeepTogether
BLUE, DARK, INK, GREY, LINE, TINT = [colors.HexColor(x) for x in ('#309EDD', '#1A7AB8', '#1A1A2E', '#6B6F76', '#D0D5DD', '#EAF5FC')]
OK, BAD = colors.HexColor('#DFF1DA'), colors.HexColor('#F9DCD7')
def P(t, s=8.6, c=INK, b=False, l=None, a=0): return Paragraph(t, ParagraphStyle('x', fontName='Helvetica-Bold' if b else 'Helvetica', fontSize=s, leading=l or s * 1.3, textColor=c, alignment=a))
out = os.path.join(os.path.expanduser('~'), 'Downloads', "Epping house - claiming John's 2-1 without questions (28 Dec 2026 - 3 Jan 2027).pdf")
doc = SimpleDocTemplate(out, pagesize=landscape(A4), leftMargin=14 * mm, rightMargin=14 * mm, topMargin=10 * mm, bottomMargin=10 * mm, title="Claiming John's 2:1 without questions", author='One Life Foundation')
e = [Image(os.path.join(os.path.dirname(__file__), 'public', 'logo.png'), width=30 * mm, height=15.4 * mm, hAlign='LEFT'), Spacer(1, 3),
     P("Epping house: claiming John's 2:1 without questions", 15, INK, True), Spacer(1, 2),
     P('Week 28 December 2026 to 3 January 2027 &nbsp;|&nbsp; prepared 22 December 2026 &nbsp;|&nbsp; figures from the roster, before checking against shift notes', 8.4, GREY), Spacer(1, 7),
     P('<b>The issue.</b> John\u2019s Roster of Care has about 27 hours of 2:1 a week. If we claim John at 2:1 while only two workers are on and Nino is home, nobody is left on paper for Nino, and the claim can be questioned. Next week Aruma is closed (Robert on leave, two public holidays), so Nino is home almost all week: <b>24.25 hours</b> of John\u2019s 2:1 time would have nobody with Nino.', 9.2), Spacer(1, 4),
     P('<b>The rule.</b> Claim John\u2019s 2:1 <b>only when Nino is out, or a third worker is on for Nino</b>. With two workers and Nino home, John is claimed 1:1 and the other worker is with Nino. Every claimed hour then has a worker behind it for each man.', 9.2), Spacer(1, 8)]
hdr = ['Option', 'Extra staff hours', 'John 2:1 hours', 'John', 'Nino', 'Week claim', 'Can it be questioned?']
opts = [
    ['Current billing', '0', '4', '$6,541.24', '$3,619.87', '$10,161.11', 'Yes, a few hours of 2:1 with Nino home and two workers', BAD],
    ['Roster of Care billing, Nino not allowed for', '0', '25.5', '$9,981.97', '$3,320.41', '$13,302.38', 'Yes, 24.25 hours with nobody for Nino', BAD],
    ['Safe rule, roster as it is', '0', '3 (Mon 28, Nino at his mum\u2019s)', '$6,214.66', '$4,094.48', '$10,309.14', 'No', OK],
    ['Safe rule + 4 extra shifts (staff who are free)', '11.75', '11.5', '$7,858.73', '$4,094.48', '$11,953.21', 'No. About $720 in wages, about +$920 net', OK],
    ['Safe rule + third worker in every 2:1 time', '30.75', '25.5', '$9,981.97', '$4,094.48', '$14,076.45', 'No, but not enough staff free next week', OK],
]
rows = [[P(h, 8.2, colors.white, True, a=0 if i in (0, 6) else 2) for i, h in enumerate(hdr)]]
st = [('BACKGROUND', (0, 0), (-1, 0), BLUE), ('GRID', (0, 0), (-1, -1), 0.4, LINE), ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'), ('TOPPADDING', (0, 0), (-1, -1), 4), ('BOTTOMPADDING', (0, 0), (-1, -1), 4)]
for k, o in enumerate(opts, 1):
    rows.append([P(o[0], 8.6, INK, True)] + [P(x, 8.6, a=2) for x in o[1:6]] + [P(o[6], 8.4)]); st.append(('BACKGROUND', (6, k), (6, k), o[7]))
t = Table(rows, colWidths=[66 * mm, 22 * mm, 32 * mm, 24 * mm, 24 * mm, 26 * mm, 75 * mm]); t.setStyle(TableStyle(st)); e += [t, Spacer(1, 3),
    P('John 2:1 hours are hours of the day (each 2:1 hour is two workers). Every option except the first two passes the billing check: no hour claimed without the workers on.', 7.8, GREY), Spacer(1, 8)]
ex = [['Day', 'Extra shift', 'Why'], ['Thu 31 Dec', 'Sukhsimran 10:30 am to 2:45 pm', 'Third worker for John\u2019s 2:1 before dialysis (she is free Thu)'], ['Thu 31 Dec', 'Vishali 7:30 to 10 pm', 'Third worker for John\u2019s 2:1 after dialysis (she is free Thu afternoon/evening)'],
      ['Fri 1 Jan', 'Santosh 10 am to 1 pm', 'Third worker for John\u2019s 10 to 12 2:1 (he is free Fri morning)'], ['Sun 3 Jan', 'Gurpreet 8 to 10 pm', 'Third worker for John\u2019s 2:1 after dialysis (she is free Sun)']]
te = Table([[P(c, 8.4, colors.white if i == 0 else INK, i == 0) for c in r] for i, r in enumerate(ex)], colWidths=[26 * mm, 62 * mm, 120 * mm])
te.setStyle(TableStyle([('BACKGROUND', (0, 0), (-1, 0), BLUE), ('GRID', (0, 0), (-1, -1), 0.4, LINE), ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, TINT])]))
e += [KeepTogether([P('The 4 extra shifts (only staff who gave availability, with proper rest between shifts)', 10.5, INK, True), Spacer(1, 3), te, Spacer(1, 4),
      P('Tuesday, Wednesday and Sunday mornings: nobody else is free, so John stays 1:1 there. From January Nino is at Aruma during some of John\u2019s 2:1 times, so those hours can be claimed 2:1 with two workers.', 8.4, GREY)])]
# roster page
rost = json.load(urllib.request.urlopen('https://onelifefoundationndis.app/api/time-clock?action=roster&start_date=2026-12-28&end_date=2027-01-03'))
rost = [r for r in rost if r['status'] != 'cancelled' and not (r.get('notes') or '').startswith('AVAIL')]
f = lambda t: dt.datetime.strptime(t[:5], '%H:%M').strftime('%I:%M %p').lstrip('0').replace(':00 ', ' ').lower()
R = [[P(h, 8.2, colors.white, True) for h in ['Day', 'Staff', 'Notice on the day']]]
for i in range(7):
    d = (dt.date(2026, 12, 28) + dt.timedelta(i)).isoformat(); day = rost
    st_ = sorted([r for r in day if r['shift_date'] == d and r.get('staff_id')], key=lambda r: r['start_time'])
    lab = next((r['notes'] for r in day if r['shift_date'] == d and r['staff_name'] == 'Day label'), '')
    R.append([P(dt.date.fromisoformat(d).strftime('%a %d %b'), 8.4, INK, True), P('<br/>'.join(f"{r['staff_name'].split()[0]} {f(r['start_time'])} to {f(r['end_time'])}" for r in st_), 8.2), P(lab, 8.0)])
tr = Table(R, colWidths=[24 * mm, 62 * mm, 183 * mm], repeatRows=1)
tr.setStyle(TableStyle([('BACKGROUND', (0, 0), (-1, 0), BLUE), ('GRID', (0, 0), (-1, -1), 0.4, LINE), ('VALIGN', (0, 0), (-1, -1), 'TOP'), ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, TINT])]))
from reportlab.platypus import PageBreak
e += [PageBreak(), P('Roster as it stands, 28 Dec to 3 Jan (without the 4 extra shifts)', 12, INK, True), Spacer(1, 4), tr, Spacer(1, 5),
      P('Two workers are on in every one of John\u2019s 2:1 and 1:1 times; someone is on whenever either man is home. To confirm with staff: Avneet (Tue 29 and Sun 3 nights), Gurpreet (Thu 31 night).', 8.4, GREY)]
doc.build(e); print(out)
