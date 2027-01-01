"""The Markdown converter, and a build that opens someone else's document instead of the example."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import launch
import os,shutil,subprocess,sys,tempfile
root=Path(__file__).resolve().parent.parent
app=Path(os.getenv('CHALKPATH_APP',root/'qa/Chalkpath.app'))/'Contents/Resources'
def convert(*a):subprocess.run([sys.executable,str(root/'tools/book.py'),*map(str,a)],check=True,capture_output=True)
with tempfile.TemporaryDirectory() as t:
 t=Path(t)
 convert(root/'examples/library-holds.md',t/'same.js')
 assert (t/'same.js').read_bytes()==(root/'src/book.js').read_bytes(),'src/book.js is out of date. Run python3 tools/book.py'
 (t/'mine.md').write_text('# My <b>rules</b>\n\nSome **bold** and *slanted* words, version 2.1.\n\n## 1. First\n\nTLS version 1.3 or 2 * 3 * 4\n\n1. One\n- Two with [a link](https://example.com)\n\n| A | B |\n|:--|--:|\n| 1 | </script> |\n\n| First | Second | Third |\n|---|---|---|\n||Middle||\n|Left|||\n|||Right|\n| - | - | - |\n|  |  |  |\n\n| C | D |\n| 4 | 9 |\n| - | - |\n')
 shutil.copytree(app,t/'app');convert(t/'mine.md',t/'app/book.js')
 with sync_playwright() as pw:
  b=launch(pw);p=b.new_page(viewport={'width':1440,'height':900});errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)));p.goto((t/'app/index.html').as_uri())
  assert p.evaluate('passages.map(p=>[p.kind,...p.parts])')==[['Title','My <b>rules</b>'],['Paragraph','Some bold and slanted words, version 2.1.'],['Heading1','1. First'],['Paragraph','TLS version 1.3 or 2 * 3 * 4'],
   ['ListParagraph','One'],['ListParagraph','Two with a link'],['TableHead','A','B'],['TableRow','1','</script>'],
   ['TableHead','First','Second','Third'],['TableRow','','Middle',''],['TableRow','Left','',''],['TableRow','','','Right'],
   ['TableRow','-','-','-'],['TableRow','','',''],['TableHead','C','D'],['TableRow','4','9'],['TableRow','-','-']]
  row=p.locator('#prose article[data-kind="TableRow"]').nth(1)
  assert row.locator('b').all_text_contents()==['First','Second','Third']
  assert row.locator('span').all_text_contents()==['','Middle','']
  assert p.locator('#prose article[data-kind="TableRow"]').nth(4).locator('span').all_text_contents()==['-','-','-']
  p.click('#book');assert p.text_content('#bookTitle')=='My <b>rules</b>' and p.text_content('#bookLabel')=='MINE.MD · V2.1'
  assert '<title>Design review · My &lt;b&gt;rules' in p.evaluate('reader.handoff()')
  p.click('#closeBook');p.click('#startWalk');assert not p.is_visible('#study') and p.get_attribute('#agentWalk','aria-pressed')=='true'
  assert not errors,errors
  b.close()
print('PASS example in step with its document, converter, own document, example walkthrough hidden')
