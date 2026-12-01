from pathlib import Path
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib import colors
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

output=Path(__file__).resolve().parents[1]/'public/legacy/demo/kitchen-sink-quote.pdf'
output.parent.mkdir(parents=True,exist_ok=True)
styles=getSampleStyleSheet()
pdfmetrics.registerFont(TTFont('DemoSans','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'))
pdfmetrics.registerFont(TTFont('DemoSans-Bold','/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'))
for style in styles.byName.values():
 style.fontName='DemoSans-Bold' if style.name in ['Title','Heading2'] else 'DemoSans'
styles['Normal'].fontSize=11
styles['Normal'].leading=16
styles['Title'].textColor=colors.HexColor('#104866')
doc=SimpleDocTemplate(str(output),pagesize=(612,792),rightMargin=48,leftMargin=48,topMargin=45,bottomMargin=40)
story=[]
def p(text,style='Normal'):
 story.append(Paragraph(text,styles[style]));story.append(Spacer(1,10))
p('DEMO PLUMBING - SAMPLE QUOTE','Title')
p('Fictional contractor and example prices. For the Contractor Hub demo only.')
p('Quote number: DEMO-225')
p('Project: Kitchen sink drain repair','Heading2')
p('Reported issue: Water collects beneath the kitchen sink when the faucet runs.')
p('Work included: Remove the existing kitchen sink drain trap. Supply and install a replacement drain trap and seals. Test the drain for leaks after installation. Remove the old parts and clean the work area.')
table=Table([['Parts and materials:','$75.00'],['Labor:','$150.00'],['Total:','$225.00']],colWidths=[380,136])
table.setStyle(TableStyle([('FONTNAME',(0,0),(-1,-1),'DemoSans'),('FONTSIZE',(0,0),(-1,-1),11),('ALIGN',(1,0),(1,-1),'RIGHT'),('BOTTOMPADDING',(0,0),(-1,-1),12),('TOPPADDING',(0,0),(-1,-1),12),('LINEBELOW',(0,0),(-1,-1),.5,colors.HexColor('#b4c5d1')),('BACKGROUND',(0,2),(-1,2),colors.HexColor('#e9f3f8'))]))
story.extend([table,Spacer(1,20)])
p('Payment: $75.00 deposit on acceptance. Remaining $150.00 due when the listed work is complete.')
p('Schedule: To be agreed.')
p('Not included: Repairs to the cabinet or other pipes if additional damage is found.')
p('The quote does not state a warranty or the approval process for extra work.')
doc.build(story)
