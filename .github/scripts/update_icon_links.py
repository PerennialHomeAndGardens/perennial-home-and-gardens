"""Use the same versioned app artwork on every HTML page; preserve app identity."""
from pathlib import Path
import os,re,json,hashlib
ROOT=Path('.')
# The loader and shared interactions must change URL together for returning visitors.
assets = ('install.js', 'site-experience.js', 'site-footer.css', 'footer.html')
version = hashlib.sha256(b''.join((ROOT/'app-assets'/name).read_bytes() for name in assets)).hexdigest()[:12]
navigation_version = hashlib.sha256((ROOT/'app-assets/app-navigation.js').read_bytes()).hexdigest()[:12]
navigation_style_version = hashlib.sha256((ROOT/'app-assets/app-navigation.css').read_bytes()).hexdigest()[:12]
footer = (ROOT/'app-assets/footer.html').read_text().strip()
old_footer = re.compile(
    r'<footer\b(?=[^>]*(?:class=["\'][^"\']*\b(?:phg-footer|hp-footer)\b|data-phg-site-footer))[^>]*>.*?</footer>',
    re.I | re.S,
)
special_footer = re.compile(
    r'<footer\b[^>]*(?:class=["\'][^"\']*\b(?:map-footer|status)\b|data-phg-footer-specialized)',
    re.I,
)
standardized = 0
for page in ROOT.rglob('*.html'):
 value=page.read_text()
 value=re.sub(r'(<script\b[^>]*\bsrc=["\'][^"\']*app-assets/install\.js)(?:\?[^"\']*)?(["\'])',lambda m:m[1]+'?v='+version+m[2],value,flags=re.I)
 value=re.sub(r'(<script\b[^>]*\bsrc=["\'][^"\']*app-assets/app-navigation\.js)(?:\?[^"\']*)?(["\'])',lambda m:m[1]+'?v='+navigation_version+m[2],value,flags=re.I)
 value=re.sub(r'(<link\b[^>]*\bhref=["\'][^"\']*app-assets/app-navigation\.css)(?:\?[^"\']*)?(["\'])',lambda m:m[1]+'?v='+navigation_style_version+m[2],value,flags=re.I)
 def remove_icon(match):
  tag=match[0]
  rel=re.search(r'\brel\s*=\s*["\']([^"\']+)',tag,re.I)
  if rel and any(x in rel[1].lower().split() for x in ['icon','apple-touch-icon','apple-touch-icon-precomposed']):return ''
  return tag
 value=re.sub(r'<link\b[^>]*>',remove_icon,value,flags=re.I)
 prefix=os.path.relpath(ROOT/'app-assets',page.parent).replace(os.sep,'/')
 links=f'<link rel="icon" type="image/png" sizes="64x64" href="{prefix}/icon-64-large-20261015.png">\n<link rel="apple-touch-icon" sizes="180x180" href="{prefix}/icon-180-large-20261015.png">'
 site_page = page.parts[0] not in ('.github', 'app-assets', 'qa')
 if site_page and 'app-assets/install.js' in value and not special_footer.search(value):
  value, replaced = old_footer.subn(lambda _: footer, value, count=1)
  if not replaced:
   value, replaced = re.subn(r'</main>', lambda m: m[0]+'\n'+footer, value, count=1, flags=re.I)
  if replaced:
   stylesheet = f'<link id="phg-site-footer-css" rel="stylesheet" href="/app-assets/site-footer.css?v={version}">'
   value = re.sub(r'\s*<link\b[^>]*id=["\']phg-site-footer-css["\'][^>]*>', '', value, flags=re.I)
   links = stylesheet + '\n' + links
   standardized += 1
 value=re.sub(r'\s*</head>',lambda _: '\n'+links+'\n</head>',value,count=1)
 page.write_text(value)
print(f'Versioned app/favicons applied and {standardized} site footers standardized')
