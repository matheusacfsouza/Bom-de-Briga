from bvh import *
from scipy.ndimage import gaussian_filter1d as gf
C_={}
def get(f):
    if f not in C_: C_[f]=load('/home/claude/mat/cmu/%s.bvh'%f)
    return C_[f]
nrm=lambda v:v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-9)
def feat(f,a,b,s,q=None,fw=None):
    N_,P,R=get(f);a0=max(a,0);sl=slice(a0,b);p={k:gf(v[sl],1.2,axis=0) for k,v in P.items()}
    up=np.array([0,1.,0])
    if fw is None: fw=P[s+'Hand'][q]-P['Hips'][q]
    fw=np.array([fw[0],0,fw[2]]);fw=nrm(fw);z=np.cross(fw,up);F=np.stack([fw,up,z]) # linhas
    T=lambda v:v@F.T
    p={k:T(v) for k,v in p.items()}
    def fr(Y,Z): Y=nrm(Y);X=nrm(np.cross(Y,Z));return np.stack([X,Y,np.cross(X,Y)],2)
    hipm=(p['LeftUpLeg']+p['RightUpLeg'])/2;shm=(p['LeftArm']+p['RightArm'])/2
    qP=fr(p['Spine']-hipm,p['RightUpLeg']-p['LeftUpLeg']);qC=fr(shm-p['Spine'],p['RightArm']-p['LeftArm'])
    o=dict(qP=qP,qC=qC);
    for S in('Left','Right'):
        u=nrm(p[S+'ForeArm']-p[S+'Arm']);l=nrm(p[S+'Hand']-p[S+'ForeArm']);ax=np.cross(u,l);m=np.linalg.norm(ax,axis=1,keepdims=True);w=np.clip((m-.12)/.3,0,1)+1e-3
        ax=gf(ax/(m+1e-6)*w,5,axis=0)/gf(w,5,axis=0);ax=nrm(ax);o[S[0]+'u'],o[S[0]+'l'],o[S[0]+'a']=u,l,ax
    fm=(p['LeftFoot']+p['RightFoot'])/2;g=np.percentile(np.minimum(P['LeftFoot'][:,1],P['RightFoot'][:,1]),10);H=np.percentile(P['Hips'][:300,1],90)-g
    o['px']=(hipm-fm)[:,0]/H;o['py']=(hipm[:,1]-g)/H;o['p']=p;return o
