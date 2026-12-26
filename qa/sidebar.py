"""Exercise the sidebar in a separate library without touching the open Mac session."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import launch,SHELF
import os

app=Path(os.getenv('CHALKPATH_APP',Path.home()/'Applications/Chalkpath.app'))/'Contents/Resources/index.html'
with sync_playwright() as pw:
 b=launch(pw)
 p=b.new_page(viewport={'width':1920,'height':1080},reduced_motion='reduce')
 p.set_default_timeout(3000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script(SHELF+"""window.webkit={messageHandlers:{studio:{postMessage(m){
  if(m.op==='ready')setTimeout(()=>surface.start(JSON.parse(shelf.getItem('sidebar'))),1)
  if(m.op==='save'){shelf.setItem('sidebar',m.doc);setTimeout(()=>library.saved(m.serial,true),1)}
 }}}}""")
 p.goto(app.as_uri())
 js=p.evaluate
 def ready():p.wait_for_function('()=>window.surface&&loaded')
 def new(name,kind):js('m=>library.remote(m)',dict(op='new',name=name,kind=kind))
 def active():return p.text_content('.lip.active .name')
 def names():return p.locator('.lip .name').all_text_contents()
 def stroke():
  rect=p.locator('#paper').bounding_box()
  left,top=rect['x'],rect['y']
  p.click('#pen')
  p.mouse.move(left+180,top+365);p.mouse.down();p.mouse.move(left+278,top+420,steps=6);p.mouse.up()
  assert js('screenXY(scene.items.at(-1).points[0])')==[180,365]
  assert js('screenXY(scene.items.at(-1).points.at(-1))')==[278,420]
  js('([x,y])=>surface.zoom(1.25,x,y)',[left+180,top+365])
  assert js('screenXY(scene.items.at(-1).points[0])')==[180,365]
  z=js('scene.view.z')
  js('surface.zoom(2,15,365)')
  for y in (top-1,top+rect['height']):
   js('([x,y])=>surface.zoom(2,x,y)',[left+180,y])
  assert js('scene.view.z')==z
  p.keyboard.press('h')
  p.mouse.move(left+120,top+90);p.mouse.down();p.mouse.move(left+146,top+112);p.mouse.up()
  assert js('screenXY(scene.items.at(-1).points[0])')==[206,387]
 ready()
 p.click('#typeCards [data-kind=free]')
 new('Walkthrough','arch');new('Access','security')
 assert p.locator('#tabs').get_attribute('aria-orientation')=='vertical'
 assert p.locator('#paper').bounding_box()['x']==p.locator('#tabRail').bounding_box()['width']
 stroke()
 items=js('scene.items')
 p.click('.lip:nth-child(2) .tabIcon')
 assert p.locator('#tabSwatches button').count()==12
 p.click('#tabSwatches [title=Teal]')
 assert active()=='Access' and js('scene.items')==items
 assert p.locator('.lip:nth-child(2) .tabIcon').get_attribute('title').endswith('Teal')
 p.click('.lip.active .tabBody',button='right')
 p.keyboard.press('Escape')
 assert not p.is_visible('#tabPicker')
 p.click('#chooseTint');p.click('#tabSwatches [title=Gold]')
 assert js('scene.items')==items
 p.focus('.lip.active .tabBody')
 p.keyboard.press('Alt+ArrowUp');assert names()[1]=='Access'
 p.keyboard.press('End');assert active()=='Walkthrough'
 p.keyboard.press('Home');assert active()==names()[0]
 p.drag_and_drop('.lip:nth-child(3) .tabBody','.lip:first-child .tabBody',target_position={'x':80,'y':4})
 assert names()[0]=='Walkthrough',names()
 p.click('.lip:has-text("Access") .tabBody')
 assert js('scene.items')==items
 p.click('#foldTabs')
 assert p.locator('#paper').bounding_box()['x']==60
 stroke()
 saved=names()
 p.reload();ready()
 assert names()==saved and active()=='Access' and js('scene.items.length')==2
 assert p.locator('#paper').bounding_box()['x']==60
 assert p.locator('.lip.active .tabIcon').get_attribute('title').endswith('Gold')
 p.click('.lip:first-child .tabBody')
 assert active()=='Walkthrough'
 p.click('#foldTabs')
 p.click('#tabTitle');p.click('#autoTint')
 assert p.locator('.lip.active .tabIcon').get_attribute('title').endswith('Violet')
 for i in range(26):new(f'Step {i}','sequence')
 p.wait_for_timeout(150)
 assert js("$('tabs').scrollTop>0")
 p.focus('.lip.active .tabBody');p.keyboard.press('Home')
 assert js("$('tabs').scrollTop<8")
 p.set_viewport_size({'width':600,'height':810})
 p.click('.lip:nth-child(2) .tabBody')
 assert js("document.body.classList.contains('foldTabs')")
 assert not errors,errors
 print('PASS sidebar geometry, ink and zoom, color, reset, keyboard and drag reorder, persistence, scroll and compact tabs')
 b.close()
