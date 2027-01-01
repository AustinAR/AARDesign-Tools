# Run with a local build served at port 8080 and Python Playwright installed.
# python tests/structure.py http://localhost:8080
from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch()
 p=b.new_page()
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 def sel(id,i):p.select_option('#'+id,index=i)
 def fill(id,v):p.fill('#'+id,str(v))
 def has(t):
  assert t in p.inner_text('main'),(t,p.inner_text('main')[:550])
 for page in ['','joist-calculator','beam-lintel-calculator']:
  p.goto(sys.argv[1].rstrip('/')+'/'+(page+'/' if page else ''),wait_until='domcontentloaded')
  print(p.title(),flush=True)
  p.evaluate("document.querySelector('#aar-stats')?.remove()")
  for w,h in [(320,660),(720,360),(820,1050),(1300,1050)]:
   p.set_viewport_size(dict(width=w,height=h))
   sel('theme',2 if w==820 else 1)
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
  if not page:
   has('Joist calculator')
   continue
  has('Indicative design only')
  if page.startswith('j'):
   has('4007');has('3734')
   p.locator('#rows button').first.focus()
   p.keyboard.press('Enter')
   for i in [1,2,0]:sel('camera',i)
   sel('mode',3);has('C16');fill('span',4008);has('Lowest listed grade · C24')
   sel('mode',2);has('4262')
   sel('mode',1);has('3338')
   sel('mode',0);fill('span','');has('Check the value')
   fill('span',3700);fill('depth',100);has('No listed');fill('depth','')
   sel('room',3);fill('live',2);has('Outside')
   sel('system',1);has('4024');sel('room',1);has('4012')
   sel('system',2);has('4740');has('4160')
  else:
   has('1,142.86');has('16 kNm');has('1356')
   sel('solve',1);has('10.58');sel('ub',3);has('9.36')
   sel('solve',2);has('Span at target');sel('solve',3);has('Line load at target')
   sel('type',1);fill('working',19);has('BSD1002100');has('Within listed')
   fill('working',19.01);has('Exceeds');fill('opening',1801);has('BSD1002250')
   sel('reverse',1);sel('stock',21);has('4500 mm');has('27 kN')
  p.emulate_media(media='print');has('Indicative design only');p.emulate_media(media='screen')
 assert not errors,errors
