import cv2,numpy as np,glob
from PIL import Image
D='/home/claude/mat/hfm/mobile/'
x=cv2.imread(D+'skins/middleage_caucasian_male_2k.jpg');x[1500:,1980:]=x[1400,1960]
# mais contraste fino na pele
bl=cv2.GaussianBlur(x,(0,0),3);x=np.clip(x.astype(np.int16)+(x.astype(np.int16)-bl)*0.6,0,255).astype('u1')
Image.fromarray(x[:,:,::-1]).save('pele.webp',quality=84,method=6)
A=np.zeros((2048,2048,4),'u1');A[...,3]=255
c=cv2.imread(D+'textures/clothes-male_casualsuit06_1k.jpg');h=int(1024*.425);print(c[250,100],c[60:260,430:620].mean((0,1)))
flat=c[260,120].copy();c[:h]=flat; A[:1024,:1024,:3]=c
n=cv2.imread(D+'textures/clothes-male_casualsuit06_n_512.jpg');A[1024:1536,:512,:3]=n
A[1536:2048,:512,:3]=cv2.imread(D+'textures/clothes-male_casualsuit02_n_512.jpg')
s=cv2.resize(cv2.imread(D+'textures/clothes-shoes02_1k.jpg'),(512,512),interpolation=cv2.INTER_AREA);A[1024:1536,512:1024,:3]=s
def hair(nm,X,Y,S):
    f=sorted(glob.glob(D+'textures/hair-%s_*.png'%nm));i=np.array(Image.open(f[-1] if '512' in f[-1] and len(f)<2 else [q for q in f if '1k' in q][0] if any('1k' in q for q in f) else f[0]).convert('RGBA').resize((S,S),Image.LANCZOS));g=i[...,:3].mean(2);a=i[...,3]
    # espalha cor pra dentro do transparente
    m=(a>40).astype('f4');w=cv2.GaussianBlur(m,(0,0),6)+1e-3;b=cv2.GaussianBlur(g.astype('f4')*m,(0,0),6)/w;g=np.where(a>40,g,b)
    A[Y:Y+S,X:X+S,:3]=g[...,None];A[Y:Y+S,X:X+S,3]=a;print(nm,f,g[a>128].mean())
for h,X,Y in(('06',1024,0),('05',1536,0),('03',1024,512)): A[Y:Y+512,X:X+512,:3]=cv2.resize(cv2.imread(D+'textures/clothes-shoes%s_1k.jpg'%h),(512,512),interpolation=cv2.INTER_AREA)
e=np.array(Image.open(sorted(glob.glob(D+'textures/eyebrows-eyebrow001*'))[0]).convert('RGBA').resize((256,256)));print(e[...,3].mean(),e[...,:3][e[...,3]>100].mean());A[1024:1280,1024:1280]=e
Image.fromarray(np.dstack([A[...,2],A[...,1],A[...,0],A[...,3]])).save('pecas.webp',quality=86,method=6,exact=True)
import os;print(os.path.getsize('pele.webp'),os.path.getsize('pecas.webp'))
a=A[...,3:]/255.;cv2.imwrite('/tmp/t1.png',cv2.resize((A[...,:3]*a+np.array([0,160,0])*(1-a)).astype('u1'),(1024,1024)))
