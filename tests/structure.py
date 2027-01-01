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
   has('Spanning the length · 3700 mm')
   assert not p.locator('#picks,#assembly,#use').count()
   p.click('#flip');has('Spanning the width · 4000 mm')
   assert p.input_value('#span')=='3700'
   p.click('#flip');has('2 × 8 in')
   assert "480" not in p.inner_text('#centres')
   assert p.locator('#rows tr').count()<=6
   p.locator('#rows button').first.focus()
   p.keyboard.press('Enter')
   p.click('#more');has('4007');has('3734')
   assert p.get_by_role('button',name='View 45 × 220 C16 at 600 centres',exact=True).locator('xpath=../..').locator('td').last.inner_text()=='3734'
   def spans():return [int(t) for t in p.locator('#rows td:last-child').all_text_contents()]
   assert all(3700<=x<=4255 for x in spans())
   p.click('[data-sort=max]');assert spans()==sorted(spans(),reverse=True)
   p.click('#filters summary');sel('thick',2);sel('filterGrade',1);sel('pitch',1)
   assert spans()==[4087],spans()
   p.click('#reset')
   fill('span',3600);fill('width',4055)
   p.click('#more')
   p.get_by_role('button',name='View 45 × 195 C16 at 450 centres',exact=True).click()
   has('405.5 mm centres')
   chosen=p.inner_text('#reading')
   p.click('[data-sort=c]');p.click('#more')
   assert chosen==p.inner_text('#reading')
   fill('span',3700);has('4007 mm')
   has('Lowest listed grade at 400 mm centres · C16')
   fill('span',4008);has('Lowest listed grade at 400 mm centres · C24')
   fill('span','');has('Check the span')
   fill('span',1000);assert spans()==[]
   fill('span',3700);fill('depth',100);has('No listed');fill('depth','')
   p.click('#advanced summary');sel('layers',2);fill('live',2);has('Outside')
   sel('room',1);has('3832')
   sel('room',0);fill('span',3000);sel('system',1);has('3090 mm engineering span');assert 3369 in spans()
   fill('bearing',100);assert 3359 in spans()
   fill('bearing',90);sel('room',1);assert 3337 in spans()
   assert p.locator('#room option').nth(2).evaluate('o=>o.disabled');sel('system',0);sel('room',2)
   sel('room',3);assert 3080 in spans(),spans()
   sel('room',0);fill('span',3700)
   sel('system',2);has('4160')
  else:
   sel('scope',1);has('Minimum length · 2100 mm')
   fill('height',600);sel('masonry',1);has('Concrete lintel · 65 mm deep')
   fill('opening',901);sel('scope',1);fill('height',400);sel('masonry',1)
   has('Allow 225 mm each side')
   fill('opening',1800);sel('scope',1);sel('method',2)
   for w in [320,1300]:
    p.set_viewport_size(dict(width=w,height=720))
    fill('working',3.5)
    has('Stressline R15A');has('Box steel')
    assert p.locator('.profile svg:visible').count()==2
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert 'Catnic' in p.inner_text('#output') and '100 × 100' not in p.inner_text('#output')
    assert not p.locator('#alternatives').evaluate('el=>el.open')
    assert p.locator('.candidate:visible').count()==2
    y=p.evaluate('scrollY')
    p.keyboard.press('Enter')
    p.wait_for_timeout(150)
    assert y==p.evaluate('scrollY') and p.evaluate('document.activeElement.id')=='working'
   fill('working',19);has('Steel lintel · 143 mm deep');has('R22A')
   p.click('#limits summary');sel('material',2);has('BSD1002100')
   fill('working',19.01);has('No standard steel')
   sel('scope',2);fill('working',3.78);has('140 × 65');has('BSD1402100');fill('working',3.79);has('Stressline R15');assert '140 × 65' not in p.inner_text('#output')
   sel('scope',3);has('215 × 65');fill('working',10);has('R22');fill('working',13);has('RW22')
   sel('scope',4);fill('working',18);fill('outer',2.5);has('CG90/100');has('Cavity steel')
   fill('outer',2.49);has('outside that range');has('UB ');has('UC ')
   fill('outer',5);fill('cavity',120);has('CG110/100')
   fill('cavity',150);has('CG150/100');fill('cavity',130);has('Listed Catnic')
   fill('cavity',100);fill('working',20.01);has('No standard lintel')
   fill('opening',3000);assert p.input_value('#scope')=='cavity'
   sel('method',0);sel('masonry',5);fill('height',2400);has('3.4 kN/m²');has('UB ')
   sel('type',1);has('UB ')
   sel('method',1);sel('sides',1);fill('first',4000)
   p.click('#output summary');has('12.66 kN/m')
   assert not p.locator('#internalOnly').is_visible()
   sel('method',3);fill('line',1000);has('Beyond the listed beam range')

   sel('method',4);fill('roofRun',4000);has('UB ');p.click('#output summary');has('2.7 kN/m')
   sel('method',5);fill('feedSpan',4000);fill('feedLeft',3000);fill('feedRight',0);has('Incoming reaction 7.36 kN')
   sel('feed',1);fill('feedLoad',5);has('Incoming reaction 10 kN')
   sel('position',1);fill('offset',3001);has('Place the incoming');fill('offset',1000);has('UB ')
   sel('feed',2);fill('reaction',10);has('Incoming reaction 10 kN')
   p.set_viewport_size(dict(width=320,height=700));assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
   sel('type',0);sel('scope',1);fill('opening',1800);sel('method',4);fill('roofRun',4000);has('BSD100');p.set_viewport_size(dict(width=1300,height=900))
   sel('type',0);fill('opening',1801);sel('scope',1);sel('method',2);fill('working',19.01);has('BSD1002250')
   sel('reverse',1);sel('stock',21);sel('scope',1);sel('method',2);fill('working',19.01);has('4500 mm');has('27 kN')
   sel('reverse',0);sel('material',0);fill('opening',1800);sel('scope',1);sel('method',1)
   has('2.25 kN/m²')
   sel('sides',1);sel('masonry',7);sel('floorType',1)
   for k,v in [('height',2000),('weight',2),('area',2),('first',2000)]:fill(k,v)
   has('10.8 kN');has('Stressline R15A')
   sel('sides',2);assert not p.locator('.candidate').count()
   fill('second',1000);has('12.6 kN')
   sel('sides',1);has('10.8 kN')
   fill('bearing',200);has('2400 mm long')
   fill('high',100);has('No listed lintel fit');fill('bearing',100);has('minimum bearing')
   sel('type',2);fill('length',4000);fill('load',8);has('1,142.86');has('16 kNm');has('1,356')
   sel('solve',1);fill('inertia',1200);has('10.58');sel('ub',3);has('9.36')
   sel('solve',2);has('Span at target');sel('solve',3);has('Line load at target')
  p.emulate_media(media='print');has('Indicative design only');p.emulate_media(media='screen')
 assert not errors,errors
