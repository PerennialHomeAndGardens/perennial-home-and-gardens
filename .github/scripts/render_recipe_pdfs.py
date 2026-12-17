"""Render the public four-serving PDF cards. Requires Pillow and ReportLab."""

import argparse
import json
from fractions import Fraction
from html import escape
from io import BytesIO
from pathlib import Path

from PIL import Image
from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph

SITE = 'https://perennialhomeandgardens.com/'
GREEN, INK, LINE = map(HexColor, ('#223E2E', '#27372C', '#CDD6C8'))
PALE, CREAM = map(HexColor, ('#EAF0E5', '#FAF6EC'))
WIDTH, HEIGHT = letter
MARGIN = 36

TITLE = ParagraphStyle('Title', fontName='Times-Bold', fontSize=27, leading=29, textColor=GREEN)
BODY = ParagraphStyle('Body', fontName='Helvetica', fontSize=10, leading=13, textColor=INK)
INTRO = ParagraphStyle('Intro', parent=BODY, fontSize=10.5, leading=14)
FOOTNOTE = ParagraphStyle('Note', parent=BODY, fontSize=8.4, leading=11, textColor=GREEN)


def draw_text(pdf, text, left, top, width, style=BODY, markup=False):
    paragraph = Paragraph(text if markup else escape(text), style)
    _, height = paragraph.wrap(width, 720)
    paragraph.drawOn(pdf, left, top - height)
    return top - height


def ingredients_line(item):
    quantity, singular, *plural = item
    if quantity is None:
        return escape(singular)
    f = Fraction(quantity).limit_denominator(32)
    whole, numerator = divmod(f.numerator, f.denominator)
    pieces = [str(whole)] if whole else []
    if numerator:
        pieces.append(f'{numerator}/{f.denominator}')
    amount = ' '.join(pieces) or '0'
    return f'<b>{amount}</b> ' + escape(plural[0] if quantity > 1 and plural else singular)


def draw_photo(pdf, source, left, top, width, label):
    with Image.open(source) as image:
        image_width, image_height = image.size
        height = width * image_height / image_width
        encoded = BytesIO()
        image.convert('RGB').save(encoded, format='JPEG', quality=83, optimize=True)
        encoded.seek(0)
        pdf.drawImage(ImageReader(encoded), left, top - height, width, height)
    pdf.setFillColor(CREAM)
    pdf.rect(left, top-height-18, width, 18, fill=1, stroke=0)
    pdf.setFillColor(GREEN)
    pdf.setFont('Helvetica-Bold', 8.2)
    pdf.drawString(left+8, top-height-12, label)
    return top-height-18


def render(root, recipe):
    destination = root/'recipes'/'pdfs'/f"{recipe['id']}.pdf"
    destination.parent.mkdir(parents=True, exist_ok=True)
    pdf = canvas.Canvas(str(destination), pagesize=letter, pageCompression=1, invariant=1)
    pdf.setTitle(recipe['title'])
    pdf.setAuthor('Perennial Home & Gardens')

    pdf.setFillColor(GREEN)
    pdf.roundRect(MARGIN, HEIGHT-100, WIDTH-2*MARGIN, 65, 10, fill=1, stroke=0)
    logo_file = root/'app-assets'/'header-logo.webp'
    with Image.open(logo_file) as logo:
        ratio=logo.width/logo.height
        logo_w=min(156, 49*ratio)
        logo_h=logo_w/ratio
        x,y=MARGIN+13,HEIGHT-67.5-logo_h/2
        logo = logo.convert('RGBA')
        logo.thumbnail((230,110), Image.Resampling.LANCZOS)
        pdf.drawImage(ImageReader(logo), x, y, logo_w, logo_h, mask='auto')
        pdf.linkURL(SITE, (x,y,x+logo_w,y+logo_h), relative=0, thickness=0)
    pdf.setFillColor(white)
    pdf.setFont('Helvetica-Bold', 10)
    pdf.drawRightString(WIDTH-MARGIN-14, HEIGHT-71, 'GARDEN TO TABLE')

    top=draw_text(pdf,recipe['title'], MARGIN,HEIGHT-117, WIDTH-2*MARGIN,TITLE)-7
    clock=recipe.get('timeLabel',f"{recipe['time']} min")
    top=draw_text(pdf, f"{recipe['category']}  ·  {clock}  ·  4 servings",MARGIN,top,WIDTH-2*MARGIN,FOOTNOTE)-6
    top=draw_text(pdf,recipe['description'],MARGIN,top,WIDTH-2*MARGIN,INTRO)-12

    photo_column_width=(WIDTH-2*MARGIN-14)/2
    photo_width=min(recipe.get("printPhotoWidth", photo_column_width), photo_column_width)
    photo_inset=(photo_column_width-photo_width)/2
    for col,(folder,label) in enumerate([('recipe-images','FINISHED DISH'),('recipe-ingredients','INGREDIENTS AT A GLANCE')]):
        file=root/'app-assets'/folder/f"{recipe['id']}.webp"
        photo_bottom=draw_photo(pdf,file,MARGIN+photo_inset+col*(photo_column_width+14),top,photo_width,label)
    top=photo_bottom-21

    ingredients_width=194
    right=MARGIN+ingredients_width+19
    direction_width=WIDTH-MARGIN-right
    pdf.setFillColor(GREEN)
    pdf.setFont('Times-Bold',17)
    pdf.drawString(MARGIN,top,'Ingredients')
    pdf.drawString(right,top,'Directions')
    item_y=direction_y=top-11
    for item in recipe['ingredients']:
        pdf.setFillColor(GREEN)
        pdf.circle(MARGIN+2,item_y-5,1.4,stroke=0,fill=1)
        item_y=draw_text(pdf,ingredients_line(item),MARGIN+10,item_y,ingredients_width-10,markup=True)-3
    for number,step in enumerate(recipe['steps'],start=1):
        pdf.setFillColor(PALE)
        pdf.circle(right+7,direction_y-6,7,fill=1,stroke=0)
        pdf.setFillColor(GREEN)
        pdf.setFont('Helvetica-Bold',8)
        pdf.drawCentredString(right+7,direction_y-9,str(number))
        direction_y=draw_text(pdf,step,right+20,direction_y,direction_width-20)-6
    if recipe.get('timeLabel'):
        direction_y=draw_text(pdf,'Use thawed meat and a slow cooker sized for the batch. Follow the cooker’s fill guidelines.',right,direction_y,direction_width,FOOTNOTE)

    if recipe.get('variation'):
        direction_y = draw_text(pdf, '<b>Make it your own</b> ' + escape(recipe['variation']),
                                right, direction_y-4, direction_width, FOOTNOTE, markup=True)

    if recipe.get('credit'):
        direction_y = draw_text(pdf, recipe['credit'], right, direction_y-5, direction_width, FOOTNOTE)

    if min(item_y,direction_y) < 52:
        raise ValueError(f"{recipe['id']} does not fit on one page")
    pdf.setStrokeColor(LINE)
    pdf.line(MARGIN,46,WIDTH-MARGIN,46)
    pdf.setFillColor(GREEN)
    pdf.setFont('Helvetica',9)
    address='perennialhomeandgardens.com'
    pdf.drawCentredString(WIDTH/2,31,address)
    half=pdf.stringWidth(address,'Helvetica',9)/2
    pdf.linkURL(SITE,(WIDTH/2-half,27,WIDTH/2+half,41),relative=0,thickness=0)
    pdf.showPage()
    pdf.save()


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('site_root',type=Path)
    args=parser.parse_args()
    raw=(args.site_root/'app-assets'/'recipe-catalog.js').read_text()
    records=json.loads(raw.removeprefix('window.PHGRecipeCatalog = ').strip().removesuffix(';'))
    for recipe in records:
        render(args.site_root,recipe)


if __name__=='__main__':
    main()
