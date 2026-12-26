# 22 Dec 2026 (Kevin: 'the rates, where its based, tables etc, like a rate card, dont put any company'). No company name/logo, no staff names.
import os
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import mm
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Table, TableStyle, Spacer, KeepTogether
TEAL, INK, GREY, LINE, TINT, SAND = [colors.HexColor(x) for x in ('#1F6F78', '#1B2430', '#5F6670', '#CFD6DC', '#EEF5F5', '#F6F1E7')]
def P(t, s=9, c=INK, b=False, a=0, l=None): return Paragraph(t, ParagraphStyle('x', fontName='Helvetica-Bold' if b else 'Helvetica', fontSize=s, leading=l or s * 1.32, textColor=c, alignment=a))
out = os.path.join(os.path.expanduser('~'), 'Downloads', 'Support worker rate card (December 2026).pdf')
doc = SimpleDocTemplate(out, pagesize=A4, leftMargin=16 * mm, rightMargin=16 * mm, topMargin=14 * mm, bottomMargin=14 * mm, title='Support worker rate card', author='')
def table(head, rows, widths, first_bold=True, right=True):
    al = lambda i: 0 if (i == 0 or not right) else 2
    t = Table([[P(h, 8.4, colors.white, True, al(i)) for i, h in enumerate(head)]] + [[P(c, 8.8, INK, first_bold and j == 0, al(j)) for j, c in enumerate(r)] for r in rows], colWidths=widths, repeatRows=1)
    t.setStyle(TableStyle([('BACKGROUND', (0, 0), (-1, 0), TEAL), ('GRID', (0, 0), (-1, -1), 0.4, LINE), ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, TINT]), ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'), ('TOPPADDING', (0, 0), (-1, -1), 4), ('BOTTOMPADDING', (0, 0), (-1, -1), 4)]))
    return t
def box(text):
    t = Table([[P(text, 8.4, INK)]], colWidths=[178 * mm]); t.setStyle(TableStyle([('BACKGROUND', (0, 0), (-1, -1), SAND), ('LEFTPADDING', (0, 0), (-1, -1), 7), ('RIGHTPADDING', (0, 0), (-1, -1), 7), ('TOPPADDING', (0, 0), (-1, -1), 6), ('BOTTOMPADDING', (0, 0), (-1, -1), 6)])); return t
e = [P('Support worker rate card', 18, INK, True), Spacer(1, 2), P('Disability support (SIL), Victoria &nbsp;|&nbsp; December 2026 &nbsp;|&nbsp; rates as currently paid', 8.6, GREY), Spacer(1, 12),
     P('1. ABN contractors', 12.5, INK, True), Spacer(1, 2),
     P('Flat agreed rates, paid on the worker\u2019s own invoice. Not award-based. No superannuation or leave; the contractor looks after their own tax.', 8.6, GREY), Spacer(1, 5),
     table(['When', 'Rate'], [['Monday to Friday', '$42.00 per hour'], ['Saturday', '$50.00 per hour'], ['Sunday', '$60.00 per hour'], ['Public holiday', '$80.00 per hour'],
                             ['Sleepover (inactive), 10 pm to 6 am', '$160.00 per night, flat'], ['Active overnight (awake all night)', '$220.00 per night, flat']], [110 * mm, 68 * mm]), Spacer(1, 5),
     box('<b>Example:</b> Sunday 9 pm to Monday 8 am = 1 hour Sunday ($60.00) + sleepover 10 pm to 6 am ($160.00) + 2 hours Monday 6 to 8 am ($84.00) = <b>$304.00</b>. Hours outside 10 pm to 6 am are paid at the rate for that day.'), Spacer(1, 14),
     KeepTogether([P('2. TFN employees (casual), SCHADS Award', 12.5, INK, True), Spacer(1, 2),
     P('Based on the Social, Community, Home Care and Disability Services Industry Award 2010 (SCHADS). Each rate is the award <b>base hourly rate</b> for the worker\u2019s level, times the multiplier below. Every multiplier already includes the 25% casual loading. Paid through payroll each fortnight, plus <b>12% superannuation</b> on top.', 8.6, GREY), Spacer(1, 5),
     table(['When', 'Award penalty + casual loading', 'Multiplier', 'Level 2, Pay Point 1 (base $34.58)', 'Lowest level (base $29.45)'],
           [['Monday to Friday (day)', '100% + 25%', '\u00d7 1.25', '$43.23', '$36.81'], ['Evening shift', '112.5% + 25%', '\u00d7 1.375', '$47.55', '$40.49'], ['Night shift', '115% + 25%', '\u00d7 1.40', '$48.41', '$41.23'],
            ['Saturday', '150% + 25%', '\u00d7 1.75', '$60.52', '$51.54'], ['Sunday', '200% + 25%', '\u00d7 2.25', '$77.81', '$66.26'], ['Public holiday', '250% + 25%', '\u00d7 2.75', '$95.10', '$80.99'],
            ['Sleepover', 'Award sleepover allowance', 'flat', '$60.02 per night', '$120.00 per night (as paid)']], [38 * mm, 38 * mm, 20 * mm, 42 * mm, 40 * mm])]), Spacer(1, 5),
     box('<b>Shift types (SCHADS):</b> an <b>evening shift</b> finishes after 8 pm and at or before midnight; a <b>night shift</b> finishes after midnight or starts before 6 am. Saturday, Sunday and public holiday rates apply to the hours worked on that day. A sleepover is an overnight stay where the worker can sleep; time worked during a sleepover is paid on top.'), Spacer(1, 12),
     P('3. What these rates are based on', 12.5, INK, True), Spacer(1, 4),
     table(['Item', 'Source'], [['ABN rates', 'Agreed flat rates, matching contractor invoices paid September to December 2026.'],
                                ['TFN rates', 'SCHADS Award pay rates (casual), matching employee payslips September to October 2026. Base rates as in the current payroll table (effective 1 October 2025).'],
                                ['Superannuation', '12% Superannuation Guarantee on ordinary-time earnings (TFN employees only).'],
                                ['Updates', 'SCHADS rates normally go up each 1 July after the Fair Work annual wage review. Check the current Fair Work pay guide before relying on the TFN figures.']], [38 * mm, 140 * mm], True, False)]
doc.build(e); print(out)
