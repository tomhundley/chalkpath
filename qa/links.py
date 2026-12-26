"""Exercise pointer gestures against two saved drawings, including one initially closed."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
from browser import launch
app=Path(os.environ['CHALKPATH_APP'])/'Contents/Resources/index.html'
with sync_playwright() as pw:
 b=launch(pw)
 p=b.new_page(viewport={'width':1440,'height':900})
 p.set_default_timeout(5000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script("""window.opened=[]
 window.webkit={messageHandlers:{studio:{postMessage(m){
 if(m.op==='ready')setTimeout(()=>{
  const mark=(id,y,text)=>({id,type:'box',text,x:170,y,w:360,h:82,size:24,width:2,color:'#21509c'})
  const page=(id,name,items)=>({id,name,updated:1,doc:{items,version:1,undo:[],redo:[],view:{x:0,y:0,z:1}}})
  const tabs=['a'],active='a',version=2
  const drawings=[page('a','Overview',[mark('out',100,'Details'),mark('ordinary',210,'Plain box'),mark('web',320,'Source'),
   {...mark('label',470,'Details'),'type':'text',x:340},
   {id:'ink',type:'stroke',points:[[338,480],[351,461]],width:3,color:'#21509c'}]),page('b','Details',[mark('back',100,'Overview')])]
  surface.start(JSON.parse(localStorage.getItem('book'))||{version,active,tabs,drawings})
 },10)
 if(m.op==='save'){localStorage.setItem('book',m.doc);setTimeout(()=>library.saved(m.serial,true),5)}
 if(m.op==='reference')opened.push(m.url)
 }}}}""")
 def req(op='status',**kw):return p.evaluate('m=>surface.request(m)',dict(op=op,**kw))
 def point(mark):
  return p.evaluate("""id=>{motion.settle();const b=bounds(get(id)),v=scene.view,r=paper.getBoundingClientRect()
   return [r.left+v.x+(b.x+b.w/2)*v.z,r.top+v.y+(b.y+b.h/2)*v.z]}""",mark)
 def check(key):
  s=req()
  assert s['drawing']['id']==key and s['mode']=='select' and p.locator('#select').get_attribute('aria-pressed')=='true',s
 def links(d,**targets):return req('targets',drawingId=d,targets=targets)
 p.goto(app.resolve().as_uri())
 p.wait_for_function('()=>window.surface&&loaded')
 assert 'error' in links('b',out={'drawing':'a'})
 for bad in [{'drawing':'a'},{'drawing':'missing'},{'url':'file:///tmp/a'},{'url':'https://user@example.org'},{'url':'javascript:alert(1)'}]:
  assert 'error' in links('a',out={'drawing':'b'},ordinary=bad)
 assert 'error' in links('a',ink={'drawing':'b'})
 assert req()['undo']==0
 assert links('a',out={'drawing':'b'},label={'drawing':'b'},web={'url':'https://example.org/guide'})=={'changed':3}
 p.click('#select')
 p.mouse.move(*point('ordinary'))
 assert p.evaluate("paper.style.cursor")=='move'
 p.mouse.move(*point('out'))
 assert p.evaluate("paper.style.cursor")=='pointer' and 'Details' in p.evaluate('paper.title')
 def pixels():
  return p.evaluate('()=>{render();return paper.toDataURL()}')
 for theme in ['light','dark']:
  p.evaluate("theme=>prefs.set({theme,whiteBoard:false})",theme)
  p.mouse.move(*point('ordinary'))
  plain=pixels()
  exported=req('image')
  p.mouse.move(*point('out'))
  assert p.evaluate('hoveredLink?.id')=='out' and pixels()!=plain
  assert req('image')==exported
  if os.getenv('GLOW_SCREENSHOT'):p.screenshot(path=os.environ['GLOW_SCREENSHOT']+theme+'.png')
  p.mouse.move(1,1)
  assert p.evaluate('hoveredLink===null') and pixels()==plain
  p.mouse.move(*point('label'))
  assert p.evaluate('hoveredLink?.id')=='label' and pixels()!=plain
 p.mouse.move(*point('out'))
 p.wait_for_timeout(200)
 if os.getenv('LINKS_SCREENSHOT'):p.screenshot(path=os.environ['LINKS_SCREENSHOT'])
 p.mouse.click(*point('out'))
 check('b')
 assert p.evaluate('hoveredLink===null')
 assert links('b',back={'drawing':'a'})=={'changed':1}
 p.mouse.click(*point('back'))
 check('a')
 p.mouse.click(*point('web'))
 assert p.evaluate('opened')==['https://example.org/guide']
 p.keyboard.down('Shift')
 p.mouse.click(*point('out'))
 p.keyboard.up('Shift')
 assert req()['selected']=='out'
 x,y=point('out')
 p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+24,y);p.mouse.up()
 check('a')
 assert abs(point('out')[0]-x-24)<1
 p.reload()
 p.wait_for_function('()=>window.surface&&loaded')
 p.click('#select')
 p.mouse.click(*point('label'))
 check('b')
 req('switch',id='a')
 check('a')
 # The upper half of the badge is above the box border and must also be clickable.
 x,y=point('out')
 p.mouse.click(x+172,y-44)
 check('b')
 req('switch',id='a')
 assert links('a',out=None)=={'changed':1}
 p.mouse.click(*point('out'))
 assert req()['selected']=='out'
 req('undo')
 p.mouse.click(*point('out'))
 check('b')
 assert not errors,errors
 print('PASS · hover, ordinary marks, round trip, browser request, select, drag, reload, unlink and undo')
 b.close()
