from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph, Table, TableStyle
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.colors import HexColor, white
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from PIL import Image
from fractions import Fraction
from xml.sax.saxutils import escape
import json, io, re, shutil, fitz, unicodedata
import argparse
R=Path(__file__).resolve().parents[2]
OPTIONS=argparse.ArgumentParser(description='Rebuild PHG illustrated 4-serving recipe PDFs from existing authored catalog content.')
OPTIONS.add_argument('--recipe',help='Only rebuild this recipe ID')
OPTIONS.add_argument('--output',default=str(R/'recipes/pdfs'))
ARGS=OPTIONS.parse_args()
OUT=Path(ARGS.output); ROOT=OUT; ROOT.mkdir(parents=True,exist_ok=True)
raw=(R/'app-assets/recipe-catalog.js').read_text(encoding='utf-8')
CAT=json.JSONDecoder().raw_decode(raw[raw.index('['):])[0]
LOGO=R/'app-assets/recipe-pdf-logo.png'
HOME='https://perennialhomeandgardens.com/'
RECIPES=HOME+'recipes/'
G=HexColor('#29432b'); GOLD=HexColor('#a48e56'); INK=HexColor('#292b27'); CREAM=HexColor('#f7f3e7')
for name,filename in [('Body','Lato-Regular.ttf'),('BodyBold','Lato-Bold.ttf'),('Display','PlayfairDisplay-Bold.ttf')]:
 pdfmetrics.registerFont(TTFont(name,str(Path(__file__).resolve().parent/'fonts'/filename)))
pdfmetrics.registerFontFamily('Body',normal='Body',bold='BodyBold',italic='Body',boldItalic='BodyBold')
COLLECTIONS={'asian':'Asian Menu','drinks':'Garden Drinks','winter':'Winter Soups & Stews','gravy':'How to Make Gravy','italian':"Little Italy's Garden",'soul':'Soul Food Sunday','seafood':'Sensational Seafood'}
FOLDERS=[*COLLECTIONS.values(),'Desserts','Salads','Sides','Starters','Mains','Sauces']
FOLDER_PATH={n:f'{i+1:02d} {n}' for i,n in enumerate(FOLDERS)}
def section(r): return COLLECTIONS.get(r.get('collection'),r['category'])
def safe(s): return re.sub(r'[^A-Za-z0-9_-]+','_',unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode()).strip('_')
def clean(s): return s.replace('\u2011','-').replace('–','-').replace('—',' - ').replace('\u00a0',' ')
def amount(n):
 if n is None:return ''
 f=Fraction(n).limit_denominator(16);whole=f.numerator//f.denominator; remain=f-whole
 return (str(whole)+' ' if whole and remain else str(whole) if whole else '')+(str(remain) if remain else '')
def ingredient(row):
 n,label,*plural=row
 return (amount(n)+' ' if n is not None else '')+(plural[0] if n is not None and n>1 and plural else label)
def imagepath(r,kind,step=None):
 folder={'hero':'recipe-images','ingredient':'recipe-ingredients','step':'recipe-steps'}[kind]
 return R/'app-assets'/folder/(r['id']+(f'-{step}' if step else '')+'.webp')
IMG_CACHE={}
def img(c,path,x,y,w,h):
 key=(str(path),round(w*3),round(h*3))
 if key not in IMG_CACHE:
  im=Image.open(path);im.thumbnail((key[1],key[2]),Image.Resampling.LANCZOS);b=io.BytesIO()
  if im.mode=='RGBA':im.save(b,format='PNG')
  else:im.convert('RGB').save(b,format='JPEG',quality=90,optimize=True)
  b.seek(0);IMG_CACHE[key]=ImageReader(b)
 c.drawImage(IMG_CACHE[key],x,792-y-h,w,h,mask='auto')
def para(s,w,size=9.5,leading=None,bold=False,color=INK):
 return Paragraph(s,ParagraphStyle('p',fontName='BodyBold' if bold else 'Body',fontSize=size,leading=leading or size*1.25,textColor=color))
def text(c,s,x,y,w,size=9.5,bold=False,raw=False):
 p=para(s if raw else escape(clean(s)),w,size,bold=bold);_,h=p.wrap(w,2000);p.drawOn(c,x,792-y-h);return h

def header(c,tag='GARDEN TO TABLE'):
 img(c,LOGO,34,20,107,60.2);c.linkURL(HOME,(34,712,141,772),relative=0)
 c.setFillColor(G);c.setFont('BodyBold',11);c.drawRightString(578,749,tag)
 c.setFont('Body',8);c.drawRightString(578,734,'PERENNIAL HOME & GARDENS')
 c.setStrokeColor(GOLD);c.setLineWidth(.65);c.line(34,699,578,699)
 c.setFillColor(G)
 for x,dy in [(296,0),(303,3),(310,0)]:
  c.saveState();c.translate(x,699+dy);c.rotate(30);c.ellipse(-4,-1.5,4,1.5,fill=1,stroke=0);c.restoreState()
def footer(c,label='FOREVER RECIPE COLLECTION',page=None):
 c.setStrokeColor(GOLD);c.setLineWidth(.5);c.line(34,30,578,30)
 c.setFont('Body',8);c.setFillColor(G);c.drawString(34,17,'PerennialHomeAndGardens.com/recipes')
 c.linkURL(RECIPES,(34,12,250,27),relative=0)
 c.drawRightString(578,17,label+(f'  |  {page}' if page else ''))
def title(c,s,top=108,size=21,w=544):
 p=Paragraph(escape(clean(s)),ParagraphStyle('title',fontName='Display',fontSize=size,leading=size*1.17,textColor=G));_,h=p.wrap(w,300);p.drawOn(c,34,792-top-h);return top+h
MAN=[]
def recipe_pdf(r):
 folder=ROOT;folder.mkdir(parents=True,exist_ok=True)
 dest=folder/(r['id']+'.pdf')
 c=canvas.Canvas(str(dest),pagesize=(612,792));c.setTitle(r['title']);c.setAuthor('Perennial Home & Gardens')
 header(c);y=title(c,r['title']);y+=10
 y+=text(c,f"{r.get('yieldLabel', '4 SERVINGS')}   |   {r.get('timeLabel') or str(r['time']) + ' MINUTES'}   |   {section(r).upper()}",34,y,544,9);top=y+12
 rows=[]
 for i,s in enumerate(r['steps'],1):
  p=para(f'<b>{i}.</b> '+escape(clean(s)),240,9.5);_,h=p.wrap(240,2000);rows.append((p,max(48,h)))
 need=sum(h+8 for p,h in rows)+30
 hw=min(322,(740-top-need)*1.5)
 hw=max(225,hw)
 start=top+hw*2/3+15
 # ingredients and images always retain their proportions
 img(c,imagepath(r,'hero'),34,top,hw,hw*2/3)
 img(c,imagepath(r,'ingredient'),374,top,204,136)
 yr=top+148;yr+=text(c,'Ingredients',374,yr,204,13,True)+9
 for row in r['ingredients']:
  yr+=text(c,'• '+ingredient(row),374,yr,204,9.7)+3.3
 if r.get('variation'):
  yr+=8;yr+=text(c,'Make it your own',374,yr,204,10.5,True)+5
  yr+=text(c,r['variation'],374,yr,204,8.5)
 if r.get('credit'):
  yr+=12;yr+=text(c,r['credit'],374,yr,204,8)
 # use one page when all text fits at a readable size; otherwise keep steps intact on page 2
 pages=1
 if start+need>746 or yr>746:
  if yr>746:raise RuntimeError('Ingredient overflow '+r['id'])
  text(c,'Start Cooking continues on the next page →',34,top+hw*2/3+20,322,10,True)
  footer(c,page=1);c.showPage();pages=2;header(c);start=111
  start+=text(c,r['title'],34,start,544,15,True)+10
 text(c,'Start Cooking',34,start,322,13,True);ys=start+27
 for i,(p,h) in enumerate(rows,1):
  if ys+h>747:raise RuntimeError('Step overflow '+r['id'])
  img(c,imagepath(r,'step',i),34,ys,72,48);p.drawOn(c,116,792-ys-p.wrap(240,2000)[1]);ys+=h+8
 footer(c,page=pages if pages>1 else None);c.save()
 MAN.append({'id':r['id'],'title':r['title'],'section':section(r),'pdf':str(dest.relative_to(ROOT)),'pages':pages,'ingredients':len(r['ingredients']),'steps':len(r['steps']),'bottoms':[round(yr,1),round(ys,1)]})
 return dest

if __name__=='__main__':
 selected=[r for r in CAT if not ARGS.recipe or r['id']==ARGS.recipe]
 if not selected:raise SystemExit('Unknown recipe ID: '+str(ARGS.recipe))
 for r in selected:
  required=[imagepath(r,'hero'),imagepath(r,'ingredient')]+[imagepath(r,'step',i) for i in range(1,len(r['steps'])+1)]
  for path in required:
   if not path.is_file():raise SystemExit('Missing recipe image: '+str(path))
  print(recipe_pdf(r))
 print('Created '+str(len(MAN))+' illustrated recipe PDF(s).')


