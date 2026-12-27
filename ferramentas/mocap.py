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
out={}
for k,c in CL.items():
    q=np.round(np.clip(c['d'],-1,1)*127).astype('i1');out[k]=[c['n'],c['z'],c['f'],base64.b64encode(q.tobytes()).decode()];print(k,q.shape,c['d'][:,-2:].min(0).round(2),c['d'][:,-2:].max(0).round(2))
open('js/mov.js','w').write('const MOV = '+json.dumps(out,separators=(',',':'))+';\n');import os;print(os.path.getsize('js/mov.js'))
