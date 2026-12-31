// Settings for this Mac. They live outside the drawing library and never enter a drawing.
// Loaded in the head, so the theme is on the page before the first paint.
const prefs=(()=>{
 const defaults={theme:'system',whiteBoard:false}
 const themes=['system','light','dark']
 const root=document.documentElement,system=matchMedia('(prefers-color-scheme: dark)')
 const host=window.webkit?.messageHandlers?.studio
 const el=id=>document.getElementById(id)
 const listeners=[],shades=new Map()
 let now={...defaults},opener=null,unsaved=false

 // Unknown or damaged values fall back one by one.
 function accept(raw){
  return {theme:themes.includes(raw?.theme)?raw.theme:defaults.theme,
   whiteBoard:typeof raw?.whiteBoard==='boolean'?raw.whiteBoard:defaults.whiteBoard}
 }
 function load(){
  if(host)return accept(window.savedSettings)
  try{return accept(JSON.parse(localStorage.getItem('whiteboard-settings')))}catch{return {...defaults}}
 }
 function store(){
  unsaved=false
  try{
   if(host)host.postMessage({op:'settings',...now})
   else localStorage.setItem('whiteboard-settings',JSON.stringify(now))
  }catch{unsaved=true}
 }
 const dark=()=>now.theme==='dark'||now.theme==='system'&&system.matches
 const darkBoard=()=>dark()&&!now.whiteBoard
 function apply(){
  const theme=dark()?'dark':'light',board=darkBoard()?'dark':'white'
  const changed=root.dataset.theme!==theme||root.dataset.board!==board
  root.dataset.theme=theme;root.dataset.board=board
  sync()
  if(changed)listeners.forEach(f=>f())
 }
 function set(change){
  now=accept({...now,...change})
  store();apply()
 }

 // Display-only ink. Flip the lightness of dark colors and keep their hue (OKLab).
 // Every result has at least 4.5:1 contrast with the dark board.
 function lift(hex){
  if(!/^#[0-9a-f]{6}$/i.test(hex))return hex
  if(shades.has(hex))return shades.get(hex)
  const [r,g,b]=[1,3,5].map(i=>{const v=parseInt(hex.slice(i,i+2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4})
  const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b)
  const m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b)
  const s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b)
  const L=.2104542553*l+.793617785*m-.0040720468*s
  const A=1.9779984951*l-2.428592205*m+.4505937099*s
  const B=.0259040371*l+.7827717662*m-.808675766*s
  if(L>=.68){shades.set(hex,hex);return hex}
  const light=Math.min(.95,.68+(.68-L)**2*1.4)
  let out
  // Lower the saturation until the lighter color fits the display.
  for(let k=1;;k-=.04){
   const a=A*Math.max(k,0),c=B*Math.max(k,0)
   const p=(light+.3963377774*a+.2158037573*c)**3,q=(light-.1055613458*a-.0638541728*c)**3,t=(light-.0894841775*a-1.291485548*c)**3
   out=[4.0767416621*p-3.3077115913*q+.2309699292*t,-1.2684380046*p+2.6097574011*q-.3413193965*t,-.0041960863*p-.7034186147*q+1.707614701*t]
   if(k<=0||out.every(v=>v>=0&&v<=1))break
  }
  const value='#'+out.map(v=>{
   v=Math.min(1,Math.max(0,v));v=v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055
   return Math.round(v*255).toString(16).padStart(2,'0')
  }).join('')
  shades.set(hex,value);return value
 }
 // Only canvases marked with a screen rule are adjusted. Exports and thumbnails carry no mark.
 // A mark with no color draws black, which has to be lifted too.
 const ink=(c,color)=>{
  if(!c.onDark?.())return color
  return lift(String(color||'#000000').replace(/^#(.)(.)(.)$/,'#$1$1$2$2$3$3'))
 }

 const icon=(d,cls='')=>'<svg'+(cls&&' class="'+cls+'"')+' viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'
 const choices=[
  ['system','System','M3 4h18v12H3zM8 20h8M12 16v4'],
  ['light','Light','M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5'],
  ['dark','Dark','M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z']
 ]
 // The page is fixed text. No user or drawing content enters this markup.
 function build(){
  el('more').insertAdjacentHTML('afterend','<button id="profile" title="Appearance and settings" aria-label="Appearance and settings" aria-haspopup="menu" aria-controls="profileMenu" aria-expanded="false">'+
   '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor"/></svg></button>')
  el('strip').insertAdjacentHTML('afterend',`<div id="profileMenu" role="menu" aria-label="Appearance and settings" hidden>
<div role="group" aria-labelledby="menuTheme"><div class="menuLabel" id="menuTheme" aria-hidden="true">Appearance</div>
${choices.map(([k,name,d])=>'<button role="menuitemradio" tabindex="-1" aria-checked="false" data-theme-choice="'+k+'">'+icon(d)+'<span>'+name+'</span>'+icon('M5 12.5l4.5 4.5L19 7.5','tick')+'</button>').join('')}</div>
<hr>
<button role="menuitem" tabindex="-1" aria-keyshortcuts="Meta+,">${icon('M4 7h9m5 0h2M4 17h2m5 0h9M18 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M11 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0')}<span>Settings…</span><kbd aria-hidden="true">⌘,</kbd></button>
</div>
<dialog id="settings" aria-labelledby="settingsTitle">
<h2 id="settingsTitle">Settings</h2>
<section><h3 id="themeTitle">Appearance</h3>
<div id="themeChoices" role="radiogroup" aria-labelledby="themeTitle">
${choices.map(([k,name,d])=>'<label><input type="radio" name="theme" value="'+k+'" aria-describedby="themeHint">'+icon(d)+'<span>'+name+'</span></label>').join('')}
</div><p id="themeHint" role="status"></p></section>
<section><label class="switchRow" for="whiteBoard">Keep the board white in Dark<input id="whiteBoard" type="checkbox" role="switch" aria-describedby="boardHint"></label>
<p id="boardHint">Dark uses a dark board and shows ink lighter so you can read it. Saved colors and exports never change.</p></section>
<footer><button id="restoreSettings">Restore defaults</button><button id="closeSettings">Done</button></footer>
</dialog>`)
 }
 function sync(){
  if(!el('settings'))return
  for(const b of el('profileMenu').querySelectorAll('[data-theme-choice]'))b.setAttribute('aria-checked',String(b.dataset.themeChoice===now.theme))
  for(const r of el('themeChoices').querySelectorAll('input'))r.checked=r.value===now.theme
  el('whiteBoard').checked=now.whiteBoard
  el('restoreSettings').disabled=Object.keys(defaults).every(k=>now[k]===defaults[k])
  const hint=unsaved?'Could not save. This choice lasts until you close Chalkpath.':now.theme==='system'?'Changes with macOS.':'Stays '+now.theme+' when macOS changes.'
  // This is a live region. Rewriting the same words would make VoiceOver repeat them.
  if(el('themeHint').textContent!==hint)el('themeHint').textContent=hint
 }
 const items=()=>[...el('profileMenu').querySelectorAll('button')]
 function closeMenu(focus=false){
  if(!el('profileMenu')||el('profileMenu').hidden)return
  el('profileMenu').hidden=true
  el('profile').setAttribute('aria-expanded','false')
  if(focus)el('profile').focus()
 }
 function openMenu(){
  library.hideOptions();tipOff()
  el('profileMenu').hidden=false
  el('profile').setAttribute('aria-expanded','true')
  el('profileMenu').querySelector('[aria-checked=true]').focus()
 }
 function open(){
  // The library may stay open underneath. Any other dialog finishes first.
  if(document.querySelector('dialog[open]:not(#shelf)'))return
  opener=!el('profileMenu').hidden?el('profile'):!el('options').hidden?el('more'):document.activeElement
  library.hideOptions();closeMenu();tipOff();sync()
  el('settings').showModal()
  el('themeChoices').querySelector(':checked').focus()
 }
 function init(){
  build()
  const menu=el('profileMenu'),dialog=el('settings')
  el('profile').onclick=()=>menu.hidden?openMenu():closeMenu(true)
  el('profile').onkeydown=e=>{
   if(e.key!=='ArrowDown'||!menu.hidden)return
   openMenu();e.preventDefault();e.stopPropagation()
  }
  menu.onclick=e=>{
   const b=e.target.closest('button')
   if(!b)return
   if(b.dataset.themeChoice){set({theme:b.dataset.themeChoice});closeMenu(true)}
   else open()
  }
  menu.onkeydown=e=>{
   // Board shortcuts, including Undo, wait until the menu closes.
   if(e.metaKey||e.ctrlKey||e.altKey){e.stopPropagation();return}
   const list=items(),at=list.indexOf(document.activeElement)
   const to={ArrowDown:(at+1)%list.length,ArrowUp:(at-1+list.length)%list.length,Home:0,End:list.length-1}[e.key]
   if(to!==undefined)list[to].focus()
   else if(e.key==='Escape')closeMenu(true)
   else if(e.key==='Tab'){closeMenu(true);e.stopPropagation();return}
   else if(e.key==='Enter'||e.key===' '){e.stopPropagation();return}
   e.preventDefault();e.stopPropagation()
  }
  // Pressing the heading, the line or the padding must not take focus out of the menu.
  menu.onmousedown=e=>e.preventDefault()
  // If focus is lost anyway, keys still belong to the open menu and never reach the board.
  document.addEventListener('keydown',e=>{
   if(menu.hidden||menu.contains(e.target))return
   if(e.key==='Escape')closeMenu(true)
   else if(e.metaKey||e.ctrlKey||e.altKey||e.key==='Shift'){e.stopPropagation();return}
   else menu.querySelector('[aria-checked=true]').focus()
   e.preventDefault();e.stopPropagation()
  },true)
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('#profile,#profileMenu'))closeMenu()})
  el('themeChoices').onchange=e=>set({theme:e.target.value})
  el('whiteBoard').onchange=e=>set({whiteBoard:e.target.checked})
  el('restoreSettings').onclick=()=>{
   set(defaults)
   el('themeChoices').querySelector(':checked').focus()
  }
  el('closeSettings').onclick=()=>dialog.close()
  dialog.onclose=()=>{
   // The label editor hides when Settings opens, so check that the opener can still be seen.
   if(opener!==document.body&&opener?.getClientRects().length&&(!el('shelf').open||el('shelf').contains(opener)))opener.focus()
   else if(el('shelf').open)el('search').focus()
   else el('paper').focus()
   opener=null
  }
  sync()
 }
 now=load()
 system.addEventListener('change',apply)
 apply()
 return {init,open,closeMenu,set,lift,ink,dark,darkBoard,get:()=>({...now}),
  paper:()=>darkBoard()?'#151a24':'white',watch:f=>listeners.push(f)}
})()
