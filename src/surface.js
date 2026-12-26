'use strict'
const $=id=>document.getElementById(id), paper=$('paper'), ctx=paper.getContext('2d'), label=$('label')
const colors=['#19263f','#335de4','#05835f','#da4d46','#e58a17','#8651c9']
const names=['Ink','Blue','Green','Coral','Amber','Violet']
const widths=[2,3.5,6.5], native=window.webkit?.messageHandlers?.studio
let scene={version:1,items:[],undo:[],redo:[],view:{x:0,y:0,z:1}}
let mode='pen',color=colors[0],width=widths[1],gesture=null,editor=null,selected=null,preview=null,actor=null,pan=false,loaded=false
let ratio=1,prevView,saveTimer,needFrame=false
const uuid=()=>crypto.randomUUID?.() || Date.now()+'-'+Math.random()
const desk=$('desk')
ctx.onDark=prefs.darkBoard
function xy(e){
 const r=paper.getBoundingClientRect()
 return [e.clientX-r.left,e.clientY-r.top]
}
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const mix=(a,b,t)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]
const world=([x,y])=>[(x-scene.view.x)/scene.view.z,(y-scene.view.y)/scene.view.z]
const screenXY=([x,y])=>[x*scene.view.z+scene.view.x,y*scene.view.z+scene.view.y]
const get=id=>scene.items.find(o=>o.id===id)
const types=['stroke','box','ellipse','diamond','arrow','line','text','input','database','person','entity','activation','lifeline','reply','relation']
const between=(n,a,b)=>Math.max(a,Math.min(b,n))
const rawBox=(x,y,w,h)=>({x:Math.min(x,x+w),y:Math.min(y,y+h),w:Math.abs(w),h:Math.abs(h)})
const connectors=['arrow','line','lifeline','reply','relation']
const shapes=['box','ellipse','diamond','input','database','person','entity','activation']
function bounds(o) {
 if(o.type==='stroke')return extent(o.points)
 if(o.type==='text'){
   let lines=o.text.split('\n')
   let w=Math.max(1,...lines.map(l=>[...l].reduce((n,c)=>n+glyph(c).w,0)))*o.size/10,h=(lines.length*1.6-.4)*o.size
   return {x:o.x-w/2,y:o.y-h/2,w,h}
 }
 return rawBox(o.x,o.y,o.w,o.h)
}
function extent(pts){
 let x=Infinity,y=x,r=-x,b=-x
 for(let [u,v] of pts){x=Math.min(x,u);y=Math.min(y,v);r=Math.max(r,u);b=Math.max(b,v)}
 return {x,y,w:r-x,h:b-y}
}
function groupBounds(items=scene.items){
 return extent(items.flatMap(o=>{let b=bounds(o);return [[b.x,b.y],[b.x+b.w,b.y+b.h]]}))
}
function pack(o){
 let v={id:uuid(),color:colors[0],width:3.5,size:30,text:'',...o}
 if(!types.includes(v.type)||!/^#[0-9a-f]{6}$/i.test(v.color)||typeof v.text!=='string'||v.text.length>2500||!Number.isFinite(v.width)||v.width<.5||v.width>60||!(v.size>=6&&v.size<=600))throw Error('Invalid drawing style')
 const good=n=>Number.isFinite(n)&&Math.abs(n)<1e6
 if(v.type==='stroke'){
  if(!Array.isArray(v.points)||v.points.length<1||v.points.length>50000||!v.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(good)))throw Error('Expected points')
 }else if(![v.x,v.y,...(v.type==='text'?[]:[v.w,v.h])].every(good)) throw Error('Use x, y and for shapes w, h')
 return v
}
function segmentDistance(p,a,b){
 const dx=b[0]-a[0],dy=b[1]-a[1], t=between(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1),0,1)
 return dist(p,mix(a,b,t))
}
function simplify(pts,eps){
 let keep=new Set([0,pts.length-1]),stack=[[0,pts.length-1]]
 while(stack.length){
  const [a,b]=stack.pop()
  let d=eps,index=-1
  for(let i=a+1;i<b;i++){const v=segmentDistance(pts[i],pts[a],pts[b]);if(v>d){index=i;d=v}}
  if(index!==-1){keep.add(index);stack.push([a,index],[index,b])}
 }
 return pts.filter((p,i)=>keep.has(i))
}
function smooth(p,curvature=.45){
 if(p.length<3)return p
 let prev=p[0],out=[prev]
 for(let i=1;i<p.length-1;i++){
  let center=p[i],a=mix(center,p[i-1],curvature),b=mix(center,p[i+1],curvature)
  out.push(a)
  for(let t=.25;t<=1;t+=.25)out.push(mix(mix(a,center,t),mix(center,b,t),t))
  prev=b
 }
 out.push(p[p.length-1]);return out
}
function cleanStroke(o) {
 const p=o.points, {x,y,w,h}=bounds(o),diag=Math.hypot(w,h), end=p[p.length-1],start=p[0]
 if(p.length<3 || diag<6) return o
 const {points:original,...attrs}=o;const base={...attrs,x,y,w,h,neat:true}
 const closed=dist(start,end)<.28*diag
 if(closed && Math.min(w,h)>diag*.13) {
   const samples=[]
   for(let i=1;i<p.length;i++){
    let n=Math.ceil(dist(p[i-1],p[i])/diag*100)
    for(let k=0;k<n;k++)samples.push(mix(p[i-1],p[i],k/n))
   }
   const scores={box:0,diamond:0,ellipse:0}, quadrants=new Set()
   for(let [a,b] of samples){
    const u=(a-x)*2/w-1,v=(b-y)*2/h-1
    quadrants.add((u>0?2:0)+(v>0?1:0))
    scores.box+=Math.abs(Math.max(Math.abs(u),Math.abs(v))-1)
    scores.diamond+=Math.abs(Math.abs(u)+Math.abs(v)-1)
    scores.ellipse+=Math.abs(Math.hypot(u,v)-1)
   }
   const best=Object.keys(scores).sort((a,b)=>scores[a]-scores[b])[0]
   if(quadrants.size===4&&scores[best]<samples.length*.16)return pack({...base,type:best})
 }
 if(!closed && p.every(v=>segmentDistance(v,start,end)<diag*.10)){
  let dx=end[0]-start[0],dy=end[1]-start[1]
  if(Math.abs(dx)<diag*.14)dx=0
  if(Math.abs(dy)<diag*.14)dy=0
  return pack({...base,x:start[0],y:start[1],type:'line',w:dx,h:dy})
 }
 let q=simplify(p,Math.max(1,Math.min(diag*.023,8)))
 return {...o,points:q,neat:true}
}
function tidy(all=false){
 const last=selected?get(selected):scene.items.slice().reverse().find(o=>o.type==='stroke'&&!o.neat)
 const list=all?scene.items.filter(o=>o.type==='stroke'&&!o.neat):[last].filter(o=>o?.type==='stroke')
 if(list.length){const to=list.map(cleanStroke);motion.change(list,to,'tidy');edit(list,to)}
}
function outline(o) {
 const x=o.x,y=o.y,w=o.w,h=o.h
 if(o.type==='stroke')return [smooth(o.points,o.neat?.4:.5)]
 if(o.type==='text')return []
 if(o.type==='ellipse')return [Array.from({length:91},(_,i)=>{
  const a=i*Math.PI/45-Math.PI/2, r=o.neat?1:1+.005*Math.sin(a*3)
  return [x+w*(1+r*Math.cos(a))/2,y+h*(1+r*Math.sin(a))/2]
 })]
 const edge=(a,b,k=1)=>{
   if(o.neat)return [a,b]
   const d=dist(a,b)||1,u=(b[1]-a[1])/d,v=(a[0]-b[0])/d
   return Array.from({length:21},(_,i)=>{
     let t=i/20,p=mix(a,b,t),f=Math.sin(t*Math.PI)*Math.min(1.8,d*.008)*(Math.cos(k+t*3)+.27*Math.sin(10*t+k))
     return [p[0]+u*f,p[1]+v*f]
   })
 }
 const b=bounds(o),l=b.x,t=b.y,r=l+b.w,k=t+b.h,m=(l+r)/2,n=(t+k)/2
 if(o.type==='person'){
  const radius=Math.min(b.w*.18,b.h*.117),x1=Math.min(b.w*.35,b.h*.24)
  const head=Array.from({length:45},(_,i)=>[m+Math.sin(i*Math.PI/22)*radius,t+radius-Math.cos(i*Math.PI/22)*radius])
  return [head,edge([m,t+2*radius],[m,t+b.h*.52]),edge([m-x1,t+b.h*.34],[m+x1,t+b.h*.34]),
   [...edge([m-x1,t+b.h*.76],[m,t+b.h*.52]),...edge([m,t+b.h*.52],[m+x1,t+b.h*.76])]]
 }
 if(o.type==='input'){
  const slant=b.w*.16
  return [[...edge([l+slant,t],[r,t]),...edge([r,t],[r-slant,k]),...edge([r-slant,k],[l,k]),...edge([l,k],[l+slant,t])]]
 }
 if(o.type==='database'){
  const ry=Math.min(b.w*.13,b.h*.13)
  const arc=(cy,N)=>Array.from({length:N+1},(_,i)=>[m-b.w/2*Math.cos(i*Math.PI/36),cy+ry*Math.sin(i*Math.PI/36)])
  return [arc(t+ry,72),[...edge([l,t+ry],[l,k-ry]),...arc(k-ry,36),...edge([r,k-ry],[r,t+ry])]]
 }
 if(o.type==='box'||o.type==='entity'||o.type==='activation'){
  let z=Math.min(o.type==='activation'?1:o.neat?6:9,b.w/5,b.h/5),pts=[]
  for(let [a,c,ang] of [[r-z,t+z,-90],[r-z,k-z,0],[l+z,k-z,90],[l+z,t+z,180]]){
    const arc=Array.from({length:7},(_,i)=>[a+z*Math.cos((ang+i*15)*Math.PI/180),c+z*Math.sin((ang+i*15)*Math.PI/180)])
    if(!pts.length)pts.push([l+z,t])
    pts.push(...edge(pts[pts.length-1],arc[0],ang).slice(1),...arc.slice(1))
  }
  return o.type==='entity'?[pts,edge([l,t+b.h*.35],[r,t+b.h*.35])]:[pts]
 }
 if(o.type==='diamond')return [[...edge([m,t],[r,n]),...edge([r,n],[m,k],2),...edge([m,k],[l,n],3),...edge([l,n],[m,t],4)]]
 let a=[x,y],tip=[x+w,y+h],shaft=edge(a,tip)
 if(o.type==='line'||o.type==='lifeline')return [shaft]
 if(o.type==='relation'){
   const vec=(d,h)=>{const L=Math.hypot(w,o.h)||1;return [(d*w-h*o.h)/L,(d*o.h+h*w)/L]}
   const at=(origin,d,h)=>vec(d,h).map((n,i)=>n+origin[i])
   const u=Math.min(12,Math.hypot(w,h)/6)
   return [shaft,[at(a,u,-u),at(a,u,u)],[at(tip,0,-u),at(tip,-1.6*u,0),at(tip,0,u)]]
 }
 let angle=Math.atan2(h,w),len=Math.min(Math.hypot(w,h)*.32,12+o.width*2.4)
 const branch=t=>[tip[0]-len*Math.cos(angle+t),tip[1]-len*Math.sin(angle+t)]
 return [shaft,[branch(.48),tip,branch(-.48)]]
}
const cache=new WeakMap()
function paths(o) {
 if(cache.has(o))return cache.get(o)
 let p=outline(o).map((points,i)=>({points,width:o.width,dash:!i&&['lifeline','reply'].includes(o.type)}))
 if(o.text){
  let b=bounds(o)
  if(o.type==='entity'){
   const [header,...body]=o.text.split('\n')
   p.push(...writing({...o,text:header},{...b,h:b.h*.35}))
   if(body.length)p.push(...writing({...o,text:body.join('\n'),size:o.size*.77},{...b,y:b.y+b.h*.35,h:b.h*.65}))
  }else{
   if(o.type==='input'){b.x+=b.w*.13;b.w*=.74}
   if(o.type==='database'){b.y+=b.h*.22;b.h*=.68}
   if(o.type==='person'){b.y+=b.h*.79;b.h*=.21}
   p.push(...writing(o,b))
  }
 }
 for(let path of p)if(path.points) {
  let len=0
  path.steps=path.points.map((a,i)=>len+=i?dist(a,path.points[i-1]):0)
  path.len=len
 }
 cache.set(o,p);return p
}
function hit(p,interior=true,ignored=new Set()){
 for(let i=scene.items.length-1;i>=0;i--){
  const o=scene.items[i],b=bounds(o),slop=8/scene.view.z+o.width/2
  if(ignored.has(o.id)||p[0]<b.x-slop||p[1]<b.y-slop||p[0]>b.x+b.w+slop||p[1]>b.y+b.h+slop)continue
  if(interior&&o.target&&(p[0]<b.x||p[0]>b.x+b.w||p[1]<b.y||p[1]>b.y+b.h))continue
  if(o.type==='text'||interior&&shapes.includes(o.type))return o
  for(let path of paths(o))if(path.points&&path.points.some((q,j)=>segmentDistance(p,path.points[Math.max(0,j-1)],q)<slop))return o
 }
}
function inkPath(c,p,color,f=1){
 c.fillStyle=c.strokeStyle=prefs.ink(c,color)
 if(p.glyph){c.font=p.size+'px "Chalkboard SE", sans-serif';c.save();c.globalAlpha*=f;c.fillText(p.glyph,p.x,p.y);c.restore();return [p.x,p.y]}
 const pts=p.points, until=p.len*f
 c.lineCap=c.lineJoin='round';c.lineWidth=p.width
 let cur=pts[0]
 c.beginPath()
 if(!p.len){c.arc(cur[0],cur[1],p.width/2,0,Math.PI*2);c.fill();return cur}
 c.moveTo(...cur)
 for(let i=1;i<pts.length;i++){
  if(p.steps[i]>until){
    cur=mix(pts[i-1],pts[i],(until-p.steps[i-1])/(p.steps[i]-p.steps[i-1]))
    c.lineTo(...cur);break
  }
  cur=pts[i];c.lineTo(...cur)
 }
 if(p.dash)c.setLineDash([p.width*3.5,p.width*2.5])
 c.stroke()
 if(p.dash)c.setLineDash([])
 return cur
}
function paintObject(c,o){
 for(let p of paths(o))inkPath(c,p,o.color)
}
// Destinations are independent of the reader's passage links. Resolve names on demand.
function targetOf(o){
 const t=o?.target
 if(!t)return null
 if(t.drawing){
  const name=library.destination(t.drawing)
  return name?{drawing:t.drawing,label:'Open drawing · '+name}:null
 }
 if(typeof t.url!=='string'||t.url.length>2048||!/^https:\/\//.test(t.url))return null
 try{
  const url=new URL(t.url)
  if(url.protocol==='https:'&&url.hostname&&!url.username&&!url.password)
   return {url:url.href,label:'Open in browser · '+url.href}
 }catch{}
 return null
}
function setTargets(m){
 if(!m.drawingId||!m.targets||typeof m.targets!=='object'||Array.isArray(m.targets))throw Error('Specify a drawing and targets')
 const before=[],after=[]
 for(const [id,t] of Object.entries(m.targets)){
  const o=get(id)
  if(!o)throw Error('Unknown mark')
  const next={...o}
  if(t===null)delete next.target
  else{
   if(typeof t!=='object'||Object.keys(t).length!==1||!targetOf({target:t}))throw Error('Invalid destination')
   if(o.type!=='box'&&o.type!=='text')throw Error('Link a box or text')
   next.target=t
  }
  if(JSON.stringify(o.target)!==JSON.stringify(next.target)){before.push(o);after.push(next)}
 }
 edit(before,after)
 return {changed:after.length}
}
function badgeRadius(b,z){return Math.min(8,Math.max(4,b.h*z*.22))}
// Ink annotations may cross a link. Shift-click uses the normal editing order.
function selectHit(p){
 const z=scene.view.z
 for(let i=scene.items.length-1;i>=0;i--){
  const o=scene.items[i]
  if(o.type==='stroke'||connectors.includes(o.type))continue
  const b=bounds(o),x=(b.x+b.w-p[0])*z,y=(p[1]-b.y)*z
  const inside=x>=0&&x<=b.w*z&&y>=0&&y<=b.h*z
  const r=badgeRadius(b,z)
  if(o.target&&(inside||(o.type==='box'?Math.hypot(x-r,y)<=r:x>=0&&x<=b.w*z&&y>=0&&y<=b.h*z+2))&&targetOf(o))return o
  if(inside)break
 }
 return hit(p)
}
// Highlight only on changes of destination. No loop runs on a resting canvas.
let hoveredLink=null
function highlightLink(mark=null){
 if(!mark)paper.removeAttribute('title')
 if(hoveredLink===mark)return
 hoveredLink=mark
 repaint()
}
paper.addEventListener('pointerleave',()=>highlightLink())
window.addEventListener('blur',()=>highlightLink())
// Draw affordances in screen space so a fit-to-window view still shows the arrow.
function drawLink(o,z){
 const t=targetOf(o)
 if(!t)return
 const b=bounds(o),text=o.type==='text',r=badgeRadius(b,z)
 ctx.save()
 ctx.translate(b.x+b.w,b.y+b.h)
 ctx.scale(1/z,1/z)
 ctx.fillStyle=ctx.strokeStyle=prefs.ink(ctx,'#085fc9')
 const over=hoveredLink===o
 const glow=prefs.darkBoard()?'#68c5ff':'#1971ed'
 ctx.lineWidth=over?2:1.2
 if(over){
  ctx.save()
  ctx.fillStyle=glow;ctx.globalAlpha=.09
  ctx.beginPath();ctx.roundRect(-b.w*z,-b.h*z,b.w*z,b.h*z,5);ctx.fill()
  ctx.restore()
 }
 if(text){
  ctx.save()
  ctx.strokeStyle=glow;ctx.globalAlpha=over ? .24 : .12;ctx.lineWidth=over?6:4
  ctx.beginPath();ctx.moveTo(-b.w*z,1);ctx.lineTo(0,1);ctx.stroke()
  ctx.restore()
  ctx.beginPath();ctx.moveTo(-b.w*z,1);ctx.lineTo(0,1);ctx.stroke()
 }else{
  ctx.translate(-r,-b.h*z)
  const outer=r+(over?10:6),halo=ctx.createRadialGradient(0,0,r-1,0,0,outer)
  halo.addColorStop(0,glow+(over?'99':'5c'));halo.addColorStop(1,glow+'00')
  ctx.save();ctx.fillStyle=halo
  ctx.fillRect(-outer,-outer,outer*2,outer*2);ctx.restore()
  ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI);ctx.fill()
  ctx.strokeStyle=prefs.paper();ctx.stroke()
  ctx.scale(r/8,r/8)
  ctx.lineWidth=1.8;ctx.lineCap='round';ctx.lineJoin='round'
  ctx.beginPath();ctx.moveTo(-3,3);ctx.lineTo(3,-3);ctx.lineTo(-2,-3)
  ctx.moveTo(3,-3);ctx.lineTo(3,2);ctx.stroke()
 }
 ctx.restore()
}
function drawActor(){
 if(actor)motion.paint(ctx,actor,actor.time,scene.view.z)
}
function render(){
 needFrame=false
 ctx.setTransform(ratio,0,0,ratio,0,0);ctx.fillStyle=prefs.paper();ctx.fillRect(0,0,paper.clientWidth,paper.clientHeight)
 const v=motion.view()
 ctx.translate(v.x,v.y);ctx.scale(v.z,v.z)
 if(actor?.preview){drawActor();return}
 const fx=motion.effects(ctx)
 for(let o of scene.items){
  if(gesture?.erased?.has(o.id)||gesture?.moving?.id===o.id)continue
  if(editor?.id===o.id) {if(o.type!=='text')paintObject(ctx,{...o,text:''});continue}
  if(!fx?.(o)){paintObject(ctx,o);if(o.target)drawLink(o,v.z)}
 }
 if(preview)paintObject(ctx,preview)
 let selectedObject=get(selected)
 if(selectedObject&&!gesture&&!editor){
  const b=bounds(selectedObject),p=8/v.z
  ctx.strokeStyle='#4775fe';ctx.lineWidth=1.4/v.z;ctx.setLineDash([5/v.z,4/v.z]);ctx.strokeRect(b.x-p,b.y-p,b.w+p*2,b.h+p*2);ctx.setLineDash([])
  for(let [x,y] of grips(selectedObject)){
    ctx.fillStyle='white';ctx.beginPath();ctx.arc(x,y,5/v.z,0,Math.PI*2);ctx.fill();ctx.stroke()
  }
 }
 drawActor()
}
function repaint(){if(!needFrame){needFrame=true;requestAnimationFrame(render)}}
function resize(){
 ratio=Math.min(2,devicePixelRatio||1)
 const w=Math.round(paper.clientWidth*ratio),h=Math.round(paper.clientHeight*ratio)
 if(paper.width!==w)paper.width=w
 if(paper.height!==h)paper.height=h
 if(editor)layoutInput()
 repaint()
}
function save(){
 if(!loaded)return
 clearTimeout(saveTimer)
 library.write()
}
function update(){
 if(walk.visible())walk.changed()
 $('replayInk').disabled=!scene.items.length
 if(!get(selected))selected=null;reader.syncLinks()
 $('undo').disabled=!scene.undo.length;$('redo').disabled=!scene.redo.length
 $('tidy').disabled=selected?get(selected).type!=='stroke':!scene.items.some(o=>o.type==='stroke'&&!o.neat)
 $('trash').disabled=!scene.items.length
 $('ratio').textContent=Math.round(scene.view.z*100)+'%'
 repaint()
}
function place(remove,insert){
 const removed=new Set(remove.map(e=>e.item.id))
 scene.items=scene.items.filter(o=>!removed.has(o.id))
 for(const p of insert)scene.items.splice(p.index,0,p.item)
}
function edit(from,to){
 if(!from.length&&!to.length)return
 if(scene.story&&from.length)for(const o of to)if(from.some(f=>f.id===o.id))o.amended=true
 const current=scene.items
 let before=from.map(item=>({item,index:current.indexOf(item)})).filter(o=>o.index>=0).sort((a,b)=>a.index-b.index)
 let after=to.map((item,i)=>({item,index:before.find(o=>o.item.id===item.id)?.index??(current.length-before.length+i)})).sort((a,b)=>a.index-b.index)
 place(before,after)
 scene.undo.push({before,after})
 if(scene.undo.length>100)scene.undo.shift()
 scene.redo=[];update();save()
}
function step(redo=false){
 if(gesture||editor)return
 const src=redo?scene.redo:scene.undo,dst=redo?scene.undo:scene.redo
 let delta=src.pop();if(!delta)return
 motion.change((redo?delta.before:delta.after).map(p=>p.item),(redo?delta.after:delta.before).map(p=>p.item),'history')
 selected=null;place(redo?delta.before:delta.after,redo?delta.after:delta.before);dst.push(delta)
 update();save()
}
function changeView(v,ms=0){
 if(editor)return
 highlightLink();motion.glide(motion.view(),ms)
 scene.view=v;update();clearTimeout(saveTimer);saveTimer=setTimeout(save,130)
}
function zoom(f,x=paper.clientWidth/2,y=paper.clientHeight/2,ms=0){
 if(gesture||editor)return
 const point=world([x,y]),z=between(scene.view.z*f,.1,6)
 changeView({x:x-z*point[0],y:y-z*point[1],z},ms)
}
function framed(b,maxZoom=1.6,padding=32){
 const w=paper.clientWidth,h=paper.clientHeight,p=Math.min(padding,w/8,h/8)
 const z=between(Math.min((w-2*p)/(b.w||1),(h-2*p)/(b.h||1)),.1,maxZoom)
 return {x:w/2-(b.x+b.w/2)*z,y:h/2-(b.y+b.h/2)*z,z}
}
function fit(){
 if(!scene.items.length){changeView({x:0,y:0,z:1},280);return}
 changeView(framed(groupBounds()),380)
}
function png(numbered=false,doc=scene){
 const b=doc.items.length?groupBounds(doc.items):{x:0,y:0,w:paper.clientWidth,h:paper.clientHeight}
 const off=document.createElement('canvas'), s=Math.min(2,7200/(b.w+120),7200/(b.h+120))
 off.width=Math.ceil((b.w+120)*s);off.height=Math.ceil((b.h+120)*s)
 const c=off.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,off.width,off.height)
 c.scale(s,s);c.translate(60-b.x,60-b.y);doc.items.forEach(o=>paintObject(c,o))
 if(numbered){
  doc.items.forEach((o,j)=>{
    let b=bounds(o),x=b.x-12,y=b.y-12
    c.beginPath();c.arc(x,y,12,0,2*Math.PI);c.fillStyle='#274ed7';c.fill()
    c.fillStyle='white';c.font='600 13px -apple-system, sans-serif';c.textAlign='center';c.fillText(String(j+1),x,y+4)
  })
 }
 return off.toDataURL('image/png').split(',')[1]
}
function play(items,speed=1){return motion.play(items,speed)}
function translate(o,dx,dy){
 return o.type==='stroke'?{...o,points:o.points.map(([x,y])=>[x+dx,y+dy])}:{...o,x:o.x+dx,y:o.y+dy}
}
function state(){
 let [x,y]=world([0,0]),v=scene.view
 return {count:scene.items.length,undo:scene.undo.length,redo:scene.redo.length,zoom:v.z,visible:{x,y,w:paper.clientWidth/v.z,h:paper.clientHeight/v.z},drawing:library.info(),busy:!!(gesture||editor||actor||document.querySelector('dialog[open]')),
 items:scene.items.map(o=>({id:o.id,type:o.type,text:o.text,bounds:bounds(o),color:o.color,by:o.by||'user',decision:o.decision||'open',links:o.links||[],...(o.target?{target:o.target}:{})}))}
}
window.surface={
 start(doc,connector){walk.init();connection.init(connector);library.start(doc);return true},
 zoom(f,x,y){
  const r=paper.getBoundingClientRect()
  if(x>=r.left&&x<r.right&&y>=r.top&&y<r.bottom)zoom(f,x-r.left,y-r.top)
 },
 download(){native?.postMessage({op:'export',name:library.info()?.name.replace(/[\/:]/g,'-'),png:png()})},
 async request(m){
  try{
   if(!loaded)return {error:'Board loading'}
   if(m.op==='follow'){if(!walk.visible())walk.open();return {shown:$('walkChooser').open,active:walk.visible()}}
   if(m.op==='mcp')return await connection.handle(m)
   if(m.op==='status')return {...state(),readerOpen:!$('reader').hidden,mode,selected}
   if(m.drawingId&&m.drawingId!==library.info()?.id)return {error:'The active drawing changed'}
   if(actor?.preview&&m.op!=='image'&&m.op!=='drawings')actor.finish()
   if(['drawings','new','switch'].includes(m.op))return library.remote(m)
   if(!library.info()||document.querySelector('dialog[open]'))return {error:'Open a drawing first'}
   if(['read','link','review'].includes(m.op))return reader.request(m)
   if(m.op==='image')return {png:png()}
   if(m.op==='choose'){
    if(gesture||editor||actor)throw Error('Board in use')
    library.command(m.newTab?'new':'type')
    return {shown:$('chooser').open}
   }
   if(m.op==='guide'){diagrams.open(m.kind);return {shown:true}}
   if(m.op==='draw'){
    if(walk.visible())throw Error('Stop Follow or use the live agent connection.')
    if(document.querySelector('dialog[open]'))throw Error('A dialog is open')
    if(!Array.isArray(m.items)||!m.items.length||m.items.length>50)throw Error('Use 1 to 50 items')
    if(m.items.some(o=>o.target!==undefined))throw Error('Use targets to set destinations')
    const items=m.items.map(o=>pack({...o,id:uuid(),by:'assistant',decision:'inferred'}))
    await play(items,Number(m.speed)||1)
    return {added:items.map(i=>i.id),count:scene.items.length}
   }
   if(gesture||editor||document.querySelector('dialog[open]'))return {error:'The board is in use. Wait for the person drawing to finish.'}
   if(m.op==='targets'){if(actor)throw Error('Board in use');return setTargets(m)}
   if(m.op==='undo'||m.op==='redo')step(m.op==='redo')
   else if(m.op==='fit')fit()
   else if(m.op==='tidy')tidy(m.all)
   else if(m.op==='change'){
    if(m.changes&&Object.keys(m.changes).some(k=>!['text','x','y','width','size','w','h','color','points'].includes(k))) throw Error('Only drawing changes allowed')
    let old=get(m.id);if(!old)throw Error('Unknown mark')
    let item=pack({...old,...m.changes,id:old.id})
    if(m.dx||m.dy)item=pack(translate(item,m.dx||0,m.dy||0))
    edit([old],[item])
   }
   else if(m.op==='remove'&&get(m.id))edit([get(m.id)],[])
   else throw Error('Invalid command')
   return state()
  }catch(e){return {error:e.message}}
 }
}
const icons={
 undo:'M5 9h10a5 5 0 0 1 0 10h-4M9 4 4 9l5 5',
 redo:'M19 9H9a5 5 0 0 0 0 10h4M15 4l5 5-5 5',
 select:'M4 3l16 9-7 1 4 7-3 1.5-4-7L5 20Z',
 hand:'M7 12V6a1.6 1.6 0 0 1 3.2 0v5-7a1.6 1.6 0 0 1 3.2 0v7-6a1.6 1.6 0 0 1 3.2 0v7-4a1.6 1.6 0 1 1 3.2 0v6q0 7-7 7-4 0-6-3L3 12q-1.1-3.8 2-2l2 2Z',
 pen:'M4 15 16 3q1-1 2 0l3 3-13 14-6 2Z M13 6l5 5M4 15l4 5M2 22l3-3',
 eraser:'M3 13 13 3q1-1 2 0l6 6q1 1 0 2l-9 9H8l-5-5q-1-1 0-2ZM8 8l8 8M10 20h11',
 box:'M6 4h12q3 0 3 3v10q0 3-3 3H6q-3 0-3-3V7q0-3 3-3Z',
 diamond:'M12 2 22 12 12 22 2 12Z',
 ellipse:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0',
 arrow:'M4 20 20 4M8 4h12v12',
 text:'M4 8V4h16v4M12 4v16M8 20h8',
 line:'M4 20 20 4',
 minus:'M5 12h14',plus:'M5 12h14M12 5v14',
 fit:'M4 9V4h5M15 4h5v5M4 15v5h5M15 20h5v-5',
 tidy:'m3 18 11-11 3 3L6 21q-1 1-2 0l-1-1q-1-1 0-2ZM11 10l3 3M7 2v5M4.5 4.5h5M19 2v4M17 4h4M19 14v6M16 17h6',
 export:'M5 15v5h14v-5M12 15V3M7 8l5-5 5 5',
 trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9q0-3 3-3t3 3c0 2-3 2-3 5M12 17v.4',
 book:'M12 6Q8 3 2 5v14q5-2 10 1 5-3 10-1V5q-6-2-10 1v14M5 8l4 1M5 12l4 1'
}
let tipTimer
function tipOff(){clearTimeout(tipTimer);$('tip').hidden=true}
function button(dock,id,title,fn,content){
 let b=document.createElement('button')
 b.id=id;b.setAttribute('aria-label',title)
 b.innerHTML=content??('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[id]+'"/></svg>')
 b.addEventListener('mouseenter',()=>{
  tipOff();tipTimer=setTimeout(()=>{
   const r=b.getBoundingClientRect(),t=$('tip');t.textContent=title;t.hidden=false
   t.style.left=between(r.x+r.width/2,t.offsetWidth/2+8,innerWidth-t.offsetWidth/2-8)+'px'
   t.style.top=(r.y<innerHeight/2?r.bottom+14:r.top-43)+'px'
  },450)
 })
 b.addEventListener('mouseleave',tipOff);b.addEventListener('click',e=>{tipOff();fn(e)})
 $(dock).appendChild(b);return b
}
function divide(dock){let d=document.createElement('div');d.className='divider';$(dock).appendChild(d)}
const modes={select:'Select · V',hand:'Pan · H or Space',pen:'Pen · P',eraser:'Eraser · E',box:'Box · B',ellipse:'Oval · O',diamond:'Decision · D',arrow:'Arrow · A',line:'Line · L',text:'Text · T'}
function setMode(m,keep=false){
 if(!keep||m!==mode)diagrams.clear()
 if(!keep)selected=null
 mode=m
 highlightLink()
 diagrams.active(m)
 Object.keys(modes).forEach(k=>$(k).setAttribute('aria-pressed',m===k))
 paper.style.cursor=({select:'default',hand:'grab',text:'text',eraser:'cell'})[mode]||'crosshair'
 update()
}
button('history','undo','Undo · ⌘Z',()=>step())
button('history','redo','Redo · ⇧⌘Z',()=>step(true))
for(let k of Object.keys(modes)){
 if(['pen','box'].includes(k))divide('tools')
 button('tools',k,modes[k],()=>setMode(k))
}
const typeTools=document.createElement('div')
typeTools.id='typeTools';$('tools').append(typeTools)
divide('tools')
button('tools','tidy','Tidy sketch · C   /   All sketches · ⇧C',e=>tidy(e.shiftKey))
button('actions','book','Read the document · R',()=>reader.toggle())
button('actions','export','Export PNG · ⇧⌘E',()=>surface.download())
button('actions','trash','Clear marks · Undo with ⌘Z',()=>{$('eraseAll').returnValue='no';$('eraseAll').showModal()})
button('actions','help','Shortcuts · ?',()=>$('guide').showModal())
$('eraseAll').onclose=()=>{if($('eraseAll').returnValue==='yes')edit(scene.items,[])}
function setInk(c,w){
 if(c)color=c
 if(w)width=w
 colors.forEach((c,i)=>$('color'+i).setAttribute('aria-pressed',color===c))
 widths.forEach((w,i)=>$('width'+i).setAttribute('aria-pressed',width===w))
 let o=get(selected)
 if(o && (c||w))edit([o],[{...o,...(c?{color:c}:{width:w})}])
}
colors.forEach((c,i)=>{
 const b=button('ink','color'+i,names[i]+' · '+(i+1),()=>setInk(c),'<span></span>')
 b.className='color';b.style.setProperty('--color',c);b.style.setProperty('--shown',prefs.lift(c))
})
divide('ink')
widths.forEach((w,i)=>{
 const b=button('ink','width'+i,['Fine','Medium','Bold'][i],()=>setInk(null,w),'<span></span>')
 b.className='width';b.style.setProperty('--width', (w*1.8)+'px')
})
button('navigation','minus','Zoom out',()=>zoom(.8,undefined,undefined,210))
button('navigation','ratio','Actual size · 0',()=>zoom(1/scene.view.z,undefined,undefined,230),'100%')
button('navigation','plus','Zoom in',()=>zoom(1.25,undefined,undefined,210))
divide('navigation')
button('navigation','fit','Fit drawing · F',fit)
function layoutInput(){
 const b=bounds(editor),p=screenXY([b.x+b.w/2,b.y+b.h/2]),size=between(editor.size*scene.view.z,14,80)
 let lines=label.value.split('\n'),max=Math.max(...lines.map(l=>l.length))
 let w=between(Math.max(5,max+2)*size*.66,130,paper.clientWidth-42),h=(lines.length*size*1.4)+14
 Object.assign(label.style,{left:between(p[0]-w/2,6,paper.clientWidth-w-6)+'px',top:between(p[1]-h/2,8,paper.clientHeight-h-8)+'px',width:w+'px',height:h+'px',font:size+'px/1.4 "Chalkboard SE", sans-serif',color:prefs.ink(ctx,editor.color)})
}
function beginLabel(p,o){
 if(!o||!(shapes.includes(o.type)||o.type==='text'))o=pack({type:'text',color,width,x:p[0],y:p[1],size:29})
 editor=o;label.value=o.text;label.hidden=false;layoutInput();label.focus();label.select();repaint()
}
function endLabel(commit){
 if(!editor)return
 let o=editor,old=get(o.id),text=label.value.trim()
 editor=null;label.hidden=true
 if(commit&&text!==o.text){
   if(!text&&o.type==='text'){if(old)edit([old],[])}
   else edit(old?[old]:[],[{...o,text}])
 }
 if(get(o.id)){selected=o.id;setMode('select',true)}
 repaint()
}
label.maxLength=2500
// The system Undo can still reach this field after it closes.
label.oninput=()=>{if(editor)layoutInput()}
label.onblur=()=>endLabel(true)
label.onkeydown=e=>{
 if(e.isComposing)return
 if(e.key==='Escape'||(e.key==='Enter'&&!e.shiftKey)){e.preventDefault();endLabel(e.key==='Enter');paper.focus()}
 e.stopPropagation()
}
function grips(o){
 if(o&&connectors.includes(o.type))return [[o.x,o.y],[o.x+o.w,o.y+o.h]]
 if(!o||!shapes.includes(o.type))return []
 const {x,y,w,h}=bounds(o)
 return [[x,y],[x+w/2,y],[x+w,y],[x+w,y+h/2],[x+w,y+h],[x+w/2,y+h],[x,y+h],[x,y+h/2]]
}
const nearGrip=p=>grips(get(selected)).findIndex(q=>dist(p,q)<12/scene.view.z)
function newShape(type,p,q,constrain){
 let [x,y]=p,w=q[0]-x,h=q[1]-y
 if(constrain){
  if(shapes.includes(type))h=Math.sign(h||1)*Math.abs(w)
  else {let a=Math.round(Math.atan2(h,w)*4/Math.PI)*Math.PI/4;w=Math.cos(a)*dist(p,q);h=Math.sin(a)*dist(p,q)}
 }
 return pack({type,color,width,x,y,w,h})
}
function drop(type,p){
 const z=scene.view.z,[W,H]=({diamond:[220,180],person:[128,178],database:[190,165],entity:[240,170],activation:[15,110]})[type]||[260,115],w=W/z,h=H/z
 const o=pack({type,color,width,x:p[0]-w/2,y:p[1]-h/2,w,h,size:Math.max(6,30/z)})
 motion.change([],[o],'drop');edit([],[o]);selected=o.id;setMode('select',true)
}
function startMove(e,p){
 const follow=e.isTrusted&&!e.shiftKey&&!e.metaKey&&!e.ctrlKey&&!e.altKey
 const index=nearGrip(p),o=index>=0?get(selected):follow?selectHit(p):hit(p)
 selected=o?.id??null
 if(o)gesture={type:'move',id:e.pointerId,p,moving:o,index,
  follow:index<0&&follow&&targetOf(o)}
 update()
}
let mouse=null
function insertion(){
 const w=paper.clientWidth,h=paper.clientHeight,p=mouse||[w/2,h/2]
 const mx=Math.min(145,w/2),my=Math.min(105,h/2)
 return world([between(p[0],mx,w-mx),between(p[1],my,h-my)])
}
paper.onpointerdown=e=>{
 if(!loaded||gesture||e.button===2)return
 if(editor){endLabel(true);return}
 highlightLink();motion.settle();tipOff();paper.focus({preventScroll:true})
 const p=world(xy(e)),type=pan||e.button===1?'hand':mode
 if(type==='text'){diagrams.clear();beginLabel(p,hit(p));return}
 if(e.detail===2 && type==='select' && hit(p)){beginLabel(p,hit(p));return}
 paper.setPointerCapture(e.pointerId)
 if(type==='select'){startMove(e,p);return}
 let g=gesture={type,id:e.pointerId,p,start:xy(e),view:scene.view}
 selected=null
 if(type==='hand')paper.style.cursor='grabbing'
 if(type==='pen'){
  preview=pack({type:'stroke',points:[p],color,width})
  g.raw=p
 }
 if(type==='eraser'){g.erased=new Set();let o=hit(p,false);if(o)g.erased.add(o.id)}
 update()
}
function track(e,final=false){
 let p=world(xy(e)),g=gesture
 mouse=xy(e)
 if(!g){
  if(mode==='select'){
   const k=nearGrip(p),o=k<0&&(e.shiftKey?hit(p):selectHit(p)),t=!e.shiftKey&&targetOf(o)
   highlightLink(t?o:null)
   if(t)paper.title=t.label+' · Shift-click to select'
   paper.style.cursor=k<0?(t?'pointer':o?'move':'default'):connectors.includes(get(selected)?.type)?'crosshair':['nwse','ns','nesw','ew'][k%4]+'-resize'
  }
  return
 }
 if(g.id!==e.pointerId)return
 let dx=p[0]-g.p[0],dy=p[1]-g.p[1]
 if(g.type==='hand')changeView({...g.view,x:g.view.x+mouse[0]-g.start[0],y:g.view.y+mouse[1]-g.start[1]})
 else if(g.type==='move'){
   if(g.follow&&Math.hypot(dx,dy)*scene.view.z>=4)g.follow=null
   if(g.index<0)preview=translate(g.moving,dx,dy)
   else if(connectors.includes(g.moving.type)){
    const old=g.moving
    let [a,b]=grips(old),i=g.index
    const q=newShape(old.type,i?a:p,i?p:b,e.shiftKey)
    preview={...old,x:q.x,y:q.y,w:q.w,h:q.h}
   }
   else {
    const {x,y,w,h}=bounds(g.moving),i=g.index
    let l=x,r=x+w,t=y,b=y+h
    if([0,6,7].includes(i))l+=dx
    if([2,3,4].includes(i))r+=dx
    if([0,1,2].includes(i))t+=dy
    if([4,5,6].includes(i))b+=dy
    if(Math.abs(r-l)>12&&Math.abs(b-t)>12)preview={...g.moving,...rawBox(l,t,r-l,b-t)}
   }
 }
 else if(g.type==='eraser'){
  let del=hit(p,false,g.erased);if(del)g.erased.add(del.id)
 }
 else if(g.type==='pen'){
  if(e.shiftKey){preview=newShape('line',g.p,p,false);g.straight=true}
  else if(g.straight)preview=newShape('line',g.p,p,false)
  else if(dist(g.raw,p)*scene.view.z>.85){
   let next=mix(g.raw,p,final?1:between(dist(g.raw,p)*scene.view.z/20,.44,.92))
   preview.points.push(next);cache.delete(preview);g.raw=next
  }
 }
 else preview=newShape(g.type,g.p,p,e.shiftKey)
 repaint()
}
paper.onpointermove=e=>track(e)
function endGesture(e,cancel=false){
 if(!gesture||e.pointerId!==gesture.id)return
 const g=gesture
 if(!cancel&&g.type!=='eraser')track(e,true)
 let obj=preview;preview=null;gesture=null
 if(paper.hasPointerCapture(e.pointerId))paper.releasePointerCapture(e.pointerId)
 if(!cancel){
  if(connectors.includes(g.type)&&dist(g.start,xy(e))<4){
    // A click produces an editable connector, never an invisible zero-length mark.
    const z=scene.view.z,[w,h]=g.type==='lifeline'?[0,155]:g.type==='reply'?[-190,0]:[190,0]
    obj=pack({type:g.type,x:g.p[0]-w/2/z,y:g.p[1]-h/2/z,w:w/z,h:h/z,color,width})
    selected=obj.id
   }
  if(g.type==='eraser')edit(scene.items.filter(o=>g.erased.has(o.id)),[])
  else if(g.type==='move'){
   if(g.follow&&e.isTrusted){
    selected=null
    paper.removeAttribute('title')
    if(g.follow.drawing){library.activate(g.follow.drawing,true);return}
    if(native)native.postMessage({op:'reference',url:g.follow.url})
    else library.toast(g.follow.url)
   }else if(obj&&dist(g.p,world(xy(e)))>.15)edit([g.moving],[obj])
  }else if(g.type==='hand'){save()}
  else if(shapes.includes(g.type)&&dist(g.start,xy(e))<4){drop(g.type,g.p)}
  else if(obj){
   edit([],[obj])
   if(shapes.includes(obj.type)||connectors.includes(obj.type)&&diagrams.placing()){selected=obj.id;setMode('select',true)}
  }
 }
 if(g.type!=='hand'&&!cancel)diagrams.placed()
 if(g.type==='hand')paper.style.cursor=pan?'grab':mode==='select'?'default':'crosshair'
 update()
}
paper.onpointerup=e=>endGesture(e)
paper.onpointercancel=e=>endGesture(e,true)
paper.onlostpointercapture=e=>endGesture(e,true)
paper.ondblclick=e=>{
 if(mode==='select'&&!editor){
  const p=world(xy(e)),o=hit(p)
  if(o)beginLabel(p,o)
 }
}
paper.addEventListener('wheel',e=>{
 e.preventDefault();if(gesture||editor)return
 if(e.ctrlKey||e.metaKey)zoom(Math.exp(-e.deltaY*.008),...xy(e))
 else changeView({...scene.view,x:scene.view.x-e.deltaX,y:scene.view.y-e.deltaY})
},{passive:false})
paper.oncontextmenu=e=>e.preventDefault()
window.addEventListener('keydown',e=>{
 if(e.target.matches('textarea,input,select')||document.querySelector('dialog[open]')||!loaded)return
 let k=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey
 if(mod){
  if(k==='z')step(e.shiftKey)
  else return
  e.preventDefault();return
 }
 if(e.target.closest('button')&&[' ','Enter'].includes(e.key))return
 if(e.key===' '){if(!gesture){pan=true;paper.style.cursor='grab'}e.preventDefault();return}
 if(e.repeat||gesture||e.altKey)return
 const shortcuts={v:'select',p:'pen',h:'hand',a:'arrow',e:'eraser',l:'line'}
 if(k==='escape'&&actor)actor.finish()
 else if(k==='g')diagrams.open()
 else if(k==='y')diagrams.replay()
 else if(reader.keypress(e.key)){}
 else if(k in shortcuts)setMode(shortcuts[k])
 else if(k==='b'||k==='o'||k==='d')drop(({b:'box',o:'ellipse',d:'diamond'})[k],insertion())
 else if(k==='t')beginLabel(insertion(),get(selected))
 else if(k==='c')tidy(e.shiftKey)
 else if(k==='f')fit()
 else if(k==='r')reader.toggle()
 else if(k==='?')$('guide').showModal()
 else if(k==='0')zoom(1/scene.view.z,undefined,undefined,230)
 else if(k==='escape')setMode('select')
 else if(k==='='||k==='+')zoom(1.25)
 else if(k==='-')zoom(.8)
 else if(k==='delete'||k==='backspace'){let o=get(selected);if(o)edit([o],[])}
 else if(/^[1-6]$/.test(k))setInk(colors[Number(k)-1])
 else return
 e.preventDefault()
})
function releasePan(){if(pan){pan=false;setMode(mode,true)}}
window.addEventListener('keyup',e=>{if(e.key===' ')releasePan()})
window.addEventListener('blur',releasePan)
// Preview is a layer, never a document change. Any edit immediately returns to live ink.
document.addEventListener('pointerdown',e=>{if(actor?.preview&&!e.target.closest('#replayInk'))actor.finish()},true)
document.addEventListener('keydown',e=>{
 if(actor?.preview&&e.key.toLowerCase()!=='y'){
  actor.finish()
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation()}
 }
},true)
// Palette rows can change height without a window resize.
new ResizeObserver(resize).observe(paper)
window.addEventListener('resize',resize)
prefs.init();prefs.watch(()=>{if(editor)layoutInput();repaint()})
diagrams.init();setInk();setMode('pen')
if(native)native.postMessage({op:'ready'})
else surface.start(null)
