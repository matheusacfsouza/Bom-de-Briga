import cv2,numpy as np
from PIL import Image
g=lambda f:cv2.imread('tatu/'+f,0)
def lv(x): x=x.astype('f4');x=np.clip((x-14)/(236-14),0,1);return (x*255).astype('u1')
A=np.full((1792,1760),255,'u1')
l=lv(g('leao.jpg'))[8:-8,8:-8];A[0:1024,0:600]=cv2.resize(l,(600,1024),interpolation=cv2.INTER_AREA)
k=lv(g('koi.jpg'))[10:-10]; ink=k<120; L=[];R_=[]
for y in range(len(k)):
    x=np.where(ink[y])[0];L.append(x.min() if len(x) else 0);R_.append(x.max() if len(x) else k.shape[1]-1)
sm=lambda a:cv2.GaussianBlur(np.array(a,'f4').reshape(-1,1),(1,0) if 0 else (1,81),20).ravel()
L=sm(L)+7;R_=sm(R_)-7;W=400;mx=np.stack([np.linspace(a,b,W) for a,b in zip(L,R_)]).astype('f4');my=np.repeat(np.arange(len(k),dtype='f4')[:,None],W,1)
A[0:1024,600:1000]=cv2.resize(cv2.remap(k,mx,my,cv2.INTER_LINEAR),(400,1024),interpolation=cv2.INTER_AREA)
A[0:960,1010:1712]=cv2.resize(lv(g('asas.jpg')),(702,960),interpolation=cv2.INTER_AREA)
A[1026:1026+764,0:1373]=cv2.resize(lv(g('aguia.jpg')),(1373,764),interpolation=cv2.INTER_AREA)
Image.fromarray(A).convert('RGB').save('tatu.webp',quality=80,method=6);import os;print(os.path.getsize('tatu.webp'))
