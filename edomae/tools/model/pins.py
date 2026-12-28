"""Goldjack's pins and the emblem on his back, all of our own design: python pins.py pins.png back.png (needs numpy, Pillow)"""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
RED,BLUE,GREEN,YEL,TEAL,WHITE,NAVY,ORA=(188,40,40),(40,92,170),(38,120,78),(240,178,40),(36,140,150),(240,236,226),(34,44,92),(232,110,34)
def badge(r,base,mark,ink):
    n=int(r*2*Q); b=Image.new('RGBA',(n,n)); d=ImageDraw.Draw(b); e=lambda f,col: d.ellipse((n/2*(1-f),n/2*(1-f),n/2*(1+f),n/2*(1+f)),fill=col)
    e(.99,(150,104,34)); e(.93,(232,190,92)); e(.80,(168,120,44)); e(.75,base); h=n/2; P=lambda a,f:(h+h*f*np.sin(a),h-h*f*np.cos(a))
    if mark=='sun': [d.polygon([P(a-.16,.2),P(a,.66),P(a+.16,.2)],fill=ink) for a in np.arange(8)*np.pi/4]; e(.3,ink)
    if mark=='star': d.polygon([P(i*np.pi/5,.62 if i%2==0 else .26) for i in range(10)],fill=ink)
    if mark=='moon': d.ellipse((h*.5,h*.45,h*1.5,h*1.45),fill=ink); d.ellipse((h*.78,h*.36,h*1.62,h*1.2),fill=base)
    if mark=='tower': d.polygon([P(0,.62),(h*1.34,h*1.5),(h*1.12,h*1.5),(h,h*1.15),(h*.88,h*1.5),(h*.66,h*1.5)],fill=ink)
    if mark=='petal': [d.ellipse((P(a,.36)[0]-h*.2,P(a,.36)[1]-h*.2,P(a,.36)[0]+h*.2,P(a,.36)[1]+h*.2),fill=ink) for a in np.arange(5)*2*np.pi/5]; e(.16,YEL)
    if mark=='wave': [d.arc((h*(.3+.4*i),h*.7,h*(.9+.4*i),h*1.3),180,360,fill=ink,width=int(h*.13)) for i in range(3)]
    if mark=='rocket': d.polygon([P(0,.66),(h*1.24,h*.9),(h*1.24,h*1.35),(h*1.42,h*1.55),(h*.58,h*1.55),(h*.76,h*1.35),(h*.76,h*.9)],fill=ink)
    g=Image.new('RGBA',(n,n)); ImageDraw.Draw(g).ellipse((n*.2,n*.12,n*.62,n*.46),fill=(255,255,255,70)); return Image.alpha_composite(b,g.filter(ImageFilter.GaussianBlur(n/22))).resize((round(2*r),round(2*r)),Image.LANCZOS)
W,H,F=640,1263,4; Q=1; o=Image.new('RGBA',(W*F,H*F)); d=ImageDraw.Draw(o); cloth=(236,230,216)
for x0,y0,x1,y1 in ((196,340,268,418),(366,340,446,418)): d.rounded_rectangle((x0*F,y0*F,x1*F,y1*F),radius=16*F,fill=cloth+(255,))
o=o.filter(ImageFilter.GaussianBlur(5*F)); a=np.asarray(o).copy(); a[...,:3]=cloth; o=Image.fromarray(a)
big=[(215,467,23,NAVY,'rocket',WHITE),(260,476,21,RED,'star',YEL),(248,527,21,YEL,'sun',RED),(383,476,21,TEAL,'moon',WHITE),(428,467,23,GREEN,'tower',WHITE),(394,527,21,ORA,'petal',WHITE)]
M=[(YEL,'tower',NAVY),(WHITE,'petal',RED),(BLUE,'wave',WHITE),(RED,'rocket',WHITE),(NAVY,'sun',ORA),(GREEN,'star',YEL),(TEAL,'wave',WHITE),(ORA,'tower',WHITE),(WHITE,'star',RED),(NAVY,'moon',YEL),(YEL,'sun',RED),(GREEN,'petal',WHITE),(RED,'tower',YEL),(BLUE,'star',WHITE),(ORA,'sun',NAVY),(WHITE,'rocket',BLUE)]
small=[(x,y) for x,y in ((206,358),(233,358),(260,358),(206,387),(233,387),(206,416),(233,420),(382,358),(409,358),(436,358),(409,387),(436,387),(409,420),(436,416),(214,508),(428,508))]
put=big+[(x,y,12.2,*M[i%len(M)]) for i,(x,y) in enumerate(small)]
for x,y,r,*b in put:
    g=badge(r*F,*b); m=Image.new('L',o.size); m.paste(g.getchannel('A'),(round((x-r+.7)*F),round((y-r+1.8)*F))); sh=Image.new('RGBA',o.size,(96,84,70,0)); sh.putalpha(m.filter(ImageFilter.GaussianBlur(1.4*F)).point(lambda v:int(v*.5))); o=Image.alpha_composite(o,sh); L=Image.new('RGBA',o.size); L.paste(g,(round((x-r)*F),round((y-r)*F))); o=Image.alpha_composite(o,L)
o.save(sys.argv[1])
N=1200; o=Image.new('RGBA',(N,N)); d=ImageDraw.Draw(o); c=N/2; OR,GO,NA,IV=(226,104,32,255),(236,176,66,255),(38,48,96,255),(248,242,228,255); e=lambda r,f: d.ellipse((c-r,c-r,c+r,c+r),fill=f)
e(590,GO); e(560,NA); e(535,GO); e(520,NA)
for i in range(48): a=i*np.pi/24; d.line([(c+548*np.cos(a),c+548*np.sin(a)),(c+575*np.cos(a),c+575*np.sin(a))],fill=OR,width=12)
rng=np.random.default_rng(4)
def star(x,y,r,f): d.polygon([(x+(r if k%2==0 else r*.4)*np.sin(k*np.pi/5),y-(r if k%2==0 else r*.4)*np.cos(k*np.pi/5)) for k in range(10)],fill=f)
d.ellipse((730,190,980,440),fill=GO); d.ellipse((790,160,1010,380),fill=NA)
for x,y,r in ((270,360,34),(400,220,22),(880,560,24),(230,620,20),(930,760,30),(560,170,18)): star(x,y,r,IV)
# a rocket on its way up, over a sea of clouds
d.polygon([(600,215),(690,400),(700,720),(500,720),(510,400)],fill=IV); d.pieslice((505,215,695,620),180,360,fill=OR); d.polygon([(500,600),(390,790),(500,740)],fill=OR); d.polygon([(700,600),(810,790),(700,740)],fill=OR); d.ellipse((545,450,655,560),fill=GO); d.ellipse((562,467,638,543),fill=(120,186,214,255)); d.rectangle((500,650,700,675),fill=GO); d.polygon([(530,725),(670,725),(600,960)],fill=GO); d.polygon([(560,725),(640,725),(600,870)],fill=OR)
m=Image.new('L',(N,N)); dm=ImageDraw.Draw(m); dm.ellipse((c-520,c-520,c+520,c+520),fill=255); cl=Image.new('RGBA',(N,N)); dc=ImageDraw.Draw(cl)
for x,y,r in ((180,1010,120),(330,940,120),(480,1000,120),(620,960,110),(760,1000,130),(900,930,120),(1010,1010,110)): dc.ellipse((x-r-14,y-r-14,x+r+14,y+r+14),fill=GO)
for x,y,r in ((180,1010,120),(330,940,120),(480,1000,120),(620,960,110),(760,1000,130),(900,930,120),(1010,1010,110)): dc.ellipse((x-r,y-r,x+r,y+r),fill=IV)
dc.rectangle((0,1030,N,N),fill=IV); o.paste(cl,(0,0),Image.fromarray(np.minimum(np.asarray(m),np.asarray(cl)[...,3])))
o.resize((600,600),Image.LANCZOS).save(sys.argv[2])
