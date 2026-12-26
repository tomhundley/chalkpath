// These examples never enter a drawing until the user explicitly creates a new tab.
const diagrams=(()=>{
 const blue='#275bd5',ink='#203556',green='#00795e',coral='#c94538',plum='#8047bc'
 const shape=(type,x,y,w,h,text='',color=blue,size=21,width=3.3)=>({type,x,y,w,h,text,color,size,width})
 const note=(x,y,text,color=ink,size=17)=>shape('text',x,y,0,0,text,color,size)
 const link=(x,y,w,h=0,color=ink,type='arrow')=>shape(type,x,y,w,h,'',color,18,2.8)
 const books={
  flow:{title:'Flowchart',lesson:'Write actions as verbs and decisions as questions. Label each path out of a decision.',
   alt:'Start, check stock and ask if the item is in stock. Yes leads to Save order. No leads to Show options.',
   marks:[shape('ellipse',28,89,128,66,'Start',ink),link(165,122,54),shape('box',229,82,189,80,'Check stock'),
    link(428,122,55),shape('diamond',494,48,176,148,'In stock?',plum,19),
    link(680,122,57,0,green),note(708,99,'Yes',green),shape('box',747,86,132,72,'Save order',green,18),
    link(626,169,79,43,coral),note(681,174,'No',coral),shape('input',709,181,178,61,'Show options',coral,17)],
   keys:[['ellipse','Start or end','Mark where the flow begins or stops.'],['box','Action','Describe one step, such as “Check stock”.'],['diamond','Decision','Branch on a question with named outcomes.'],['input','Input or output','Show what someone enters or sees.'],['arrow','Flow','Point to the next step.'],['text','Label','Name the outcome of each branch.']]},
  arch:{title:'Architecture',lesson:'Give each box one responsibility. Point arrows from the caller to the dependency and name the interaction.',
   alt:'A shopper uses a web app. The web app calls the Orders API, which reads the order database.',
   marks:[shape('person',25,68,122,142,'Shopper',ink,19),link(139,121,69),note(172,95,'uses'),
    shape('box',218,81,154,80,'Web app'),link(384,121,90),note(429,95,'calls'),
    shape('box',486,81,164,80,'Orders API',plum),link(662,121,79),note(701,95,'reads'),
    shape('database',751,60,125,123,'Orders',green,19)],
   keys:[['person','Actor','Identify who interacts with the system.'],['box','Component','Name a service, app or external system.'],['database','Data store','Show where persistent state lives.'],['arrow','Dependency','Draw one direction per interaction.'],['text','Interaction','Describe the call or event on the arrow.'],['line','Divider','Separate groups. Label what separates them.']]},
  sequence:{title:'Sequence',lesson:'Read time from top to bottom. Each participant owns a vertical lifeline. A dashed arrow shows a reply.',
   alt:'Web app requests an order from Orders API, which looks it up in Orders. Each participant replies to its caller.',
   marks:[shape('box',48,23,158,52,'Web app',blue,20),link(127,82,0,162,blue,'lifeline'),
    shape('box',366,23,168,52,'Orders API',plum,20),link(450,82,0,30,plum,'lifeline'),shape('activation',443,113,14,116,'',plum),link(450,235,0,9,plum,'lifeline'),
    shape('box',695,23,158,52,'Orders',green,20),link(774,82,0,162,green,'lifeline'),
    link(136,118,305),note(289,97,'Get order'),link(460,149,304),note(612,128,'Look up ID'),
    link(764,190,-304,0,green,'reply'),note(612,169,'Order row',green),link(441,226,-305,0,blue,'reply'),note(289,205,'Order details',blue)],
   keys:[['box','Participant','Name each caller or receiver once.'],['lifeline','Lifeline','Trace one participant down the page.'],['arrow','Message','Point from the sender to the receiver.'],['reply','Return','Point the response back to the caller.'],['text','Message label','Say what the call requests or returns.'],['activation','Activation','Mark the time a participant works on a call.']]},
  data:{title:'Data model',lesson:'Read the marks at both ends. One customer can place many orders. Each order belongs to one customer.',
   alt:'Customer has a primary key ID. Order has a primary key ID and a foreign key customer ID that refers to Customer.',
   marks:[shape('entity',64,44,249,176,'Customer\nID (PK)\nName',blue,24),link(315,132,267,0,ink,'relation'),
    note(448,105,'places',ink,20),note(352,163,'one',blue,17),note(543,163,'many',plum,17),
    shape('entity',585,44,251,176,'Order\nID (PK)\nCustomer ID (FK)',plum,24)],
   keys:[['entity','Entity','Put the name first, then one field per line.'],['relation','One to many','Draw from the single bar to the fork.'],['text','Key label','PK identifies a row. FK refers to another row.'],['line','Association','Connect related entities and label both ends.']]},
  security:{title:'Security',lesson:'Draw the trust boundary first. Label what crosses it and show where a request can be denied.',
   alt:'A client sends an order ID across the trust boundary. Only an authorized request can reach order data.',
   marks:[link(273,42,0,202,coral,'lifeline'),note(273,20,'Trust boundary',coral),
    shape('person',31,61,116,134,'Client',ink),link(152,119,216),note(209,94,'Order ID'),
    shape('diamond',377,49,218,145,'Allowed?',plum),link(609,120,116,0,green),note(667,96,'Read',green),
    shape('database',741,36,138,162,'Orders',blue),link(487,199,0,41,coral),note(552,222,'Deny',coral)],
   keys:[['lifeline','Boundary','Separate systems with different levels of trust.'],['person','Actor','Who can initiate this action?'],['diamond','Control','State the check and show the denial path.'],['arrow','Data flow','Label the minimum data allowed to cross.'],['database','Asset','Identify what must stay protected.'],['text','Threat','Name the abuse case or missing check.']]}
 }
 const symbols={shield:'M12 2 4 5v6c0 5 3.5 8.5 8 11 4.5-2.5 8-6 8-11V5ZM8 11.5l2.8 2.8L16 9',activation:'M9 2h6v20H9z',input:'M7 5h15l-5 14H2z',database:'M3 6a9 3.6 0 1 0 18 0a9 3.6 0 1 0-18 0v12a9 3.6 0 0 0 18 0V6',person:'M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M12 8v6m-7-3h14M6 22l6-8 6 8',entity:'M3 3h18v18H3zM3 9h18M7 13h9m-9 4h6',lifeline:'M12 2v4m0 4v4m0 4v4',reply:'M3 12h4m4 0h4m4 0h3M9 6l-6 6 6 6',relation:'M2 12h20M6 6v12M22 6l-7 6 7 6',pause:'M9 5v14M15 5v14',play:'M6 4l13 8-13 8Z',replay:'M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6'}
 const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(symbols[k]||icons[k])+'"/></svg>'
 let lit=null,kind='flow',run,frame,t=0,last,playing=false,speed=1,highlight='',placing=null
 function paint(){
  const c=$('sample').getContext('2d')
  c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,900,260)
  const page=books[kind]
  if(highlight){
   const represented=page.marks.some(o=>o.type===highlight)
   for(const o of page.marks){
    const match=o.type===highlight||!represented
    c.save();c.globalAlpha=match?1:.20
    if(match){c.shadowColor=o.color+'35';c.shadowBlur=8}
    paintObject(c,o);c.restore()
   }
  }else motion.paint(c,run,t,1,!motion.quiet.matches)
  const active=playing&&run.list.find(e=>e.start+e.duration>=t)
  const row=active?$('stencil').querySelector('[data-type="'+active.type+'"]'):null
  if(lit!==row){
   lit?.classList.remove('writing');lit=row;lit?.classList.add('writing')
   if(lit)lit.style.setProperty('--nib',prefs.dark()?prefs.lift(active.color):active.color)
  }
  const progress=t/run.duration*100
  $('seek').value=Math.round(progress*10);$('seek').style.setProperty('--progress',progress+'%')
 }
 function updatePlayback(){
  const key=playing?'pause':t>=run.duration?'replay':'play'
  $('samplePlay').innerHTML=icon(key)
  $('samplePlay').setAttribute('aria-label',key[0].toUpperCase()+key.slice(1))
  $('samplePlay').title=$('samplePlay').ariaLabel
 }
 function tick(now){
  if(!playing||!$('diagramGuide').open)return
  t=Math.min(run.duration,t+between(now-last,0,66)*speed*Math.max(1,run.duration/6500));last=now
  paint()
  if(t===run.duration){playing=false;updatePlayback();paint()}
  else frame=requestAnimationFrame(tick)
 }
 function play(on){
  cancelAnimationFrame(frame);playing=on;last=performance.now()
  if(on){
   if(t>=run.duration)t=0
   frame=requestAnimationFrame(tick)
  }
  updatePlayback();paint()
 }
 function choose(next){
  const page=books[next],direction=Math.sign(Object.keys(books).indexOf(next)-Object.keys(books).indexOf(kind))
  kind=next;highlight=''
  run=motion.plan(page.marks);t=motion.quiet.matches?run.duration:0
  const old=$('genres').querySelector('[aria-pressed=true]')
  for(const b of $('genres').children)b.setAttribute('aria-pressed',b.dataset.book===kind)
  const target=$('genres').querySelector('[aria-pressed=true]')
  if(old!==target)target.scrollIntoView({block:'nearest',inline:'nearest'})
  $('sample').setAttribute('aria-label',page.alt)
  $('advice').textContent=page.lesson;$('stencil').replaceChildren()
  for(const [type,name,detail] of page.keys){
   const b=document.createElement('button')
   b.dataset.type=type;b.title='Draw '+name.toLowerCase()
   b.innerHTML=icon(type)+'<span><strong>'+name+'</strong><small>'+detail+'</small></span>'+icon('plus')
   const light=on=>{if(!playing&&t===run.duration){highlight=on?type:'';paint()}}
   b.onpointerenter=()=>light(true);b.onpointerleave=()=>light(false)
   b.onfocus=()=>light(true);b.onblur=()=>light(false)
   b.onclick=()=>{close();place(type,name)}
   $('stencil').append(b)
  }
  if(direction)motion.animate($('lesson'),[{opacity:.1,translate:direction*25+'px 0'},{opacity:1,translate:'0px 0'}],285)
  play(!motion.quiet.matches)
 }
 function clear(){
  if(!placing)return
  placing=null;$('placement').hidden=true
 }
 function open(name){
  if(gesture||editor||!library.info()||document.querySelector('dialog[open]'))return
  tipOff();$('diagramGuide').showModal();choose(Object.hasOwn(books,name)?name:books[typeOf(scene)]?typeOf(scene):kind)
 }
 function close(){
  cancelAnimationFrame(frame);playing=false
  $('diagramGuide').close();paper.focus()
 }
 // The picker and the drawing tools use exactly the same vocabulary as the guide.
 const categories={
  flow:['diamond','Map steps and decisions.',[
   shape('ellipse',12,45,64,40,'',blue),link(87,65,49),shape('diamond',146,29,88,72,'?',plum,28),
   link(234,54,58,-25,green),shape('box',302,8,66,37,'',green),
   link(234,76,58,25,coral),shape('box',302,85,66,37,'',coral)]],
  arch:['database','Show people, services and data stores.',[
   shape('person',6,26,62,100,'',ink),link(74,64,55),shape('box',140,34,98,62,'API',blue,24),
   link(249,64,51),shape('database',311,23,59,82,'',green)]],
  sequence:['reply','Trace messages and replies over time.',[
   shape('box',27,9,90,31,'',blue),link(72,50,0,71,blue,'lifeline'),
   shape('box',263,9,90,31,'',plum),link(308,50,0,71,plum,'lifeline'),
   link(84,62,212,0,ink),link(296,101,-212,0,green,'reply')]],
  data:['entity','Connect records and their fields.',[
   shape('entity',18,16,106,98,'',blue),link(36,67,49,0,blue,'line'),link(36,90,65,0,blue,'line'),
   link(128,65,124,0,ink,'relation'),shape('entity',256,16,106,98,'',plum),
   link(274,67,67,0,plum,'line'),link(274,90,42,0,plum,'line')]],
  security:['lifeline','Trace trust, threats and controls.',[
   shape('person',10,20,70,95,'',ink),link(119,8,0,114,coral,'lifeline'),link(80,64,92),
   shape('diamond',182,22,92,86,'?',plum,26),link(283,65,32,0,green),shape('database',324,24,48,81,'',blue)]],
  free:['pen','Sketch freely with the standard tools.',[
   {type:'stroke',points:Array.from({length:161},(_,i)=>[49+i*1.7+31*Math.sin(i*.16),68+31*Math.cos(i*.16)-i*.12]),width:4,color:blue},
   link(81,113,218,-14,plum,'line')]]
 }
 const valid=k=>typeof k==='string'&&Object.hasOwn(categories,k)
 const typeOf=doc=>valid(doc?.diagram)?doc.diagram:'free'
 const title=k=>books[k]?.title||'Freehand'
 const cards=()=>Array.from($('typeCards').children)
 let startNew=null
 function previewCard(canvas,marks){
  let animation
  const c=canvas.getContext('2d'),plan=motion.plan(marks)
  c.onDark=prefs.dark
  prefs.watch(()=>{if(!animation)draw(1)})
  c.setTransform(2,0,0,2,0,0)
  function draw(progress){
   c.clearRect(0,0,380,130)
   motion.paint(c,plan,plan.duration*progress,1.55,progress<1)
  }
  draw(1)
  const button=canvas.parentElement
  function stop(){cancelAnimationFrame(animation);animation=null;draw(1)}
  function sketch(){
   if(motion.quiet.matches||!$('chooser').open||animation)return
   const start=performance.now()
   const step=now=>{
    if(!button.matches(':hover,:focus-visible')||!$('chooser').open||motion.quiet.matches||now>=start+1150){stop();return}
    draw((now-start)/1150)
    animation=requestAnimationFrame(step)
   }
   animation=requestAnimationFrame(step)
  }
  button.onpointerenter=sketch
  button.onfocus=sketch
 }
 function setupChooser(){
  let i=0
  for(const [k,[symbol,description,example]] of Object.entries(categories)){
   const b=document.createElement('button')
   b.dataset.kind=k;b.setAttribute('aria-keyshortcuts',String(++i))
   b.innerHTML=(example.length?'<canvas width="760" height="260" aria-hidden="true"></canvas>':icon(symbol))+
     '<span><strong>'+title(k)+'</strong><small>'+description+'</small></span><kbd aria-hidden="true">'+i+'</kbd>'
   $('typeCards').append(b)
   if(example.length)previewCard(b.firstElementChild,example)
   b.onclick=()=>{
    const create=startNew
    $('chooser').close()
    if(create){create(k);return}
    if(typeOf(scene)!==k||!scene.diagram){
     scene.diagram=k
     palette();library.refreshTabs();setMode(selected?'select':'pen',true);save()
    }
    paper.focus()
   }
  }
  $('dismissType').onclick=()=>$('chooser').close()
  $('chooser').onkeydown=e=>{
   if(e.repeat||e.metaKey||e.altKey||e.ctrlKey)return
   const buttons=cards(),at=buttons.indexOf(document.activeElement)
   if(/^[1-6]$/.test(e.key)){
    e.preventDefault();buttons[+e.key-1].click()
   }else if(e.key.startsWith('Arrow')){
    e.preventDefault()
    const dir={ArrowRight:1,ArrowLeft:-1,ArrowUp:-2,ArrowDown:2}[e.key]
    buttons[at<0?0:between(at+dir,0,buttons.length-1)].focus()
   }
  }
 }
 function ask(create=null,first=false){
  tipOff();startNew=create
  $('chooseHelp').textContent=create||first?'Start with a blank board and the right shapes. You can switch anytime.':'Switch tools for this tab. Your drawing and document links stay in place.'
  for(const b of cards()){
   if(create||first)b.removeAttribute('aria-pressed')
   else b.setAttribute('aria-pressed',b.dataset.kind===typeOf(scene))
  }
  $('chooser').showModal()
  $('chooser').scrollTop=0
 }
 function place(type,name){
  if(gesture||actor||editor)return
  tipOff()
  if(paper.clientWidth<210)reader.toggle(false)
  paper.focus();setMode(type);placing=type
  $('placement').textContent=name+'   ·   '+(shapes.includes(type)?'Click to place or drag to size':type==='text'?'Click to write':'Click to place or drag to connect')+'   ·   Esc to cancel'
  $('placement').hidden=false
 }
 function active(mode){
  for(const b of $('typeTools').children)b.setAttribute('aria-pressed',mode===b.dataset.type)
 }
 function palette(){
  tipOff()
  const k=typeOf(scene),page=books[k],toggle=$('drawingType'),tools=$('typeTools')
  toggle.innerHTML=icon(categories[k][0])+'<span>'+(scene.diagram?title(k):'Drawing type')+'</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'
  toggle.setAttribute('aria-label','Change drawing type · '+title(k))
  $('tools').classList.toggle('tailored',!!page)
  tools.replaceChildren()
  if(!page)return
  for(const [type,name,detail] of page.keys){
   const b=document.createElement('button')
   b.dataset.type=type
   b.innerHTML=icon(type)+'<span>'+name+'</span>'
   b.setAttribute('aria-description',detail)
   const tip=()=>{
    tipOff()
    const t=$('tip'),r=b.getBoundingClientRect()
    t.textContent=detail;t.hidden=false
    t.style.left=between(r.x+r.width/2,t.offsetWidth/2+8,innerWidth-t.offsetWidth/2-8)+'px'
    t.style.top=r.bottom+15+'px'
   }
   b.onmouseenter=tip;b.onmouseleave=tipOff;b.onblur=tipOff
   b.onfocus=()=>{if(b.matches(':focus-visible'))tip()}
   b.onclick=()=>place(type,name)
   tools.append(b)
   motion.animate(b,[{opacity:.05,translate:'0 -4px'},{opacity:1,translate:'0 0'}],170+tools.childElementCount*35)
  }
 }
 function init(){
  setupChooser()
  $('sample').getContext('2d').onDark=prefs.dark
  prefs.watch(()=>{if($('diagramGuide').open){lit=null;paint()}})
  $('shapeBook').onclick=()=>open()
  $('replayInk').onclick=()=>replay()
  $('closeGuide').onclick=close
  $('diagramGuide').oncancel=e=>{e.preventDefault();close()}
  for(const [key,page] of Object.entries(books)){
   const b=document.createElement('button')
   b.textContent=page.title;b.dataset.book=key;b.onclick=()=>choose(key);$('genres').append(b)
  }
  $('pace').onclick=()=>{speed=speed===1?2:speed===2?.5:1;$('pace').textContent=speed+'×'}
  $('samplePlay').onclick=()=>{highlight='';play(!playing)}
  $('seek').oninput=e=>{highlight='';t=Number(e.target.value)*run.duration/1000;play(false)}
  $('tryExample').onclick=()=>{
   if(actor||gesture||editor){library.toast('Finish the current stroke first');return}
   const page=books[kind];close()
   library.example(page.title+' example',kind)
   const z=between(Math.min((paper.clientWidth-54)/900,(innerHeight-245)/260),.15,1.6)
   scene.view={x:(paper.clientWidth-900*z)/2,y:Math.max(142,(innerHeight-260*z)/2),z}
   setMode('select')
   playExample(page.marks.map(o=>pack({...o,by:'assistant',decision:'inferred'})))
  }
 }
 function playExample(items){return motion.play(items,1.35)}
 function replay(){
  if(document.querySelector('dialog[open]'))return
  if(actor?.preview){actor.finish();return}
  if(!scene.items.length||editor||gesture||actor)return
  if(motion.quiet.matches){library.toast('Reduce Motion is on');return}
  const next=motion.plan(scene.items,scene.view.z),start=performance.now()
  function finish(){
   if(actor!==next)return
   actor=null;update();$('replayInk').setAttribute('aria-pressed','false')
  }
  actor=Object.assign(next,{time:0,preview:true,finish})
  $('replayInk').setAttribute('aria-pressed','true')
  let last=start
  const frame=now=>{
   if(actor!==next)return
   next.time+=between(now-last,0,65)*Math.max(1,next.duration/14500);last=now
   if(next.time>=next.duration||motion.quiet.matches)finish()
   else{render();requestAnimationFrame(frame)}
  }
  requestAnimationFrame(frame)
 }
 return {title,tabIcon:k=>icon(k==='security'?'shield':categories[k][0]),init,open,clear,replay,valid,typeOf,ask,active,palette,placing:()=>placing,placed:()=>{if(placing){clear();setMode('select',true)}}}
})()
