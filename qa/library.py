from playwright.sync_api import sync_playwright
from browser import launch,SHELF
from pathlib import Path
import os
app=Path(os.getenv('CHALKPATH_APP',Path.home()/'Applications/Chalkpath.app'))/'Contents/Resources/index.html'
with sync_playwright() as pw:
 b=launch(pw)
 p=b.new_page(viewport={'width':1440,'height':900})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(3500)
 p.add_init_script(SHELF+"""window.webkit={messageHandlers:{studio:{postMessage(m){
 if(m.op==='ready')setTimeout(()=>{
   const mark={type:'box',color:'#244eca',id:'old',x:310,y:270,w:480,h:142,width:4,text:'Place in line',size:32,links:['P042-'+passages[41].key,'P060-'+passages[59].key],by:'assistant',decision:'inferred'}
   const legacy={version:1,items:[mark],view:{x:0,y:0,z:1},undo:[],redo:[],passage:41}
   surface.start(JSON.parse(shelf.getItem('test'))||legacy)
 },5)
 if(m.op==='save'){
   if(!window.fail)shelf.setItem('test',m.doc)
   setTimeout(()=>library.saved(m.serial,!window.fail),5)
 }
 if(m.op==='export')window.exported=m.png.length
 }}}}""")
 def ready():p.wait_for_function('()=>window.surface&&loaded')
 def req(op='status',**kw):return p.evaluate('m=>surface.request(m)',dict(op=op,**kw))
 def snap(name):
  p.wait_for_timeout(180);p.screenshot(path='qa/'+name+'.png')
 def act(n):
  p.click('#more');p.click('button[data-action="'+n+'"]')
 def name(n):
  p.fill('#fileName',n);p.press('#fileName','Enter')
 def reload():
  p.reload();ready()
 p.goto(app.as_uri());ready()
 assert req()['count']==1 and req()['readerOpen'] and req()['selected']=='old'
 first=req()['drawing']
 assert first['name']=='Place in line'
 assert req('read')['passage']==42 and len(req()['items'][0]['links'])==2
 p.fill('#proof','Keep this question with the first drawing.')
 p.click('#flag-partial')
 p.click('#create');p.click('#typeCards [data-kind=free]')
 assert req()['count']==0 and not req()['readerOpen'] and req()['undo']==0
 assert 'error' in req('draw',drawingId=first['id'],items=[dict(type='box',x=0,y=0,w=20,h=20)])
 p.mouse.move(580,420)
 p.keyboard.press('b');p.keyboard.press('t');p.keyboard.type('Pickup shelf');p.keyboard.press('Enter')
 p.click('#save');name('Place in line')
 assert p.is_visible('#nameError') and req()['count']==1
 name('Pickup options')
 p.wait_for_function("()=>document.getElementById('saved').textContent==='Saved'")
 p.dblclick('#tabs [aria-selected=true]');name('Closed days')
 second=req()['drawing']
 assert second['name']=='Closed days'
 p.keyboard.press('Meta+Shift+s');name('Desk options')
 assert req()['count']==1 and req()['drawing']['name']=='Desk options'
 p.click('#undo');assert req()['items'][0]['text']==''
 p.click('#tabs [role=tab]:has-text("Closed days")')
 assert req()['items'][0]['text']=='Pickup shelf'
 p.keyboard.press('Meta+1')
 assert req()['drawing']==first and req('read')['review']['flag']=='partial'
 assert req()['readerOpen'] and 'first drawing' in p.input_value('#proof')
 p.wait_for_timeout(2000)
 snap('tabs')
 p.click('#browse');snap('library')
 p.fill('#search','closed');assert p.locator('.card').count()==1
 p.click('.details .danger');p.click('#cancelDelete')
 assert p.locator('.card').count()==1
 p.click('.thumb')
 p.click('#tabs .active .x')
 assert len(req('drawings')['drawings'])==3 and len(req('drawings')['tabs'])==2
 p.keyboard.press('Meta+o')
 p.click('.thumb:has-text("Closed days")')
 act('delete');p.click('#confirmDelete')
 assert len(req('drawings')['drawings'])==2
 reload()
 assert len(req('drawings')['tabs'])==2 and req()['drawing']['name']=='Desk options'
 p.click('#browse');p.click('#bin');p.click('.restore')
 assert req()['drawing']==second
 assert req()['items'][0]['text']=='Pickup shelf'
 p.keyboard.press('Control+Tab')
 assert req()['drawing']==first
 p.click('#save')
 p.keyboard.press('Meta+Shift+e')
 assert p.evaluate('window.exported>800')
 p.evaluate('window.fail=true');p.click('#save')
 p.wait_for_function("()=>document.getElementById('saved').dataset.error==='true'")
 p.evaluate('window.fail=false');p.click('#save')
 p.wait_for_function("()=>document.getElementById('saved').dataset.error==='false'")
 reload()
 assert req()['drawing']==first and req('read')['passage']==42 and req('read')['review']['flag']=='partial'
 for i in range(3):p.keyboard.press('Meta+w')
 assert p.is_visible('#shelf') and not req()['drawing']
 reload();p.keyboard.press('Escape')
 assert p.is_visible('#shelf') and p.locator('.card').count()==3
 assert 'error' in req('undo')
 p.click('#make');p.click('#typeCards [data-kind=free]')
 assert req()['count']==0 and len(req('drawings')['tabs'])==1
 act('delete');p.click('#confirmDelete')
 assert p.is_visible('#shelf')
 p.click('.thumb:has-text("Closed days")')
 assert req()['drawing']==second
 p.set_viewport_size({'width':640,'height':520})
 for i in range(7):p.keyboard.press('Meta+t');p.keyboard.press('5')
 assert p.locator('.lip').count()==8
 assert p.is_visible('#create') and p.locator('#tabs .active').bounding_box()['x']>0
 snap('small-tabs')
 # Restart with a legacy drawing whose first label crosses the name limit.
 label='a'*95+'🦊'
 p.evaluate('''text=>shelf.setItem('test',JSON.stringify({version:1,items:[{
  type:'box',id:'label',text,x:10,y:20,w:300,h:80,size:20,color:'#244eca',width:2
 }],undo:[],redo:[],view:{x:0,y:0,z:1}}))''',label)
 reload()
 assert req()['drawing']['name']=='a'*95 and req()['items'][0]['text']==label
 p.dblclick('#tabs [aria-selected=true]');name('b'*90+'e\u0301')
 p.keyboard.press('Meta+Shift+s')
 assert p.input_value('#fileName')=='b'*90+' copy'
 long='c'*93+'🦊x'
 name(long)
 original=req()['drawing']['id']
 act('delete');p.click('#confirmDelete')
 assert req('new',name=long)['active']!=original
 p.click('#browse');p.click('#bin');p.click('.restore')
 restored=req()['drawing']
 assert restored['id']==original and restored['name']=='c'*93+' 2'
 reload()
 assert req()['drawing']==restored and req()['items'][0]['text']==label
 assert not errors,errors
 print('PASS legacy migration, tabs, links, document verdict isolation, close last, copy, rename, delete, restore, search, export, save failures, keyboard commands, restart and narrow view')
 b.close()
