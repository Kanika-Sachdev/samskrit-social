# Reel where a virtual camera moves over a large painting to the thing each word names.
import sys, json, os, subprocess, cv2, numpy as np
s=json.load(open(sys.argv[1])); d=os.path.dirname(sys.argv[1]); W,H,F=1080,1920,30
def layer(n):
    im=cv2.imread(f'{d}/{n}.png',cv2.IMREAD_UNCHANGED)
    if im.shape[2]==3: im=cv2.cvtColor(im,cv2.COLOR_BGR2BGRA)
    al=im[:,:,3]; ys=np.where(al.any(1))[0]; y0,y1=ys[0],ys[-1]+1
    a=cv2.merge([al[y0:y1]]*3); return y0,y1,cv2.multiply(im[y0:y1,:,:3],a,scale=1/255),a
def put(f,l,o):
    if o<=0: return
    y0,y1,rgb,a=l; roi=f[y0:y1]
    if o<1: rgb=cv2.convertScaleAbs(rgb,alpha=o); a=cv2.convertScaleAbs(a,alpha=o)
    cv2.add(cv2.multiply(roi,cv2.bitwise_not(a),scale=1/255),rgb,dst=roi)
c=s['camera']; im=cv2.imread(s['image']); u=im.shape[1]/c['unit_width']; x0,y0,x1,y1=c['inner']; g=tuple(c['ground'][::-1])
im=im[int(y0*u):int(y1*u),int(x0*u):int(x1*u)]
# a little more depth, then the lower edge melts into the ground colour
lut=np.interp(np.arange(256),[0,60,128,200,255],[0,38,112,198,252]).astype(np.uint8); im=cv2.LUT(im,lut)
n=int(70*u); r=np.linspace(1,0,n)[:,None,None]**1.0; r=r*r*(3-2*r); im[-n:]=(im[-n:]*r+np.array(g)*(1-r)).astype(np.uint8)
levels=[im]
while levels[-1].shape[1]>700: levels.append(cv2.resize(levels[-1],None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA))
K=np.array(c['keys'],float)
def cam(t):
    i=int(np.clip(np.searchsorted(K[:,0],t,'right')-1,0,len(K)-2)); a,b=K[i],K[i+1]; q=np.clip((t-a[0])/(b[0]-a[0]),0,1); q=q*q*(3-2*q)
    w=np.exp(np.log(a[3])*(1-q)+np.log(b[3])*q); return a[1]+(b[1]-a[1])*q,a[2]+(b[2]-a[2])*q,w
def view(cx,top,w):
    cx=min(max(cx,x0+w/2),x1-w/2); top=max(top,y0); z=W/(w*u); L=max(0,-np.log2(z)); lo=min(int(L),len(levels)-1); fr=min(L-lo,1) if lo<len(levels)-1 else 0
    def at(k):
        r=levels[k].shape[1]/im.shape[1]; zz=z/r
        return cv2.warpAffine(levels[k],np.float32([[zz,0,-(cx-w/2-x0)*u*r*zz],[0,zz,-(top-y0)*u*r*zz]]),(W,H),flags=cv2.INTER_LINEAR if zz<1 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT,borderValue=g)
    return at(lo) if fr<.02 else cv2.addWeighted(at(lo),1-fr,at(lo+1),fr,0)
shade=layer('shade'); label=layer('label'); beats=[layer(f'beat{i}') for i in range(s['beats'])]; verse=layer('verse'); end=layer('end')
TM=s['times']; te=s['end']; T=s['total']; assert len(TM)==len(beats)
ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(F),'-i','-','-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-shortest','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart',s['out']],stdin=subprocess.PIPE)
ramp=lambda t,a,dur: min(1,max(0,(t-a)/dur))
for k in range(int(T*F)):
    t=k/F
    if t<te+.6:
        f=view(*cam(t)); put(f,shade,1); put(f,label,1)
        if t<TM[0]: put(f,verse,1-ramp(t,TM[0]-.25,.2))
        for i,b in enumerate(beats):
            e=TM[i+1] if i+1<len(TM) else te+.4
            if TM[i]-.08<=t<e: put(f,b,ramp(t,TM[i]-.08,.14)*(1-ramp(t,e-.14,.1)))
    else: f=np.zeros((H,W,3),np.uint8)
    if t>=te: put(f,end,ramp(t,te,.5))
    ff.stdin.write(cv2.cvtColor(f,cv2.COLOR_BGR2RGB).data)
ff.stdin.close(); ff.wait(); print(json.dumps({'seconds':T,'out':s['out']}))
