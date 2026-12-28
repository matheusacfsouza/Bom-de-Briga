import cv2,numpy as np
from PIL import Image
D='/tmp/claude-tool-results/30dbd6f8-2d83-513a-af31-5413c9fb57e3/'
import shutil,os
for s,d in(('mcp-remote-browser-blob-1798425998610-58m1bg-85c8431b.jpg','p2.jpg'),('mcp-remote-browser-blob-1798426044744-g0l3bc-cd4334c6.jpg','p3.jpg')):
    if os.path.exists(D+s): shutil.copy(D+s,'tatu/'+d)
a=cv2.imread('tatu/p2.jpg');b=cv2.imread('tatu/p3.jpg');print(a.shape,b.shape);k=a.shape[1]/1536
lv=lambda x:np.clip((x.astype('f4')-10)/(240-10)*255,0,255).astype('u1')
def c(im,x0,x1,y0,y1,w,h): return lv(cv2.resize(im[int(y0*k):int(y1*k),int(x0*k):int(x1*k)],(w,h),interpolation=cv2.INTER_LANCZOS4))
A=np.full((1340,2000,3),255,'u1')
A[:800,0:400]=c(a,18,408,2,786,400,800);A[:800,400:800]=c(a,569,856,6,780,400,800);A[4:796,810:1190]=c(a,1056,1364,2,787,380,792)
A[4:796,1206:1594]=c(b,2,390,4,786,388,792);A[4:796,1606:1994]=c(b,404,786,2,786,388,792);A[804:1336,2:742]=c(b,795,1528,126,664,740,532)
Image.fromarray(A[:,:,::-1]).save('tatu2.webp',quality=84,method=6);print(os.path.getsize('tatu2.webp'))
