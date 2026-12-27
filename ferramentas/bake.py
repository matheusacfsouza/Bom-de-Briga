import numpy as np, json, sys
from mh import *
b,base,mo=shapes(); N=M['vertexCount']
def un16(at,n,sg):
    a=np.frombuffer(b,'u1',2*n,at).astype(np.uint32);v=np.cumsum(a[:n]|(a[n:]<<8))&0xffff;return v.astype('<u2').view('<i2').astype(float) if sg else v.astype(int)
def un8(at,n): v=np.cumsum(np.frombuffer(b,'u1',n,at).astype(np.uint32))&0xff;return np.where(v>127,v.astype(int)-256,v.astype(int)).astype(float)
s=M['shapes'];base=np.stack([un16(s['baseOffset']+k*N*2,N,False) for k in range(3)],1)*np.array(s['baseScale'])+np.array(s['baseMin'])
def morph(n):
    m=mo[n];c=m['count'];idx=un16(m['offset'],c,False);at=m['offset']+2*c;d=np.zeros((c,3))
    for k in range(3):
        if m['bits']==8: d[:,k]=un8(at,c);at+=c
        else: d[:,k]=un16(at,c,True);at+=2*c
    o=np.zeros((N,3));o[idx]=d*m['scale'];return o
def shape(**w):
    P=base.copy()
    for k,v in w.items(): P+=morph(k.replace('__','/').replace('_','-') if '__' in k else k)*v
    return P
def comp(d):
    P=base.copy()
    for k,v in d.items(): P+=morph(k)*v
    return P
COM={'macro/sexM':1,'macro/muscleUpM':1.35,'macro/weightDownM':.0,'macro/weightUpM':.0,'macro/proportionsUpM':.55,'macro/ageOldM':.09,
 'head/head-square':.35,'chin/chin-width-incr':.35,'chin/chin-bones-incr':.3,'neck/neck-scale-horiz-incr':.55,'torso/torso-vshape-incr':.35,'torso/measure-shoulder-dist-incr':.25,'cheek/l-cheek-bones-incr':.3,'cheek/r-cheek-bones-incr':.3,'nose/nose-hump-incr':.25}
A=comp({**COM,'macro/caucasianM':.65,'macro/africanM':.35})
Bv=comp({**COM,'macro/caucasianM':.1,'macro/africanM':.9,'mouth/mouth-lowerlip-volume-incr':.2})
NM=[q['name'].split(':')[1] for q in M['bones']];IX={n:i for i,n in enumerate(NM)};PAR=[q['parent'] for q in M['bones']]
BN=['pel','abd','che','nec','hea','hem','tail','band','jaw','browL','browR','eyeL','eyeR','chain']
for sd in 'LR': BN+=[n+sd for n in ['sho','ua','elb','fa','han','pul','hip','th','kne','sh','foo','cuf']]
BI={n:i for i,n in enumerate(BN)}
K=177.
def rot(ax,a):
    ax=ax/np.linalg.norm(ax);c,s_=np.cos(a),np.sin(a);X=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+s_*X+(1-c)*X@X
def frame(d,h): # colunas: x~h, y=d
    y=d/np.linalg.norm(d);x=h-y*(h@y);x/=np.linalg.norm(x);return np.stack([x,y,np.cross(x,y)],1)
TG={}
for sd,z in (('L',-1),('R',1)):
    TG['Arm',sd]=(0,85,z*39);TG['ForeArm',sd]=(0,27,z*39);TG['Hand',sd]=(0,-25,z*39);TG['UpLeg',sd]=(0,-4,z*16.5);TG['Leg',sd]=(0,-79,z*16.5);TG['Foot',sd]=(0,-145,z*16.5)
def setup(P0):
    P=np.stack([P0[:,2],P0[:,1],-P0[:,0]],1)*K # x frente, y cima, z direita
    hd={n:P[q['head']].mean(0) for n,q in zip(NM,M['bones'])};tl={n:P[q['tail']].mean(0) for n,q in zip(NM,M['bones'])}
    hipc=(hd['LeftUpLeg']+hd['RightUpLeg'])/2; off=np.array([0,-4,0])-hipc
    T={}
    I=np.eye(3)
    # tronco: escala vertical suave pra casar com ombro e pescoço
    sh=(hd['LeftArm']+hd['RightArm'])/2; ky=89/(sh[1]-hipc[1]); S=np.diag([1.0,ky,1.0]); 
    spx=(hd['Spine1'][0]*.5+hd['Spine2'][0]*.5); 
    toff=np.array([-hipc[0],0,-hipc[2]])
    def tor(p): return (S@(p-hipc))+np.array([0,-4,0])
    for n in ['Hips','Spine','Spine1','Spine2','LeftShoulder','RightShoulder']: T[n]=(S,np.array([0,-4,0])-S@hipc)
    ne=tor(hd['Neck'])*[1,1,0];he=hd['Head']*[1,1,0];hn=hd['Neck']*[1,1,0];HK=1.1
    T['Head']=(I*HK,np.array([2,116,0])-HK*he); T['Neck']=(I*1.06,(ne+np.array([2,116,0]))/2-1.06*(hn+he)/2)
    for sd,z,L in (('L',-1,'Left'),('R',1,'Right')):
        def seg(n,nx,gt,girth):
            a,c=hd[L+n],hd[L+nx];ta,tc=np.array(TG[n,sd],float),np.array(TG[nx,sd],float);
            F=frame(c-a,np.array([1.,0,0]));Gm=frame(tc-ta,np.array([1.,0,0]));ln=np.linalg.norm(tc-ta)/np.linalg.norm(c-a)
            R=Gm@np.diag([girth,ln,girth])@F.T;T[L+n]=(R,ta-R@a);return Gm@F.T
        seg('Arm','ForeArm',0,1.12);RA=seg('ForeArm','Hand',0,1.14);seg('UpLeg','Leg',0,1.);seg('Leg','Foot',0,1.)
        # mão: dedos pra baixo, polegar pra frente, palma pra dentro
        a=hd[L+'Hand'];mid=hd[L+'HandMiddle1'];th=hd[L+'HandThumb2'];ix=hd[L+'HandIndex1'];pk=hd[L+'HandPinky1']
        F=frame(mid-a,ix-pk);Gm=frame(np.array([0,-1.,0]),np.array([1.,0,0]));hk=1.12;RH=Gm@F.T*hk;ta=np.array(TG['Hand',sd],float);T[L+'Hand']=(RH,ta-RH@a)
        # punho fechado (palma aponta pra -z*z)
        palm=np.array([0,0,-z*1.]);
        for fn,dx in (('Index',.03),('Middle',.0),('Ring',-.02),('Pinky',-.05)):
            cur=T[L+'Hand']
            for j,t in ((1,(dx+.04,-.12,-z*1.)),(2,(dx+.04,1.,-z*.04)),(3,(dx+.04,.42,z*.9))):
                nm=L+'Hand%s%d'%(fn,j);h=cur[0]@hd[nm]+cur[1];d=cur[0]@((hd[L+'Hand%s%d'%(fn,j+1)] if j<3 else tl[nm])-hd[nm]);d/=np.linalg.norm(d);t=np.array(t);t=t/np.linalg.norm(t)
                ax=np.cross(d,t);R=rot(ax,np.arctan2(np.linalg.norm(ax),d@t)) if np.linalg.norm(ax)>1e-6 else I;cur=(R@cur[0],h-R@h+R@cur[1]);T[nm]=cur
        R0,t0=T[L+'Hand'];cur=(R0,t0);ks=[hd[L+'HandThumb1'],hd[L+'HandThumb2'],hd[L+'HandThumb3'],tl[L+'HandThumb3']];W=lambda p:R0@p+t0
        tgts=[np.array([.38,-.72,-z*.62]),np.array([-.10,-.62,-z*.80]),np.array([-.93,-.30,-z*.12])]
        for j in range(3):
            nm=L+'HandThumb%d'%(j+1);h=cur[0]@ks[j]+cur[1];d=cur[0]@(ks[j+1]-ks[j]);d/=np.linalg.norm(d);t=tgts[j]/np.linalg.norm(tgts[j]);ax=np.cross(d,t);an=np.arctan2(np.linalg.norm(ax),d@t);R=rot(ax,an) if np.linalg.norm(ax)>1e-6 else I;cur=(R@cur[0],h-R@h+R@cur[1]);T[nm]=cur
        for n in ('Foot','ToeBase'):
            a=hd[L+'Foot'];d=tl[L+'ToeBase']-a;yaw=np.arctan2(d[2],d[0]);R=rot(np.array([0,1.,0]),yaw+(-z*np.radians(4)));gy=P[M['groundVerts']][:,1].min();ks_=12/(a[1]-gy);Q=np.diag([1.06,ks_,1.06])@R;T[L+n]=(Q,np.array(TG['Foot',sd],float)-Q@a)
    return P,T,hd
def skin(P,T,J,W):
    o=np.zeros_like(P)
    MR=np.stack([T[n][0] for n in NM]);Mt=np.stack([T[n][1] for n in NM])
    for k in range(4): o+=W[:,k:k+1]*(np.einsum('nij,nj->ni',MR[J[:,k]],P)+Mt[J[:,k]])
    return o
def norms(V,F,weld):
    n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);a=np.zeros((weld.max()+1,3))
    for k in range(3): np.add.at(a,weld[F[:,k]],n)
    r=a[weld];return r/np.maximum(np.linalg.norm(r,axis=1,keepdims=True),1e-9)
def remap(J,W,V,extra=None):
    n=len(J);D=np.zeros((n,len(BN)));G=np.zeros((n,52))
    for k in range(4): np.add.at(G,(np.arange(n),J[:,k]),W[:,k])
    g=lambda *q: sum(G[:,IX[x]] for x in q)
    D[:,BI['pel']]+=g('Hips')
    D[:,BI['abd']]+=g('Spine')+g('Spine1')*.55; D[:,BI['che']]+=g('Spine2')+g('Spine1')*.45
    D[:,BI['nec']]+=g('Neck');D[:,BI['hea']]+=g('Head')
    for sd,L in (('L','Left'),('R','Right')):
        cl=g(L+'Shoulder');D[:,BI['che']]+=cl*.8;D[:,BI['sho'+sd]]+=cl*.2
        ha=sum(G[:,i] for i,q in enumerate(NM) if q.startswith(L+'Hand'));ua=g(L+'Arm');fa=g(L+'ForeArm');th=g(L+'UpLeg');sh=g(L+'Leg');fo=g(L+'Foot',L+'ToeBase')
        D[:,BI['ua'+sd]]+=ua;tk=np.clip((22-V[:,1])/40,0,1);D[:,BI['fa'+sd]]+=fa*(1-tk);D[:,BI['pul'+sd]]+=fa*tk;D[:,BI['han'+sd]]+=ha;D[:,BI['th'+sd]]+=th;D[:,BI['sh'+sd]]+=sh;D[:,BI['foo'+sd]]+=fo
        for A_,B_,m in (('che','ua'+sd,'sho'+sd),('ua'+sd,'fa'+sd,'elb'+sd),('pel','th'+sd,'hip'+sd),('th'+sd,'sh'+sd,'kne'+sd)):
            q=np.minimum(D[:,BI[A_]],D[:,BI[B_]])*.9;D[:,BI[A_]]-=q;D[:,BI[B_]]-=q;D[:,BI[m]]+=2*q
    if extra is not None: extra(D)
    o=np.argsort(-D,1)[:,:4];w=np.take_along_axis(D,o,1);w/=w.sum(1,keepdims=True);q=np.round(w*255).astype(int);q[:,0]+=255-q.sum(1);return o.astype('u1'),q.astype('u1')
