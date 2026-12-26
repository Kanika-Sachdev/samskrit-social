import sys, json, os, subprocess, cv2, numpy as np
s=json.load(open(sys.argv[1])); d=os.path.dirname(sys.argv[1]); W,H,F=1080,1920,30
def layer(n):
    im=cv2.imread(f'{d}/{n}.png',cv2.IMREAD_UNCHANGED)
    if im.shape[2]==3: im=cv2.cvtColor(im,cv2.COLOR_BGR2BGRA)
    al=im[:,:,3]; ys=np.where(al.any(1))[0]; y0,y1=ys[0],ys[-1]+1
    a=cv2.merge([al[y0:y1]]*3); rgb=cv2.multiply(im[y0:y1,:,:3],a,scale=1/255); return y0,y1,rgb,a
def put(f,l,o):
    if o<=0: return
    y0,y1,rgb,a=l; roi=f[y0:y1]
    if o<1: rgb=cv2.convertScaleAbs(rgb,alpha=o); a=cv2.convertScaleAbs(a,alpha=o)
    cv2.add(cv2.multiply(roi,cv2.bitwise_not(a),scale=1/255),rgb,dst=roi)
img=cv2.imread(s['image'])
if s.get('crop'):
    x,y,w,h=map(int,s['crop'].split(',')); img=img[y:y+h,x:x+w]
# painting fills the whole frame; the shade darkens it behind the text
ih,iw=img.shape[:2]; base=max(W/iw,H/ih); big=cv2.resize(img,None,fx=base*1.12,fy=base*1.12,interpolation=cv2.INTER_AREA if base<1 else cv2.INTER_CUBIC)
bh,bw=big.shape[:2]; shade=layer('shade'); label=layer('label'); beats=[layer(f'beat{i}') for i in range(s['beats'])]; verse=layer('verse'); end=layer('end')
B=s['beat']; t_v=.0+B*len(beats); t_e=t_v+4.2; T=t_e+2.8; TM=s.get('times')
if TM: assert len(TM)==len(beats),(len(TM),len(beats)); t_e=s['end']; T=s['total']
n=int(T*F); night=(41,23,19)
ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(F),'-i','-','-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-shortest','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart',s['out']],stdin=subprocess.PIPE)
ramp=lambda t,a,dur: min(1,max(0,(t-a)/dur))
for k in range(n):
    t=k/F
    if t<t_e+.6:
        z=(1/1.12)*(1+.12*t/T); tx=(W-bw*z)/2; ty=-(z*1.12-1)*bh/1.12*.22
        f=cv2.warpAffine(big,np.float32([[z,0,tx],[0,z,ty]]),(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=night)
        put(f,shade,1); put(f,label,1)
        if TM:
            if t<TM[0]: put(f,verse,1-ramp(t,TM[0]-.25,.2))
            for i,b in enumerate(beats):
                e=TM[i+1] if i+1<len(TM) else t_e+.4
                if TM[i]-.08<=t<e: put(f,b,ramp(t,TM[i]-.08,.14)*(1-ramp(t,e-.14,.1)))
        else: i=int(t/B)
        if TM: pass
        elif i<len(beats): put(f,beats[i],(1 if i==0 else ramp(t,i*B,.18))*(1-ramp(t,(i+1)*B-.12,.12)))
        else: put(f,verse,ramp(t,t_v,.4))
    else: f=np.empty((H,W,3),np.uint8)
    if t>=t_e: put(f,end,ramp(t,t_e,.5))
    ff.stdin.write(cv2.cvtColor(f,cv2.COLOR_BGR2RGB).data)
ff.stdin.close(); ff.wait(); print(json.dumps({'seconds':round(T,1),'out':s['out']}))
