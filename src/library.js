// File and tab state. A drawing owns its canvas, edit history and document review together.
window.library=(()=>{
 let store,serial=0,trash=false,naming=null,removing=null,toastTimer,feedback=0
 const byId=id=>store.drawings.find(d=>d.id===id)
 const current=()=>byId(store.active)
 const blank=()=>({version:1,items:[],undo:[],redo:[],view:{x:0,y:0,z:1}})
 const record=(name,doc,untitled=false)=>({id:uuid(),name,doc,untitled,updated:Date.now()})
 const validDoc=doc=>doc?.version===1&&Array.isArray(doc.items)&&Array.isArray(doc.undo)&&Array.isArray(doc.redo)&&doc.view&&doc.view.z>0
 function validate(data){
  if(data?.version!==2||!Array.isArray(data.tabs)||!Array.isArray(data.drawings))throw Error('Unknown library')
  const ids=new Set()
  for(const d of data.drawings){
   if(!d.id||ids.has(d.id)||typeof d.name!=='string'||!validDoc(d.doc))throw Error('Invalid drawing')
   ids.add(d.id)
  }
  const tabs=new Set(data.tabs)
  if(tabs.size!==data.tabs.length||data.tabs.some(id=>!ids.has(id)||byId(id).deleted)||
     (tabs.size?!tabs.has(data.active):data.active!==null))throw Error('Invalid tabs')
 }
 function toast(text){
  clearTimeout(toastTimer);$('notice').textContent=text;$('notice').hidden=false
  toastTimer=setTimeout(()=>$('notice').hidden=true,2100)
 }
 function saved(n,ok){
  if(n!==serial)return
  $('saved').dataset.error=String(!ok)
  $('saved').textContent=ok?'Saved':'Save failed'
  if(feedback&&ok)toast('Saved on this Mac')
  if(!ok)toast('Could not save. Try Save again before closing.')
  feedback=0
 }
 function write(touch=true,explicit=false){
  if(!loaded)return
  clearTimeout(saveTimer)
  const d=current()
  if(d){
   if(touch)d.updated=Date.now()
   d.selection=selected
   if(paper.clientWidth>200){d.viewWidth=paper.clientWidth;d.viewHeight=paper.clientHeight}
  }
  if(!native){$('saved').textContent='Session only';return}
  $('saved').textContent='Saving…'
  ++serial
  if(explicit)feedback=serial
  try{native.postMessage({op:'save',serial,doc:JSON.stringify(store)})}
  catch{saved(serial,false)}
 }
 function flush(){
  if(!loaded||gesture||actor)return false
  if(editor)endLabel(true)
  write(false)
  return true
 }
 function elem(tag,cls,text){
  const el=document.createElement(tag)
  if(cls)el.className=cls
  if(text!==undefined)el.textContent=text
  return el
 }
 function btn(label,cls,fn){
  const b=elem('button',cls,label);b.onclick=fn;return b
 }
 const hues={Blue:'#416de6',Violet:'#8656d4',Rose:'#d34580',Coral:'#dc5241',Orange:'#df7418',Gold:'#c28d10',Leaf:'#62a23a',Jade:'#12966b',Teal:'#128d9f',Sky:'#178bda',Indigo:'#5e5acd',Slate:'#728098'}
 const defaults={flow:'Blue',arch:'Violet',sequence:'Orange',data:'Jade',security:'Coral',free:'Slate'}
 const hue=d=>Object.hasOwn(hues,d.tabColor)?d.tabColor:defaults[diagrams.typeOf(d.doc)]
 function tint(el,d){
  el.style.setProperty('--tint',hues[hue(d)])
 }
 function setTint(d,key){
  if(key) d.tabColor=key
  else delete d.tabColor
  $('tabPicker').close()
  paintTabs(false);write(false)
 }
 function pickTint(d,anchor){
  if(!d||!idle())return
  const picker=$('tabPicker'),chips=$('tabSwatches')
  $('pickerName').textContent=d.name
  chips.replaceChildren()
  for(const [key,value] of Object.entries(hues)){
   const b=btn('','swatch',()=>setTint(d,key))
   b.style.setProperty('--tint',value)
   b.title=key;b.setAttribute('aria-label',key)
   b.setAttribute('aria-pressed',String(key===d.tabColor))
   chips.append(b)
  }
  const auto=$('autoTint')
  auto.textContent='Auto · '+diagrams.title(diagrams.typeOf(d.doc))
  auto.setAttribute('aria-pressed',String(!Object.hasOwn(hues,d.tabColor)))
  auto.onclick=()=>setTint(d,null)
  const r=anchor.getBoundingClientRect()
  picker.showModal()
  const side=anchor.closest('#tabs')
  picker.style.left=between(side?$('tabRail').getBoundingClientRect().right+6:r.left,8,innerWidth-picker.offsetWidth-8)+'px'
  picker.style.top=between(side?r.top-12:r.bottom+6,8,innerHeight-picker.offsetHeight-8)+'px'
  picker.querySelector('[aria-pressed=true]').focus({preventScroll:true})
 }
 function updateTab(wrap,d){
  const kind=diagrams.typeOf(d.doc),active=store.active===d.id
  const t=wrap.querySelector('[role=tab]'),icon=wrap.querySelector('.tabIcon')
  tint(wrap,d)
  wrap.classList.toggle('active',active)
  t.setAttribute('aria-selected',String(active));t.tabIndex=active?0:-1
  t.title=d.name+' · '+diagrams.title(kind)+' · Double-click to rename'
  t.setAttribute('aria-label',d.name)
  wrap.querySelector('.name').textContent=d.name
  wrap.querySelector('.tabKind').textContent=diagrams.title(kind)
  icon.inert=document.body.classList.contains('foldTabs')
  icon.title='Tab color · '+hue(d)
  icon.setAttribute('aria-label','Tab color for '+d.name+' · '+hue(d))
  icon.innerHTML=diagrams.tabIcon(kind)
  const x=wrap.querySelector('.x')
  x.title='Close '+d.name;x.setAttribute('aria-label',x.title)
  if(active){
   tint($('tabTitle'),d);tint($('chooseTint'),d)
   $('tabTitle').firstElementChild.textContent=d.name
   $('tabTitle').title=d.name+' · Tab color'
  }
 }
 function moveTab(id,to){
  const from=store.tabs.indexOf(id)
  if(from<0||to===from||to<0||to>=store.tabs.length||!idle())return
  store.tabs.splice(from,1)
  store.tabs.splice(to,0,id)
  lastSlot=store.tabs.indexOf(store.active)
  paintTabs(false);write(false)
  $('tabs').children[to].querySelector('[role=tab]').focus()
 }
 function makeTab(id){
  const wrap=elem('div','lip'),drawing=()=>byId(id)
  wrap.dataset.id=id
  const t=btn('','tabBody',()=>{
   if(!idle())return
   // Return space to the canvas after choosing a tab in a narrow window.
   if(innerWidth<766&&!document.body.classList.contains('foldTabs'))$('foldTabs').click()
   if(store.active!==id)activate(id)
  })
  t.setAttribute('role','tab')
  t.ondblclick=()=>{if(id===store.active&&idle())nameDialog(drawing(),'rename')}
  const mark=btn('','tabIcon',()=>pickTint(drawing(),mark))
  mark.setAttribute('aria-haspopup','dialog')
  wrap.oncontextmenu=e=>{e.preventDefault();pickTint(drawing(),wrap)}
  t.onkeydown=e=>{
   const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[e.key]
   if(delta||e.key==='Home'||e.key==='End'){
    const next=delta?store.tabs.indexOf(id)+delta:e.key==='Home'?0:store.tabs.length-1
    if(e.altKey)moveTab(id,next)
    else cycle(next-store.tabs.indexOf(store.active))
   }else if(e.key==='F2'&&idle())nameDialog(drawing(),'rename')
   else if(e.key==='F10'&&e.shiftKey)pickTint(drawing(),wrap)
   else return
   e.preventDefault();e.stopPropagation()
  }
  t.append(elem('span','name'),elem('span','tabKind'))
  t.draggable=true
  t.ondragstart=e=>{
   if(!idle()){e.preventDefault();return}
   e.dataTransfer.effectAllowed='move'
   e.dataTransfer.setData('application/x-board-tab',id)
   wrap.classList.add('moving')
  }
  t.ondragend=clearDrag
  wrap.ondragover=e=>{
   if(!$('tabs').querySelector('.moving'))return
   e.preventDefault()
   e.dataTransfer.dropEffect='move'
   const r=wrap.getBoundingClientRect()
   wrap.dataset.drop=e.clientY>r.top+r.height/2?'after':'before'
  }
  wrap.ondragleave=e=>{if(!wrap.contains(e.relatedTarget))delete wrap.dataset.drop}
  wrap.ondrop=e=>{
   e.preventDefault()
   const moving=$('tabs').querySelector('.moving')?.dataset.id
   const slot=store.tabs.indexOf(id)+(wrap.dataset.drop==='after'?1:0)
   clearDrag()
   if(moving)moveTab(moving,slot-(store.tabs.indexOf(moving)<slot?1:0))
  }
  const x=btn('×','x',()=>{if(idle())closeTab(id)})
  wrap.append(t,mark,elem('kbd'),x)
  return wrap
 }
 function clearDrag(){
  for(const row of $('tabs').children){row.classList.remove('moving');delete row.dataset.drop}
 }
 function paintTabs(reveal=true){
  const tabs=$('tabs'),existing=new Map([...tabs.children].map(el=>[el.dataset.id,el]))
  for(const [index,id] of store.tabs.entries()){
   const wrap=existing.get(id)||makeTab(id)
   existing.delete(id)
   updateTab(wrap,byId(id))
   wrap.querySelector('kbd').textContent=index<9?'⌘'+(index+1):''
   if(tabs.children[index]!==wrap)tabs.insertBefore(wrap,tabs.children[index]||null)
  }
  for(const row of existing.values())row.remove()
  if(reveal)tabs.querySelector('.active')?.scrollIntoView({block:'nearest'})
  $('tabCount').textContent=store.tabs.length
  $('tabTitle').hidden=$('chooseTint').hidden=!store.active
  $('more').disabled=$('save').disabled=!store.active
  $('dismiss').hidden=!store.active
 }
 function layoutTabs(){
  const folded=store.foldTabs??matchMedia('(max-width: 1080px)').matches
  document.body.classList.toggle('foldTabs',folded)
  for(const icon of $('tabs').querySelectorAll('.tabIcon'))icon.inert=folded
  const control=$('foldTabs')
  control.title=folded?'Expand tabs':'Collapse tabs'
  control.setAttribute('aria-label',control.title)
  control.setAttribute('aria-expanded',String(!folded))
 }
 // Keep an already framed drawing visible when a toolbar or sidebar takes space.
 // A deliberately zoomed-in or panned view stays exactly where the user put it.
 function accommodateView(oldWidth,oldHeight){
  const w=paper.clientWidth,h=paper.clientHeight
  if(!scene.items.length||w<=200||h<=0||w>=oldWidth&&h>=oldHeight)return
  const v=scene.view,b=groupBounds()
  const left=b.x*v.z+v.x,right=left+b.w*v.z
  const top=b.y*v.z+v.y,bottom=top+b.h*v.z
  if(left<0||right>oldWidth||top<0||bottom>oldHeight)return
  if(right<=w-24&&bottom<=h-24)return
  scene.view=framed(b,v.z)
  update()
 }
 function idle(){
  prefs.closeMenu();hideOptions()
  if(gesture||actor){toast('Finish the current stroke first');return false}
  if(editor)endLabel(true)
  return true
 }
 let loadedOnce=false,lastSlot=0
 function present(keepSelect=false){
  walk.leave();connection.reset()
  loaded=false;diagrams.clear();clearTimeout(saveTimer);releasePan();tipOff()
  const d=current()
  if(loadedOnce&&scene!==d?.doc)motion.tab(store.tabs.indexOf(d?.id)>=lastSlot?1:-1)
  loadedOnce=true;lastSlot=store.tabs.indexOf(d?.id)
  scene=d?.doc||blank();mouse=null;preview=null
  selected=get(d?.selection)?.id||null
  document.body.classList.toggle('noDrawing',!d)
  diagrams.palette()
  reader.restore()
  if(d)accommodateView(d.viewWidth??paper.clientWidth+desk.offsetLeft,d.viewHeight??innerHeight)
  setMode(keepSelect||selected?'select':'pen',true)
  paintTabs();loaded=true
  if(d)paper.focus()
 }
 function activate(id,keepSelect=false){
  if(!byId(id)||byId(id).deleted)throw Error('Unknown drawing')
  if($('shelf').open)$('shelf').close()
  if(current())current().selection=selected
  if(!store.tabs.includes(id))store.tabs.push(id)
  store.active=id;present(keepSelect);write(false)
 }
 function closeTab(id){
  const index=store.tabs.indexOf(id)
  if(index!==-1)store.tabs.splice(index,1)
  if(store.active===id){
   current().selection=selected
   store.active=store.tabs[Math.min(index,store.tabs.length-1)]||null
   present()
  }else paintTabs()
  write(false)
  if(!store.active&&!$('shelf').open)browse()
 }
 function cycle(delta){
  const tabs=store.tabs
  if(!tabs.length||!idle())return
  activate(tabs[(tabs.indexOf(store.active)+delta+tabs.length)%tabs.length])
  $('tabs').querySelector('.active [role=tab]')?.focus()
 }
 function taken(name,except){
  return store.drawings.some(d=>!d.deleted&&d!==except&&d.name.toLocaleLowerCase()===name.toLocaleLowerCase())
 }
 // The name field counts UTF-16 units. Only cut between whole characters.
 function namePrefix(text,limit){
  if(text.length<=limit)return text
  let end=0
  for(const {index,segment} of new Intl.Segmenter().segment(text)){
   if(index+segment.length>limit)break
   end=index+segment.length
  }
  return text.slice(0,end)||'Untitled'
 }
 function unique(base){
  base=namePrefix(base,96)
  let test=base,i=2
  while(taken(test)){const suffix=' '+i++;test=namePrefix(base,96-suffix.length)+suffix}
  return test
 }
 function create(name,source,kind){
  const doc=source?JSON.parse(JSON.stringify(source.doc)):blank()
  if(source&&doc.story)doc.story.id=uuid()
  if(kind)doc.diagram=kind
  const d=record(name||unique('Untitled'),doc,!name)
  if(source?.tabColor)d.tabColor=source.tabColor
  store.drawings.push(d);activate(d.id)
 }
 function session(views,id){
  const tabs=views.map(v=>{
   const doc=blank()
   doc.diagram=v.kind;doc.story={id,entries:[],purpose:v.why||''}
   const d=record(unique(v.name),doc)
   store.drawings.push(d);store.tabs.push(d.id)
   return {...v,name:d.name,id:d.id}
  })
  activate(tabs[0].id)
  return tabs
 }
 function nameDialog(d,action){
  naming={d,action}
  $('nameTitle').textContent=action==='copy'?'Save a copy':action==='save'?'Save drawing':'Rename drawing'
  $('confirmName').textContent=action==='rename'?'Rename':'Save'
  $('nameError').textContent=''
  const input=$('fileName')
  input.value=action==='copy'?unique(namePrefix(d.name,91)+' copy'):d.name
  $('naming').showModal();input.focus();input.select()
 }
 function finishName(e){
  e.preventDefault()
  const value=$('fileName').value.trim(),{action,d}=naming
  if(!value||taken(value,action==='copy'?null:d)){
   $('nameError').textContent=value?'That name is in use. Choose another.':'Enter a drawing name.'
   $('fileName').focus();return
  }
  $('naming').close()
  if(action==='copy')create(value,d)
  else{
   d.name=value;d.untitled=false;d.updated=Date.now()
   paintTabs();write(false,action==='save')
   if($('shelf').open)cards()
  }
 }
 function confirmDelete(d){
  removing=d;$('targetName').textContent=d.name;$('deleting').showModal()
 }
 function moveToTrash(e){
  e.preventDefault()
  const d=removing
  $('deleting').close()
  d.deleted=Date.now()
  closeTab(d.id)
  if($('shelf').open)cards()
  else toast('Moved to Trash')
 }
 function restore(d){
  d.name=unique(d.name)
  delete d.deleted
  d.updated=Date.now();activate(d.id);toast('Drawing restored')
 }
 function thumbnail(d){
  const canvas=elem('canvas')
  canvas.width=480;canvas.height=240
  if(!d.doc.items.length)return canvas
  const c=canvas.getContext('2d'),b=groupBounds(d.doc.items)
  const z=Math.min(420/(b.w||1),180/(b.h||1),2)
  c.translate(240,120);c.scale(z,z);c.translate(-b.x-b.w/2,-b.y-b.h/2)
  d.doc.items.forEach(o=>paintObject(c,o))
  return canvas
 }
 function cards(){
  const query=$('search').value.trim().toLocaleLowerCase(),grid=$('cards')
  const visible=store.drawings.filter(d=>!!d.deleted===trash&&d.name.toLocaleLowerCase().includes(query))
  const time=d=>d.deleted||d.updated
  visible.sort((a,b)=>time(b)-time(a))
  grid.replaceChildren()
  for(const d of visible){
   const on=d.id===store.active,card=elem('div','card'+(on?' current':''))
   const thumb=btn('','thumb',()=>trash?restore(d):activate(d.id))
   tint(card,d)
   thumb.title=(trash?'Restore ':'Open ')+d.name
   thumb.append(thumbnail(d),elem('span','',d.name))
   if(store.tabs.includes(d.id))thumb.append(elem('em','',on?'Current':'Open'))
   const details=elem('div','details'),date=new Date(time(d))
   const t=elem('time','',date.toLocaleDateString(undefined,{month:'short',day:'numeric'}))
   t.title=date.toLocaleString();t.dateTime=date.toISOString()
   details.append(t)
   if(trash)details.append(btn('Restore','restore',()=>restore(d)))
   else details.append(btn('Rename','',()=>nameDialog(d,'rename')),btn('Delete','danger',()=>confirmDelete(d)))
   card.append(thumb,details);grid.append(card)
  }
  if(!visible.length)grid.append(elem('p','empty',query?'No drawings match this search.':trash?'Trash is empty.':'Start a new drawing or restore one from Trash.'))
 }
 function section(bin){
  trash=bin;$('search').value=''
  $('recent').setAttribute('aria-pressed',String(!bin));$('bin').setAttribute('aria-pressed',String(bin))
  cards()
 }
 function browse(){
  section(false)
  if(!$('shelf').open)$('shelf').showModal()
  $('search').focus()
 }
 function hideOptions(){
  $('options').hidden=true;$('more').setAttribute('aria-expanded','false')
 }
 function command(action){
  if(!loaded||document.querySelector('dialog[open]:not(#shelf)'))return
  if($('shelf').open&&!['new','open'].includes(action))return
  if(!idle())return
  const d=current()
  if(action==='new')diagrams.ask(kind=>create(null,null,kind))
  else if(action==='type'&&d)diagrams.ask()
  else if(action==='open')browse()
  else if(!d)return
  else if(action==='color')pickTint(d,$('more'))
  else if(action==='connect')connection.open()
  else if(action==='close')closeTab(d.id)
  else if(action==='delete')confirmDelete(d)
  else if(action==='save'&&!d.untitled)write(true,true)
  else if(['copy','rename','save'].includes(action))nameDialog(d,action)
  else if(action==='export')surface.download()
 }
 function wire(){
  for(const [id,action] of Object.entries({browse:'open',create:'new',make:'new',save:'save',drawingType:'type',connect:'connect'}))$(id).onclick=()=>command(action)
  $('shelf').oncancel=e=>{if(!store.active)e.preventDefault()}
  $('dismiss').onclick=()=>$('shelf').close()
  $('bin').onclick=()=>section(true)
  $('recent').onclick=()=>section(false)
  $('search').oninput=cards
  $('names').onsubmit=finishName
  $('deleteForm').onsubmit=moveToTrash
  $('cancelName').onclick=()=>$('naming').close()
  $('cancelDelete').onclick=()=>$('deleting').close()
  $('more').onclick=()=>{
   if(!$('options').hidden){hideOptions();return}
   if(!idle())return
   $('options').hidden=false;$('more').setAttribute('aria-expanded','true')
  }
  $('options').onclick=e=>{const b=e.target.closest('[data-action]');if(b)command(b.dataset.action)}
  document.addEventListener('pointerdown',e=>{
   if(!e.target.closest('#more,#options'))hideOptions()
  })
  layoutTabs()
  $('foldTabs').onclick=()=>{
   if(!idle())return
   const oldWidth=paper.clientWidth,oldHeight=paper.clientHeight
   store.foldTabs=!document.body.classList.contains('foldTabs')
   layoutTabs();resize();accommodateView(oldWidth,oldHeight)
   $('tabs').querySelector('.active')?.scrollIntoView({block:'nearest'})
   write(false)
  }
  for(const id of ['chooseTint','tabTitle'])$(id).onclick=()=>pickTint(current(),$(id))
  $('closePicker').onclick=()=>$('tabPicker').close()
  $('tabPicker').onclick=e=>{
   const p=$('tabPicker'),r=p.getBoundingClientRect()
   if(e.target===p&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))p.close()
  }
  window.addEventListener('resize',()=>{
   if($('tabPicker').open)$('tabPicker').close()
   const oldWidth=paper.clientWidth
   layoutTabs()
   if(oldWidth!==paper.clientWidth)resize()
   $('tabs').querySelector('.active')?.scrollIntoView({block:'nearest'})
  })
  window.addEventListener('keydown',e=>{
   if(!loaded||e.isComposing)return
   if(e.key==='Escape'&&!$('options').hidden){hideOptions();$('more').focus()}
   else if(e.metaKey||e.ctrlKey){
    const k=e.key.toLowerCase(),action={s:e.shiftKey?'copy':'save',e:e.shiftKey?'export':null,n:'new',t:'new',o:'open',w:'close'}[k]
    if(action)command(action)
    else if(k===','&&!e.shiftKey)prefs.open()
    else if(document.querySelector('dialog[open]'))return
    else if(k==='tab')cycle(e.shiftKey?-1:1)
    else if(/^[1-9]$/.test(k)&&store.tabs[+k-1]&&idle())activate(store.tabs[+k-1])
    else return
   }else return
   e.preventDefault();e.stopImmediatePropagation()
  },true)
 }
 function start(data){
  const migrating=!data||data.version===1
  if(migrating){
   const doc=data||blank()
   if(!validDoc(doc))throw Error('Invalid canvas')
   const first=doc.items.find(o=>o.text?.trim())
   const d=record(first?namePrefix(first.text.trim().replace(/\s+/g,' '),96):'Untitled',doc,!first)
   if(data&&doc.passage!=null){
    doc.readerOpen=true
    d.selection=doc.items.find(o=>o.links?.some(k=>k.startsWith('P'+String(doc.passage+1).padStart(3,'0')+'-')))?.id
   }
   store={version:2,drawings:[d],active:d.id,tabs:[d.id]}
  }else store=data
  validate(store)
  wire();reader.init();present()
  if(!current())browse()
  if(migrating)write(false)
  else $('saved').textContent='Saved'
  if(!data&&native)diagrams.ask(null,true)
 }
 function info(){
  const d=current()
  return d?{id:d.id,name:d.name,kind:diagrams.typeOf(d.doc)}:null
 }
 function list(){
  return {active:store.active,tabs:store.tabs,drawings:store.drawings.filter(d=>!d.deleted).map(d=>({id:d.id,name:d.name,kind:diagrams.typeOf(d.doc),count:d.doc.items.length}))}
 }
 function remote(m){
  if(m.op==='drawings')return list()
  if(gesture||actor||editor||document.querySelector('dialog[open]:not(#shelf)'))throw Error('Drawing in use')
  if(m.op==='switch')activate(m.id,mode==='select')
  else if(m.op==='new'){
   if(typeof m.name!=='string'||!m.name.trim()||m.name.length>96||taken(m.name.trim()))throw Error('Use a new name')
   if(m.kind!==undefined&&!diagrams.valid(m.kind))throw Error('Unknown drawing type')
   create(m.name.trim(),null,m.kind||'free')
  }else throw Error('Unknown action')
  return list()
 }
 function destination(id){
  const d=byId(id)
  return d&&!d.deleted&&d!==current()?d.name:null
 }
 return {destination,hideOptions,refreshTabs:()=>paintTabs(false),session,activate,group:id=>store.drawings.filter(d=>!d.deleted&&d.doc.story?.id===id),start,info,write,saved,command,flush,remote,toast,example:(base,kind)=>create(unique(base),null,kind)}
})()
