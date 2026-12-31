"""Native checks on the separate test app only. Opens one visible window in the background, without focus or sound."""
from pathlib import Path
import json,os,plistlib,signal,subprocess,sys,time,uuid
ID='io.github.tomhundley.chalkpath.qa'
app=Path(__file__).resolve().parent/'Chalkpath QA.app'
binary=app/'Contents/MacOS/Chalkpath'
folder=Path.home()/'Library/Application Support'/ID
def out(*a):return subprocess.run(a,capture_output=True,text=True).stdout.strip()
def prove():
 assert plistlib.loads((app/'Contents/Info.plist').read_bytes())['CFBundleIdentifier']==ID
 assert not (app/'Contents/MacOS/chalkpath-mcp').exists()
 # Answers before AppKit starts and before any file is read or made.
 r=subprocess.run([str(binary),'--where'],capture_output=True,text=True,timeout=10)
 assert r.returncode==0 and Path(r.stdout.strip())==folder,('the test app must use its own folder',r)
 print('PASS test app has its own identifier and folder, and no connector')
def pids():
 rows=[l.strip().split(None,1) for l in out('ps','-axo','pid=,command=').split('\n') if l.strip()]
 return [int(r[0]) for r in rows if len(r)==2 and r[1]==str(binary)]
def wait(test,why,seconds=12):
 end=time.time()+seconds
 while time.time()<end:
  if test():return
  time.sleep(.05)
 raise AssertionError(why)
def send(action,**kw):
 name=f'{time.time_ns()}-{uuid.uuid4().hex}.json';reply=folder/'replies'/name
 part=folder/'requests'/(name+'.part')
 part.write_text(json.dumps(dict(kw,op='test',action=action,expires=time.time()+8)));part.rename(folder/'requests'/name)
 for _ in range(160):
  if reply.exists():
   answer=json.loads(reply.read_bytes());reply.unlink();return answer
  time.sleep(.05)
 raise AssertionError('No reply to '+action)
def stop(pid):
 """Quit from the app itself. If that fails, end only this pid, after checking its command line again."""
 try:send('quit')
 except Exception as e:print('quit request failed:',e)
 for _ in range(100):
  if pid not in pids():print('closed pid',pid);return
  time.sleep(.1)
 if pid in pids():os.kill(pid,signal.SIGTERM);print('ended pid',pid)
 wait(lambda:pid not in pids(),f'pid {pid} is still open')
def session(checks):
 assert not pids(),'the test app is already open'
 subprocess.run(['open','-g','-n',str(app)],check=True)
 wait(pids,'the test app did not start')
 pid,=pids();print('started pid',pid)
 try:
  wait((folder/'requests').is_dir,'no request folder')
  # A first launch offers the drawing types. Settings waits for that dialog, so close it.
  send('page',close=True)
  s=send('state')
  assert s['identifier']==ID and s['pid']==pid and Path(s['home'])==folder and not s['active'],s
  checks()
 finally:stop(pid)
def picture(name):
 path=Path(__file__).resolve().parent/f'native-{name}.png'
 r=subprocess.run(['screencapture','-x','-o','-l',str(send('state')['window']),str(path)],capture_output=True,text=True)
 print('picture' if r.returncode==0 else 'NO PICTURE',path.name,r.stderr.strip())
LIGHT,DARK=('NSAppearanceNameAqua','#ffffff'),('NSAppearanceNameDarkAqua','#191f2b')
def expect(choice,white,look):
 """The page, the saved preference and the window frame must all agree."""
 time.sleep(.3);p,s=send('page'),send('state')
 dark=look==DARK;board='dark' if dark and not white else 'white'
 assert (p['theme'],p['board'],p['system'])==('dark' if dark else 'light',board,'dark' if dark else 'light'),p
 assert p['background']==('rgb(21, 26, 36)' if board=='dark' else 'rgb(255, 255, 255)'),p
 assert p['choice']==s['theme']==choice and p['whiteBoard']==s['whiteBoard']==white,(p,s)
 assert (s['appearance'],s['frame'])==look and not s['active'],s
def choose(theme,white):send('choose',theme=theme,whiteBoard=white)
def first():
 for theme,white,look in [('light',False,LIGHT),('dark',False,DARK),('dark',True,DARK),('light',True,LIGHT)]:
  choose(theme,white);expect(theme,white,look)
 print('PASS Light and Dark in the page, the preferences and the window frame')
 choose('system',False)
 mac=DARK if send('state')['appearance']==DARK[0] else LIGHT
 expect('system',False,mac)
 for value,look in [('light',LIGHT),('dark',DARK),('light',LIGHT)]:
  send('appearance',value=value);expect('system',False,look);picture('system-'+value)
 send('appearance');expect('system',False,mac)
 print('PASS System follows the app appearance live, then returns to macOS')
 choose('dark',True);expect('dark',True,DARK)
 assert send('key',value=',')['handled'];time.sleep(.4)
 p=send('page');assert p['settings'] and p['dialogs']==1,p
 send('key',value=',');p=send('page');assert p['dialogs']==1,p
 picture('settings');p=send('page',close=True);assert not p['settings'],p
 send('menu');time.sleep(.4);assert send('page')['settings'];send('page',close=True)
 print('PASS Settings opens once from Command-comma and from the app menu')
 # The View menu makes the same choice, and its check marks follow what is saved.
 choose('system',False)
 for title,theme,look in [('Dark','dark',DARK),('Light','light',LIGHT),('System Appearance','system',mac)]:
  send('view',value=title);expect(theme,False,look)
  assert send('view')['checked']==[title],(title,send('view'))
 send('view',value='Dark');send('view',value='Keep the Board White in Dark');expect('dark',True,DARK)
 assert send('view')['checked']==['Dark','Keep the Board White in Dark'],send('view')
 send('view',value='Keep the Board White in Dark');expect('dark',False,DARK)
 print('PASS View menu changes the theme and shows the saved choice')
 # Choose the opposite of macOS, so falling back to System cannot look like a pass.
 global kept
 kept=('light',False,LIGHT) if mac==DARK else ('dark',True,DARK)
 choose(*kept[:2]);assert 'error' in send('reload');time.sleep(2);send('page',close=True)
 expect(*kept);print('PASS settings return after the page reloads')
def second():
 expect(*kept);print('PASS settings survive a restart')
 choose('system',False)
prove()
if 'prove' not in sys.argv:
 session(first);session(second)
 print('NOT TESTED: a real macOS light and dark switch, and VoiceOver')
