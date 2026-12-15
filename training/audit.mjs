// Brand and layout audit of a generated deck (same rules as the app's PowerPoint export test):
// only colours of the manual, Arial only, the logo on every slide, nothing outside the slide and no
// picture / table overlapping another object (a picture's own frame line is allowed).
import { execFileSync } from 'node:child_process'

const BRAND_COLORS = new Set(['D81E04', '676D6F', 'AEAFAB', 'FBBA00', 'E84E0F', '791307', 'F8F6F6', '00B1EB', '00779C', '00404A', '90A3B2', 'C8D300', '689425', '163D14', '2B3035', 'FFFFFF', '000000', 'E2E2E0', 'CBCCC9', 'EFEEED', 'FBDED9', 'FFEFB8', 'E0EBCD'])

const PY = String.raw`import sys,json,re,zipfile
z=zipfile.ZipFile(sys.argv[1])
W,H=12192000,6858000
theme=z.read('ppt/theme/theme1.xml').decode()
themeFonts=dict(re.findall(r'<a:(major|minor)Font><a:latin typeface="([^"]+)"',theme))
cols=set();fonts=set();nologo=[];outside=[];overlaps=[];nonotes=[]
for n in [n for n in z.namelist() if re.match(r'ppt/(slides|slideMasters|slideLayouts|charts)/[^/]+\.xml$',n)]:
  x=z.read(n).decode()
  cols|=set(c.upper() for c in re.findall(r'srgbClr val="([0-9A-Fa-f]{6})"',x))
  for f in re.findall(r'<a:latin typeface="([^"]+)"',x):
    fonts.add(themeFonts.get('major' if f=='+mj-lt' else 'minor') if f.startswith('+m') else f)
def objs(x):
  out=[]
  for kind,body in re.findall(r'<p:(sp|pic|graphicFrame)>(.*?)</p:\1>',x,re.S):
    m=re.search(r'<a:off x="(-?\d+)" y="(-?\d+)"/><a:ext cx="(\d+)" cy="(\d+)"/>',body)
    if not m: continue
    out.append((kind,)+tuple(map(int,m.groups()))+(''.join(re.findall(r'<a:t>([^<]*)</a:t>',body))[:30],))
  return out
slides=sorted([n for n in z.namelist() if re.match(r'ppt/slides/slide\d+\.xml$',n)],key=lambda n:int(re.findall(r'\d+',n)[0]))
for n in slides:
  s=n.split('/')[-1]
  rel=z.read(n.replace('slides/','slides/_rels/')+'.rels').decode()
  layout='ppt/slideLayouts/'+re.search(r'slideLayouts/([^"]+)',rel).group(1)
  lx=z.read(layout).decode()
  if '<p:pic>' not in lx: nologo.append(s)
  if 'notesSlide' not in rel: nonotes.append(s)
  allo=[o for o in objs(lx) if o[0]=='pic']+objs(z.read(n).decode())
  for k,x0,y0,w,h,t in allo:
    if x0<0 or y0<0 or x0+w>W+1 or y0+h>H+1: outside.append(s+' '+k+':'+t)
  for i,a in enumerate(allo):
    for b in allo[i+1:]:
      if 'pic' not in (a[0],b[0]) and 'graphicFrame' not in (a[0],b[0]): continue
      if a[1:5]==b[1:5] and {a[0],b[0]}=={'pic','sp'}: continue
      ix=min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1]); iy=min(a[2]+a[4],b[2]+b[4])-max(a[2],b[2])
      if ix>9144 and iy>9144: overlaps.append(s+' '+a[0]+':'+a[5]+' x '+b[0]+':'+b[5])
print(json.dumps({'slides':len(slides),'colors':sorted(cols),'fonts':sorted(fonts),'nologo':nologo,'nonotes':nonotes,'outside':outside,'overlaps':overlaps}))`

export function deckAudit(file) {
  const r = JSON.parse(execFileSync('python3', ['-I', '-c', PY, file], { encoding: 'utf8' }))
  const problems = [
    ...r.colors.filter((c) => !BRAND_COLORS.has(c)).map((c) => `colour outside the manual: ${c}`),
    ...r.fonts.filter((f) => f !== 'Arial').map((f) => `font: ${f}`),
    ...r.nologo.map((s) => `no logo: ${s}`),
    ...r.nonotes.map((s) => `no speaker notes: ${s}`),
    ...r.outside.map((s) => `outside the slide: ${s}`),
    ...r.overlaps.map((s) => `overlap: ${s}`),
  ]
  return { slides: r.slides, problems }
}
