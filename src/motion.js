// Distances live in board space. The marker, travel time and shadow live in screen space.
const motion=(()=>{
 const quiet=matchMedia('(prefers-reduced-motion: reduce)')
 const ease=t=>t*t*(3-2*t)
 const point=(path,end)=>path.glyph?[path.x,path.y]:path.points[end?path.points.length-1:0]
 function pace(path){
  // Add time near changes of direction. Preserve the original vertices and export geometry.
  if(path.letter||!path.len||path.len<50)return null
  const {points:p,steps:s}=path, weights=new Float64Array(p.length)
  for(let i=1;i<p.length-1;i++){
   let a=i-1,b=i+1
   while(a>0&&s[i]-s[a]<6)a--
   while(b+1<p.length&&s[b]-s[i]<6)b++
   const u=p[a],v=p[i],w=p[b],den=dist(u,v)*dist(v,w)
   if(!den)continue
   const dot=((v[0]-u[0])*(w[0]-v[0])+(v[1]-u[1])*(w[1]-v[1]))/den
   const brake=Math.min(2.6,Math.max(0,1-dot)*4)
   if(brake<.05)continue
   for(let j=Math.max(1,i-3);j<=Math.min(i+4,p.length-1);j++){
    weights[j]=Math.max(weights[j],brake*Math.exp(-Math.abs((s[j]+s[j-1])/2-s[i])/24))
   }
  }
  for(let i=1;i<s.length;i++)weights[i]=weights[i-1]+(s[i]-s[i-1])*(1+weights[i])
  return weights
 }
 function fraction(e,t){
  if(t>=1)return 1
  const f=.60*t+.40*ease(t), w=e.weights
  if(!w)return f
  let i=1,j=w.length-1,at=f*w[j]
  while(i<j){let k=(i+j)>>1;if(w[k]<at)i=k+1;else j=k}
  const s=e.path.steps
  return (s[i-1]+(s[i]-s[i-1])*(at-w[i-1])/(w[i]-w[i-1]||1))/e.path.len
 }
 function plan(items,z=1){
  let last=null,time=0,list=[]
  for(const o of items)for(const path of paths(o)){
   const to=point(path,false),from=last?.end||[to[0]-22/z,to[1]-18/z]
   const d=dist(from,to)*z, fresh=last&&last.object!==o
   const lift=!last?155:between(17+d*.71+(fresh?56:0),23,510)
   const duration=path.glyph?105:path.letter?between(path.len*z/1.01,33,190):between(52+path.len*z/1.32,82,2240)
   const e={object:o,type:o.type,path,weights:pace(path),color:o.color,from,to,end:point(path,true),lift,at:time,start:time+lift,duration}
   time=e.start+duration;list.push(e);last=e
  }
  return {list,z,duration:time+210}
 }
 function marker(c,at,ink,z,lift,angle,opacity){
  // Shift grip near the edge, so the tip stays visible even at the top of a short preview.
  const tr=c.getTransform(),unit=tr.a/z
  const above=(tr.f+tr.d*at[1])/unit,right=(c.canvas.width-tr.e-tr.a*at[0])/unit
  angle+=ease(between((68-above)/53,0,1))*(1.45-angle)
  angle*=1-ease(between((80-right)/69,0,1))*.95
  c.save();c.translate(...at);c.scale(1/z,1/z)
  c.rotate(angle);c.globalAlpha=opacity
  c.shadowColor='rgba(13,31,63,'+(.28-.12*lift)+')'
  c.shadowBlur=3+lift*9;c.shadowOffsetX=2+lift*4;c.shadowOffsetY=3+lift*9
  const grad=c.createLinearGradient(-7,0,7,0)
  for(const [p,v] of [[0,'#94a3bb'],[.22,'#ecf2fd'],[.42,'#fff'],[.76,'#e7eaf3'],[1,'#9ca9bf']])grad.addColorStop(p,v)
  c.beginPath();c.moveTo(-2,-4);c.lineTo(-6.8,-14);c.lineTo(-6.8,-55);c.quadraticCurveTo(-6.8,-60,0,-60);c.quadraticCurveTo(6.8,-60,6.8,-55);c.lineTo(6.8,-14);c.lineTo(2,-4);c.closePath()
  c.fillStyle=grad;c.fill();c.shadowColor='transparent';c.lineWidth=.9;c.strokeStyle='#415375';c.stroke()
  c.fillStyle=ink;c.fillRect(-6.7,-55,13.4,15);c.fillRect(-6.7,-18,13.4,5);c.fillRect(-6.7,-37,13.4,1.6)
  c.beginPath();c.moveTo(-3,-6);c.lineTo(-1.5,.3);c.lineTo(1.5,.3);c.lineTo(3,-6);c.fill()
  c.fillStyle='#ffffff65';c.fillRect(-4,-56,2.4,42)
  c.fillStyle='#1b2a4560';c.fillRect(4,-55,2,42)
  c.restore()
 }
 function paint(c,run,ms,z=run.z,pen=true){
  let tip,ink,lift=0,alpha=1
  for(const e of run.list){
   ink=e.color
   if(ms<e.start){
    const t=between((ms-e.at)/e.lift,0,1)
    const first=e===run.list[0]
    alpha=first?ease(t):1
    lift=first?1-t:Math.sin(Math.PI*t)*between(e.lift/155,.18,1)
    tip=mix(e.from,e.to,ease(t))
    tip[0]+=lift*5/z;tip[1]-=lift*16/z
    break
   }
   const t=Math.min(1,(ms-e.start)/e.duration)
   tip=inkPath(c,e.path,ink,fraction(e,t))
   if(t<1)break
  }
  if(ms>run.duration-210&&tip){
   const f=ease(Math.min(1,(ms-run.duration+210)/210))
   lift=f;alpha=1-f;tip=[tip[0]+f*26/z,tip[1]-f*19/z]
  }
  if(pen&&tip&&alpha>0)marker(c,tip,prefs.ink(c,ink),z,lift,.66+.07*Math.sin(ms/238)+.15*lift,alpha)
  return tip
 }
 function play(items,speed=1,commit=()=>{}){
  if(actor)throw Error('Already drawing')
  const run=plan(items,scene.view.z)
  if(!run.list.length||quiet.matches){commit();edit([],items);return Promise.resolve()}
  const rate=between(speed,.25,6)*Math.max(1,run.duration/11000)
  return new Promise(done=>{
   let previous=performance.now()
   function finish(){
    if(actor!==run)return
    actor=null;commit();edit([],items);done()
   }
   Object.assign(run,{time:0,finish});actor=run
   function frame(now){
    if(actor!==run)return
    if(!run.paused)run.time+=between(now-previous,0,65)*rate*(run.speed||1)
    previous=now
    if(quiet.matches||run.time>=run.duration||document.hidden)finish()
    else{render();requestAnimationFrame(frame)}
   }
   requestAnimationFrame(frame)
  })
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)actor?.finish()})
 // All visual interpolations leave the document, hit tests and undo history authoritative.
 let camera=null, effect=null
 function view(){
  if(!camera)return scene.view
  const t=Math.min(1,(performance.now()-camera.start)/camera.duration)
  if(t>=1||quiet.matches){camera=null;return scene.view}
  const a=camera.from,b=scene.view,k=1-(1-t)**4
  repaint()
  return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z:a.z+(b.z-a.z)*k}
 }
 function glide(from,duration){
  camera=duration&&!quiet.matches?{from,duration,start:performance.now()}:null
 }
 function animate(el,frames,ms=240){
  if(quiet.matches||!el.animate)return
  el.getAnimations().forEach(a=>a.cancel())
  el.animate(frames,{duration:ms,easing:'cubic-bezier(.2,.84,.2,1)'})
 }
 function docks(){
  const all=[...document.querySelectorAll('.dock')].map(el=>[el,el.getBoundingClientRect()])
  return ()=>all.forEach(([el,b])=>{
   const next=el.getBoundingClientRect()
   const dx=b.left-next.left,dy=b.top-next.top
   if(dx||dy)animate(el,[{translate:dx+'px '+dy+'px'},{translate:'0px 0px'}],300)
  })
 }
 function tab(direction){
  camera=null;effect=null
  animate(paper,[{opacity:.22,translate:'0px '+direction*18+'px'},{opacity:1,translate:'0px 0px'}],260)
 }
 function settle(){
  if(camera){
   scene.view=view();clearTimeout(saveTimer);saveTimer=setTimeout(save,130)
  }
  effect=null;camera=null;paper.getAnimations().forEach(a=>a.cancel())
 }
 function morph(a,b){
  // Pair points by arc length and rotate a closed path to the user's first corner.
  const sample=o=>{
   const p=paths(o)[0],out=[]
   for(let i=0,j=1;i<=96;i++){
    const d=p.len*i/96
    while(j<p.steps.length-1&&p.steps[j]<d)j++
    out.push(p.points.length<2?p.points[0]:mix(p.points[j-1],p.points[j],(d-p.steps[j-1])/(p.steps[j]-p.steps[j-1]||1)))
   }
   return out
  }
  const A=sample(a),B=sample(b)
  const closed=shapes.includes(b.type)||shapes.includes(a.type)
  let best=Infinity,match
  for(let k=0;k<(closed?96:1);k++)for(let sign of [1,-1]){
   const idx=i=>closed?(k+i*sign+96)%96:sign===1?i:96-i
   let err=0
   for(let i=0;i<96;i+=4)err+=dist(A[i],B[idx(i)])
   if(err<best){best=err;match=idx}
  }
  return {a:A,b:A.map((_,i)=>B[match(i)])}
 }
 function change(from,to,kind){
  effect=null
  if(quiet.matches||from.length+to.length>80)return
  const removed=new Map(from.map(o=>[o.id,o])),draw=new Map()
  for(const o of to){
   const old=removed.get(o.id)
   if(old){
    removed.delete(o.id)
    if((old.type==='stroke'||o.type==='stroke')&&old.type!=='text'&&o.type!=='text'&&!old.text&&!o.text)draw.set(o.id,morph(old,o))
   }else draw.set(o.id,kind)
  }
  effect={draw,removed,start:performance.now(),duration:kind==='tidy'?310:195}
 }
 function effects(c){
  if(!effect)return
  const t=between((performance.now()-effect.start)/effect.duration,0,1)
  if(t===1||quiet.matches){effect=null;return}
  const f=1-(1-t)**3
  if(effect.removed.size){
   c.save();c.globalAlpha=1-f
   for(const o of effect.removed.values())paintObject(c,o)
   c.restore()
  }
  repaint()
  return o=>{
   const spec=effect?.draw.get(o.id)
   if(!spec)return false
   if(typeof spec==='object'){
    inkPathInterpolated(c,o,spec,f)
   }else{
    const b=bounds(o),x=b.x+b.w/2,y=b.y+b.h/2,s=1-.08*(1-f)+.015*Math.sin(t*Math.PI)
    c.save();c.translate(x,y);c.scale(s,s);c.translate(-x,-y);c.globalAlpha=f
    paintObject(c,o);c.restore()
   }
   return true
  }
 }
 function inkPathInterpolated(c,o,p,f){
  c.save();c.beginPath();c.strokeStyle=prefs.ink(c,o.color);c.lineWidth=o.width;c.lineCap=c.lineJoin='round'
  p.a.forEach((a,i)=>c.lineTo(...mix(a,p.b[i],f)))
  c.stroke();c.restore()
 }
 return {plan,paint,play,quiet,view,glide,tab,docks,settle,change,effects,animate}
})()
