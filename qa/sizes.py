"""Check every palette against the usable canvas, including both tab widths."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import launch
app=Path.cwd()/'qa/Chalkpath.app/Contents/Resources/index.html'
widths=(1920,1841,1800,1731,1680,1600,1581,1550,1440,1280,1201,1180,1100,1061,1024,960,885,851,820,766,750,600,520)
with sync_playwright() as pw:
 b=launch(pw)
 p=b.new_page(viewport={'width':1920,'height':1010},reduced_motion='reduce')
 p.goto(app.as_uri())
 failures=[]
 def check(mode):
  for w in widths:
   p.set_viewport_size({'width':w,'height':720})
   results=p.evaluate('''()=>{
    const out=new Set(),box=id=>$(id).getBoundingClientRect()
    const ids=['strip','tabRail','history','actions','tools','navigation','ink','paper','reader','journal']
    for(const folded of [false,true]){
     document.body.classList.toggle('foldTabs',folded)
     for(const k of ['flow','arch','sequence','security','free','data']){
      scene.diagram=k;diagrams.palette()
      const fail=what=>out.add((folded?'folded ':'expanded ')+what+' '+k)
      for(const id of ['strip','toolBar','viewBar']){
       if($(id).scrollWidth>$(id).clientWidth+1)fail(id+' overflow')
      }
      const rects=ids.map(id=>[id,box(id)]).filter(([,r])=>r.width&&r.height)
      for(const [i,[a,x]] of rects.entries()){
       if(x.left<-.5||x.right>innerWidth+.5||x.top<-.5||x.bottom>innerHeight+.5)fail(a+' off screen')
       for(const [b,y] of rects.slice(i+1)){
        if(x.top<y.bottom && y.top<x.bottom && x.right>y.left && y.right>x.left)fail(a+'/'+b)
       }
      }
     }
    }
    document.body.classList.remove('foldTabs')
    return [...out]
   }''')
   if results: failures.append((mode,w,results))
  p.set_viewport_size({'width':1920,'height':1010})
 # Use both a wide and a tall drawing, away from the origin.
 for w,h in [(1590,900),(1080,720),(600,760)]:
  p.set_viewport_size({'width':w,'height':h})
  p.evaluate("""()=>{
   for(const [w,h] of [[1600,400],[500,1700]]){
    scene.items=[pack({type:'box',x:-310,y:620,w,h})]
    fit()
    const b=groupBounds(),v=state().visible
    if(b.x<v.x||b.y<v.y||b.x+b.w>v.x+v.w||b.y+b.h>v.y+v.h)throw Error('Clipped drawing')
    const [cx,cy]=screenXY([b.x+b.w/2,b.y+b.h/2])
    if(Math.abs(cx-paper.clientWidth/2)>.01||Math.abs(cy-paper.clientHeight/2)>.01)throw Error('Off center')
   }
   scene.items=[];fit()
  }""")
 check('drawing')
 p.evaluate('reader.toggle(true)')
 check('reader')
 p.evaluate('reader.toggle(false)')
 p.click('#startWalk');p.click('#beginWalk')
 p.wait_for_timeout(550);p.click('#pauseWalk')
 check('walk')
 b.close()
 for row in failures:print(*row)
 assert not failures, f'{len(failures)} layouts failed'
