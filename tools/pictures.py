#!/usr/bin/env python3
"""Make the pictures in docs/images from a build in qa, each one in light and in dark. Headless, with an empty library."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
root=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(root/'qa'))
from browser import launch
page=root/'qa/Chalkpath.app/Contents/Resources/index.html';out=root/'docs/images'
MOCK="window.webkit={messageHandlers:{studio:{postMessage(m){if(m.op==='ready')setTimeout(()=>surface.start(null),1);if(m.op==='save')setTimeout(()=>library.saved(m.serial,true),1)}}}}"
BOARD=[dict(type='ellipse',x=60,y=190,w=190,h=90,text='Basket',color='#19263f'),dict(type='arrow',x=262,y=235,w=90,h=0),
 dict(type='box',x=364,y=180,w=230,h=110,text='Take payment',color='#335de4'),dict(type='arrow',x=606,y=235,w=90,h=0),
 dict(type='diamond',x=708,y=150,w=230,h=170,text='Paid?',color='#8651c9'),dict(type='arrow',x=950,y=235,w=90,h=0,color='#05835f'),
 dict(type='text',x=992,y=208,text='Yes',color='#05835f',size=22),dict(type='box',x=1052,y=180,w=220,h=110,text='Send receipt',color='#05835f'),
 dict(type='arrow',x=823,y=332,w=0,h=88,color='#da4d46'),dict(type='text',x=862,y=372,text='No',color='#da4d46',size=22),
 dict(type='input',x=688,y=432,w=270,h=100,text='Try another card',color='#da4d46'),dict(type='text',x=330,y=470,text='What if they close\nthe page here?',color='#e58a17',size=28)]
with sync_playwright() as pw:
 b=launch(pw)
 def start(w=1600,h=960):
  p=b.new_context(viewport=dict(width=w,height=h),device_scale_factor=1.5,color_scheme='light',reduced_motion='reduce').new_page()
  p.add_init_script(MOCK);p.goto(page.as_uri());p.wait_for_function('()=>window.surface&&loaded')
  p.wait_for_timeout(100);p.click('#typeCards [data-kind=flow]');return p
 # One picture in each theme. The Mac sets the theme here, as it does for a person who leaves Appearance on System.
 def shot(p,name):
  for scheme in ('light','dark'):
   p.emulate_media(color_scheme=scheme)
   p.wait_for_function('t=>document.documentElement.dataset.theme===t',arg=scheme)
   one(p,name+('-dark' if scheme=='dark' else ''))
  p.emulate_media(color_scheme='light')
 def one(p,name):
  p.mouse.move(5,p.viewport_size['height']-5);p.evaluate('tipOff()');p.wait_for_timeout(500);p.screenshot(path=str(out/(name+'.png')));print(name)
 def tour(p,n):
  p.click('#startWalk');p.click('#beginWalk');p.wait_for_timeout(560);p.click('#pauseWalk')
  while p.evaluate("$('timeline').querySelectorAll('article').length")<n:p.click('#nextWalk')
 p=start();tour(p,7);shot(p,'walkthrough')
 if 'all' in sys.argv:
  p.click('#nextWalk');p.click('#nextWalk')
  for i in range(4):p.click(f'#viewChips button:nth-child({i+1})');shot(p,f'../../qa/tour-{i}')
 p=start()
 p.evaluate("library.remote({op:'new',name:'Checkout',kind:'flow'})")
 p.evaluate('i=>surface.request({op:"draw",items:i})',BOARD);p.evaluate('surface.request({op:"fit"})');shot(p,'checkout')
 p=start();p.click('#shapeBook');shot(p,'guide');p.keyboard.press('Escape')
 p.evaluate('surface.request({op:"read",passage:"3.2"})');p.evaluate('i=>surface.request({op:"draw",items:i})',[dict(type='box',x=120,y=260,w=250,h=110,text='Place hold'),dict(type='arrow',x=382,y=315,w=110,h=0),dict(type='database',x=505,y=235,w=190,h=160,text='One line',color='#05835f')])
 p.evaluate("surface.request({op:'link',id:scene.items[2].id})");p.evaluate('fit()');shot(p,'reader')
 p.click('#closeBook');p.click('#connect');p.click('[data-access=draw]')
 p.evaluate("$('setupText').textContent=$('setupText').textContent.replace(/'.*'/,\"'/Users/you/Applications/Chalkpath.app/Contents/MacOS/chalkpath-mcp'\")");shot(p,'connect')
 b.close()
