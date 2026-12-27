# Our own artwork for Purnam (the full): a gold-leaf disc on night blue. Writes assets/art/night.jpg and disc.png.
import numpy as np, cv2, os
R=np.random.default_rng(108); W,H=1080,1920; out=os.path.join(os.path.dirname(__file__),'..','assets','art')
def fbm(w,h,base,oct=5):
    a=np.zeros((h,w),np.float32); amp=1; tot=0
    for o in range(oct):
        n=max(2,int(base*2**o)); g=R.random((int(n*h/w)+2,n+2),dtype=np.float32); a+=amp*cv2.resize(g,(w,h),interpolation=cv2.INTER_CUBIC); tot+=amp; amp*=.55
    a/=tot; return (a-a.min())/(a.max()-a.min())
# night: indigo wash, brushed grain, darker towards the text
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); cy=480
glow=np.exp(-(((xx-540)/520)**2+((yy-cy)/480)**2))
b=np.array([19,23,41],np.float32); hi=np.array([38,46,84],np.float32)
n=fbm(W,H,5,6); fib=cv2.GaussianBlur(R.random((H,W),dtype=np.float32),(0,0),sigmaX=7,sigmaY=.6); fib=(fib-fib.mean())/fib.std()
bg=b+(hi-b)*glow[...,None]*.9; bg*=(1+(n-.5)*.34*np.clip(1.15-yy/1300,.15,1))[...,None]; bg+=fib[...,None]*.9
cv2.imwrite(f'{out}/night.jpg',cv2.cvtColor(np.clip(bg,0,255).astype(np.uint8),cv2.COLOR_RGB2BGR),[1,95])
# disc
S=560; r0=232; y,x=np.mgrid[0:S,0:S].astype(np.float32)-S/2+.5; ang=np.arctan2(y,x); rr=np.hypot(x,y)
edge=np.zeros_like(ang)
for k in (3,5,9,17,31,53): edge+=np.sin(ang*k+R.random()*6.28)*(.75/np.sqrt(k))
d=r0+edge-rr; al=np.clip(d+.5,0,1)
t=fbm(S,S,4,6); fine=fbm(S,S,40,3); leaf=np.zeros((S,S),np.float32)
for gx in range(4):
    for gy in range(4):
        x0,y0=int(20+gx*132+R.integers(-7,8)),int(20+gy*132+R.integers(-7,8)); leaf[max(0,y0):y0+136,max(0,x0):x0+136]+=R.uniform(-.018,.024)
        cv2.line(leaf,(x0,y0),(x0+136,y0+int(R.integers(-2,3))),.05,1,cv2.LINE_AA); cv2.line(leaf,(x0,y0),(x0+int(R.integers(-2,3)),y0+136),.05,1,cv2.LINE_AA)
brush=cv2.GaussianBlur(R.random((S,S),dtype=np.float32),(0,0),sigmaX=16,sigmaY=.8); brush=(brush-brush.mean())/brush.std()
light=.60+.30*np.clip((-x*.45-y*.89)/r0*.5+.5,0,1)+(t-.5)*.13+(fine-.5)*.07+brush*.016+leaf
light+=np.exp(-((d-2.5)/2.2)**2)*.10-np.exp(-((d-20)/1.3)**2)*.09
wear=(fbm(S,S,22,4)>.80).astype(np.float32); wear=cv2.GaussianBlur(wear,(0,0),.9)*np.clip((rr/r0-.55)*1.7,0,1)
P=np.array([[0,70,40,18],[.35,150,96,34],[.60,200,146,54],[.80,232,186,82],[1,252,228,150]],np.float32)
L=np.clip(light,0,1); c=np.dstack([np.interp(L,P[:,0],P[:,i]) for i in (1,2,3)]); c=c*(1-.12*wear[...,None])+np.array([120,44,26])*.12*wear[...,None]
cv2.imwrite(f'{out}/disc.png',np.dstack([c[:,:,2],c[:,:,1],c[:,:,0],al*255]).clip(0,255).astype(np.uint8))
g=np.exp(-(np.mgrid[0:1000,0:1000][0].astype(np.float32)-499.5)**2/(2*205**2)); g=g*g.T; yy2,xx2=np.mgrid[0:1000,0:1000]; e=float(np.exp(-499.5**2/(2*205**2))); g=np.where(np.hypot(yy2-499.5,xx2-499.5)<499.5,np.clip((g-e)/(1-e),0,1),0); cv2.imwrite(f'{out}/halo.png',np.dstack([g*x for x in (26,66,104)]).astype(np.uint8))
