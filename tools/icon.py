#!/usr/bin/env python3
"""Draw src/Icon.icns: one chalk line that forks into two paths. Needs Pillow and the macOS iconutil command."""
from pathlib import Path
from PIL import Image,ImageDraw
import subprocess,tempfile
root=Path(__file__).resolve().parent.parent
S=2048;im=Image.new('RGBA',(S,S));d=ImageDraw.Draw(im)
def curve(a,b,c,e,n=160):
 """A cubic curve as points."""
 return [tuple((1-t)**3*a[k]+3*(1-t)**2*t*b[k]+3*(1-t)*t*t*c[k]+t**3*e[k] for k in (0,1)) for t in (i/n for i in range(n+1))]
def chalk(points,color,width):
 for x,y in points:d.ellipse((x-width/2,y-width/2,x+width/2,y+width/2),fill=color)
d.rounded_rectangle((160,160,1888,1888),390,'#1f4a43')
d.rounded_rectangle((250,250,1798,1798),310,'#28584f')
fork=(860,1024)
chalk(curve((470,1330),(560,1130),(700,1024),fork),'#f6f3e8',96)
chalk(curve(fork,(1080,1024),(1180,690),(1480,690)),'#f6f3e8',96)
for i,dot in enumerate(curve(fork,(1080,1024),(1180,1380),(1480,1380),8)[2:]):chalk([dot],'#f2b84b',88)
d.ellipse((370,1230,570,1430),fill='#f6f3e8')
for end in ((1390,555),(1390,825)):chalk([(1510+(end[0]-1510)*i/80,690+(end[1]-690)*i/80) for i in range(81)],'#f6f3e8',96)
with tempfile.TemporaryDirectory() as t:
 folder=Path(t)/'Icon.iconset';folder.mkdir()
 for n in (16,32,128,256,512):
  for k in (1,2):im.resize((n*k,n*k),Image.Resampling.LANCZOS).save(folder/f'icon_{n}x{n}{"@2x" if k==2 else ""}.png')
 subprocess.run(['iconutil','-c','icns',str(folder),'-o',str(root/'src/Icon.icns')],check=True)
(root/'docs/images').mkdir(parents=True,exist_ok=True)
im.resize((256,256),Image.Resampling.LANCZOS).save(root/'docs/images/icon.png')
