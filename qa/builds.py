"""build.sh rules, with a pretend home folder and pretend compiler. Never touches a real app."""
from pathlib import Path
import os,plistlib,subprocess,tempfile
root=Path(__file__).resolve().parent.parent
with tempfile.TemporaryDirectory(dir=root/'qa',prefix='builds-') as t:
 t=Path(t).resolve();home=t/'home';tools=t/'tools';tools.mkdir();(home/'Applications').mkdir(parents=True)
 (tools/'xcrun').write_text('#!/bin/zsh\nprint -r -- "$@" >> "$CALLS"\nprint built > "${@[-1]}"\n')
 (tools/'codesign').write_text('#!/bin/zsh\n')
 for f in tools.iterdir():f.chmod(0o700)
 (t/'link').symlink_to(home/'Applications')
 def build(app=None,test=None):
  calls=t/'calls';calls.write_text('')
  env=dict(PATH=f'{tools}:/usr/bin:/bin:/usr/sbin',HOME=str(home),CALLS=str(calls))
  if app is not None:env['CHALKPATH_APP']=str(app)
  if test is not None:env['CHALKPATH_TEST']=test
  r=subprocess.run([str(root/'build.sh')],env=env,capture_output=True,text=True)
  return r.returncode,calls.read_text(),r.stderr
 ident=lambda app:plistlib.loads((app/'Contents/Info.plist').read_bytes())['CFBundleIdentifier']
 product=home/'Applications/Chalkpath.app'
 for test in ('0','',None):
  code,calls,err=build(t/f'p{test}.app',test);assert code==0 and 'CHALKPATH_TEST' not in calls and ident(t/f'p{test}.app')=='io.github.tomhundley.chalkpath',(test,err)
 assert build()[0]==0 and ident(product)=='io.github.tomhundley.chalkpath'
 before={p:p.read_bytes() for p in product.rglob('*') if p.is_file()}
 for test in ('false','true','2','yes'):assert build(t/'x.app',test)[:2]==(1,''),test
 for app in (None,product,home/'Applications/Other.app',t/'link/Chalkpath.app',str(product).replace('Applications','applications'),home/'x/../Applications/Q.app','/Applications/Q.app',t/'p0.app'):
  assert build(app,'1')[:2]==(1,''),app
 assert before=={p:p.read_bytes() for p in product.rglob('*') if p.is_file()}
 code,calls,err=build(t/'qa.app','1')
 assert code==0 and '-D CHALKPATH_TEST' in calls and 'connector' not in calls and ident(t/'qa.app').endswith('.qa'),err
 assert build(t/'qa.app','1')[0]==0 and build(t/'qa.app','0')[:2]==(1,'')
 (t/'qa.app/Contents/MacOS/chalkpath-mcp').write_text('old');assert build(t/'qa.app','1')[:2]==(1,'')
print('PASS build modes, installed app guard, links, letter case, mixed bundles')
