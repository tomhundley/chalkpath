"""Themes and settings, in a separate library. Never touches the open Mac app or its drawings.
Usage: python3 qa/themes.py [logic|light|dark|white|exports|sizes]... [screens]   No part named runs them all."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import launch,SHELF
import re,sys
app=Path(__file__).resolve().parent/'Chalkpath.app/Contents/Resources/index.html'
screens='screens' in sys.argv
parts=[a for a in sys.argv[1:] if a!='screens'] or ['logic','light','dark','white','exports','sizes']
MOCK="""window.savedSettings=JSON.parse(shelf.getItem('prefs')||'null')||undefined
window.webkit={messageHandlers:{studio:{postMessage(m){
 if(m.op==='ready')setTimeout(()=>surface.start(JSON.parse(shelf.getItem('doc'))),1)
 if(m.op==='save'){shelf.setItem('doc',m.doc);setTimeout(()=>library.saved(m.serial,true),1)}
 if(m.op==='settings'){const {op,...rest}=m;shelf.setItem('prefs',JSON.stringify(rest))}
}}}}"""
ITEMS=[dict(type='box',x=90,y=170,w=230,h=100,text='Start'),dict(type='arrow',x=335,y=220,w=110,h=0,color='#335de4'),
 dict(type='diamond',x=460,y=135,w=230,h=170,text='Ready?',color='#8651c9'),dict(type='arrow',x=705,y=220,w=110,h=0,color='#05835f'),
 dict(type='box',x=830,y=170,w=200,h=100,text='Save',color='#05835f'),dict(type='arrow',x=575,y=318,w=0,h=80,color='#da4d46'),
 dict(type='input',x=460,y=412,w=230,h=90,text='Options',color='#da4d46'),dict(type='text',x=900,y=440,text='Ask first',color='#e58a17')]
# Effective contrast of every visible piece of text in a region. Gradients count as their base color.
CONTRAST="""sel=>{
 const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
 const parse=v=>{c.clearRect(0,0,1,1);c.fillStyle='#000';c.fillStyle=v;c.fillRect(0,0,1,1);const d=c.getImageData(0,0,1,1).data;return [d[0],d[1],d[2],d[3]/255]}
 const over=(a,b)=>[0,1,2].map(i=>a[i]*a[3]+b[i]*(1-a[3]))
 const lum=p=>{const [r,g,b]=p.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b}
 const out=[]
 for(const root of document.querySelectorAll(sel)){
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
  while(w.nextNode()){
   const t=w.currentNode.textContent.trim(),e=w.currentNode.parentElement,s=getComputedStyle(e)
   if(!t||!e.checkVisibility({visibilityProperty:true,opacityProperty:true})||e.closest(':disabled,option')||s.color==='rgba(0, 0, 0, 0)')continue
   const chain=[];for(let n=e;n;n=n.parentElement){const b=parse(getComputedStyle(n).backgroundColor);chain.push(b);if(b[3]===1)break}
   let bg=[255,255,255];for(const b of chain.reverse())bg=over(b,bg)
   const fg=over(parse(s.color),bg),a=lum(fg),b=lum(bg),r=(Math.max(a,b)+.05)/(Math.min(a,b)+.05)
   if(r<4.5)out.push([r.toFixed(2),e.id||e.className||e.tagName,t.slice(0,24)].join(' | '))
  }
 }
 return [...new Set(out)]
}"""
with sync_playwright() as pw:
 b=launch(pw)
 def page(w=1440,h=900,scheme='light',motion='reduce'):
  p=b.new_context(viewport={'width':w,'height':h},color_scheme=scheme,reduced_motion=motion).new_page()
  p.set_default_timeout(4000);p.errors=[]
  p.on('pageerror',lambda e:(p.errors.append(str(e)),print('ERROR',e.stack)))
  p.add_init_script(SHELF+MOCK);p.goto(app.as_uri());ready(p)
  return p
 def ready(p):p.wait_for_function('()=>window.surface&&loaded')
 theme=lambda p:p.evaluate('[document.documentElement.dataset.theme,document.documentElement.dataset.board]')
 # Chrome tells the page about a new system theme a moment after the command returns.
 settle=lambda p,t:p.wait_for_function('t=>document.documentElement.dataset.theme===t',arg=t)
 pixel=lambda p:p.evaluate('()=>{render();return [...ctx.getImageData(paper.width-40,paper.height/2|0,1,1).data].slice(0,3)}')
 focus=lambda p:p.evaluate('document.activeElement.id||document.activeElement.dataset.themeChoice||document.activeElement.value||document.activeElement.textContent')

 # A closing dialog returns focus a moment later, so wait for it. Fails after two seconds.
 def focused(p,want):
  for _ in range(100):
   if focus(p)==want:return True
   p.wait_for_timeout(20)
  print('Focus is on',repr(focus(p)[:60]),'and should be on',want)
  return False

 def logic():
  # System follows the emulated scheme while the page is open. Light and Dark ignore it.
  p=page();js=p.evaluate
  p.click('#typeCards [data-kind=flow]')
  assert theme(p)==['light','white'] and pixel(p)==[255,255,255]
  p.emulate_media(color_scheme='dark');settle(p,'dark')
  assert theme(p)==['dark','dark'] and pixel(p)==[21,26,36],(theme(p),pixel(p))
  p.emulate_media(color_scheme='light');settle(p,'light');assert theme(p)==['light','white']

  # Menu: pointer and keyboard, focus and checked state.
  p.focus('#profile');p.keyboard.press('Enter')
  assert p.is_visible('#profileMenu') and focused(p,'system') and p.get_attribute('#profile','aria-expanded')=='true'
  p.keyboard.press('ArrowDown');assert focused(p,'light')
  p.keyboard.press('End');assert 'Settings' in focus(p)
  p.keyboard.press('ArrowDown');assert focused(p,'system')
  p.keyboard.press('ArrowUp');p.keyboard.press('Home');assert focused(p,'system')
  p.keyboard.press('Escape');assert not p.is_visible('#profileMenu') and focused(p,'profile')
  p.keyboard.press('ArrowDown');p.keyboard.press('ArrowDown');p.keyboard.press('ArrowDown');p.keyboard.press('Enter')
  assert theme(p)==['dark','dark'] and focused(p,'profile') and not p.is_visible('#profileMenu')
  p.emulate_media(color_scheme='dark');p.emulate_media(color_scheme='light');p.wait_for_timeout(80);assert theme(p)==['dark','dark']
  p.click('#profile');assert p.get_attribute('[data-theme-choice=dark]','aria-checked')=='true'
  p.click('[data-theme-choice=light]');assert theme(p)==['light','white'] and focused(p,'profile')
  p.click('#profile');p.click('[data-theme-choice=dark]');assert theme(p)==['dark','dark']
  p.click('#profile')
  p.click('#more');assert not p.is_visible('#profileMenu') and p.is_visible('#options')
  p.click('#profile');assert not p.is_visible('#options');p.keyboard.press('Tab');assert not p.is_visible('#profileMenu')

  # Settings: shortcut, radio keys, switch, reset, focus return, one dialog at a time.
  p.focus('#paper');p.keyboard.press('Meta+,')
  assert p.is_visible('#settings') and focused(p,'dark')
  p.keyboard.press('Meta+,');assert p.locator('dialog[open]').count()==1
  p.keyboard.press('ArrowUp');assert theme(p)==['light','white']
  p.keyboard.press('ArrowDown');assert theme(p)==['dark','dark']
  p.keyboard.press('Tab');assert focused(p,'whiteBoard')
  p.keyboard.press('Space');assert theme(p)==['dark','white'] and pixel(p)==[255,255,255]
  p.keyboard.press('Escape');assert not p.is_visible('#settings') and focused(p,'paper')
  p.reload();ready(p)
  assert theme(p)==['dark','white'],'settings survive a reload'
  p.click('#profile');p.click('#profileMenu [role=menuitem]')
  assert p.is_checked('#whiteBoard')
  p.click('#restoreSettings')
  assert js('prefs.get()')=={'theme':'system','whiteBoard':False} and p.is_disabled('#restoreSettings') and focused(p,'system')
  p.click('#closeSettings');p.wait_for_timeout(50);assert focused(p,'profile')
  p.click('#drawingType');p.keyboard.press('Meta+,');assert not p.is_visible('#settings');p.keyboard.press('Escape')
  for bad in ['{"theme":"<b>","whiteBoard":"yes"}','[]','7']:
   js('v=>shelf.setItem("prefs",v)',bad);p.reload();ready(p)
   assert theme(p)==['light','white']
  print('PASS live System, fixed Light and Dark, menu, Settings, keyboard, focus, reload, reset, damaged values')

  # A label being typed is kept, and focus goes back to the board.
  p.focus('#paper');p.keyboard.press('t');p.keyboard.type('Keep me');p.keyboard.press('Meta+,')
  assert p.is_visible('#settings') and js('scene.items.at(-1).text')=='Keep me'
  p.keyboard.press('Escape');p.wait_for_timeout(50);assert focused(p,'paper')
  p.keyboard.press('Meta+z')
  # One menu at a time, and Settings closes both.
  p.click('#more');p.focus('#profile');p.keyboard.press('Enter')
  assert p.is_visible('#profileMenu') and not p.is_visible('#options') and p.get_attribute('#more','aria-expanded')=='false'
  p.keyboard.press('Escape');p.click('#more');p.keyboard.press('Meta+,')
  assert p.is_visible('#settings') and not p.is_visible('#options')
  p.keyboard.press('Escape');p.wait_for_timeout(50);assert not p.is_visible('#settings') and focused(p,'more')
  # Pressing the heading keeps the menu usable. Lost focus never lets keys reach the board.
  p.click('#profile');p.click('.menuLabel');p.keyboard.press('End');assert 'Settings' in focus(p),focus(p)
  before=js('JSON.stringify(scene.items)+mode')
  for key in ['b','Delete','Meta+z','ArrowDown']:
   js('document.activeElement.blur()');p.keyboard.press(key);assert p.is_visible('#profileMenu') and js('JSON.stringify(scene.items)+mode')==before,key
  js('document.activeElement.blur()');p.keyboard.press('Escape');assert not p.is_visible('#profileMenu') and focused(p,'profile')
  # Over the library, focus stays in the library.
  p.click('#browse');js('document.activeElement.blur()');p.keyboard.press('Meta+,');assert p.is_visible('#settings')
  p.keyboard.press('Escape');p.wait_for_timeout(50);assert focused(p,'search');p.keyboard.press('Escape')
  # The live region changes only when its words do.
  p.keyboard.press('Meta+,')
  js("()=>{window.said=0;new MutationObserver(m=>window.said+=m.length).observe($('themeHint'),{childList:true,characterData:true,subtree:true})}")
  p.click('#whiteBoard');p.click('#whiteBoard');p.wait_for_timeout(30);assert js('said')==0
  p.keyboard.press('Meta+z');assert js('JSON.stringify(scene.items)+mode')==before
  p.keyboard.press('Escape')
  # Escape closes either menu and leaves Follow running.
  p.click('#startWalk');p.click('#beginWalk');p.wait_for_timeout(560)
  for button,menu in [('#profile','#profileMenu'),('#more','#options')]:
   p.click(button);assert p.is_visible(menu)
   p.keyboard.press('Escape');assert not p.is_visible(menu) and js('walk.visible()'),menu
  p.focus('#paper');p.keyboard.press('Escape');assert not js('walk.visible()')
  # A mark without a usable color must not stop the board from drawing.
  for color in [None,'','red','#123']:
   js('''c=>{prefs.set({theme:'dark'});const o=pack({type:'line',x:100,y:300,w:200,h:0,width:12});if(c)o.color=c;else delete o.color;scene.items.push(o);scene.view={x:0,y:0,z:1};render()}''',color)
   lit=js('()=>{const d=ctx.getImageData(200*ratio,300*ratio,1,1).data;return Math.max(d[0],d[1],d[2])}')
   assert lit>150,(color,lit)
   js('scene.items.pop();render()')
  print('PASS label kept, Escape order in Follow, marks without a usable color')

  # The theme never reaches the document, the PNG or the handoff.
  js('i=>surface.request({op:"draw",items:i})',ITEMS);js('surface.request({op:"fit"})')
  p.wait_for_timeout(250)
  results=[]
  for t,w in [('light',False),('dark',False),('dark',True),('system',False)]:
   before=js("shelf.getItem('doc')");scene=js('JSON.stringify(scene)')
   js('a=>prefs.set({theme:a[0],whiteBoard:a[1]})',[t,w]);p.wait_for_timeout(200)
   assert js("shelf.getItem('doc')")==before and js('JSON.stringify(scene)')==scene
   thumb=js("()=>{library.command('open');const u=document.querySelector('.thumb canvas').toDataURL();$('shelf').close();return u}")
   results.append((js('png()'),js('png(true)'),re.sub(r'\d{4}-\d\d-\d\dT[\d:.]+Z','',js('reader.handoff()')),thumb,js('JSON.stringify(scene.items)')))
  assert all(r==results[0] for r in results)
  print('PASS PNG, numbered PNG, handoff, thumbnails and saved drawing identical in 4 modes')

  # Ink on the dark board.
  worst=js("""()=>{
   const lum=h=>{const [r,g,b]=[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b}
   const ratio=h=>(lum(prefs.lift(h))+.05)/(lum('#151a24')+.05),hex=n=>n.toString(16).padStart(2,'0')
   let min=99,at
   for(let r=0;r<256;r+=17)for(let g=0;g<256;g+=17)for(let b=0;b<256;b+=17){const h='#'+hex(r)+hex(g)+hex(b),v=ratio(h);if(v<min){min=v;at=h}}
   return {min:+min.toFixed(2),at,palette:Object.fromEntries(colors.map((c,i)=>[names[i],[prefs.lift(c),+ratio(c).toFixed(1)]]))}
  }""")
  print('ink on dark',worst);assert worst['min']>=4.5

  assert not p.errors,p.errors
 if 'logic' in parts:logic()

 # Text contrast across every surface, and the pictures for review.
 def tour(p,name):
  found={}
  def look(key,sel):
   p.wait_for_timeout(90)
   v=p.evaluate(CONTRAST,sel)
   if v:found[key]=v
   if screens:p.screenshot(path=f'qa/theme-{name}-{key}.png')
  p.evaluate('surface.request({op:"fit"})')
  look('board','body');p.click('#profile');look('menu','#profileMenu');p.keyboard.press('Escape')
  p.keyboard.press('Meta+,');look('settings','#settings');p.keyboard.press('Escape')
  p.click('#book');p.click('#flag-partial');look('reader','#reader');p.click('#closeBook')
  p.click('#browse');look('library','#shelf');p.keyboard.press('Escape')
  p.click('#drawingType');look('types','#chooser');p.keyboard.press('Escape')
  p.keyboard.press('g');look('guide','#diagramGuide');p.keyboard.press('Escape')
  p.click('#connect');look('connect','#connection');p.click('[data-access=view]');p.click('#applyAccess');look('sharing','#strip')
  p.click('#tabTitle');look('tint','#tabPicker');p.keyboard.press('Escape')
  p.keyboard.press('?');look('help','#guide');p.keyboard.press('Escape')
  p.click('#more');p.click('[data-action=delete]');look('delete','#deleting');p.keyboard.press('Escape')
  p.click('#startWalk');look('follow','#walkChooser');p.click('#agentWalk');look('agent','#walkChooser');p.click('#study')
  p.click('#beginWalk');p.wait_for_timeout(560);p.click('#pauseWalk')
  p.click('#nextWalk');p.fill('#noteText','Check this');p.click('#addNote');look('journal','#journal');p.click('#endWalk')
  return found
 report={}
 for part,t,w in [('light','light',False),('dark','dark',False),('white','dark',True)]:
  if part not in parts:continue
  q=page();q.click('#typeCards [data-kind=flow]')
  q.evaluate('a=>prefs.set({theme:a[0],whiteBoard:a[1]})',[t,w])
  q.evaluate('i=>surface.request({op:"draw",items:i})',ITEMS)
  name=t+('-white' if w else '')
  report[name]=tour(q,name);assert not q.errors,q.errors
 for name,found in report.items():
  print('text under 4.5:1 in',name,'·',sum(map(len,found.values())))
  for k,v in found.items():
   for line in v:print('  ',k,line)

 # Exported pages follow the reader's own setting on screen and stay light on paper.
 def exports():
  p=page();js=p.evaluate;p.click('#typeCards [data-kind=flow]')
  js('i=>surface.request({op:"draw",items:i})',ITEMS)
  pages={'review':js('reader.handoff()')}
  p.click('#startWalk');p.click('#beginWalk');p.wait_for_timeout(560);p.click('#pauseWalk')
  while js("$('timeline').querySelectorAll('article').length")<7:p.click('#nextWalk')
  pages['walkthrough']=js('reader.handoff()');assert not p.errors,p.errors
  for name,html in pages.items():
   for scheme,media,want in [('light','screen','light'),('dark','screen','dark'),('dark','print','light')]:
    q=b.new_context(viewport=dict(width=1200,height=900)).new_page()
    q.emulate_media(color_scheme=scheme,media=media);q.set_content(html)
    q.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
    back=q.evaluate('getComputedStyle(document.body).backgroundColor')
    assert back==('rgb(21, 26, 36)' if want=='dark' else 'rgba(0, 0, 0, 0)'),(name,scheme,media,back)
    faint=q.evaluate(CONTRAST,'body');assert not faint,(name,scheme,media,faint)
    if screens:q.screenshot(path=f'qa/theme-export-{name}-{scheme}-{media}.png')
    q.context.close()
  print('PASS exported pages in light, in dark and on paper')
 if 'exports' in parts:exports()

 # Small windows: nothing off screen, nothing cut.
 q=page(1440,900);q.click('#typeCards [data-kind=flow]')
 for w,h in [] if 'sizes' not in parts else [(1440,900),(1080,700),(960,640),(850,620),(766,560),(640,520),(600,450),(520,450)]:
  q.set_viewport_size({'width':w,'height':h});q.wait_for_timeout(60)
  assert q.evaluate("$('strip').scrollWidth<=innerWidth"),('strip',w)
  q.click('#profile')
  for sel in ['#profile','#profileMenu','#profileMenu [role=menuitem]']:
   r=q.locator(sel).bounding_box();assert r['x']>=0 and r['y']>=0 and r['x']+r['width']<=w and r['y']+r['height']<=h,(sel,w,h,r)
  if screens and w in (640,520):q.screenshot(path=f'qa/theme-menu-{w}.png')
  q.click('#profileMenu [role=menuitem]');q.wait_for_timeout(50)
  assert q.evaluate("$('settings').scrollWidth<=$('settings').clientWidth"),w
  for sel in ['#settings','#closeSettings','#restoreSettings','#whiteBoard']:
   r=q.locator(sel).bounding_box();assert r['x']>=0 and r['y']>=0 and r['x']+r['width']<=w and r['y']+r['height']<=h,(sel,w,h,r)
  if screens and w in (640,520):q.screenshot(path=f'qa/theme-settings-{w}.png')
  q.click('#closeSettings')
 if 'sizes' in parts:print('PASS menu, Settings and top bar fit from 1440 to 520 wide')
 assert not q.errors,q.errors
 bad=[k for k in report if k!='light' and report[k]]
 assert not bad,'contrast '+str(bad)
 b.close()
print('PASS',*parts)
