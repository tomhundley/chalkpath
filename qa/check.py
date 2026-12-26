from playwright.sync_api import sync_playwright
from browser import launch
from pathlib import Path
import json
import os
app=Path(os.getenv('CHALKPATH_APP',Path.home()/'Applications/Chalkpath.app'))/'Contents/Resources/index.html'
with sync_playwright() as pw:
 b=launch(pw)
 page=b.new_page(viewport={'width':1590,'height':900})
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(app.as_uri())
 # Mouse positions are measured from the board, which starts to the right of the sidebar.
 left=page.locator('#paper').bounding_box()['x']
 def js(s):return page.evaluate(s)
 def req(op,**kwargs):return page.evaluate('m=>surface.request(m)',dict(op=op,**kwargs))
 def snap(name):
  page.wait_for_timeout(180);page.screenshot(path='qa/'+name+'.png')
 def press(s):page.keyboard.press(s)
 print('init',errors,req('status'))
 assert req('status')['count']==0
 snap('empty')
 page.mouse.move(left+305,235)
 press('b')
 assert req('status')['count']==1
 page.mouse.move(left+435,293);page.mouse.down();page.mouse.move(left+505,337,steps=8);page.mouse.up()
 assert req('status')['items'][0]['bounds']['w']>300
 page.mouse.move(left+300,230);page.mouse.down();page.mouse.move(left+325,250,steps=5);page.mouse.up()
 assert req('status')['items'][0]['bounds']['x']>190
 press('t');page.keyboard.type('Start here');press('Enter')
 assert req('status')['items'][0]['text']=='Start here'
 press('p')
 page.mouse.move(left+199,500);page.mouse.down()
 for x,y in [(221,506),(336,494),(411,499),(467,505),(479,578),(466,634),(320,623),(197,630),(199,501)]:
  page.mouse.move(left+x,y,steps=10)
 page.mouse.up()
 snap('rough')
 press('c');print('tidy',req('status')['items'][-1]['type'])
 assert req('status')['items'][-1]['type']=='box'
 press('Meta+z');assert req('status')['items'][-1]['type']=='stroke'
 press('Meta+Shift+z')
 js("""window.animation=surface.request({op:'draw',items:[{type:'arrow',x:359,y:376,w:0,h:104},{type:'arrow',x:544,y:286,w:144,h:0,color:'#335de4'},{type:'diamond',x:707,y:160,w:337,h:250,text:'Ready?',color:'#335de4'},{type:'text',x:875,y:490,text:'Yes, go ahead',color:'#05835f'}]});void 0""")
 page.wait_for_timeout(950);snap('mid')
 print('draw',js("window.animation"))
 assert req('status')['count']==6
 snap('drawn')
 press('Meta+z');assert req('status')['count']==2
 press('Meta+Shift+z');assert req('status')['count']==6
 press('v');page.mouse.click(left+310,230)
 print('reader',req('read',passage='4.2'))
 page.wait_for_timeout(150)
 page.click('#next');page.click('#attach')
 assert len(req('read')['linked'])==1
 page.click('#flag-met');assert not req('read')['review'].get('flag')
 page.fill('#proof','Sample check on test canvas')
 page.click('#flag-partial');assert req('read')['review']['flag']=='partial'
 page.click('#follow');page.wait_for_timeout(650)
 snap('read')
 assert js("!!document.querySelector('.present')")
 page.click('#follow')
 page.click('#locate')
 print('selected',js("selected"))
 assert js("selected===scene.items[0].id")
 assert js("reader.handoff().includes('Sample check on test canvas')")
 Path("qa/test-handoff.html").write_text(js("reader.handoff()"))
 page.set_viewport_size({'width':1920,'height':2100});snap('tall')
 page.click('#closeBook');page.click('#fit')
 page.click('#trash');page.click('#eraseAll [value=yes]');page.wait_for_timeout(250);print('clear',js('document.getElementById("eraseAll").returnValue'),req('status')['count']);assert req('status')['count']==0
 js('surface.request({op:"undo"})');assert req('status')['count']==6
 print('errors',errors)
 assert not errors
 b.close()
