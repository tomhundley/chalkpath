"""Share-passage menu labels keep whole characters, checked on the built copy."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import launch
import os,shutil,subprocess,sys,tempfile
root=Path(__file__).resolve().parent.parent
app=Path(os.getenv('CHALKPATH_APP',root/'qa/Chalkpath.app'))/'Contents/Resources'
def convert(*a):subprocess.run([sys.executable,str(root/'tools/book.py'),*map(str,a)],check=True,capture_output=True)
emoji,flag,family,mark='😀','🇺🇸','👨\u200d👩\u200d👧','e\u0301'
# Full passage text, then the words the menu may show after the passage number.
rows=[
 ('A'*71+emoji+' tail','A'*71),
 ('B'*71+mark+' tail','B'*71),
 ('C'*70+flag+' tail','C'*70),
 ('D'*68+family+' tail','D'*68),
 ('E'*72,'E'*72),
 ('F'*72+'Z','F'*72),
 ('G'*70+emoji+'X','G'*70+emoji),
 ('H'*68+flag+'Y','H'*68+flag),
 ('I'*70+mark+'Z','I'*70+mark),
 ('Hold the book for Dana.','Hold the book for Dana.'),
 ('A reader can ask for a book that is out on loan. The library calls this a hold.','A reader can ask for a book that is out on loan. The library calls this '),
 ('a'+'\u0301'*80+' tail','a'+'\u0301'*80),
]
with tempfile.TemporaryDirectory() as t:
 t=Path(t)
 (t/'labels.md').write_text('# Labels\n\n'+'\n\n'.join(full for full,_ in rows)+'\n',encoding='utf-8')
 shutil.copytree(app,t/'app');convert(t/'labels.md',t/'app/book.js')
 with sync_playwright() as pw:
  b=launch(pw)
  p=b.new_page(viewport={'width':1600,'height':1010},reduced_motion='reduce')
  p.set_default_timeout(3200)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto((t/'app/index.html').as_uri())
  js=p.evaluate
  js('window.req=(tool,args={})=>surface.request({op:"mcp",tool,args})')
  def call(tool,args={}):return js('a=>req(...a)',[tool,args])
  def read():return call('read_board')
  p.click('#startWalk')
  assert p.get_attribute('#agentWalk','aria-pressed')=='true'
  p.click('#beginWalk')
  p.click('#sourceWalk')
  opts=p.eval_on_selector_all('#passageChoice option','els=>els.map(e=>({v:e.value,t:e.textContent}))')
  assert opts[0]=={'v':'','t':'Do not share a passage'}
  assert [o['v'] for o in opts]==['']+[str(i) for i in range(1,len(rows)+2)]
  assert opts[1]['t']=='P001 · Labels'
  for i,(full,label) in enumerate(rows,start=2):
   num='P'+str(i).zfill(3)
   assert opts[i]=={'v':str(i),'t':num+' · '+label},(num,opts[i]['t'])
  p.select_option('#passageChoice',value='2')
  assert p.text_content('#passagePreview')==rows[0][0]
  p.click('#applyPassage')
  ex=read()['excerpt']
  assert ex['passage']=='P002' and ex['text']==rows[0][0]
  assert js("connection.excerpt().key.startsWith('P002-')&&connection.excerpt().key.length===25")
  p.click('#sourceWalk')
  assert p.input_value('#passageChoice')=='2'
  assert p.text_content('#passagePreview')==rows[0][0]
  last=str(len(rows)+1)
  p.select_option('#passageChoice',value=last)
  assert p.text_content('#passagePreview')==rows[-1][0]
  assert not errors,errors
  b.close()
print('PASS share passage labels keep whole graphemes')
