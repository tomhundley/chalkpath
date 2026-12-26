from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import launch
app=Path.cwd()/'qa/Chalkpath.app/Contents/Resources/index.html'
with sync_playwright() as pw:
 b=launch(pw)
 p=b.new_page(viewport={'width':1920,'height':1010},reduced_motion='reduce')
 p.goto(app.as_uri())
 p.click('#startWalk')
 p.click('#beginWalk')
 p.wait_for_timeout(550);p.click('#pauseWalk')
 for w in (1920,1841,1800,1731,1680,1600,1581,1550,1440,1280,1201,1180,1100,1061,1024,960,885,851,820,766,750,600,520):
  p.set_viewport_size({'width':w,'height':900})
  results=p.evaluate('''()=>{
   let out=new Set()
   if($('strip').scrollWidth>innerWidth+2)out.add('strip')
   for(const k of ['flow','arch','sequence','security','free','data']){
    scene.diagram=k;diagrams.palette()
    const box=id=>$(id).getBoundingClientRect()
    for(const [a,b] of [['tools','history'],['tools','actions'],['navigation','ink'],['tools','journal']]){
     let x=box(a),y=box(b)
     if (x.width&&y.width&&x.top<y.bottom && y.top<x.bottom && x.right>y.left && y.right>x.left)out.add(a+'/'+b+' '+k)
     if(x.left<0)out.add(a+'off '+k)
    }
   }
   return [...out]
  }''')
  if results: print(w,','.join(results))
 b.close()
