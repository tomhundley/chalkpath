from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import launch
from PIL import Image
app=Path.cwd()/'qa/Chalkpath.app/Contents/Resources/index.html'
with sync_playwright() as pw:
 b=launch(pw)
 p=b.new_page(viewport={'width':1920,'height':1999},reduced_motion='no-preference')
 errors=[]
 p.on("pageerror",lambda e:errors.append(str(e)))
 p.goto(app.as_uri())
 js=p.evaluate
 def wait(code,timeout=30000):
  for i in range(timeout//50):
   if js(code):return
   p.wait_for_timeout(50)
  raise AssertionError((code,errors))
 def snap(page,n):
  path='qa/'+n+'.png'
  page.screenshot(path=path)
  i=Image.open(path);i.thumbnail((950,944));i.save('qa/'+n+'-s.png')
 p.click('#startWalk');p.click('#beginWalk')
 wait('actor?.walk && actor.time>250')
 p.click('#pauseWalk')
 t=js('actor.time')
 p.wait_for_timeout(300);assert js('actor.time')==t
 p.click('#walkSpeed');p.click('#walkSpeed')
 p.click('#pauseWalk')
 wait('scene.story.entries.length===1 && library.info().kind==="flow"')
 wait('scene.story.entries.length===1 && library.info().kind==="security"')
 snap(p,'movie')
 wait('scene.story.entries.length===2 && library.info().kind==="arch"',timeout=47000)
 snap(p,'arch')
 wait('document.querySelector("#walkStatus").textContent==="Decision log"')
 assert js('library.group(scene.story.id).reduce((s,d)=>s+d.doc.story.entries.length,0)')==9
 h=js('reader.handoff()')
 q=b.new_page(viewport={'width':1180,'height':1250})
 q.set_content(h)
 assert q.locator("img").count()==4 and q.evaluate('[...document.images].every(i=>i.complete&&i.naturalWidth>50)')
 assert q.evaluate('[...document.links].every(a=>document.getElementById(a.hash.slice(1)))')
 snap(q,'review')
 assert not errors,errors
 print('Native speed motion activated and paused, played through 9 steps, 4 diagrams exported, all links intact')
 b.close()
