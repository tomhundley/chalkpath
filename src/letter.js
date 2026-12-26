// Single-pen alphabet in 8 x 12 cells. Each line is a pen journey, lifted at /.
// The same paths are used during writing, at rest, and for export.
const letters = {
 A:'0a 40 8a/26 66', B:'0a 00 50 71 72 63 45 05/45 76 78 69 4a 0a', C:'71 50 30 11 03 07 19 3a 6a 79',
 D:'0a 00 30 61 73 77 59 3a 0a',E:'70 00 0a 7a/05 55',F:'0a 00 70/05 55',G:'71 50 20 02 08 2a 5a 79 76 46',
 H:'00 0a/70 7a/05 75', I:'10 50/30 3a/1a 5a',J:'10 60 68 59 3a 1a 09 08',
 K:'00 0a/70 05 7a',L:'00 0a 6a',M:'0a 00 46 80 8a',N:'0a 00 7a 70',
 O:'50 20 02 08 2a 5a 78 72 50 30',P:'0a 00 50 71 74 55 05',Q:'40 20 02 08 2a 5a 78 72 50 30/47 8b',
 R:'0a 00 50 71 74 55 05/35 7a',S:'71 50 20 01 03 14 65 76 78 69 4a 1a 09',
 T:'00 80/40 4a',U:'00 08 2a 5a 78 70',V:'00 4a 80',W:'00 2a 55 8a a0',X:'00 7a/70 0a',Y:'00 45 80/45 4a',Z:'00 70 0a 7a',
 a:'65 44 24 06 09 1a 3a 69/64 6a',b:'00 0a/06 24 44 65 68 59 3a 1a 09',c:'65 44 24 06 08 2a 4a 69',
 d:'65 44 24 06 08 2a 4a 69/60 6a',e:'07 67 65 54 24 06 08 2a 5a 69',f:'1a 12 21 30 50/04 44',
 g:'65 44 24 06 08 2a 4a 69/64 6b 5d 3e 1e 0d',h:'00 0a/06 24 44 65 6a',i:'14 1a/11 12',j:'24 2c 1e 0e/21 22',
 k:'00 0a/54 07 5a',l:'10 19 2a',m:'04 0a/06 24 34 45 4a/46 64 74 85 8a',n:'04 0a/06 24 44 65 6a',
 o:'44 24 06 08 2a 4a 68 66 44 34',p:'04 0e/06 24 44 66 68 4a 2a 09',q:'64 6e/65 44 24 06 08 2a 4a 69',
 r:'04 0a/06 24 44',s:'55 44 14 05 16 47 58 59 4a 1a 09',t:'20 29 3a 5a/04 54',
 u:'04 09 1a 3a 68/64 6a',v:'04 3a 64',w:'04 2a 46 6a 84',x:'04 6a/64 0a',y:'04 3a/64 2d 1e 0e',z:'04 64 0a 6a',
 0:'30 10 02 08 2a 4a 68 62 50 30',1:'02 30 3a/1a 5a',2:'02 10 40 61 63 54 0a 6a',3:'01 20 50 61 63 44 25/25 55 66 68 59 4a 1a 09',
 4:'6a 60 07 77',5:'60 10 04 44 65 68 59 4a 1a 09',6:'61 40 20 03 08 2a 4a 68 66 45 25 06',
 7:'00 70 2a',8:'35 14 02 10 50 62 54 35 16 08 1a 5a 68 56 35',9:'6a 62 50 20 02 04 25 45 64',
 '?':'02 10 40 61 63 35 36/39 3a','!':'10 17/19 1a','.':'19 1a',',':'2a 1c',':':'14 15/19 1a',';':'14 15/29 1c',
 '-':'06 56','–':'06 76','—':'06 96','+':'05 65/32 38','=':'04 64/07 67','/':'0a 60','\\':'00 6a','_':'0b 6b',
 '(':'30 12 07 19 3b',')':'00 22 37 29 0b','[':'30 00 0b 3b',']':'00 30 3b 0b',
 '&':'88 6a 2a 09 07 55 63 61 50 20 11 13 8a','<':'61 05 69','>':'01 65 09','→':'05 a5/62 a5 68',
 '"':'10 12/40 42',"'":'20 12','*':'32 38/03 67/07 63','#':'01 81/06 86/30 1a/70 5a','%':'0a 70/00 20 22 02 00/58 78 7a 5a 58',
 '$':'61 50 10 02 03 65 67 59 19 08/30 3b','@':'76 65 45 37 49 69 74 79 99 a7 a3 81 60 30 02 09 2b 9b','|':'10 1b'
}
function glyph(ch) {
 const raw=letters[ch]||'', paths=raw ? raw.split('/').map(p=>p.split(' ').map(s=>[parseInt(s[0],16),parseInt(s[1],16)])):[]
 return {ch,paths,w:ch===' '?5:paths.length?Math.max(...paths.flat().map(p=>p[0]))+2.7:9}
}
function writing(o, box) {
 const run=o.text.split('\n').map(line=>{
   const chars=[...line].map(glyph)
   return {chars,len:chars.reduce((a,b)=>a+b.w,0)}
 })
 let unit=o.size/10
 if (o.type!=='text') unit=Math.max(0.5,Math.min(unit, (box.w*(o.type==='diamond'?.60:o.type==='ellipse'?.75:.90))/Math.max(1,...run.map(l=>l.len)),box.h*(o.type==='diamond'?.53:.78)/(run.length*16-4)))
 const result=[]
 let y=box.y+box.h/2-(run.length*16-4)*unit/2, i=0
 for (let line of run) {
   let x=box.x+box.w/2-line.len*unit/2
   for (let g of line.chars) {
     let dy=Math.sin(++i*17.9)*.19
     if(g.paths.length) for (let p of g.paths) {
       let points=p.map(([u,v],k)=>[x+(u+.06*(8-v)+Math.sin(k+i*23)*.10)*unit,y+(v+dy+Math.cos(k+i*13)*.105)*unit])
       result.push({points,width:unit*1.08,letter:true})
     } else if(g.ch!==' ') result.push({glyph:g.ch,x,y:y+10*unit,size:unit*10})
     x+=g.w*unit
   }
   y+=unit*16
 }
 return result
}
