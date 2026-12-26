"""Check a product bundle against a commit, then print its digest. Reads only; launches nothing.
Usage: python3 qa/verify.py <bundle> <commit>"""
from pathlib import Path
import hashlib,plistlib,subprocess,sys
root=Path(__file__).resolve().parent.parent
app,commit=Path(sys.argv[1]).resolve(),sys.argv[2]
def git(*a):return subprocess.check_output(['git',*a],cwd=root)
res=app/'Contents/Resources';count=0
want={n for n in git('ls-tree','--name-only',commit,'src/').decode().split() if n.endswith(('.js','.css','.icns')) or n=='src/index.html'}
have={'src/'+p.name for p in res.iterdir()}
assert want==have,('files differ',want^have)
for name in sorted(want)+['src/Info.plist']:
 built=res/Path(name).name if name in want else app/'Contents/Info.plist'
 assert built.read_bytes()==git('show',commit+':'+name),name
 count+=1
print(f'PASS {count} files match {commit}')
assert plistlib.loads((app/'Contents/Info.plist').read_bytes())['CFBundleIdentifier']=='io.github.tomhundley.chalkpath'
raw=(app/'Contents/MacOS/Chalkpath').read_bytes()
for text in (b'Unknown test action',b'Chalkpath QA',b'tomhundley.chalkpath.qa',b'performKeyEquivalent',b'--where'):assert text not in raw,text
print('PASS product identifier, no test hook in the binary')
subprocess.run(['codesign','--verify','--strict','--deep',str(app)],check=True)
print('PASS signature (local, ad hoc)')
lines=[f'{hashlib.sha256(p.read_bytes()).hexdigest()}  {p.relative_to(app)}' for p in sorted(app.rglob('*')) if p.is_file()]
for l in lines:
 if 'MacOS/' in l:print(l)
print('bundle digest',hashlib.sha256('\n'.join(lines).encode()).hexdigest(),f'({len(lines)} files, sorted "sha256  path" lines)')
