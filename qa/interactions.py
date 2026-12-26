from playwright.sync_api import sync_playwright
from browser import launch
from pathlib import Path
app=Path.cwd()/'qa/Chalkpath.app/Contents/Resources/index.html'
with sync_playwright() as pw:
 b=launch(pw)
 p=b.new_page(viewport={'width':1440,'height':900})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(3000)
 p.goto(app.as_uri())
 js=p.evaluate; key=p.keyboard.press
 def snap(n,sel=None):
  p.wait_for_timeout(325)
  (p.locator(sel) if sel else p).screenshot(path='qa/'+n+'.png')
 def scrub(t):
  js("v=>{let el=document.getElementById('seek');el.value=v;el.dispatchEvent(new Event('input'))}",t)
 key('g');p.wait_for_timeout(700)
 snap('motion-full')
 for kind in ['flow','arch','sequence','data']:
  p.click('[data-book='+kind+']')
  scrub(1000);snap('g-'+kind,'#diagramGuide')
  if kind=='flow':
   scrub(340);snap('paused','#sample')
   p.click('#samplePlay')
   p.wait_for_timeout(125);p.click('#samplePlay')
   assert js('Number($("seek").value)')>340
  print(kind,js("[$('diagramGuide').clientHeight,$('diagramGuide').scrollHeight]"))
 assert js('scene.items.length')==0
 key('Escape')
 for kind,typ in [('arch','person'),('arch','database'),('flow','input'),('sequence','lifeline'),('sequence','reply'),('sequence','activation'),('data','entity'),('data','relation')]:
  key('g');p.click('[data-book='+kind+']');p.click('#stencil [data-type='+typ+']')
  p.mouse.move(315,330);p.mouse.down();p.mouse.move(510,490,steps=5);p.mouse.up()
  assert js('scene.items.at(-1).type')==typ
  assert js('mode==="select"')
  key('Meta+z')
  assert js('scene.items.length===0')
 print('Insertion & undo passed')
 key('b');js('window.original=JSON.stringify(scene)');key('y');p.wait_for_timeout(200)
 assert js('!!actor.preview')
 key('y');assert js('!actor&&JSON.stringify(scene)===original')
 key('g');p.click('[data-book=flow]');p.click('#tryExample')
 assert js('!!actor')
 key('Escape')
 assert js('scene.items.length===11')
 snap('new-flow')
 key('Meta+z');assert js('scene.items.length===0')
 key('Meta+Shift+z');assert js('scene.items.length===11')
 p.click('[role=tab] >> nth=0');assert js('JSON.stringify(scene)===original')
 for i in range(6):
  key('r');key('f');key('r');key('0')
 p.wait_for_timeout(420)
 assert js('!actor&&$("reader").hidden&&scene.view.z===1')
 js("""()=>{for(let i=0;i<14;i++){diagrams.open();document.getElementById('closeGuide').click()}}""")
 p.set_viewport_size({'width':640,'height':520});key('g');scrub(1000);snap('g-small')
 key('Escape');p.emulate_media(reduced_motion='reduce')
 key('g');p.wait_for_timeout(150)
 assert js("Number($('seek').value)===1000")
 key('Escape');key('y');assert js('actor===null')
 print('Reduced motion, reader, tabs, replay and new example pass')
 print('errors',errors)
 assert not errors,errors
 b.close()
