import sys,json,os,subprocess,cv2,numpy as np
s=json.load(open(sys.argv[1])); d=os.path.dirname(sys.argv[1]); W,H,F=1080,1920,25; FH=1060
def layer(n):
    im=cv2.imread(f'{d}/{n}.png',cv2.IMREAD_UNCHANGED)
    if im.shape[2]==3: im=cv2.cvtColor(im,cv2.COLOR_BGR2BGRA)
    al=im[:,:,3]; ys=np.where(al.any(1))[0]; y0,y1=ys[0],ys[-1]+1; a=cv2.merge([al[y0:y1]]*3); return y0,y1,cv2.multiply(im[y0:y1,:,:3],a,scale=1/255),a
def put(f,l,o,dy=0):
    if o<=0: return
    y0,y1,rgb,a=l; roi=f[y0+dy:y1+dy]
    if o<1: rgb=cv2.convertScaleAbs(rgb,alpha=o); a=cv2.convertScaleAbs(a,alpha=o)
    cv2.add(cv2.multiply(roi,cv2.bitwise_not(a),scale=1/255),rgb,dst=roi)
ramp=lambda t,a,w: min(1,max(0,(t-a)/w)); ease=lambda q:q*q*(3-2*q)
NIGHT=np.array([41,23,19],np.uint8)
# film: crop away the torn edges of the old print, clean gently, stretch the tones per shot, enlarge
frames=[]; starts=[]
for sh in s['shots']:
    c=cv2.VideoCapture(f"{s['film']}/{sh['f']}"); fps=c.get(5); c.set(cv2.CAP_PROP_POS_FRAMES,int(sh['ss']*fps)); g=[]
    for _ in range(int(round(sh['d']*F))):
        ok,x=c.read()
        if not ok: break
        g.append(cv2.cvtColor(x,cv2.COLOR_BGR2GRAY))
    smp=np.concatenate([x[8:336,24:474].ravel()[::37] for x in g[::5]]); lo,hi=np.percentile(smp,[1.2,99.2]); lut=(np.clip((np.arange(256)-lo)/max(1,hi-lo),0,1)**.96*255).astype(np.uint8)
    y0=sh.get('y',8); ch=338-y0; cw=int(ch*W/FH); x0=int(np.clip(sh['cx']*490-cw/2,24,474-cw)); starts.append(len(frames))
    for x in g:
        x=cv2.fastNlMeansDenoising(x[y0:y0+ch,x0:x0+cw],None,2,3,11); x=cv2.resize(cv2.LUT(x,lut),(W,FH),interpolation=cv2.INTER_CUBIC); b=cv2.GaussianBlur(x,(0,0),3); frames.append(cv2.addWeighted(x,1.18,b,-.18,0))
n=len(frames); R=np.random.default_rng(6); grain=[cv2.resize(R.normal(128,15,(FH//2,W//2)).clip(0,255).astype(np.uint8),(W,FH),interpolation=cv2.INTER_LINEAR) for _ in range(8)]
P=s['tint']; xs=[p[0]*255 for p in P]; T1=np.dstack([np.interp(np.arange(256),xs,[p[1][k] for p in P]) for k in (2,1,0)])[0]; T0=np.dstack([np.interp(np.arange(256),[0,255],[v0,v1]) for v0,v1 in ((14,222),(11,234),(11,240))])[0]
fade=np.ones(FH,np.float32); fade[-230:]=np.cos(np.linspace(0,np.pi/2,230))**1.3; fade[:150]*=np.linspace(.62,1,150); fm=cv2.merge([np.repeat((fade*255).astype(np.uint8)[:,None],W,1)]*3); base=np.full((H,W,3),NIGHT,np.uint8); under=cv2.multiply(base[:FH],cv2.bitwise_not(fm),scale=1/255)
L={k:layer(k) for k in ['credit','src','word','end']}; HK=[layer(f'h{i}') for i in range(len(s['hook']))]; FC=[layer(f'f{i}') for i in range(len(s['facts']))]; V=[layer(f'v{i}') for i in range(len(s['cards']))]; PP=[layer(f'p{i}') for i in range(len(s['cards']))]
io=lambda t,a,b,w=.3: ramp(t,a,w)*(1-ramp(t,b-w,w)); te=s['end']; A,B=s['tintAt']
def frame(t):
    k=int(t*F)
    if t>=te+.55: f=np.zeros((H,W,3),np.uint8)
    else:
        f=base.copy(); g=frames[min(k,n-1)]; g=cv2.addWeighted(g,1,grain[k%8],.55,-70.4); q=ease(ramp(t,A,B-A)); lut=(T0*(1-q)+T1*q).clip(0,255).astype(np.uint8)
        c=cv2.LUT(cv2.merge([g]*3),lut[None,:,:].reshape(1,256,3)); f[:FH]=cv2.add(cv2.multiply(c,fm,scale=1/255),under)
        put(f,L['credit'],ramp(t,.3,.4))
        for h,l in zip(s['hook'],HK): put(f,l,io(t,h['t'],h['to']))
        a,b=s['wordAt']; put(f,L['word'],io(t,a,b,.45),int(round((1-ease(ramp(t,a,.6)))*22)))
        cs=s['cards']
        for i,c0 in enumerate(cs):
            a=cs[0]['t']-.3 if i==0 else c0['t']; b=cs[i+1]['t'] if i+1<len(cs) else c0['to']
            if a<=t<b: put(f,V[i],(ramp(t,a,.3) if i==0 else 1)*(1 if i+1<len(cs) else 1-ramp(t,b-.3,.3)))
            put(f,PP[i],io(t,c0['t'],c0['to'],.16))
        put(f,L['src'],io(t,cs[0]['t']-.3,cs[-1]['to']))
        for h,l in zip(s['facts'],FC): put(f,l,io(t,h['t'],h['to']))
    if t>=te: put(f,L['end'],ramp(t,te,.5))
    return f
print('film seconds',n/F,'shots at',[round(x/F,2) for x in starts])
if s.get('stills'):
    for t in s['stills']: cv2.imwrite(f'{d}/still-{t:g}.png',frame(t))
    sys.exit()
ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(F),'-i','-','-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-shortest','-c:v','libx264','-preset','medium','-crf','24','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart',s['out']],stdin=subprocess.PIPE)
for k in range(int(s['total']*F)): ff.stdin.write(cv2.cvtColor(frame(k/F),cv2.COLOR_BGR2RGB).data)
ff.stdin.close(); ff.wait(); print(s['out'])
