import cv2, numpy as np
im=cv2.imread('/mnt/user-data/uploads/f1e3d379-image.jpg'); x=im[74:785,203:603]
x=cv2.resize(x,(1210,int(711*1210/400)),interpolation=cv2.INTER_LANCZOS4); x=cv2.fastNlMeansDenoisingColored(x,None,4,6,5,15)
x=cv2.addWeighted(x,1.45,cv2.GaussianBlur(x,(0,0),3),-.45,0)
g=cv2.cvtColor(x,cv2.COLOR_BGR2GRAY)
st=[(0,(24,12,9)),(60,(58,32,25)),(115,(98,66,60)),(165,(92,138,196)),(215,(138,202,242)),(255,(222,240,250))]
lut=np.zeros((1,256,3),np.uint8)
for c in range(3): lut[0,:,c]=np.interp(np.arange(256),[s[0] for s in st],[s[1][c] for s in st])
m=cv2.LUT(cv2.merge([g]*3),lut)
def mix(k): return cv2.addWeighted(m,1-k,cv2.convertScaleAbs(x,alpha=.8),k,0)
h,w=g.shape; yy,xx=np.mgrid[0:h//4,0:w//4].astype(np.float32); d=np.sqrt(((xx*4/w-.5)/.62)**2+((yy*4/h-.43)/.42)**2)
v=cv2.resize((np.clip(1.08-np.clip(d-.42,0,None)*.85,.16,1)*255).astype(np.uint8),(w,h)); V=cv2.merge([v]*3); n=np.full_like(m,(41,23,19))
for name,k in (('d',.12),('e',.42)):
    cv2.imwrite(name+'.png',cv2.add(cv2.multiply(mix(k),V,scale=1/255),cv2.multiply(n,cv2.bitwise_not(V),scale=1/255)))
