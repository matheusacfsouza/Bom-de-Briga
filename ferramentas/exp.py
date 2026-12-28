from bake import *;import sys
D='/home/claude/mat/hfm/mobile/'
PIE={};RAW={}
def weldid(P): _,i=np.unique(np.round(P,5),axis=0,return_inverse=True);return i.ravel()
SA=setup(A);SB=setup(Bv)
# deltas de expressão (no corpo inteiro, MH) já na escala da cabeça
def dl(n): d=morph(n);return np.stack([d[:,2],d[:,1],-d[:,0]],1)*K*1.1
OPEN=dl('expr/mouth-open');CL={'L':dl('expr/eye-left-closure'),'R':dl('expr/eye-right-closure')};BR={'L':dl('expr/eyebrows-left-down'),'R':dl('expr/eyebrows-right-down')}
def exw(d,cap): m=np.linalg.norm(d,axis=1);return np.clip(m/(np.percentile(m[m>.02],97)*cap),0,1)
WJ=exw(OPEN,1.);WE={s:exw(CL[s]*(CL[s][:,1:2]<-.02),.95) for s in 'LR'};WB={s:exw(BR[s],.95) for s in 'LR'}
def extra(mhw): # mhw: função campo->valor por vértice
    def f(Dm):
        h=Dm[:,BI['hea']].copy();j=mhw(WJ)*h;Dm[:,BI['jaw']]+=j;h-=j
        for s in 'LR':
            e=np.minimum(mhw(WE[s]),1)*h;Dm[:,BI['eye'+s]]+=e;h-=e
        for s in 'LR':
            e=np.minimum(mhw(WB[s])*.9,1)*h;Dm[:,BI['brow'+s]]+=e;h-=e
        Dm[:,BI['hea']]=h
    return f
at,F=glb('body.glb.gz');mh=at['_MH'][:,0].astype(int);J=at['JOINTS_0'].astype(int);W=at['WEIGHTS_0'];W=W/W.sum(1,keepdims=True)
def body():
    V,V2=[skin(S[0][mh],S[1],J,W) for S in (SA,SB)];n=norms(V,F,mh);si,sw=remap(J,W,V,extra(lambda f:f[mh]))
    G=np.zeros((len(V),52))
    for k in range(4): np.add.at(G,(np.arange(len(V)),J[:,k]),W[:,k])
    dom=G.argmax(1);part=np.array([1]*52)
    for i,nm in enumerate(NM):
        part[i]=0 if nm in('Head','Neck') else 2 if nm.startswith(('LeftArm','LeftFore','LeftHand')) else 3 if nm.startswith(('RightArm','RightFore','RightHand')) else 4 if nm.startswith(('LeftUp','LeftLeg','LeftFoot','LeftToe')) else 5 if nm.startswith(('RightUp','RightLeg','RightFoot','RightToe')) else 1
    # 6 = mão, 7 = pé (região)
    reg=np.array([9 if any(('Hand'+f+k) in nm for f in('Index','Middle','Ring','Pinky') for k in '23') or 'HandThumb3' in nm else 6 if 'Hand' in nm else 7 if nm.endswith(('Foot','ToeBase')) else 8 if nm.endswith('ForeArm') else 0 for nm in NM])[dom]
    return dict(p=V,n=n,uv=at['TEXCOORD_0'],si=si,sw=sw,f=F,d=V2-V,part=part[dom],reg=reg)
PIE['corpo']=body()
def proxy(key,sel=None,head=False):
    m=[p for p in M['proxies'] if p['kind']+'-'+p['id']==key][0];a,f=glb(m['file']);r=a['_REFS'].astype(int);w=a['_REFW'].astype(float);o=a['_OFFS'].astype(float);jj=a['_JOINTS'].astype(int);ww=a['_WEIGHTS'].astype(float);ww/=ww.sum(1,keepdims=True)
    out=[]
    for P0,S in ((A,SA),(Bv,SB)):
        sc=np.array([abs(P0[x,k]-P0[y,k])/d for k,(x,y,d) in enumerate(m['scale'])]);q=sum(w[:,k:k+1]*P0[r[:,k]] for k in range(3))+o*sc;q=np.stack([q[:,2],q[:,1],-q[:,0]],1)*K;out.append(skin(q,S[1],jj,ww));raw=q
    we=weldid(np.concatenate([raw],1));V=out[0]
    fld=(lambda g:np.clip(sum(w[:,k]*g[r[:,k]] for k in range(3)),0,1))
    si,sw=remap(jj,ww,V,extra(fld) if head else None)
    e=dict(p=V,uv=a['TEXCOORD_0'],si=si,sw=sw,f=f,d=out[1]-V,we=we)
    if sel is not None: e['f']=f[sel(e)[f].all(1)]
    e['n']=norms(V,f,we);return e
def compact(e):
    u,inv=np.unique(e['f'],return_inverse=True);r={k:v[u] for k,v in e.items() if k!='f'};r['f']=inv.reshape(-1,3);return r
def clip(e,axis_y): # corta abaixo de y
    keep=[];V=list(range(len(e['p'])));y=e['p'][:,1];n=len(y);new={k:[] for k in e if k!='f'};mp={}
    def cut(i,j):
        k=(min(i,j),max(i,j))
        if k not in mp:
            t=(axis_y-y[i])/(y[j]-y[i]);mp[k]=n+len(mp)
            for q in new:
                a,b_=e[q][i],e[q][j]
                if q in('si','sw','part','reg','we'): new[q].append(a if t<.5 else b_)
                else: new[q].append(a+(b_-a)*t)
        return mp[k]
    for t in e['f']:
        up=[y[i]>=axis_y for i in t]
        if all(up): keep.append(t);continue
        if not any(up): continue
        poly=[]
        for a in range(3):
            i,j=t[a],t[(a+1)%3]
            if up[a]: poly.append(i)
            if up[a]!=up[(a+1)%3]: poly.append(cut(i,j))
        for q in range(1,len(poly)-1): keep.append([poly[0],poly[q],poly[q+1]])
    r={q:np.concatenate([e[q],np.array(new[q])]) if new[q] else e[q] for q in new};r['f']=np.array(keep);return compact(r)
isshirt=lambda e:e['uv'][:,1]>.60 if UVF else e['uv'][:,1]<.43
UVF=False
if __name__=='__main__':
    c=proxy('clothes-male_casualsuit06');print('uv v range',c['uv'].min(0),c['uv'].max(0),c['p'].min(0),c['p'].max(0))
    for v in (.1,.3,.42,.5,.7,.9):
        q=np.abs(c['uv'][:,1]-v)<.03;print(v,c['p'][q][:,1].min() if q.any() else None,c['p'][q][:,1].max() if q.any() else None)
    p=PIE['corpo']['p'];print('olhos',{s:p[WE[s][mh]>.6].mean(0).round(1).tolist() for s in 'LR'},'boca',p[WJ[mh]>.5].mean(0).round(1),'topo',p[:,1].max(),'sobr',p[WB['L'][mh]>.6].mean(0).round(1))
    e=proxy('eyes-high-poly',head=False);print('eye',e['p'].min(0),e['p'].max(0),[e['p'][e['p'][:,2]*z>0].mean(0).round(2).tolist() for z in(-1,1)])
    print({k:len(proxy(k)['f']) for k in('hair-short01','hair-short04','hair-short02','hair-afro01','hair-ponytail01')})
