# Our own artwork for Saha Navavatu (us both together): two gold-leaf lamps facing each other. Writes assets/art/lamp.png, flame.png, glow.png
import numpy as np, cv2, os, cairocffi as cairo
R=np.random.default_rng(54); out=os.path.join(os.path.dirname(__file__),'..','assets','art')
def fbm(w,h,base,oct=5):
    a=np.zeros((h,w),np.float32); amp=1; tot=0
    for o in range(oct):
        n=max(2,int(base*2**o)); g=R.random((int(n*h/w)+2,n+2),dtype=np.float32); a+=amp*cv2.resize(g,(w,h),interpolation=cv2.INTER_CUBIC); tot+=amp; amp*=.55
    a/=tot; return (a-a.min())/(a.max()-a.min())
W,H=400,230   # spout at the right; wick point (368,62)
def mask(draw):
    s=cairo.ImageSurface(cairo.FORMAT_A8,W,H); c=cairo.Context(s); draw(c); s.flush(); return np.frombuffer(s.get_data(),np.uint8).reshape(H,s.get_stride())[:,:W].astype(np.float32)/255
def body(c):
    c.move_to(34,72); c.curve_to(120,96,250,96,376,58); c.curve_to(352,122,296,172,232,180); c.line_to(238,196); c.curve_to(262,200,270,206,272,214); c.line_to(128,214); c.curve_to(130,206,138,200,162,196); c.line_to(168,180); c.curve_to(98,170,44,128,34,72); c.close_path(); c.fill()
def rim(c):
    c.move_to(34,72); c.curve_to(110,44,250,40,376,58); c.curve_to(250,96,120,96,34,72); c.close_path(); c.fill()
def line(c):
    c.set_line_width(2.2); c.move_to(47,100); c.curve_to(130,126,262,124,358,90); c.stroke(); c.move_to(168,186); c.line_to(232,186); c.stroke()
B,Rm,Ln=mask(body),mask(rim),mask(line); y,x=np.mgrid[0:H,0:W].astype(np.float32)
br=cv2.GaussianBlur(R.random((H,W),dtype=np.float32),(0,0),sigmaX=14,sigmaY=.8); br=(br-br.mean())/br.std(); t=fbm(W,H,4,6)
P=np.array([[0,70,40,18],[.35,150,96,34],[.60,200,146,54],[.80,232,186,82],[1,252,228,150]],np.float32)
def gold(L): L=np.clip(L,0,1); return np.dstack([np.interp(L,P[:,0],P[:,i]) for i in (1,2,3)])
g=gold(.86-(y-60)/150*.42+(x-200)/400*.18+(t-.5)*.14+br*.017); g*=(1-.35*Ln[...,None])
inner=gold(.24+(x-200)/400*.30+(t-.5)*.10+br*.012); edge=np.clip(cv2.GaussianBlur(Rm,(0,0),1.3)*(1-cv2.erode(Rm,np.ones((3,3)),iterations=2)),0,1)
c=g*(1-Rm[...,None])+inner*Rm[...,None]; c=c*(1-edge[...,None])+gold(np.full((H,W),.95,np.float32))*edge[...,None]
al=np.clip(B+Rm,0,1); cv2.imwrite(f'{out}/lamp.png',np.dstack([c[:,:,2],c[:,:,1],c[:,:,0],al*255]).clip(0,255).astype(np.uint8))
# flame 120x230, its foot at (60,218)
W2,H2=120,230; s=cairo.ImageSurface(cairo.FORMAT_A8,W2,H2); k=cairo.Context(s); k.move_to(60,12); k.curve_to(70,70,104,112,100,164); k.curve_to(98,200,80,220,60,220); k.curve_to(40,220,22,200,20,164); k.curve_to(18,118,54,72,60,12); k.close_path(); k.fill(); s.flush()
m=cv2.GaussianBlur(np.frombuffer(s.get_data(),np.uint8).reshape(H2,s.get_stride())[:,:W2].astype(np.float32)/255,(0,0),1.6); y,x=np.mgrid[0:H2,0:W2].astype(np.float32)
core=np.exp(-(((x-60)/19)**2+((y-168)/50)**2)); f=np.array([240,150,44],np.float32)+(np.array([255,206,104],np.float32)-np.array([240,150,44],np.float32))*np.clip((y-20)/150,0,1)[...,None]; f=f*(1-core[...,None])+np.array([255,247,218],np.float32)*core[...,None]
cv2.imwrite(f'{out}/flame.png',np.dstack([f[:,:,2],f[:,:,1],f[:,:,0],m*255]).clip(0,255).astype(np.uint8))
