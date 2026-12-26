# 22 Dec 2026: John Ross - supports, visits and contacts sheet for Marcela (SC). Visits from the vault progress notes (Aug-Dec 2026),
# contacts from the Hospital Passport and the physio/OT emails in kevin@ (1 + 14 Dec 2026).
import os
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import mm
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image
BLUE, DARK, INK, GREY, LINE, TINT = [colors.HexColor(x) for x in ('#309EDD', '#1A7AB8', '#1A1A2E', '#6B6F76', '#D0D5DD', '#EAF5FC')]
def P(t, size=9.5, col=INK, bold=False, lead=None, align=0):
    return Paragraph(t, ParagraphStyle('x', fontName='Helvetica-Bold' if bold else 'Helvetica', fontSize=size, leading=lead or size * 1.4, textColor=col, alignment=align))
def H(n, t): return [Spacer(1, 7), P(f'{n}. {t}', 12.5, DARK, True), Spacer(1, 3)]
def tbl(rows, widths):
    data = [[P(c, 8.8, colors.white if r == 0 else INK, r == 0) for c in row] for r, row in enumerate(rows)]
    t = Table(data, colWidths=[w * mm for w in widths], repeatRows=1)
    t.setStyle(TableStyle([('BACKGROUND', (0, 0), (-1, 0), BLUE), ('GRID', (0, 0), (-1, -1), 0.5, LINE), ('VALIGN', (0, 0), (-1, -1), 'TOP'),
                           ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, TINT]), ('TOPPADDING', (0, 0), (-1, -1), 3), ('BOTTOMPADDING', (0, 0), (-1, -1), 3)]))
    return t
out = r'C:/Users/kevin/Downloads/John Ross - Supports, visits and contacts (22 Dec 2026).pdf'
def footer(c, d):
    c.saveState(); c.setFont('Helvetica', 7.5); c.setFillColor(GREY)
    c.drawString(18 * mm, 10 * mm, 'One Life Foundation Pty Ltd  |  ABN 55 643 227 061  |  John Eric Ross  |  NDIS 574 479 496  |  Confidential')
    c.drawRightString(A4[0] - 18 * mm, 10 * mm, f'Page {d.page}'); c.restoreState()
doc = SimpleDocTemplate(out, pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm, topMargin=14 * mm, bottomMargin=18 * mm,
                        title='John Ross - Supports, visits and contacts', author='One Life Foundation Pty Ltd')
e = [Image(os.path.join(os.path.dirname(__file__), 'public', 'logo.png'), width=42 * mm, height=21.5 * mm, hAlign='LEFT'), Spacer(1, 4),
     P('Supports, visits and contacts', 18, DARK, True, 22), P('John Eric Ross  |  NDIS 574 479 496  |  prepared 22 December 2026 for his support coordinator', 9.5, GREY), Spacer(1, 6)]
e += H(1, 'Contacts')
e += [tbl([['Role', 'Name and organisation', 'Contact'],
           ['Wife and authorised representative', 'Beverly (Bev) Ross', '0416 104 301'],
           ['Plan manager', 'Distinctability Services', 'planmanagers@distinctability.org.au'],
           ['Physiotherapist', 'Virginia Grant, Director and Physiotherapist, Melbourne Active Health', '0452 119 726<br/>virginia@melbourneactivehealth.com.au'],
           ['Occupational therapist', 'Alana Thorpe, Principal Occupational Therapist, Aid Away OT', '0421 593 589 (office 03 9069 2106)<br/>alana@aidawayot.com.au'],
           ['GP', 'Dr Shahzad Ahmed, Plenty Valley Medical Centre', '03 9436 9677'],
           ['Local pharmacy (scripts and Webster packs, collected by staff)', 'TerryWhite Pharmacy', '03 9408 3222'],
           ['Dialysis', 'The Northern Hospital, Epping', 'See section 2'],
           ['Dental', 'Royal Dental Hospital of Melbourne', 'Appointments booked through the hospital'],
           ['Previous support coordinator', 'Gulsun Ali, Interconnection Support Services (until the new plan)', '0407 346 180'],
           ['SIL provider', 'One Life Foundation, Kevin Rae Geronimo (General Manager, key contact)', '0420 652 270<br/>support@olfndisservices.com.au']],
          [40, 72, 62])]
e += H(2, 'Northern Health contacts')
e += [tbl([['Role', 'Name', 'Contact'],
           ['Senior Social Worker, Outpatient Renal Social Work (ongoing renal support)', 'Linda Dowling', 'T (03) 8405 8663, M 0455 560 368<br/>Linda.Dowling@nh.org.au<br/>Works Mon to Fri, except Wednesday'],
           ['Renal Pharmacist, Pharmacy Department', 'Anum Poonawala', 'T (03) 8405 8387'],
           ['Nurse Unit Manager, Ward 18 (his inpatient ward to May 2026)', 'Hannah Conrick', 'T (03) 8468 8003<br/>Hannah.L.Conrick@nh.org.au'],
           ['Senior Occupational Therapist, Acute (inpatient, May 2026)', 'Edwina Devine', 'T (03) 8405 8584, M 0409 941 898 (Thu and Fri)'],
           ['Dialysis', 'Northern Hospital Inpatient and Satellite Dialysis Units', 'No direct number on file; via the hospital switchboard']],
          [70, 40, 64])]
e += [Spacer(1, 3), P('All at The Northern Hospital, 185 Cooper Street, Epping VIC 3076. Contact details are taken from their emails to One Life Foundation in 2026.', 8.5, GREY)]
e += H(3, 'Plan funding (NDIS plan 11 Nov 2026 to 10 Nov 2027)')
e += [tbl([['Funding component', 'Amount', 'Notes'],
           ['Home and Living: SIL', '$483,047.80', 'Regular SIL, One Life Foundation'],
           ['Home and Living: irregular SIL', '$20,460.47', 'For unexpected or unplanned situations'],
           ['Specialised Disability Accommodation', '$53,046.00', 'Fully accessible house, Melbourne North-East'],
           ['Core Flexible', '$80,277.99', 'Includes <b>$71,178.72 for social, economic and community participation (high intensity)</b>; also consumables and transport. <b>No community participation provider is in place, so this has not been used.</b>'],
           ['Improved Daily Living Skills', '$20,051.24', 'Therapy (physio, OT). Includes <b>$6,671.94 for disability-related health supports from a registered nurse or clinical nurse consultant</b> (nursing, e.g. wound and continence care).'],
           ['Assistive Technology (agency managed)', '$11,843.00', 'Mid-cost AT'],
           ['AT maintenance, repair and rental', '$5,376.00', ''],
           ['Support Coordination', '$4,806.72', ''],
           ['Choice and Control (plan management)', '$1,253.40', 'Distinctability Services'],
           ['<b>Total</b>', '<b>$680,162.62</b>', 'Available to spend $678,824.69']],
          [56, 28, 90])]
e += [Spacer(1, 3), P('<b>No breakdown of supports:</b> the plan gives SIL as a yearly amount with no hours or ratios. The plan letter says a funding breakdown can be requested from the NDIA, and a plan variation for high support needs can be sought within 90 days (by about 9 Feb 2027). We would be grateful for help to obtain the breakdown and to connect John with nursing and community participation supports.', 9, INK, lead=12.6)]
e += H(4, 'Regular supports')
e += [tbl([['Support', 'Frequency and details'],
           ['Haemodialysis', 'Tuesday, Thursday and Saturday at The Northern Hospital, Epping, usually picked up around 2:30 pm by stretcher patient transport and home around 7:30 pm. Over Christmas and New Year: Tue 22, Thu 24, <b>Sun 27 Dec</b>; Tue 29, Thu 31 Dec, <b>Sun 3 Jan</b>; back to Tue/Thu/Sat from 5 Jan 2027.'],
           ['Physiotherapy', 'Virginia Grant visits the home about every two weeks: transfers, hoist and wheelchair training, sitting tolerance. Bev has been trained as the second person for transfers on outings.'],
           ['Occupational therapy', 'Alana Thorpe: equipment (wheelchair, hoist, bed), room measurements, ceiling hoist quote and transfer trials.'],
           ['GP', 'Seen in person 31 Oct 2026 (staff escorted) and by telehealth 9 Nov 2026 (scripts). Medication collected from the pharmacy by staff.'],
           ['Dental', 'Royal Dental Hospital of Melbourne, staff escort: 7 Sep, 20 Nov and 17 Dec 2026.'],
           ['SIL', 'One Life Foundation, 24 hours, as set out in the Roster of Care (OLF-ROC-JR-001) and Schedule of Supports (OLF-SOS-JR-001).']],
          [36, 138])]
e += H(5, 'Therapy visits recorded in the progress notes (August to December 2026)')
e += [tbl([['Date', 'Who', 'Date', 'Who'],
           ['Mon 3 Aug', 'Physio and OT', 'Wed 16 Sep', 'Physio'],
           ['Wed 5 Aug', 'OT', 'Wed 14 Oct', 'Physio'],
           ['Mon 17 Aug', 'OT', 'Wed 21 Oct', 'Physio and OT'],
           ['Wed 19 Aug', 'OT', 'Mon 23 Nov', 'Physio'],
           ['Wed 2 Sep', 'Physio', 'Mon 30 Nov', 'Physio'],
           ['Wed 9 Sep', 'Physio', 'Mon 14 Dec', 'Physio (transfers review before Christmas)'],
           ['Mon 14 Sep', 'OT', '', '']],
          [28, 59, 28, 59])]
e += [Spacer(1, 3), P('Taken from support workers\' progress notes; a visit not mentioned in a note may be missing. The therapists hold their own records.', 8.5, GREY)]
e += H(6, 'Equipment, therapy updates and points to follow up')
for t in ['<b>Hoist:</b> transfers to the commode and wheelchair are by hoist with two people. The OT measured his room for a hoist on 17 Aug 2026, and a <b>ceiling hoist quote</b> was on the OT list on 3 Aug 2026. We have no record of a ceiling hoist being approved or installed; the hoist in use is a mobile (battery) hoist. Worth confirming with Alana Thorpe whether the ceiling hoist is still being pursued.',
          '<b>Equipment:</b> all items approved for purchase on 21 Oct 2026 (ordered through Rehab Hire); the hoist sling was bought outright in Nov 2026 (previously hired). The physio confirmed on 21 Dec 2026 that everything has been delivered and works. John reports slipping down the bed on the thicker mattress; the physio has sent photos to the OT to look at adjustments.',
          '<b>Wheelchair:</b> John first sat in it on 30 Nov 2026 and was happy. He is building up his sitting time.',
          '<b>Transfers:</b> the physio reports (21 Dec 2026) that staff are competent to assist, and his blood pressure needs to be monitored before and during transfers. Bev is trained as the second person for hoist transfers, for example on Sundays.',
          '<b>Birthday visit home:</b> John plans to visit the family home on his birthday, 30 Dec 2026 (not Christmas Day). His son will help with the small step into the house.',
          '<b>Skin care:</b> in Oct 2026 support workers reported ongoing redness on his bottom. The physio asked whether wound nurse input was wanted and noted the previous support coordinator had set aside hours for wound care. Worth reviewing in the new plan.',
          '<b>Physio leave:</b> Virginia Grant is away from 24 Dec 2026 to 18 Jan 2027 (checking emails only).',
          '<b>New plan:</b> started 11 Nov 2026; John has a paper copy in his room.']:
    e.append(P('&bull;&nbsp;&nbsp;' + t, 9.2, lead=12.6))
e += H(7, 'Supplies to order (continence)')
e += [P('John’s continence supplies are ordered through <b>Independence Australia</b> (customerservice@independenceaustralia.com, 1300 788 855), on an account under his NDIS number (574 479 496), invoiced to Distinctability Services. They were previously ordered by his former support coordinator, and last on 11 Nov 2026 (Sales Order 73043541, $992.57). Please order the following, delivered to 59 Severn Street, Epping VIC 3076 (if no one answers, leave at the front door):', 9.2, lead=12.6), Spacer(1, 4)]
e += [tbl([['Product code', 'Product', 'Quantity'],
           ['24310116', 'Molicare Skin Moist Skin Care Tissues 20x30cm', '5 cartons'],
           ['24003340', 'Sudocrem', '2'],
           ['15310117', 'Molicare Premium Elastic 6D X Large (waist 140-175cm)', '2 cartons'],
           ['33001590', 'Vomit bags', '1 box']],
          [30, 110, 34])]
doc.build(e, onFirstPage=footer, onLaterPages=footer)
os.utime(out, None); print(out)
