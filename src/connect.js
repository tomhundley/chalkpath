// The MCP child has a fixed vocabulary. No library-wide access or arbitrary board commands.
const connection=(()=>{
 let app,access='off',passage=null,pending='off',excerpt,last='',revision,snapshot
 const clients={
  codex:'codex mcp add chalkpath -- ',
  claude:'claude mcp add --transport stdio --scope user chalkpath -- ',
  grok:'grok mcp add --scope user chalkpath -- ',
  agy:'agy mcp add --type stdio chalkpath ',
  gemini:'gemini mcp add --scope user --transport stdio chalkpath '
 }
 function setup(){
  const choice=$('client').value
  const text=choice==='json'?JSON.stringify({mcpServers:{chalkpath:{command:app,args:[]}}},null,2):
   clients[choice]+"'"+app.replaceAll("'","'\\''")+"'"
  $('setupText').textContent=text
  $('setupHelp').textContent=choice==='json'?'Merge this entry into your local stdio MCP configuration. Keep the rest of your servers.':
   'Run once in Terminal, then reopen '+$('client').selectedOptions[0].textContent+'. Use a different name if chalkpath is taken.'
  $('copySetup').textContent='Copy'
 }
 function pick(level){
  pending=level
  for(const child of $('access').children)child.setAttribute('aria-pressed',child.dataset.access===level)
  $('scopeHint').textContent={
   off:'Keep this drawing private. Setup alone gives no access.',
   view:'Share the drawing name, shapes, labels and positions.',
   draw:'Also allow new suggestions. Undo a step with ⌘Z. Only you can accept it.'
  }[level]
  $('shareExcerpt').disabled=!excerpt||level==='off'
  $('applyAccess').textContent=level==='off'?(access==='off'?'Done':'Stop sharing'):'Share tab'
 }
 function open(){
  if(walk.visible())walk.leave()
  excerpt=reader.excerpt()||passage
  $('sharingName').textContent=library.info().name
  $('shareDescription').textContent=excerpt?'Include only passage '+excerpt.number+' of '+book.title:'Open the document to include one passage'
  $('shareExcerpt').checked=!!passage&&passage.key===excerpt?.key
  $('activity').textContent=last||'Local connection · stdio'
  pick(access);setup();$('connection').showModal()
 }
 function badge(){
  const b=$('connect')
  b.classList.toggle('sharing',access!=='off'||walk.live())
  const name=walk.live()?'Live agent':access==='off'?'Connect':access==='view'?'Viewing':'Drawing'
  b.querySelector('span').textContent=name
  b.title=access==='off'&&!walk.live()?'Connect a chat':name+' · Manage shared access'+(passage?' · '+passage.number:'')
  b.setAttribute('aria-label',b.title)
 }
 function reset(){
  revision=null;snapshot=null;access='off';passage=null;last=''
  badge()
 }
 function init(path){
  app=path||'/Applications/Chalkpath.app/Contents/MacOS/chalkpath-mcp'
  $('client').onchange=setup
  $('leaveConnect').onclick=()=>$('connection').close()
  for(const b of $('access').children)b.onclick=()=>pick(b.dataset.access)
  $('copySetup').onclick=()=>{
   const text=$('setupText').textContent
   if(native)native.postMessage({op:'copySetup',text})
   else navigator.clipboard.writeText(text).then(()=>copied(true),()=>copied(false))
  }
  $('applyAccess').onclick=()=>{
   reset();access=pending
   if(pending!=='off'&&$('shareExcerpt').checked)passage=excerpt
   badge();$('connection').close();paper.focus()
  }
 }
 function copied(ok){$('copySetup').textContent=ok?'Copied ✓':'Select text'}
 function clean(raw){
  if(!Array.isArray(raw)||raw.length<1||raw.length>12)throw Error('Use 1 to 12 marks')
  return raw.map(o=>{
   if(!o||!types.includes(o.type)||Object.keys(o).some(k=>!['type','x','y','w','h','text','color','size','points'].includes(k)))throw Error('Unsupported mark or attribute')
   if(o.size!==undefined&&(!Number.isFinite(o.size)||o.size<8||o.size>100)||o.color!==undefined&&typeof o.color!=='string'||o.text!==undefined&&(typeof o.text!=="string"||o.text.length>300||/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(o.text)))throw Error('Invalid label or style')
   if(o.type==='stroke'&&(!Array.isArray(o.points)||o.points.length<2||o.points.length>512)||o.type!=='stroke'&&o.points!==undefined)throw Error('Invalid stroke')
   if(shapes.includes(o.type)&&(!(o.w>0)||!(o.h>0))||connectors.includes(o.type)&&!(o.w||o.h)||o.type==='text'&&!o.text?.trim())throw Error('Missing extent or text')
   const mark=pack({...o,by:'assistant',decision:'inferred'})
   if(Object.values(bounds(mark)).some(n=>!Number.isFinite(n)||Math.abs(n)>100000))throw Error('Use board coordinates')
   return mark
  })
 }
 function summary(){
  const s=state(),v=s.visible
  const area={x:v.x+40/s.zoom,y:v.y+205/s.zoom,w:v.w-80/s.zoom,h:Math.max(0,v.h-320/s.zoom)}
  return {drawing:s.drawing,visible:v,suggestedArea:area,access:walk.live()?'follow':access,
    marks:s.items.map(({links,target,...o},i)=>{
     const item=scene.items[i]
     if(connectors.includes(o.type))o.direction=[item.x,item.y,item.x+item.w,item.y+item.h]
     return o
    }),...(passage?{excerpt:{passage:passage.number,text:passage.text,version:book.version}}:{}),...walk.shared()}
 }
 async function handle({tool,args}){
  if(access==='off'&&!walk.live())throw Error('Sharing is off. Ask the user to choose Connect or start Live agent in Follow.')
  if(gesture||actor||editor||document.querySelector('dialog[open]')||!library.info())throw Error('The drawing is busy. Wait until it is idle.')
  if(!args||typeof args!=='object'||Array.isArray(args))throw Error('Invalid arguments')
  const data=summary(),stateKey=JSON.stringify(data)
  if(tool==='read_board'){
   if(Object.keys(args).length)throw Error('No arguments expected')
   if(snapshot!==stateKey||!revision)revision=uuid()
   snapshot=stateKey
   last='Board read · '+new Date().toLocaleTimeString()
   return {...data,revision}
  }
  if(access!=='draw'&&!walk.live())throw Error('View only')
  if(!revision||args.revision!==revision||snapshot!==stateKey)throw Error('Drawing changed. Read it again first.')
  const allowed={suggest_views:['revision','views'],draw_on_board:['revision','linkPassage','items'],follow_step:['revision','view','basis','title','why','code','security','linkPassage','items']}
  if(!Object.hasOwn(allowed,tool)||Object.keys(args).some(k=>!allowed[tool].includes(k)))throw Error('Unsupported operation')
  revision=null
  if(tool==='suggest_views'&&!walk.live())return walk.suggest(args.views,passage)
  if((walk.live()&&tool!=='follow_step')||(!walk.live()&&tool!=='draw_on_board'))throw Error('Use follow_step only in an active Live agent session. Otherwise use draw_on_board.')
  if(args.linkPassage!==undefined&&typeof args.linkPassage!=='boolean'||args.linkPassage&&!passage)throw Error('Only an explicitly shared passage can be linked')
  const items=clean(args.items)
  if(args.linkPassage)items.forEach(o=>o.links=[passage.key])
  if(walk.live())return walk.push(args,items,args.linkPassage?passage:null)
  await play(items);last='Suggestions added · '+new Date().toLocaleTimeString()
  return {added:items.map(i=>i.id),count:scene.items.length}
 }
 return {init,open,handle,reset,copied,badge,clean,excerpt:()=>passage,share:p=>{passage=p;revision=null;badge()}}
})()
