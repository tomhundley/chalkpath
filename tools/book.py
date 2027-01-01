#!/usr/bin/env python3
"""Turn a Markdown document into src/book.js, the document that the reader opens.

Usage: python3 tools/book.py [document.md] [output.js]
With no arguments it rebuilds the example. Build the app again afterwards.

Reads headings (# to ####), paragraphs, bullet and numbered lists, and tables. Each line is one passage.
Other Markdown is kept as plain text. Nothing is sent anywhere.
"""
from pathlib import Path
import hashlib,json,re,sys
root=Path(__file__).resolve().parent.parent
EXAMPLE=root/'examples/library-holds.md'

def plain(text):
 text=re.sub(r'(?<![\w*])\*(?=[^\s*])([^*]*[^\s*])\*(?![\w*])',r'\1',text)
 text=re.sub(r'!?\[([^\]]*)\]\([^)]*\)',r'\1',text)
 return re.sub(r'(\*\*|__|`)','',text).strip()

def cells(line):
 # One fence pipe on each edge. Further pipes are empty cells, not decoration.
 s=line.strip()
 if s.startswith('|'):s=s[1:]
 if s.endswith('|'):s=s[:-1]
 return [plain(c) for c in s.split('|')]

def parse(text):
 out=[];lines=text.splitlines();table=False;rule_next=False
 def add(kind,*parts):
  # The key changes when the words change, so a link to an edited passage is reported as out of date.
  key=hashlib.sha256('\x1f'.join(parts).encode()).hexdigest()[:20]
  out.append(dict(kind=kind,parts=list(parts),key=key))
 for line in lines:
  s=line.strip()
  if s.startswith('|'):
   # The delimiter is only the line after the heading. A later line of marks is a data row.
   rule=re.fullmatch(r'\|?[\s:|-]+\|?',s)
   if rule and rule_next:
    rule_next=False;continue
   if rule and not table:continue
   add('TableRow' if table else 'TableHead',*cells(s));rule_next=not table;table=True
   continue
  table=False;rule_next=False
  if not s:continue
  heading=re.match(r'(#{1,4})\s+(.*)',s)
  item=re.match(r'(?:[-*+]|\d+[.)])\s+(.*)',s)
  if heading:
   level=len(heading[1])
   add('Title' if level==1 and not out else 'Heading'+str(max(1,level-1)),plain(heading[2]))
  elif item:add('ListParagraph',plain(item[1]))
  else:add('Paragraph',plain(s))
 return out

def render(source):
 text=source.read_text(encoding='utf-8')
 passages=parse(text)
 if not passages:raise SystemExit('No text found in '+str(source))
 title=next((p['parts'][0] for p in passages if p['kind']=='Title'),source.stem)
 # Only the introduction can name the version, so “TLS version 1.3” further down is left alone.
 intro=' '.join(x for p in passages[:next((i for i,p in enumerate(passages) if p['kind'].startswith('Heading')),len(passages))] for x in p['parts'])
 version=re.search(r'\bversion\s+(\d[\w.]*\w|\d)',intro,re.I)
 example=source.resolve()==EXAMPLE
 about=dict(title=title,label='Example document' if example else source.name,version=version[1] if version else '',example=example)
 js='// Made by tools/book.py. Edit the document, not this file.\n'
 js+='const book='+json.dumps(about,ensure_ascii=False)+'\n'
 js+='const passages=[\n'+',\n'.join(' '+json.dumps(p,ensure_ascii=False) for p in passages)+'\n]\n'
 return js,len(passages)

if __name__=='__main__':
 source=Path(sys.argv[1]) if len(sys.argv)>1 else EXAMPLE
 target=Path(sys.argv[2]) if len(sys.argv)>2 else root/'src/book.js'
 js,count=render(source)
 target.write_text(js,encoding='utf-8')
 print(f'{count} passages from {source.name} in {target}')
