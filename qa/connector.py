"""Talk to the built MCP connector over stdio, with a pretend home folder. The app is not opened."""
from pathlib import Path
import json,os,subprocess,tempfile
binary=Path(os.getenv('CHALKPATH_APP',Path(__file__).resolve().parent/'Chalkpath.app'))/'Contents/MacOS/chalkpath-mcp'
def talk(*lines):
 with tempfile.TemporaryDirectory() as home:
  text=''.join((l if isinstance(l,str) else json.dumps(l))+'\n' for l in lines)
  r=subprocess.run([str(binary)],input=text,capture_output=True,text=True,timeout=40,env=dict(HOME=home,CFFIXED_USER_HOME=home))
  assert r.returncode==0,r.stderr
  return [json.loads(l) for l in r.stdout.splitlines()]
def call(id,method,**params):return dict(jsonrpc='2.0',id=id,method=method,params=params)
hello=call(1,'initialize',protocolVersion='2025-06-18',capabilities={},clientInfo=dict(name='check',version='1'))
first,=talk(call(1,'tools/list'));assert first['error']['code']==-32002
start,tools,board,unknown,method,bad=talk(hello,dict(jsonrpc='2.0',method='notifications/initialized'),call(2,'tools/list'),
 call(3,'tools/call',name='read_board',arguments={}),call(4,'tools/call',name='run_shell',arguments={}),call(5,'files/read'),'{not json')
assert start['result']['serverInfo']['name']=='chalkpath' and start['result']['protocolVersion']=='2025-06-18'
assert sorted(t['name'] for t in tools['result']['tools'])==['draw_on_board','follow_step','read_board','suggest_views']
assert board['result']['isError'] and 'Open Chalkpath first' in board['result']['content'][0]['text']
assert unknown['error']['code']==-32602 and method['error']['code']==-32601 and bad['error']['code']==-32700
print('PASS connector handshake, four tools, closed app, unknown tool and method, invalid JSON')
