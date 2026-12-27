import numpy as np
def load(f):
    L=open(f).read().split('\n');names=[];par=[];off=[];ch=[];st=[];i=0;end=False
    while True:
        w=L[i].split();i+=1
        if not w: continue
        if w[0] in('ROOT','JOINT'): names.append(w[1]);par.append(st[-1] if st else -1);off.append(None);ch.append([])
        elif w[0]=='End': end=True
        elif w[0]=='{': st.append(len(names)-1 if not end else -9)
        elif w[0]=='}':
            if st.pop()==-9: end=False
        elif w[0]=='OFFSET' and not end: off[len(names)-1]=np.array(w[1:],float)
        elif w[0]=='CHANNELS': ch[len(names)-1]=w[2:]
        elif w[0]=='MOTION': break
    n=int(L[i].split()[1]);i+=2
    D=np.array([l.split() for l in L[i:i+n]],float);R=[];P=[];c=0
    def rm(ax,a):
        a=np.radians(a);C,S=np.cos(a),np.sin(a);o=np.zeros((len(a),3,3));k='XYZ'.index(ax);o[:,k,k]=1;u,v=(k+1)%3,(k+2)%3;o[:,u,u]=C;o[:,v,v]=C;o[:,u,v]=-S;o[:,v,u]=S;return o
    for j in range(len(names)):
        t=np.tile(off[j],(n,1));r=np.tile(np.eye(3),(n,1,1))
        for q in ch[j]:
            if q.endswith('position'): t[:,'XYZ'.index(q[0])]+=D[:,c]
            else: r=r@rm(q[0],D[:,c])
            c+=1
        if par[j]<0: P.append(t);R.append(r)
        else: P.append(P[par[j]]+np.einsum('nij,nj->ni',R[par[j]],t));R.append(R[par[j]]@r)
    return names,{a:p for a,p in zip(names,P)},{a:r for a,r in zip(names,R)}
