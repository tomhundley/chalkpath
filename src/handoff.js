// Build a portable, offline review from the drawings in one Follow session.
// The only passages included are those cited by that session's marks or steps.
function exportSession({escape,labels,linked,drift,flags}){
 const docs=library.group(scene.story.id),all=[],refs=new Map()
 const esc=escape
 const name=i=>'view-'+(i+1)
 const ref=k=>{
  if(!k)return 'No link'
  const p=linked({source:k})
  if(!p)return 'Revision changed'
  refs.set(p.number,p)
  return '<a href="#'+p.number+'">'+p.number+'</a>'
 }
 const nav=[],views=[],gaps=[]
 docs.forEach(({doc,name:title},i)=>{
  const id=name(i),titleHTML=esc(title)
  nav.push('<a href="#'+id+'">'+titleHTML+'</a>')
  const steps=new Map()
  for(const e of doc.story.entries){
   all.push({e,i})
   e.ids.forEach(key=>steps.set(key,e))
  }
  const rows=doc.items.map((m,j)=>{
   const e=steps.get(m.id),links=m.links||[]
   const basis=e?'<a href="#step-'+e.order+'">'+e.order+' · '+esc(labels[e.basis])+'</a>':'—'
   const accepted=m.decision==='accepted'
   const review=accepted?'Accepted':m.decision==='inferred'?'Suggested':'Undecided'
   const gap=!links.length||links.some(k=>!linked({source:k}))
   if(gap||!accepted)gaps.push('<a href="#'+id+'">'+titleHTML+' #'+(j+1)+'</a>')
   return '<tr><th>'+(j+1)+'</th><td>'+esc(m.text||m.type)+'</td><td>'+(m.by==='assistant'?'Assistant':'User')+'</td><td>'+basis+'</td><td>'+review+'</td><td>'+(links.map(ref).join(', ')||'No link')+'</td></tr>'
  }).join('')
  const body=rows?'<img alt="'+titleHTML+'" src="data:image/png;base64,'+png(true,doc)+'"><details><summary>Diagram key · '+doc.items.length+' marks</summary><div class="scroll"><table><tr><th>#</th><th>Mark</th><th>By</th><th>Step</th><th>Design</th><th>Passage</th></tr>'+rows+'</table></div></details>':'<p>No marks in this view.</p>'
  views.push('<section id="'+id+'"><small>'+String(i+1).padStart(2,'0')+' / '+esc(diagrams.title(diagrams.typeOf(doc)))+'</small><h2>'+titleHTML+'</h2><p>'+esc(doc.story.purpose)+'</p>'+body+'</section>')
 })
 const steps=all.sort((a,b)=>a.e.order-b.e.order).map(({e,i})=>{
  const d=docs[i],warn=drift(e,d)
  return '<article id="step-'+e.order+'"><small>'+e.order+' · <a href="#'+name(i)+'">'+esc(d.name)+'</a> · '+esc(labels[e.basis])+'</small><h3>'+esc(e.title)+'</h3><p>'+esc(e.why)+'</p><p>Requirement · '+ref(e.source)+'</p>'+(e.code?'<code>'+esc(e.code)+'</code>':'')+'<p class="safety"><b>Security</b> '+esc(e.security)+'</p>'+(warn?'<b class="warn">'+esc(warn)+'</b>':'')+e.notes.map(t=>'<blockquote>'+esc(t)+'</blockquote>').join('')+'</article>'
 }).join('')
 const sources=[...refs.values()].sort((a,b)=>a.number.localeCompare(b.number)).map(p=>{
  let checks=''
  for(const d of docs){
   const r=d.doc.reviews?.[p.key]
   if(r?.flag||r?.note)checks+='<p><b>'+esc(d.name)+' · '+esc(flags[r.flag]?.[0]||'Unreviewed')+'</b> '+esc(r.note)+'</p>'
  }
  return '<article id="'+p.number+'"><h3>'+p.number+'</h3><p>'+esc(p.text)+'</p>'+(checks||'<small>Unreviewed</small>')+'</article>'
 }).join('')
 const questions=all.filter(({e,i})=>['assumption','extra','conflict','question'].includes(e.basis)||drift(e,docs[i]))
 const summary=questions.map(({e})=>'<li><a href="#step-'+e.order+'">'+esc(labels[e.basis])+' · '+esc(e.title)+'</a></li>').join('')
 return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>Design handoff</title><style>'+
 'body{font:17px/1.55 system-ui;color:#192e4a;max-width:980px;margin:5vw auto;padding:0 5vw;overflow-wrap:anywhere}img{display:block;max-width:100%;max-height:680px;margin:auto}table{width:100%;font-size:14px;text-align:left;border-collapse:collapse}td,th{padding:9px 6px;border-bottom:1px solid #dae2ef}.scroll{overflow:auto}section,article{border-top:1px solid #dae2ef;margin:30px 0;padding-top:26px}article,img{break-inside:avoid}:target{background:#eff5ff}p,td,blockquote{white-space:pre-wrap}a,summary{color:#214fbd;cursor:pointer}h1,h2,h3{line-height:1.12;margin:.4em 0;letter-spacing:-.03em}h1{font-size:clamp(32px,5vw,55px)}small,code{color:#526681}small{font-weight:600}.warn{color:#9d4603}.safety,blockquote{padding:14px 18px;border-radius:12px;background:#eaf7f4;color:#145a52}blockquote{margin:10px 0;background:#eff4ff;color:#213657}nav{display:flex;gap:8px;flex-wrap:wrap}nav a{background:#f0f5ff;padding:6px 12px;text-decoration:none;border-radius:10px}'+
 // The page follows the reader's own light or dark setting. The diagrams keep their white paper, and printing stays light.
 '@media screen and (prefers-color-scheme:dark){html{color-scheme:dark}body{background:#151a24;color:#e8ecf4}img{border-radius:12px}td,th,section,article{border-color:#3c4452}:target{background:#243047}a,summary{color:#9dbaff}small,code{color:#adb9d0}.warn{color:#ffb38f}.safety{background:#1b413c;color:#a9e6dc}blockquote{background:#2b3956;color:#cfd8e8}nav a{background:#2a3c66;color:#cfdfff}}</style><body>'+
 '<small>CHALKPATH &nbsp; / &nbsp; '+new Date().toISOString()+'</small><h1>Design handoff</h1><p>'+docs.length+' diagrams · '+all.length+' steps · '+refs.size+' cited passages</p><nav>'+nav.join('')+'<a href="#steps">Decision log</a>'+(sources?'<a href="#sources">Document</a>':'')+'</nav><p>A design decision and a verified implementation are separate. Check code references against the cited revision. Notes are included.</p>'+
 (summary?'<h2>Review together</h2><ul>'+summary+'</ul>':'')+'<details><summary>Unlinked or undecided marks · '+gaps.length+'</summary><p>'+gaps.join(' · ')+'</p></details>'+
 views.join('')+'<h2 id="steps">Decision log</h2>'+steps+(sources?'<h2 id="sources">'+esc(reader.about())+'</h2><p>Cited passages only</p>'+sources:'')+'</body></html>'
}
