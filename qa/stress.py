from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import launch
from PIL import Image
import base64,io
app = Path('qa/Chalkpath.app/Contents/Resources/index.html').resolve()
with sync_playwright() as pw:
 browser=launch(pw)
 p=browser.new_page(viewport={'width':1440,'height':900})
 errors=[]
 p.on('pageerror',lambda e:errors.append(e.stack))
 p.goto(app.as_uri())
 js=p.evaluate
 report=js("""() => {
 const make=()=>{const c=document.createElement('canvas');c.width=980;c.height=380;return c.getContext('2d')};
 const c=make(),d=make(),frames=[]
 const o=pack({type:'box',x:72,y:110,w:642,h:143,text:'Check stock',color:'#2b52d8',size:48})
 const run=motion.plan([o]),lift=run.list.find(e=>e.path.letter)
 let last,step=0,count=0,compared=0
 for(let t=0;t<run.duration;t+=1000/60){
  c.clearRect(0,0,980,380)
  const tip=motion.paint(c,run,t);count++
  if(last)step=Math.max(step,dist(last,tip))
  last=tip
 }
 for(const f of [0,.35,.65,1]){
  c.clearRect(0,0,980,380);motion.paint(c,run,lift.at+lift.lift*f)
  frames.push(c.canvas.toDataURL().split(',')[1])
 }
 for(const type of [...shapes,...connectors,'text','stroke']){
  const item=pack({type,x:90,y:120,w:550,h:140,points:[[20,20],[130,240],[140,282]],text:'Check stock'})
  for(const z of [.4,1,1.25]){
   const r=motion.plan([item],z)
   for(const canvas of [c,d]){canvas.resetTransform();canvas.clearRect(0,0,980,380);canvas.scale(z,z)}
   motion.paint(c,r,r.duration)
   paintObject(d,item)
   if(c.canvas.toDataURL()!==d.canvas.toDataURL())throw Error(type+' '+z)
   compared++
  }
 }
 return {step,count,compared,frames}
}""")
 strip=Image.new('RGB',(735,168*4),'white')
 for n,data in enumerate(report.pop('frames')):
  i=Image.open(io.BytesIO(base64.b64decode(data))).crop((10,20,745,188))
  strip.paste(i,(0,168*n),i)
 strip.save('qa/lifts.png')
 print(report)
 assert report['step'] < 45
 js("""()=>{window.req={op:'draw',items:[{type:'box',x:60,y:100,w:680,h:140,text:'Test'}]};window.pending=surface.request(req)}""")
 assert js("surface.request(req)")['error']=='Already drawing'
 p.keyboard.press('Escape')
 assert js("pending")['count']==1
 p.wait_for_timeout(250)
 assert js("scene.items.length===1 && scene.undo.length===1")
 js("window.original=JSON.stringify(scene);window.ink=paper.toDataURL()")
 p.keyboard.press('y');p.wait_for_timeout(230)
 p.keyboard.press('Escape')
 p.wait_for_timeout(120)
 assert js("actor===null&&JSON.stringify(scene)===original&&paper.toDataURL()===ink&&$('replayInk').getAttribute('aria-pressed')==='false'")
 p.keyboard.press('Meta+z')
 assert js("scene.items.length===0")
 print('PASS overlapping requests, skip once, replay, undo')
 assert not errors,errors
 browser.close()
