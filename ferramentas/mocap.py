from clip import *;import base64,json
from scipy.spatial.transform import Rotation as Ro
MZ=np.diag([1,1,-1.])
def enc(o):
    q=[Ro.from_matrix(o[k]).as_quat() for k in('qP','qC')]
    for a in q:
        for i in range(1,len(a)):
            if a[i]@a[i-1]<0:a[i]*=-1
    return np.concatenate(q+[o[k] for k in('Lu','Ll','La','Ru','Rl','Ra')]+[o['px'][:,None],(o['py']-1)[:,None]*2],1)
def mir(o):
    r=dict(o);
    for k in('qP','qC'): r[k]=MZ@o[k]@MZ
    for a,b in('LR','RL'):
        r[a+'u']=o[b+'u']*[1,1,-1];r[a+'l']=o[b+'l']*[1,1,-1];r[a+'a']=o[b+'a']*[-1,-1,1]
    return r
def mk(f,q,s,pre=.42,post=.5,m=False,dq=0):
    a,b=q-int(pre*120),q+int(post*120)+1;o=feat(f,a,b,s,q);o={k:v[::2] for k,v in o.items() if k!='p'};o=mir(o) if m else o;return dict(n=len(o['px']),z=int(pre*60),f=60,d=enc(o))
CL=dict(jab=mk('14_03',2039,'Left',.42,.17),cruz=mk('14_03',2065,'Right',.13,.5),pesado=mk('13_17',238,'Right'),gancho=mk('14_03',4719,'Right',.36,.42,True),upF=mk('14_01',2382,'Left',.3,.42),upB=mk('14_03',2491,'Right',.4,.42),corpoF=mk('14_03',3264,'Left',.3,.16),corpoB=mk('14_03',3285,'Right',.16,.45))
# guarda viva: trecho calmo, em laço
best=[]
for f in('14_01','14_02','14_03','13_17','13_18','17_10'):
    N_,P,R=get(f);v=np.maximum(*[np.linalg.norm(gf(np.gradient(P[s+'Hand']-P['Hips'],axis=0),4,axis=0),axis=1)*120 for s in('Left','Right')]);h=np.minimum(P['LeftHand'][:,1],P['RightHand'][:,1])-P['Spine1'][:,1];W=300
    for a in range(120,len(v)-W-60,30):
        ft=(P['LeftFoot']-P['RightFoot'])[a:a+W];ft[:,1]=0
        sway=np.ptp(P['Hips'][a:a+W],0).sum()+np.ptp(P['Head'][a:a+W,1]);best.append((v[a:a+W].max()+ (0 if h[a:a+W].min()>-1 else 60),-sway,f,a,round(float(h[a:a+W].min()),1),np.linalg.norm(ft,axis=1).min().round(1)))
best.sort();print(best[:10])
_,_,f,a,_,_=[b for b in best if b[5]>5][0]
N_,P,R=get(f);fw=(P['LeftFoot']-P['RightFoot'])[a:a+300].mean(0);print(f,a);o=feat(f,a,a+340,'Left',a,fw);o={k:v[::4] for k,v in o.items() if k!='p'};d=enc(o);n=75;x=np.linspace(0,1,10)[:,None];d[:10]=d[n:n+10]*(1-x)+d[:10]*x;CL['guarda']=dict(n=n,z=0,f=30,d=d[:n])

def leg(f,q,s,pre,post):
    _,P,R=get(f);a,b=q-int(pre*120),q+int(post*120)+1;fw=P[s+'Foot'][q]-P['Hips'][q];o=feat(f,a,b,s,q,fw);p=o.pop('p');S='Right' if s=='Left' else 'Left'
    H=np.percentile(P['Hips'][:,1],80)-np.percentile(np.minimum(P['LeftFoot'][:,1],P['RightFoot'][:,1]),10)
    fl=np.percentile(np.minimum(P['LeftFoot'][:,1],P['RightFoot'][:,1]),10)
    hip=(p['LeftUpLeg']+p['RightUpLeg'])/2
    ex=[]
    for q_ in(s,S):
        ex+=[nrm(p[q_+'Leg']-p[q_+'UpLeg']),nrm(p[q_+'Foot']-p[q_+'Leg']),nrm(p[q_+'ToeBase']-p[q_+'Foot'])]
    sp=(hip-p[S+'Foot'])/H;y=(hip[:,1]-fl)/H-1
    o['py']=y+1
    e=enc(o);e=np.concatenate([e]+ex+[sp[:,0:1],sp[:,2:3]],1)[::2]
    return dict(n=len(e),z=int(pre*60),f=60,d=e,k=s[0],vy=(y.min().round(2),y.max().round(2)))
CL['baixo']=leg('143_24',621,'Right',.36,.4)
CL['circB']=leg('135_07',773,'Right',.40,.42);CL['circF']=leg('135_07',443,'Left',.30,.42)
CL['altoB']=leg('135_07',120,'Right',.40,.42);CL['altoF']=leg('135_07',1127,'Left',.30,.42)
CL['lat']=leg('135_11',886,'Right',.34,.42);CL['voa']=leg('75_16',245,'Right',.42,.40)
out={}
for k,c in CL.items():
    d=c['d'].copy();q=np.round(np.clip(d,-1,1)*127).astype('i1');out[k]=[c['n'],c['z'],c['f'],base64.b64encode(q.tobytes()).decode(),q.shape[1],c.get('k','')];print(k,q.shape,c.get('vy',''),np.abs(d).max(0)[26:28].round(2),np.abs(d).max().round(2))
open('js/mov.js','w').write('const MOV = '+json.dumps(out,separators=(',',':'))+';\n');import os;print(os.path.getsize('js/mov.js'))
