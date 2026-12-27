import sys,json,os,subprocess,cv2,numpy as np
s=json.load(open(sys.argv[1])); d=os.path.dirname(sys.argv[1]); W,H,F=1080,1920,30; A=s['art']
def layer(n):
    im=cv2.imread(f'{d}/{n}.png',cv2.IMREAD_UNCHANGED)
    if im.shape[2]==3: im=cv2.cvtColor(im,cv2.COLOR_BGR2BGRA)
    al=im[:,:,3]; ys=np.where(al.any(1))[0]; y0,y1=ys[0],ys[-1]+1; a=cv2.merge([al[y0:y1]]*3); return y0,y1,cv2.multiply(im[y0:y1,:,:3],a,scale=1/255),a
def put(f,l,o,dy=0):
    if o<=0: return
    y0,y1,rgb,a=l; roi=f[y0+dy:y1+dy]
    if o<1: rgb=cv2.convertScaleAbs(rgb,alpha=o); a=cv2.convertScaleAbs(a,alpha=o)
    cv2.add(cv2.multiply(roi,cv2.bitwise_not(a),scale=1/255),rgb,dst=roi)
bg=cv2.imread(f'{A}/night.jpg'); D=cv2.imread(f'{A}/disc.png',cv2.IMREAD_UNCHANGED); halo=cv2.imread(f'{A}/halo.png'); da=cv2.merge([D[:,:,3]]*3); dc=cv2.multiply(D[:,:,:3],da,scale=1/255); S=D.shape[0]; CY=480
def halo_at(f,cx,o):
    h=cv2.warpAffine(halo,np.float32([[1,0,cx-500],[0,1,0]]),(W,1000)); hy=max(0,CY-500); hh=h[hy-(CY-500):]; r=f[hy:hy+hh.shape[0]]; cv2.add(r,cv2.convertScaleAbs(hh,alpha=.7*o),dst=r)
def disc(f,cx,o,shadow=False):
    if o<=0: return
    M=np.float32([[1,0,cx-S/2],[0,1,0]]); y0=CY-S//2; c=cv2.warpAffine(dc,M,(W,S)); a=cv2.warpAffine(da,M,(W,S)); r=f[y0:y0+S]
    if shadow: sh=cv2.warpAffine(cv2.convertScaleAbs(soft,alpha=.55),M,(W,S)); cv2.multiply(r,cv2.bitwise_not(sh),dst=r,scale=1/255)
    if o<1: c=cv2.convertScaleAbs(c,alpha=o); a=cv2.convertScaleAbs(a,alpha=o)
    cv2.add(cv2.multiply(r,cv2.bitwise_not(a),scale=1/255),c,dst=r)
soft=cv2.GaussianBlur(da,(0,0),14)
label=layer('label'); verse=layer('verse'); end=layer('end'); B=s['beats']; V=[layer(f'v{i}') for i in range(len(B))]; Pp=[layer(f'p{i}') if b.get('en') else None for i,b in enumerate(B)]
ramp=lambda t,a,dur: min(1,max(0,(t-a)/dur)); ease=lambda q:q*q*(3-2*q); te=s['end']; T=s['total']; X=s.get('disc'); Y=s.get('lamps')
if Y:
    # two lamps face each other; the second is lit at Y['light']
    def pre(n):
        i=cv2.imread(f'{A}/{n}.png',cv2.IMREAD_UNCHANGED); a=cv2.merge([i[:,:,3]]*3); return cv2.multiply(i[:,:,:3],a,scale=1/255),a
    lc,la=pre('lamp'); fc,fa=pre('flame'); LY,GAP=510,52; lh,lw=lc.shape[:2]
    def blend(f,c,a,x,y,o=1):
        h,w=c.shape[:2]; r=f[y:y+h,x:x+w]
        if o<1: c=cv2.convertScaleAbs(c,alpha=o); a=cv2.convertScaleAbs(a,alpha=o)
        cv2.add(cv2.multiply(r,cv2.bitwise_not(a),scale=1/255),c,dst=r)
    def fglow(f,cx,t,o,ph):
        if o<=0: return
        h=cv2.warpAffine(halo,np.float32([[.86,0,cx-430],[0,.86,0]]),(W,860)); gy=LY-60-430; r=f[max(0,gy):gy+860]; hz=h[max(0,-gy):]; cv2.add(r,cv2.convertScaleAbs(hz,alpha=(.80+.05*np.sin(t*4.3+ph))*o),dst=r)
    def flame(f,cx,t,o,ph):
        if o<=0: return
        k=(1+.035*np.sin(t*5.1+ph)+.02*np.sin(t*8.7+2*ph))*(.55+.45*o); sh=.05*np.sin(t*2.3+ph); hh,ww=fc.shape[:2]
        M=np.float32([[1,-sh,sh*218],[0,k,218*(1-k)]]); c=cv2.warpAffine(fc,M,(ww,hh)); a=cv2.warpAffine(fa,M,(ww,hh)); blend(f,c,a,int(cx-60),LY+62-218,min(1,o*1.6))
    def lamps(f,t):
        o=ease(ramp(t,Y['light'],1.2)); xl=540-GAP-368; xr=540+GAP-(lw-368)
        fglow(f,540-GAP,t,1,0); fglow(f,540+GAP,t,o,2.1); flame(f,540-GAP,t,1,0); flame(f,540+GAP,t,o,2.1)
        blend(f,lc,la,xl,LY); blend(f,cv2.convertScaleAbs(cv2.flip(lc,1),alpha=.80+.20*o),cv2.flip(la,1),xr,LY)
def gold_disc(f,t):
    q=ease(ramp(t,X['out'][0],X['out'][1]-X['out'][0])); w=ease(ramp(t,X['away'][0],X['away'][1]-X['away'][0])); halo_at(f,540,1)
    # the second disc comes out of the first, is taken away, and the first is still whole
    if q>0 and w<1: x2=540+q*262+w*300; o2=(1-w)*min(1,q*4); halo_at(f,x2,o2*.8); disc(f,x2,o2); disc(f,540,1,True)
    else: disc(f,540,1)
def frame(t):
    if t>=te+.6: f=np.zeros((H,W,3),np.uint8)
    else:
        f=bg.copy()
        if Y: lamps(f,t)
        else: gold_disc(f,t)
        put(f,label,max(1-ramp(t,B[1]['t']-.35,.3),ramp(t,te-.6,.3)))
        k=max([i for i,b in enumerate(B) if t>=b['t']],default=-1); put(f,V[k] if k>=0 and t<te-.6 else verse,1)
        for i,b in enumerate(B):
            if Pp[i] is None: continue
            e=B[i+1]['t'] if i+1<len(B) else te-.6
            if b['t']<=t<e: o=ramp(t,b['t'],.16)*(1-ramp(t,e-.12,.12)); put(f,Pp[i],o,int(round((1-ease(ramp(t,b['t'],.2)))*10)))
    if t>=te: put(f,end,ramp(t,te,.5))
    return f
if s.get('stills'):
    for t in s['stills']: cv2.imwrite(f'{d}/still-{t}.png',frame(t))
    sys.exit()
ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(F),'-i','-','-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-shortest','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart',s['out']],stdin=subprocess.PIPE)
for k in range(int(T*F)): ff.stdin.write(cv2.cvtColor(frame(k/F),cv2.COLOR_BGR2RGB).data)
ff.stdin.close(); ff.wait(); print(json.dumps({'seconds':T,'out':s['out']}))
