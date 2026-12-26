from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import launch
from PIL import Image
app=Path.cwd()/'qa/Chalkpath.app/Contents/Resources/index.html'
with sync_playwright() as pw:
 b=launch(pw)
 p=b.new_page(viewport={'width':1600,'height':1010},reduced_motion='reduce')
 p.set_default_timeout(3200)
 errors=[]
 def error(e):
  errors.append(str(e))
  print('ERROR',e)
 p.on("pageerror",error)
 p.goto(app.as_uri())
 js=p.evaluate
 def snap(n,sel=None):
  p.wait_for_timeout(350)
  path='qa/'+n+'.png'
  (p.locator(sel) if sel else p).screenshot(path=path)
  i=Image.open(path);i.thumbnail((1060,1000));i.save('qa/'+n+'-s.png')
 js('window.req=(tool,args={})=>surface.request({op:"mcp",tool,args})')
 def call(tool,args={}):return js('a=>req(...a)',[tool,args])
 def read():return call('read_board')
 print('closed',read())
 assert 'error' in read()
 p.click('#create')
 snap('cards2','#chooser')
 p.keyboard.press('5')
 assert js("library.info().kind==='security'")
 p.keyboard.press('g')
 snap('trust','#diagramGuide')
 p.keyboard.press('Escape')
 for num,k in enumerate(['flow','arch','sequence','data','security','free'],1):
  p.click('#drawingType');p.keyboard.press(str(num));assert js("library.info().kind")==k
 p.click('#connect')
 snap('connect1','#connection')
 p.click('#leaveConnect')
 p.click('#startWalk');snap('startsch','#walkChooser')
 p.click('#beginWalk')
 p.wait_for_timeout(560)
 print('1',js('[scene.items.length,library.info().name,scene.story.entries.length]'))
 p.click('#pauseWalk')
 for n in range(8):
  p.click('#nextWalk')
  print(n+2,js('[scene.items.length,library.info().name,scene.story.entries.length]'))
  if n>=4:snap('record'+str(n+2))
 assert js('document.querySelectorAll("#timeline article").length')==9
 p.fill('#noteText','test <b>memo</b>');p.click('#addNote')
 assert js("reader.handoff().includes('test &lt;b&gt;memo&lt;/b&gt;')")
 p.click('#endWalk')
 p.click('#startWalk');p.click('#beginWalk')
 assert js('document.querySelectorAll("#timeline article").length')==9
 p.click('#endWalk')
 p.keyboard.press('Meta+z')
 assert js("reader.handoff().includes('Marks removed')")
 js("reader.request({op:'read',passage:42})")
 p.click('#connect');p.click('[data-access=view]');p.check('#shareExcerpt');p.click('#applyAccess')
 a=read()
 assert a['excerpt']['passage']=='P042'
 assert 'error' in call('draw_on_board',{'revision':a['revision'],'items':[]})
 p.click('#connect');p.click('[data-access=draw]');p.click('#applyAccess')
 a=read()
 p.keyboard.press('b')
 assert 'error' in call('draw_on_board',{'revision':a['revision'],'items':[{'type':'box','x':0,'y':20,'w':195,'h':80}]})
 bad={'type':'box','x':0,'y':20,'w':195,'h':80,'decision':'accepted'}
 assert 'error' in call('draw_on_board',{'revision':read()['revision'],'items':[bad]})
 del bad['decision']
 assert 'added' in call('draw_on_board',{'revision':read()['revision'],'items':[bad]})
 views=[{'kind':'flow','name':'First','why':'A reason'},{'kind':'flow','name':'First','why':'<img> test'}]
 assert 'proposed' in call('suggest_views',{'revision':read()['revision'],'views':views})
 p.click('#startWalk');assert p.locator('.idea').count()==3
 p.click('#addKind');p.fill('.idea:last-child input:not([type])','Post');p.check('#includeSource')
 snap('live1','#walkChooser')
 p.click('#beginWalk')
 a=read()
 print('views',len(a['views']),a['excerpt']['passage'])
 assert len(a['views'])==4 and not a['marks'] and all(not v['marks'] for v in a['views'])
 u={'revision':a['revision'],'view':a['views'][1]['id'],'items':[bad],'basis':'code','why':'to test','security':'User check','title':'Agent <script>'}
 assert 'error' in call('follow_step',u)
 u.update({'revision':read()['revision'],'code':'No proof'})
 assert 'error' in call('follow_step',u)
 del u['code']
 u.update({'revision':read()['revision'],'basis':'requirement','linkPassage':True})
 assert 'added' in call('follow_step',u)
 assert 'error' in call('follow_step',u)
 assert js('scene.story.entries[0].source.includes("P042-")')
 assert js("reader.handoff().includes('Agent &lt;script&gt;') && !reader.handoff().includes('P060')")
 p.fill('#noteText','My private review');p.click('#addNote')
 assert 'My private review' not in str(read())
 assert js("reader.handoff().includes('My private review')")
 p.click('#sourceWalk')
 p.select_option('#passageChoice',value='60')
 p.click('#applyPassage')
 assert read()['excerpt']['passage']=='P060' and read()['paused']
 p.click('#pauseWalk');u.update({'revision':read()['revision'],'view':a['views'][2]['id'],'basis':'extra'})
 assert 'added' in call('follow_step',u)
 assert js('library.info().kind')=='security'
 p.click('#endWalk')
 assert 'error' in read()
 print('Follow, notes, handoff, scopes, hostile input and interruption checks passed')
 assert not errors,errors
 b.close()
