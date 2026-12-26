from playwright.sync_api import sync_playwright
from browser import launch
from pathlib import Path
import os
app=Path(os.getenv('CHALKPATH_APP',Path.home()/'Applications/Chalkpath.app'))/'Contents/Resources/index.html'
with sync_playwright() as pw:
 b=launch(pw)
 page=b.new_page(viewport={'width':1920,'height':2098})
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.add_init_script("""window.webkit={messageHandlers:{studio:{postMessage(m){if(m.op==='ready')setTimeout(()=>surface.start(JSON.parse(localStorage.getItem("test")||"null")),1); if(m.op==='save')localStorage.setItem("test",m.doc)}}}}""")
 page.goto(app.as_uri())
 page.wait_for_function('()=>window.surface&&loaded')
 page.click('#typeCards [data-kind=free]')
 def req(op,**kwargs):return page.evaluate('m=>surface.request(m)',dict(op=op,**kwargs))
 page.evaluate("""window.animation=surface.request({op:'draw',items:[{type:'box',x:400,y:340,w:320,h:124,text:'One box'}]});void 0""")
 page.wait_for_timeout(160)
 x=page.locator('#paper').bounding_box()['x']+230
 page.mouse.move(x,430);page.mouse.down();page.mouse.move(x+48,490,steps=6);page.mouse.up()
 assert page.evaluate('!!actor')
 box=page.evaluate('window.animation')['added'][0]
 assert req('status')['count']==2
 assert req('read',passage='4.2')['passage']==44
 assert req('read',passage=45)['passage']==45
 assert req('link',id=box)['linked']=='P045'
 assert 'error' in req('review',passage=46,flag='met',note='sample')
 assert 'error' in req('review',passage=45,flag='met',note='')
 assert req('review',passage=45,flag='partial',note='Decision pending')['recorded']=='P045'
 page.reload();page.wait_for_function('()=>window.surface&&loaded')
 assert req('status')['count']==2
 r=req('read',show=True)
 assert r['linked']==[box] and r['passage']==45 and r['review']==dict(flag='partial',note='Decision pending'),r
 assert page.evaluate('reader.handoff().includes("Assumption")')
 assert req('status')['items'][1]['decision']=='inferred'
 req('undo')
 assert req('read')['linked']==[]
 req('redo')
 assert req('read')['linked']==[box]
 assert not errors,errors
 print('PASS concurrent mouse and remote ink, review guards, persistence, provenance, links, undo and redo')
 b.close()
