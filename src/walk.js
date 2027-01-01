// Follow owns only the tabs the user selects for this run. No chat history is collected.
const walk=(()=>{
 const labels={requirement:'Requirement',code:'Code reference',conflict:'Mismatch',extra:'Extra scope',assumption:'Assumption',question:'Open question'}
 const kindNames=['flow','arch','sequence','security','data','free']
 let run=null,internal=false,suggestions=null,choices,mode,excerpt,focused,previewFrame
 const live=()=>run?.mode==='live'
 const visible=()=>!!run
 const locked=()=>gesture||editor||actor||document.querySelector('dialog[open]')
 const node=(tag,parent,text,cls)=>{
  const el=document.createElement(tag)
  if(cls)el.className=cls
  if(text!==undefined)el.textContent=text
  parent.append(el);return el
 }
 const button=(parent,text,fn,cls)=>{
  const b=node('button',parent,text,cls)
  b.type='button';b.onclick=fn;return b
 }
 function limit(t,n){
  if(typeof t!=='string'||!t.trim()||t.length>n||/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(t))throw Error('Use plain nonempty text within the field limit')
  return t.trim()
 }
 function suggest(views){
  if(!Array.isArray(views)||!views.length||views.length>10)throw Error('Suggest 1 to 10 views')
  suggestions=views.map(v=>{
   if(!v||!diagrams.valid(v.kind)||Object.keys(v).some(k=>!['kind','name','why'].includes(k)))throw Error('Invalid diagram proposal')
   return {kind:v.kind,name:limit(v.name,64),why:limit(v.why,240)}
  })
  if(!suggestions.some(v=>v.kind==='security'))suggestions.push({...tour.views[3]})
  $('startWalk').classList.add('waiting')
  library.toast('Diagram suggestions ready · Review in Follow')
  return {proposed:views.length,needsUserChoice:true}
 }
 function banner(){
  cancelAnimationFrame(previewFrame)
  const c=$('route').getContext('2d'),marks=[
   ['box',33,27,140,66,'Rules','#235ad5'],['arrow',182,60,80,0],['diamond',272,11,141,98,'?','#7948bf'],
   ['arrow',415,46,88,-23,'','#047a61'],['box',516,5,187,47,'Supported','#047a61'],
   ['arrow',415,76,88,24,'','#c54f38'],['box',516,79,187,47,'Open','#c54f38']
  ].map(([type,x,y,w,h,text='',color='#223d70'])=>({type,x,y,w,h,text,color,width:3.4,size:22}))
  const plan=motion.plan(marks),start=performance.now()
  c.onDark=prefs.dark
  function frame(now){
   c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,750,135)
   const t=motion.quiet.matches?1:Math.min((now-start)/2700,1)
   motion.paint(c,plan,t*plan.duration,1,t<1)
   if(t<1&&$('walkChooser').open)previewFrame=requestAnimationFrame(frame)
  }
  previewFrame=requestAnimationFrame(frame)
 }
 function count(){
  const selected=choices.filter(c=>c.on),n=selected.length
  $('beginWalk').disabled=!n||selected.some(c=>!c.name.trim())
  $('addKind').disabled=choices.length>=12
  $('walkCount').textContent=mode==='past'?n+' saved tabs':n+' new tab'+(n===1?'':'s')+(mode==='study'?'  ·  '+tour.steps.filter(s=>selected.some(v=>v.kind===s.kind)).length+' steps':'')
 }
 function list(){
  const host=$('walkChoices')
  host.replaceChildren()
  choices.forEach((v,j)=>{
   const row=node('div',host,undefined,'idea')
   row.dataset.kind=v.kind
   const box=node('input',row)
   box.type='checkbox';box.checked=v.on;box.hidden=mode==='past'
   box.setAttribute('aria-label','Include '+v.name)
   box.onchange=()=>{v.on=box.checked;count()}
   const type=node('span',row,diagrams.title(v.kind),'genre')
   const content=node('div',row)
   if(mode==='live'){
    const input=node('input',content)
    input.value=v.name;input.maxLength=64;input.setAttribute('aria-label','Name of '+diagrams.title(v.kind)+' '+(j+1))
    input.oninput=()=>{v.name=input.value.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'');input.value=v.name;count()}
   }else{
    node('strong',content,v.name)
    row.onclick=e=>{if(e.target!==box&&mode!=='past')box.click()}
   }
   node('small',content,v.why)
   if(mode==='live'){
    const remove=button(row,'×',()=>{choices.splice(j,1);list()})
    remove.setAttribute('aria-label','Remove '+v.name)
   }else if(mode==='past')type.style.gridColumn='2'
  })
  count()
 }
 function select(m){
  mode=m
  const agent=m==='live',past=m==='past'
  for(const b of $('sourcePick').children)b.setAttribute('aria-pressed',b.id==={study:'study',live:'agentWalk',past:'pastWalk'}[m])
  $('walkQuestion').textContent=agent?'Draw with your connected chat':past?'Review decisions across these diagrams':'Who gets the next copy?'
  $('walkHelp').textContent=agent?'Ask your chat to inspect the relevant code, cite its revision and send one step at a time. Use Connect to set up a local MCP client.':past?'Inspect the steps, their sources and your notes. Opening the log keeps sharing off.':'A made-up library checks its rules for holding a book. Watch the marker follow one request, and see where two lists disagree.'
  $('pickTitle').textContent=agent?(suggestions?'Agent suggestions · review and edit':'Choose diagrams and name each scope'):past?'Saved diagrams':'Suggested diagrams'
  $('beginWalk').textContent=agent?'Share new tabs & follow':past?'Open decision log':'Start walkthrough'
  $('walkConsent').textContent=agent?'All local Chalkpath MCP clients can read these tabs and add suggestions until you stop or switch away. Chats may send shared content to their model. Notes stay off MCP and appear in exports. Your chat controls code access.':''
  $('walkConsent').hidden=!agent
  $('addLabel').hidden=!agent
  $('includeLabel').hidden=!agent||!excerpt
  $('includeText').textContent=excerpt?'Also share only '+excerpt.number+' of '+book.title:''
  $('includeSource').checked=false
  choices=past?library.group(scene.story.id).map(d=>({name:d.name,kind:diagrams.typeOf(d.doc),why:d.doc.story.entries.length+' recorded steps',on:true})):
   ((agent&&suggestions)||tour.views).map(v=>({...v,name:agent&&!suggestions?diagrams.title(v.kind):v.name,on:true}))
  list()
 }
 function open(){
  if(run){if(actor?.walk)actor.finish();leave();return}
  if(locked()||!library.info())return
  tipOff();excerpt=reader.excerpt()||connection.excerpt()
  $('pastWalk').hidden=!scene.story
  $('study').hidden=!book.example
  select(suggestions||!book.example&&!scene.story?'live':scene.story?'past':'study')
  $('walkChooser').showModal();banner()
 }
 function side(){
  if(!$('reader').hidden)reader.toggle(false)
  document.body.classList.add('reading','walking')
  $('journal').hidden=false
  resize()
 }
 function frameBoard(){
  if(!run)return
  changeView(framed({x:0,y:0,w:930,h:555},1.68,24),320)
 }
 function begin(){
  const chosen=choices.filter(v=>v.on).map(v=>({...v,name:limit(v.name,64)}))
  if(!chosen.length)return
  $('walkChooser').close()
  const source=mode==='live'&&$('includeSource').checked?excerpt:null
  const past=mode==='past',id=past?scene.story.id:uuid()
  connection.reset()
  const views=past?library.group(id).map(d=>({id:d.id,name:d.name,kind:diagrams.typeOf(d.doc)})):library.session(chosen,id)
  run={id,views,mode,paused:false,speed:1,index:0,queue:tour.steps.filter(s=>chosen.some(v=>s.kind===v.kind))}
  side()
  if(!past)frameBoard()
  else if(scene.items.length)fit()
  connection.share(source)
  $('timeline').replaceChildren()
  $('noteText').value=''
  refresh();log()
  if(mode==='study')later(480)
 }
 function leave(){
  if(internal)return
  suggestions=null;$('startWalk').classList.remove('waiting')
  if(!run)return
  clearTimeout(run.timer)
  if(actor?.walk)actor.finish()
  run=null;focused=null
  connection.reset()
  $('journal').hidden=true
  document.body.classList.remove('walking','reading')
  $('startWalk').querySelector('span').textContent='Follow'
  $('startWalk').title='Follow a design'
  $('startWalk').setAttribute('aria-label','Follow a design')
  resize()
 }
 function switchTo(id){
  if(id===library.info().id)return
  const source=connection.excerpt()
  internal=true
  try{library.activate(id)}finally{internal=false}
  side();connection.share(source)
  if(run.mode==='study'||!scene.items.length)frameBoard()
  refresh()
 }
 function entries(){
  return library.group(run.id).flatMap(d=>d.doc.story.entries.map(e=>({e,d}))).sort((a,b)=>a.e.order-b.e.order)
 }
 function refresh(){
  if(!run)return
  const {mode,views,paused,index,queue,speed}=run
  const done=mode==='past'||run.complete,study=mode==='study'
  $('walkStatus').textContent=done?'Decision log':paused?'Paused':study?'Following · Example':'Following · Live agent'
  $('startWalk').querySelector('span').textContent=done?'Close':'Stop'
  $('startWalk').title=done?'Close decision log':'Stop following'
  $('startWalk').setAttribute('aria-label',$('startWalk').title)
  $('journal').classList.toggle('following',!paused&&!done)
  $('runControls').hidden=done
  $('pauseWalk').textContent=paused?'Resume':'Pause'
  $('nextWalk').hidden=!study
  $('walkSpeed').textContent=speed+'×'
  $('stepIndex').textContent=study?index+' / '+queue.length:index+' steps'
  $('runBar').hidden=!study;$('runBar').firstElementChild.style.width=100*index/queue.length+'%'
  const chips=$('viewChips')
  chips.replaceChildren()
  views.forEach(v=>{
   const active=library.info().id===v.id
   const chip=button(chips,v.name,()=>{pause(true);if(actor?.walk)actor.finish();if(!locked())switchTo(v.id)})
   chip.dataset.kind=v.kind;chip.setAttribute('aria-pressed',active)
  })
  $('sourceWalk').textContent=live()?(connection.excerpt()?'Sharing '+connection.excerpt().number+'…':'Share passage…'):'Open document'
 }
 function linked(e){
  if(!e.source)return null
  const n=Number(e.source.split('-')[0].slice(1))
  return passages[n-1]&&reader.source(n).key===e.source?reader.source(n):null
 }
 function drift(e,d){
  if(e.source&&!linked(e))return 'Source changed · check the current document'
  if(e.drawing)return 'Drawing…'
  const items=new Map(d.doc.items.map(m=>[m.id,m]))
  if(e.ids.some(id=>!items.has(id)))return 'Marks removed · check this step'
  if(e.ids.some(id=>items.get(id).amended))return 'Edited since drawing · review'
  return ''
 }
 function current(e){
  focused=e
  $('discussing').textContent=e?'Note on '+String(e.order).padStart(2,'0')+' · '+e.title:''
  $('notes').hidden=!e
 }
 function log(scroll=true){
  const host=$('timeline'),top=host.scrollTop,all=entries()
  host.replaceChildren()
  if(!all.length){
   const n=node('section',host,undefined,'emptyLog')
   node('strong',n,live()?'Ready for your agent':'Getting the marker ready…')
   if(live())node('p',n,'In your connected chat, ask the agent to read_board, inspect the relevant code and send one follow_step at a time. Your discussion stays in that chat.')
   current(null)
  }
  for(const {d,e} of all){
   const card=node('article',host)
   card.dataset.basis=e.basis;card.dataset.step=e.order
   const head=node('div',card,undefined,'stepHead')
   button(head,String(e.order).padStart(2,'0')+'  /  '+d.name,()=>{
    pause(true);if(actor?.walk)actor.finish();if(locked())return
    switchTo(d.id);current(e)
    if(!get(e.ids[0]))return
    selected=e.ids[0];update()
   })
   node('span',head,labels[e.basis])
   node('h3',card,e.title);node('p',card,e.why)
   const ref=linked(e)
   if(ref){
    const detail=node('details',card)
    const summary=node('summary',detail,ref.number+'   ·   Read passage')
    summary.onclick=()=>pause(true)
    node('blockquote',detail,ref.text)
    button(detail,'Open in document →',()=>openDocument(ref),'jump')
   }else node('small',card,e.source?'Document changed':'No requirement linked')
   if(e.code)node('code',card,'Cited source · '+e.code)
   const sec=node('div',card,undefined,'protect')
   node('strong',sec,'Security ');node('span',sec,e.security)
   const warn=node('small',card,drift(e,d),'drift')
   warn.hidden=!warn.textContent
   for(const t of e.notes)node('p',card,t,'memo')
   button(card,'＋ Note',()=>{pause(true);current(e);$('noteText').focus()},'reply')
   if(e===focused)current(e)
  }
  if(!focused&&all.length)current(all.at(-1).e)
  if(scroll){
   host.scrollTop=host.scrollHeight
   if(host.lastElementChild)motion.animate(host.lastElementChild,[{opacity:.15,translate:'0 15px'},{opacity:1,translate:'0 0'}],320)
  }else host.scrollTop=top
 }
 function changed(){
  if(!run)return
  for(const {e,d} of entries()){
   const el=$('timeline').querySelector('[data-step="'+e.order+'"] .drift')
   if(el){el.textContent=drift(e,d);el.hidden=!el.textContent}
  }
 }
 function report(escape,flags){
  return exportSession({escape,labels,linked,drift,flags})
 }
 function openDocument(ref){
  if(gesture||editor)return
  const p=ref||focused&&linked(focused)
  leave()
  reader.request(p?{op:'read',passage:+p.number.slice(1)}:{op:'read',show:true})
 }
 function pause(on){
  if(!run||run.complete||run.mode==='past')return
  clearTimeout(run.timer)
  run.paused=on
  if(actor?.walk&&!live())actor.paused=on
  refresh()
  if(!on&&!live()&&!run.inStep)later(150)
 }
 function later(ms){
  const owner=run
  clearTimeout(owner.timer)
  if(!owner.paused)owner.timer=setTimeout(()=>{if(run===owner)advance()},ms)
 }
 async function record(v,s,items,source){
  const owner=run
  switchTo(v.id)
  const doc=scene
  const e={order:++run.index,basis:s.basis,title:s.title,why:s.why,code:s.code||'',security:s.security,source:source?.key||null,ids:items.map(o=>o.id),notes:[],drawing:true}
  // Announce before the ink starts. Commit the entry together with its marks.
  const story=doc.story
  story.entries.push(e)
  current(e);refresh();log()
  story.entries.pop()
  const done=()=>{
   delete e.drawing
   story.entries.push(e)
  }
  const painting=motion.play(items,1.12,done)
  if(actor){actor.walk=true;actor.speed=run.speed}
  await painting
  if(run===owner)changed()
  return {view:v.id,step:e.order,added:e.ids}
 }
 async function advance(){
  if(!run||run.inStep||run.complete||run.mode!=='study')return
  if(locked()){pause(true);return}
  clearTimeout(run.timer)
  const owner=run,s=run.queue[run.index]
  if(!s)return
  owner.inStep=true
  const v=run.views.find(v=>v.kind===s.kind),p=reader.source(s.n)
  const items=connection.clean(s.items)
  items.forEach(o=>o.links=[p.key])
  try{
   await record(v,s,items,p)
   if(run!==owner)return
   if(run.index>=run.queue.length){run.complete=true;refresh()}
   else later((motion.quiet.matches?2900:1950)/run.speed)
  }finally{owner.inStep=false}
 }
 async function push(a,items,p){
  if(!live()||run.paused||run.inStep)throw Error('Follow is paused or busy')
  const v=run.views.find(v=>v.id===a.view)
  if(!v||!Object.hasOwn(labels,a.basis)||typeof a.basis!=='string')throw Error('Use a selected view and a valid basis')
  if(['requirement','conflict'].includes(a.basis)&&!p)throw Error('Link the shared passage for a requirement or mismatch')
  const s={title:limit(a.title,100),why:limit(a.why,700),security:limit(a.security,360),basis:a.basis,code:a.code===undefined?'':limit(a.code,300)}
  if(['code','conflict'].includes(s.basis)&&(!/\S+:\d+/.test(s.code)||!/(?:\b[0-9a-f]{7,40}\b|\bv?\d+\.\d+(?:\.\d+)?\b)/i.test(s.code)))throw Error('Cite an inspected file:line and a commit or release version')
  const owner=run
  owner.inStep=true
  try{return await record(v,s,items,p)}finally{owner.inStep=false}
 }
 function shared(){
  if(!live())return {}
  return {paused:run.paused,views:library.group(run.id).map(d=>({id:d.id,name:d.name,kind:diagrams.typeOf(d.doc),
   marks:d.doc.items.map(o=>({type:o.type,text:o.text,bounds:bounds(o),...(connectors.includes(o.type)?{direction:[o.x,o.y,o.x+o.w,o.y+o.h]}:{})}))}))}
 }
 function init(){
  prefs.watch(()=>{if($('walkChooser').open)banner()})
  $('startWalk').onclick=open
  $('study').onclick=()=>select('study')
  $('agentWalk').onclick=()=>select('live')
  $('pastWalk').onclick=()=>select('past')
  for(const k of kindNames)node('option',$('moreKind'),diagrams.title(k)).value=k
  $('addKind').onclick=()=>{
   if(choices.length>=12)return
   const k=$('moreKind').value
   choices.push({kind:k,name:diagrams.title(k),why:'Name this diagram for its scope.',on:true})
   list()
   const input=$('walkChoices').lastElementChild.querySelector('input:not([type=checkbox])')
   input.focus();input.select()
  }
  $('cancelWalk').onclick=()=>$('walkChooser').close()
  $('beginWalk').onclick=begin
  $('endWalk').onclick=leave
  $('pauseWalk').onclick=()=>pause(!run.paused)
  $('nextWalk').onclick=()=>{
   clearTimeout(run.timer)
   if(actor?.walk){actor.finish();return}
   advance()
  }
  $('walkSpeed').onclick=()=>{
   run.speed=run.speed===1?2:run.speed===2?4:run.speed===4?.5:1
   if(actor?.walk)actor.speed=run.speed
   refresh()
  }
  $('notes').onsubmit=e=>{
   e.preventDefault()
   const text=$('noteText').value.trim()
   if(!text||!focused)return
   if(actor?.walk)actor.finish()
   focused.notes.push(text);$('noteText').value=''
   save();log(false)
  }
  $('noteText').onfocus=()=>{pause(true);if(actor?.walk)actor.finish()}
  window.addEventListener('resize',()=>{if(run?.mode==='study'&&!run.paused&&!run.complete)frameBoard()})
  $('sourceWalk').onclick=()=>{if(!live())return openDocument();pause(true);sharePassage()}
  $('exportWalk').onclick=()=>{
   pause(true)
   if(actor?.walk)actor.finish()
   native?.postMessage({op:'handoff',html:reader.handoff()})
  }
  window.addEventListener('pointerdown',e=>{
   if(!run||e.target.closest('#journal,#sharePassage,#startWalk,#connect'))return
   if(actor?.walk)actor.finish()
   pause(true)
  },true)
  window.addEventListener('keydown',e=>{
   if(!run||e.target.closest('#journal,dialog'))return
   // Escape closes an open menu first. Follow keeps running.
   if(e.key==='Escape'&&!($('options').hidden&&$('profileMenu').hidden))return
   if(e.key==='Escape'&&!actor){leave();return}
   if(!['Tab','Shift','Control','Alt','Meta'].includes(e.key)){
    if(actor?.walk)actor.finish()
    pause(true)
   }
  },true)
  document.addEventListener('visibilitychange',()=>{if(run&&document.hidden)pause(true)})
  $('timeline').addEventListener('wheel',()=>{if(run&&!run.paused)pause(true)},{passive:true})
 }
 // Menu labels keep whole graphemes, at most 72 UTF-16 units. A longer first grapheme is shown whole.
 const graphemes=new Intl.Segmenter(undefined,{granularity:'grapheme'})
 function shorten(text){
  const n=72
  if(text.length<=n)return text
  let end=0
  for(const {segment} of graphemes.segment(text)){
   if(end+segment.length>n)return end?text.slice(0,end):segment
   end+=segment.length
  }
  return text.slice(0,end)
 }
 function sharePassage(){
  const d=$('sharePassage'),sel=$('passageChoice')
  sel.replaceChildren()
  node('option',sel,'Do not share a passage').value=''
  for(let i=0;i<passages.length;i++){
   const p=reader.source(i+1)
   node('option',sel,p.number+' · '+shorten(p.text)).value=i+1
   if(connection.excerpt()?.key===p.key)sel.value=i+1
  }
  sel.onchange=()=>{$('passagePreview').textContent=sel.value?reader.source(+sel.value).text:'No passage selected'}
  sel.onchange()
  $('applyPassage').onclick=()=>{connection.share(sel.value?reader.source(+sel.value):null);d.close();refresh()}
  d.showModal()
 }
 return {init,open,leave,live,visible,suggest,push,shared,report,changed}
})()
