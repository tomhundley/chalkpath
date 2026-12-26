const reader=(()=>{
 let current=0,section=0,opened=false,playing=false,word=0,clock,heading=[],parts=[],tags=[]
 const flags={unmet:['Unmet','#161b26'],partial:['Partial','#906300'],wrong:['Wrong','#ba2735'],met:['Met','#087345']}
 const escape=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const isHead=i=>passages[i].kind.startsWith('Heading')||i===0
 const quote=i=>passages[i].parts.join('  |  ')
 function ref(i){return 'P'+String(i+1).padStart(3,'0')}
 function key(i){return ref(i)+'-'+passages[i].key}
 function getReview(i){return scene.reviews?.[key(i)]||{}}
 function boxLinks(o){return (o?.links||[]).map(k=>passages.findIndex((p,i)=>key(i)===k))}
 function linked(){return scene.items.filter(o=>o.links?.includes(key(current)))}
 function press(id,fn){$(id).onclick=fn}
 function saveReview(field,val){
  const r=getReview(current);r[field]=val
  if(!scene.reviews)scene.reviews={}
  scene.reviews[key(current)]=r;save()
 }
 function verdict(flag){
   if(flag==='met'&&!$('proof').value.trim()){
    $('prompt').textContent='Add the check or evidence that confirms this passage.';$('proof').focus();return
   }
   saveReview('flag',flag)
   paint(current);refresh()
 }
 function paint(i){
   let p=passages[i],node=parts[i],r=getReview(i)
   const tone=flags[r.flag]?.[1]||'#161b26'
   node.style.setProperty('--tone',tone);node.style.setProperty('--toneDark',prefs.lift(tone))
   node.replaceChildren()
   let add=(el,text)=>{
    if(i!==current||!playing){el.append(document.createTextNode(text));return}
    for(let s of text.split(/(\s+)/)){
     if(!s)continue
     if(!s.trim()){el.append(document.createTextNode(s));continue}
     let span=document.createElement('span');span.textContent=s;span.className='spoken';el.appendChild(span)
    }
   }
   p.parts.forEach((s,j)=>{
    if(p.kind==='TableRow'){
     const div=document.createElement('div'),b=document.createElement('b'),value=document.createElement('span')
     b.textContent=tags[i][j]??'';add(value,s);div.append(b,value);node.append(div)
    }else{if(j)node.append('  ·  ');add(node,s)}
   })
 }
 function syncLinks(){
   if(!opened)return
   let o=get(selected),a=linked(),attached=o?.links?.includes(key(current))
   $('attach').disabled=!o;$('attach').textContent=attached?'Unlink selection':'Link selection'
   $('locate').disabled=!a.length;$('locate').textContent=a.length?'Find on board ('+a.length+')':'Find on board'
   $('object').hidden=!o
   $('linked').replaceChildren()
   if(!o)return
   $('origin').textContent=(o.by==='assistant'?'Assistant':'You')+' · '+o.type
   $('decision').value=o.decision||'open'
   for(const n of boxLinks(o)){
    let b=document.createElement('button');b.textContent=n<0?'Source changed':ref(n)
    b.disabled=n<0;b.title=n<0?'Review this link':quote(n);b.onclick=()=>go(n)
    $('linked').append(b)
   }
 }
 function refresh(){
   let r=getReview(current)
   $('sections').value=String(heading[current])
   $('position').textContent=ref(current)+' / '+passages.length
   $('prior').disabled=!current;$('next').disabled=current===parts.length-1
   $('proof').value=r.note||''
   $('prompt').textContent=r.flag?'Recorded as '+flags[r.flag][0].toLowerCase():'Unreviewed'
   for(let k of Object.keys(flags))$('flag-'+k).setAttribute('aria-pressed',r.flag===k)
   syncLinks()
 }
 function stop(){
   clearTimeout(clock);playing=false;$('follow').textContent='▶ Read along';paint(current)
 }
 function tick(){
   let node=parts[current],words=node.querySelectorAll('.spoken')
   if(word>=words.length){
    if(current>=parts.length-1||isHead(current+1)){stop();return}
    go(current+1,true);return
   }
   if(word)words[word-1].classList.remove('present')
   const w=words[word++];w.classList.add('present')
   let frame=$('prose').getBoundingClientRect(),v=w.getBoundingClientRect()
   if(v.bottom>frame.bottom-36||v.top<frame.top+10)$('prose').scrollTop+=v.top-frame.top-60
   clock=setTimeout(tick,/[.!?]$/.test(w.textContent)?570:315)
 }
 function go(i,play=false,instant=false){
   if(!Number.isInteger(i)||i<0||i>=parts.length)throw Error('Unknown passage')
   stop();parts[current].classList.remove('readNow')
   current=i;word=0;scene.passage=i
   let n=parts[i];n.classList.add('readNow')
   refresh()
   if(opened){
    const frame=$('prose')
    frame.scrollTo({top:n.offsetTop-frame.offsetTop-Math.min(130,frame.clientHeight*.22),behavior:instant||play||motion.quiet.matches?'auto':'smooth'})
   }
   save()
   if(play){playing=true;$('follow').textContent='Ⅱ Pause';paint(i);clock=setTimeout(tick,130)}
 }
 function toggle(show=!opened){
   if(show)walk.leave()
   const changed=opened!==show,move=changed?motion.docks():null
   scene.readerOpen=show;opened=show;$('reader').hidden=!show
   document.body.classList.toggle('reading',show);$('book').setAttribute('aria-pressed',show)
   if(show)go(current,false,true);else {stop();save()}
   resize()
   move?.()
   if(changed&&scene.items.length&&paper.clientWidth>200){
    const v=scene.view,b=groupBounds(),left=b.x*v.z+v.x,right=(b.x+b.w)*v.z+v.x
    if(show&&(left<36||right>paper.clientWidth-36)){
      const z=Math.min(v.z,(paper.clientWidth-96)/Math.max(b.w,1),(innerHeight-380)/Math.max(b.h,1))
      changeView({x:paper.clientWidth/2-(b.x+b.w/2)*z,y:innerHeight/2-(b.y+b.h/2)*z,z:Math.max(z,.1)},300)
    }
   }
 }
 function locate(){
   const a=linked();if(!a.length)return
   const idx=a.findIndex(o=>o.id===selected),o=a[(idx+1)%a.length]
   selected=o.id;setMode('select',true)
   if(innerWidth<766)toggle(false)
   const b=bounds(o),z=Math.min(scene.view.z,(paper.clientWidth-60)/(b.w||1),(innerHeight-220)/(b.h||1))
   changeView({x:paper.clientWidth/2-(b.x+b.w/2)*z,y:innerHeight/2-(b.y+b.h/2)*z,z},380)
 }
 function link(){
   const o=get(selected);if(!o)return
   const k=key(current),a=o.links||[]
   edit([o],[{...o,links:a.includes(k)?a.filter(v=>v!==k):[...a,k]}])
 }
 function handoff(){
   if(scene.story)return walk.report(escape,flags)
   let cited=new Set(),rows='',refs='',gaps=[]
   const status={open:'Open question',inferred:'Assumption',accepted:'Accepted design'}
   scene.items.forEach((o,j)=>{
    let links=boxLinks(o),cells=[]
    for(let i of links){
     if(i<0){cells.push('Source changed');continue}
     cited.add(i);cells.push('<a href="#'+ref(i)+'">'+ref(i)+'</a>')
    }
    if(!links.length||links.includes(-1)||o.decision!=='accepted')gaps.push(j+1)
    let description=o.text||o.type
    rows+='<tr><th>'+(j+1)+'</th><td>'+escape(description)+'</td><td>'+(o.by==='assistant'?'Assistant':'User')+'</td><td>'+status[o.decision||'open']+'</td><td>'+(cells.join(', ')||'No link')+'</td></tr>'
   })
   let unlinked=[]
   passages.forEach((p,i)=>{
    const r=getReview(i)
    let verdict=flags[r.flag]?.[0]||'Unreviewed'
    if(!cited.has(i)){
      if(!isHead(i)&&p.kind!=='TableHead')unlinked.push('<b>'+ref(i)+'</b> · '+escape(quote(i)))
      if(!r.flag&&!r.note)return
    }
    refs+='<section id="'+ref(i)+'"><h3>'+ref(i)+' · '+escape(quote(heading[i]))+'</h3><p>'+escape(quote(i))+'</p><b>'+verdict+'</b> '+escape(r.note)+(cited.has(i)?'':' · No linked mark')+'</section>'
   })
   return '<!doctype html><html lang="en"><meta charset="utf-8"><title>Design review · '+escape(book.title)+'</title><style>body{font:17px/1.55 system-ui;color:#1a2940;max-width:1080px;margin:5vw auto;padding:0 5vw}img{display:block;width:100%;border:1px solid #ccd4df}table{width:100%;text-align:left;border-collapse:collapse}td,th{padding:10px 8px;border-bottom:1px solid #dae2ef}section{border-top:1px solid #dae2ef;margin:24px 0;break-inside:avoid}section:target{background:#eff5ff}p,td{white-space:pre-wrap;overflow-wrap:anywhere}a{color:#194ac9}h1{line-height:1.1}</style><h1>'+escape(book.title)+'</h1><p>'+escape([book.label,book.version&&'Version '+book.version].filter(Boolean).join(' · '))+' · '+new Date().toISOString()+'</p><p>Design decisions and implementation verdicts are recorded separately. A linked drawing alone does not confirm implementation.</p><img alt="Numbered architecture drawing" src="data:image/png;base64,'+png(true)+'"><h2>Diagram key</h2><table><tr><th>#</th><th>Mark</th><th>Drawn by</th><th>Design</th><th>Passage</th></tr>'+rows+'</table><h2>Review gaps</h2><p>Unlinked or undecided marks · '+(gaps.join(', ')||'None')+'</p><details><summary>'+unlinked.length+' passages without a drawing, including background material</summary><p>'+unlinked.join('<br>')+'</p></details><h2>Source and checks</h2>'+refs+'</html>'
 }
 const about=()=>book.title+(book.version?' · Version '+book.version:'')
 function init(){
   $('bookTitle').textContent=book.title
   $('bookLabel').textContent=[book.label,book.version&&'v'+book.version].filter(Boolean).join(' · ').toUpperCase()
   let headers=[],last=0
   passages.forEach((p,i)=>{
     if(isHead(i)){
      last=i
      let option=document.createElement('option');option.textContent=quote(i);option.value=i;$('sections').append(option)
     }
     if(p.kind==='TableHead')headers=p.parts
     tags[i]=headers;heading[i]=last
     let n=document.createElement('article');n.dataset.kind=p.kind
     n.onclick=()=>{if(!window.getSelection().toString())go(i)}
     $('prose').append(n);parts.push(n);paint(i)
   })
   for(const [k,[name,tone]] of Object.entries(flags)){
    const b=button('verdicts','flag-'+k,name,()=>verdict(k),name)
    b.style.setProperty('--tone',tone);b.style.setProperty('--toneDark',prefs.lift(tone))
   }
   press('closeBook',()=>toggle(false))
   press('prior',()=>go(current-1));press('next',()=>go(current+1))
   press('follow',()=>playing?stop():go(current,true))
   press('locate',locate);press('attach',link)
   press('handoff',()=>native?.postMessage({op:'handoff',html:handoff()}))
   $('proof').oninput=e=>{
    saveReview('note',e.target.value)
    if(!e.target.value.trim()&&getReview(current).flag==='met'){saveReview('flag',null);paint(current);refresh()}
   }
   $('decision').onchange=e=>{let o=get(selected);if(o)edit([o],[{...o,decision:e.target.value}])}
   $('sections').onchange=e=>{go(Number(e.target.value));e.target.blur()}
   current=between(scene.passage||0,0,passages.length-1);refresh()
 }
 function restore(){
   stop();parts[current].classList.remove('readNow')
   current=between(scene.passage||0,0,parts.length-1)
   parts.forEach((_,i)=>paint(i))
   opened=!!scene.readerOpen
   $('reader').hidden=!opened
   document.body.classList.toggle('reading',opened);$('book').setAttribute('aria-pressed',opened)
   resize()
   if(opened)go(current,false,true)
   else refresh()
 }
 function request(m){
   if(m.op==='read'){
    if(m.passage!==undefined){
     let idx=typeof m.passage==='number'?m.passage-1:passages.findIndex((p,i)=>isHead(i)&&quote(i).startsWith(m.passage+' '))
     if(idx<0||idx>=passages.length)throw Error('Unknown passage')
     toggle(true);go(idx,!!m.play)
    }else if(m.show!==undefined)toggle(m.show)
    return {open:opened,passage:current+1,heading:quote(heading[current]),text:quote(current),review:getReview(current),linked:linked().map(o=>o.id)}
   }
   if(m.op==='link'){
    if(!get(m.id))throw Error('Unknown mark')
    selected=m.id;if(!opened)toggle(true)
    if(!get(selected).links?.includes(key(current)))link()
    return {linked:ref(current)}
   }
   if(m.op==='review'){
    if(!opened||m.passage!==current+1||!Object.hasOwn(flags,m.flag)||!m.note?.trim())throw Error('Show the exact passage and give an evidence note')
    saveReview('note',m.note);$('proof').value=m.note;verdict(m.flag);return {recorded:ref(current)}
   }
 }
 function keypress(k){
  if(!opened||!['ArrowUp','ArrowDown'].includes(k))return false
  go(between(current+(k==='ArrowUp'?-1:1),0,parts.length-1));return true
 }
 function excerpt(){
  return opened?{number:ref(current),key:key(current),text:quote(current)}:null
 }
 return {about,source:n=>({number:ref(n-1),key:key(n-1),text:quote(n-1)}),init,restore,go,toggle,syncLinks,request,keypress,handoff,excerpt}
})()
