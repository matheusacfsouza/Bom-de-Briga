from exp import *
from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as CC
def inflate(e,k): e=dict(e);e['p']=e['p']+e['n']*(k(e['p']) if callable(k) else k)[:,None] if callable(k) else e['p']+e['n']*k;return e
def comp(e):
    n=e['we'].max()+1;w=e['we'][e['f']];_,l=CC(coo_matrix((np.ones(len(w)*2),(np.r_[w[:,0],w[:,1]],np.r_[w[:,1],w[:,2]])),shape=(n,n)),directed=False);return l[e['we']]
def split(key):
    e=proxy(key);c=comp(e);sh=np.array([e['p'][c==i][:,1].max()>40 for i in range(c.max()+1)])[c]
    return compact({**e,'f':e['f'][sh[e['f'][:,0]]]}),compact({**e,'f':e['f'][~sh[e['f'][:,0]]]})
def renorm(e): e['n']=norms(e['p'],e['f'],e['we']);return e
def delta0(e): e['d']=np.zeros_like(e['d']);return e
ss=lambda a,b_,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b_-a),0,1))
tee,jean=split('clothes-male_casualsuit06');lon,_=split('clothes-male_casualsuit02')
print('tee',tee['p'].min(0),tee['p'].max(0),len(tee['f']),'jean',jean['p'].min(0),jean['p'].max(0),len(jean['f']),'lon',lon['p'].min(0),len(lon['f']))
PIE['camisa']=renorm(inflate(tee,.35))
PIE['longa']=renorm(inflate(lon,lambda p:1.5+.9*ss(60,20,np.abs(p[:,1]))))
PIE['jeans']=renorm(inflate(jean,lambda p:.25+.5*ss(4,10,p[:,1])))
def legx(e,yc,fl):
    e=clip(dict(e),yc);p=e['p'].copy();z=np.sign(p[:,2]);k=fl*ss(-6,yc,p[:,1]);c=np.stack([np.zeros(len(p))+1.5,z*17.5],1);q=p[:,[0,2]]-c;q/=np.linalg.norm(q,axis=1,keepdims=True)+1e-6
    fold=1+.33*np.sin(np.arctan2(q[:,1],q[:,0])*5+z*1.3)*ss(-14,yc,p[:,1]);mid=np.abs(p[:,2])<6;k=k*fold*np.where(mid,.55,1)
    p[:,0]+=q[:,0]*k;p[:,2]+=q[:,1]*k;e['p']=p
    hw=.55*ss(-12,yc,p[:,1]);si=e['si'].astype(int).copy();sw=e['sw'].astype(int).copy()
    for i in np.where(hw>.02)[0]:
        t=int(255*hw[i]);sw[i]=np.round(sw[i]*(255-t)/255);j=sw[i].argmin();sw[i][j]=0;si[i][j]=BI['cuf'+('L' if z[i]<0 else 'R')];sw[i][j]=255-(sw[i].sum())
    e['si']=si.astype('u1');e['sw']=sw.astype('u1');return renorm(e)
jean=inflate(jean,lambda p:.55*ss(4,10,p[:,1]))
base2=inflate(jean,.6)
PIE['bermuda']=legx(base2,-88,5.2);PIE['short']=legx(base2,-46,6.5)
PIE['calca']=renorm(inflate(jean,lambda p:.8+1.5*ss(0,-40,p[:,1])-1.4*ss(-125,-142,p[:,1])))

# ================= roupas costuradas em cima do próprio corpo (não vazam pele) =================
def casca(y0,y1,off,it=16,bra=False,fl=0,yf=None,nome=''):
    c=PIE['corpo'];p=c['p'];arm=(c['part']==2)|(c['part']==3);ok=(p[:,1]<y0+5)&(p[:,1]>y1-5)&(c['part']!=0)
    ok&= (True if bra else ~arm)&~np.isin(c['reg'],(6,9))
    f=c['f'][ok[c['f']].all(1)];n=mh.max()+1;fw=mh[f];ed=np.unique(np.sort(np.vstack([fw[:,[0,1]],fw[:,[1,2]],fw[:,[2,0]]]),1),axis=0)
    e_all=np.sort(np.vstack([fw[:,[0,1]],fw[:,[1,2]],fw[:,[2,0]]]),1);u,ct=np.unique(e_all,axis=0,return_counts=True);bd=np.unique(u[ct==1])
    P=np.zeros((n,3));P[mh]=p;O=P.copy();W=np.zeros((n,len(BN)));tmp=np.zeros((len(p),len(BN)))
    for k in range(4): np.add.at(tmp,(np.arange(len(p)),c['si'][:,k].astype(int)),c['sw'][:,k].astype(float)/255)
    W[mh]=tmp;dg=np.bincount(ed.ravel(),minlength=n)[:,None]+1e-9;mv=np.ones((n,1));mv[bd]=0
    for _ in range(it):
        a=np.zeros_like(P);np.add.at(a,ed[:,0],P[ed[:,1]]);np.add.at(a,ed[:,1],P[ed[:,0]]);P+=(a/dg-P)*.55*mv
    for _ in range(3 if fl else 6):
        a=np.zeros_like(W);np.add.at(a,ed[:,0],W[ed[:,1]]);np.add.at(a,ed[:,1],W[ed[:,0]]);W+=(a/dg-W)*.5*mv
    N_=norms(P[mh],f,mh);Nw=np.zeros((n,3));Nw[mh]=N_
    d=off(P);Q=P+Nw*d[:,None];falta=.7-((Q-O)*Nw).sum(1);Q+=Nw*np.clip(falta,0,8)[:,None]
    if fl:
        yc=yf if yf is not None else y1;pp=np.zeros(n);pp[mh]=c['part'];z=np.where(pp==4,-1,np.where(pp==5,1,np.sign(Q[:,2])));k=fl*ss(-8,yc,Q[:,1]);q=Q[:,[0,2]]-np.stack([np.zeros(n)+1.5,z*17.5],1);q/=np.linalg.norm(q,axis=1,keepdims=True)+1e-6;az=np.arctan2(q[:,1]*z,q[:,0])
        fd=1+.30*np.sin(az*3+z*.8+Q[:,1]*.03)+.16*np.sin(az*7+z*2);k=k*fd*np.where(np.abs(Q[:,2])<7,.75,1);Q[:,0]+=q[:,0]*k;Q[:,2]+=q[:,1]*k
        hw=np.clip(.6*ss(-14,yc,Q[:,1]),0,1)*(1-.8*ss(.8,2.,np.abs(az)));W*=(1-hw)[:,None];W[:,BI['cufL']]+=hw*(z<0);W[:,BI['cufR']]+=hw*(z>=0)
    D=W[mh];o=np.argsort(-D,1)[:,:4];w=np.take_along_axis(D,o,1);w/=np.maximum(w.sum(1,keepdims=True),1e-9);qw=np.round(w*255).astype(int);qw[:,0]+=255-qw.sum(1)
    _m=c['part'];print('CRUZA',(((_m==4)&(c['p'][:,2]>0))|((_m==5)&(c['p'][:,2]<0))).sum(),((_m==4)&(c['p'][:,2]<0)).sum());e=dict(p=Q[mh],uv=c['uv'],si=o.astype('u1'),sw=qw.astype('u1'),f=f,d=np.zeros_like(p),we=mh);e['n']=norms(e['p'],f,mh);e=compact(e);e=clip(e,y1)
    e['p']=e['p']*[1,-1,1];e=clip(e,-y0);e['p']=e['p']*[1,-1,1];return renorm(e)
cos_=lambda a,b_:lambda P:a+(b_-a)*ss(12,-10,P[:,1])
PIE['short']=casca(15.5,-60,lambda P:1.1+1.5*ss(9,-6,P[:,1]),18,fl=5.0,yf=-56)
PIE['bermuda']=casca(14.5,-96,lambda P:1.2+1.9*ss(9,-8,P[:,1]),20,fl=4.6,yf=-92)
PIE['calca']=casca(14.5,-149,lambda P:1.2+2.3*ss(9,-8,P[:,1])-2.0*ss(-122,-136,P[:,1])+1.2*ss(-100,-124,P[:,1])*ss(-138,-128,P[:,1]),20)
PIE['sunga']=casca(13.,-52,lambda P:.75+0*P[:,1],3)
PIE['rash']=casca(101,-6,lambda P:.75+0*P[:,1],2,bra=True)
_t=compact(proxy('clothes-shoes02'));_t['p']=_t['p']*[1,-1,1];_t=clip(_t,142);_t['p']=_t['p']*[1,-1,1];PIE['tenis']=renorm(inflate(_t,.25));print('tenis',PIE['tenis']['p'].min(0),PIE['tenis']['p'].max(0))
for k,h in (('curto','short04'),('curto2','short02'),('black','afro01'),('rabo','ponytail01')): PIE[k]=compact(proxy('hair-'+h,head=False))
PIE['sobr']=compact(proxy('eyebrows-eyebrow001',head=True))
for k in('curto','curto2','black','rabo'):
    e=PIE[k]
    if k=='rabo': # rabo balança
        b_=ss(-14,-22,e['p'][:,0])*ss(140,128,e['p'][:,1]);sw=e['sw'].astype(int);si=e['si'].astype(int)
        for i in range(len(b_)): t=int(255*b_[i]);si[i]=[BI['tail'],BI['hea'],0,0];sw[i]=[t,255-t,0,0]
        e['si'],e['sw']=si.astype('u1'),sw.astype('u1')
    else: e['si']=np.tile(np.array([BI['hea'],0,0,0],'u1'),(len(e['p']),1));e['sw']=np.tile(np.array([255,0,0,0],'u1'),(len(e['p']),1))
# axila: alisa a malha e os pesos onde o braço encosta no tronco
def axila(e,it=22):
    we=e['we'] if 'we' in e else mh;n=we.max()+1;f=we[e['f']];ed=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);ed=np.unique(np.sort(ed,1),axis=0)
    p=np.zeros((n,3));p[we]=e['p'];Wd=np.zeros((n,len(BN)));tmp=np.zeros((len(we),len(BN)))
    for k in range(4): np.add.at(tmp,(np.arange(len(we)),e['si'][:,k].astype(int)),e['sw'][:,k].astype(float)/255)
    Wd[we]=tmp;m=np.zeros(n)
    for z in(-1,1): m=np.maximum(m,ss(24,11,np.linalg.norm((p-np.array([1.,66,z*28]))*[.8,.75,1],axis=1)))
    m2=np.zeros(n)
    for z in(-1,1): m2=np.maximum(m2,ss(27,12,np.linalg.norm((p-np.array([0.,99,z*25]))*[.8,1,1],axis=1)))
    m2=np.maximum(m2,m)
    dg=np.bincount(ed.ravel(),minlength=n)[:,None]+1e-9
    for _ in range(it):
        for X,kk in((p,.4),(Wd,.7)):
            a=np.zeros_like(X);np.add.at(a,ed[:,0],X[ed[:,1]]);np.add.at(a,ed[:,1],X[ed[:,0]]);X+=(a/dg-X)*((m2 if X is Wd else m)*kk)[:,None]
    e['p']=p[we];D=Wd[we];o=np.argsort(-D,1)[:,:4];w=np.take_along_axis(D,o,1);w/=w.sum(1,keepdims=True);q=np.round(w*255).astype(int);q[:,0]+=255-q.sum(1);e['si'],e['sw']=o.astype('u1'),q.astype('u1');e['n']=norms(e['p'],e['f'],we)
for k in('corpo','camisa','longa'): axila(PIE[k])
# máscara do corpo escondido
def hid(id_):
    m=[p for p in M['proxies'] if p['id']==id_ and p['kind']=='clothes'][0];h=np.zeros(N,bool)
    for a,b_ in m['deleteVerts']: h[a:b_+1]=1
    return h[mh]
c=PIE['corpo'];y=c['p'][:,1];arm=(c['part']==2)|(c['part']==3);H6,H2,HS=hid('male_casualsuit06'),hid('male_casualsuit02'),hid('shoes02')
top=(y>2)|arm;bits=np.zeros(len(y),int)
az=np.abs(c['p'][:,2]);yw=np.where(c['p'][:,0]<-2,14,9.)
for i,q in enumerate([(H6&top)|(arm&(y>60))|(~arm&(y>2)&(y<80)),(H2&top)|(arm&(y>-8)&(c['reg']!=6))|(~arm&(y>2)&(y<80)),~arm&(y<yw)&((H6|H2)|(y>-40)),~arm&(y<yw)&(y>-78),~arm&(y<yw)&(y>-38),HS,~arm&(y>-2)&((y<48)|((az<23)&(y<73)))]): bits|=(q.astype(int)<<i);print(i,q.sum(),y[q].min(),y[q].max())
c['reg']=c['reg'].astype(int);c['hid']=bits
# tira o interior do corpo (língua, olhos etc. não estão); tabela da cabeça por raio
V,Fh=c['p'],c['f'];hs=(c['part']==0);ff=Fh[hs[Fh].all(1)];tri=V[ff]
def ray(a,yy):
    o=np.array([0,yy,0.]);d=np.array([np.cos(a),0,np.sin(a)]);e1=tri[:,1]-tri[:,0];e2=tri[:,2]-tri[:,0];h=np.cross(d,e2);det=(e1*h).sum(1);ok=np.abs(det)>1e-9;f=np.where(ok,1/np.where(ok,det,1),0);s_=o-tri[:,0];u=f*(s_*h).sum(1);q=np.cross(s_,e1);v=f*(q@d);t=f*(e2*q).sum(1);g=ok&(u>=-1e-6)&(v>=-1e-6)&(u+v<=1+1e-6)&(t>0);return t[g].max() if g.any() else 0
YS=np.arange(102,156,1.5);AZ=np.arange(0,181,6);tab=np.array([[ray(np.radians(a),y_) for a in AZ] for y_ in YS])
for i,y_ in enumerate(YS): # sem orelhas
    if y_<140:
        a,b_=np.where(AZ==78)[0][0],np.where(AZ==126)[0][0]
        lim=np.interp(AZ[a:b_+1],[78,126],[tab[i,a],tab[i,b_]]);tab[i,a:b_+1]=np.minimum(tab[i,a:b_+1],lim+1.2)
print(np.round(tab[::4,::3],1))
ft=Fh[(c['part'][Fh]==1).all(1)|((c['part'][Fh]<2).all(1)&(V[Fh][:,:,1]<112).all(1))];tri=V[ft]-[4,0,0];YT=np.arange(30,112,3.);AT=np.arange(0,181,10);tt=np.array([[ray(np.radians(a),y_) for a in AT] for y_ in YT]);print(np.round(tt[::3,::3],1))
# grava
idx={};buf=bytearray()
def put(a):
    while len(buf)%4: buf.append(0)
    o=len(buf);buf.extend(a.tobytes());return o
for k,e in PIE.items():
    q=dict(n=len(e['p']),t=len(e['f']));q['p']=put(np.round(e['p']*128).clip(-32767,32767).astype('<i2'));q['N']=put(np.round(e['n']*127).astype('i1'));q['u']=put(np.round(np.clip(e['uv'],0,1)*65535).astype('<u2'));q['i']=put(e['si'].astype('u1'));q['w']=put(e['sw'].astype('u1'));q['f']=put(e['f'].astype('<u2'))
    dm=np.abs(e['d']).max();
    if k in('corpo','curto','curto2','black','rabo','sobr'): q['ds']=float(dm/127);q['d']=put(np.round(e['d']/dm*127).astype('i1'))
    if k=='corpo': q['a']=put(np.stack([e['part'],e['reg'],e['hid']],1).astype('u1'))
    idx[k]=q;print(k,q['n'],q['t'],round(float(dm),2))
idx['cab']=dict(y0=102,dy=1.5,da=6,nr=len(YS),nc=len(AZ),r=np.round(tab,2).ravel().tolist())
idx['tor']=dict(y0=30,dy=3,da=10,nr=len(YT),nc=len(AT),r=np.round(tt,2).ravel().tolist())
j=json.dumps(idx,separators=(',',':')).encode();j+=b' '*((4-len(j)%4)%4)
out=b'BDB1'+struct.pack('<I',len(j))+j+bytes(buf);open('corpo.bin','wb').write(out);print(len(out),len(gzip.compress(out)))
