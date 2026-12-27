import glob
import numpy as np, scipy.signal as sg, json, subprocess, scipy.io.wavfile as wf
R=44100; rg=np.random.default_rng(7)
def n(d): return int(d*R)
def T(d): return np.arange(n(d))/R
def nz(d,col=0):
    x=rg.standard_normal(n(d))
    if col: X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/R); f[0]=f[1]; x=np.fft.irfft(X/f**(col/2),len(x))
    return x/np.max(np.abs(x))
def bp(x,a,b,o=2): return sg.sosfilt(sg.butter(o,[a,b],'band',fs=R,output='sos'),x)
def lp(x,a,o=2): return sg.sosfilt(sg.butter(o,a,'low',fs=R,output='sos'),x)
def hp(x,a,o=2): return sg.sosfilt(sg.butter(o,a,'high',fs=R,output='sos'),x)
def ex(d,tau,at=.0008): t=T(d); return np.minimum(1,t/at)*np.exp(-t/tau)
def norm(x,p=1): return x/(np.max(np.abs(x))+1e-9)*p
def sat(x,g): return np.tanh(x*g)/np.tanh(g)
def mix(*ls):
    L=max(len(x)+n(o) for x,o,g in ls); y=np.zeros(L)
    for x,o,g in ls: y[n(o):n(o)+len(x)]+=x*g
    return y
def thump(f0,f1,d,tau,drop=.03): t=T(d); f=f1+(f0-f1)*np.exp(-t/drop); return np.sin(2*np.pi*np.cumsum(f)/R)*ex(d,tau,.0015)
def room(x,wet=.12,size=.25):
    ir=nz(size*2)*np.exp(-T(size*2)/(size*.33)); ir=lp(hp(ir,250),5200); ir[:n(.006)]*=.2
    w=sg.fftconvolve(x,ir)[:len(x)+n(size)]; return mix((x,0,1),(norm(w,np.max(np.abs(x))),.004,wet))
def fade(x,d=.02): k=n(d); x=x.copy(); x[-k:]*=np.linspace(1,0,k); return x
S={}
def j(a,b): return float(rg.uniform(a,b))
# --- golpes: grave (corpo) + pancada média (carne) + estalo (pele) + pano
def hit(low,lowT,flesh,fT,slap,sT,crack=0,cloth=.12,g=2.2):
    a=thump(low*j(1.8,2.3),low*j(.92,1.08),.42,lowT); f0=j(.9,1.12)
    b=bp(nz(.3,.6),180*f0,900*f0)*ex(.3,fT); b2=bp(nz(.2),520*f0,1500*f0)*ex(.2,fT*.45); c=bp(nz(.12),1700*f0,5200*f0)*ex(.12,sT,.0004); cl=bp(nz(.25),900,4200)*ex(.25,.05,.012)
    ls=[(norm(a),0,1),(norm(b),.001,flesh*1.25),(norm(b2),.002,flesh*.85),(norm(c),0,slap),(norm(cl),.012,cloth)]
    if crack: ls.append((bones(.12),.006,crack))
    return fade(norm(room(sat(mix(*ls),g),.1)))
def bones(d):
    y=np.zeros(n(d+.08)); t=0.
    while t<d:
        f=j(900,3400); k=n(.03); q=np.sin(2*np.pi*f*T(.03))*ex(.03,j(.002,.006),.0002)+.6*nz(.03)*ex(.03,.0012,.0001); i=n(t); y[i:i+k]+=q[:len(y[i:i+k])]*j(.35,1); t+=float(rg.exponential(.012))
    return norm(hp(y,500))
for i in range(4): S[f'cara{i}']=hit(j(88,112),.055,.62,.03,.5,.011)
for i in range(4): S[f'caraF{i}']=hit(j(56,68),.12,.8,.05,.62,.014,crack=.2,g=3)
for i in range(3): S[f'corpo{i}']=hit(j(70,86),.075,.66,.045,.16,.012,cloth=.24)
for i in range(3): S[f'corpoF{i}']=hit(j(46,56),.15,.85,.075,.2,.014,cloth=.3,g=3)
for i in range(3): S[f'perna{i}']=hit(j(80,100),.06,.6,.03,.95,.018,cloth=.3,g=2.6)
def blk():
    a=thump(j(150,190),j(92,110),.22,.035); b=bp(nz(.18,.4),260,1100)*ex(.18,.022); c=bp(nz(.16),1200,3600)*ex(.16,.02,.003); return fade(norm(room(sat(mix((norm(a),0,.9),(norm(b),0,.8),(norm(c),.002,.3)),1.8),.08)))
for i in range(3): S[f'bloq{i}']=blk()
S['parry']=fade(norm(room(mix((blk(),0,.8),(norm(sum(np.sin(2*np.pi*f*T(.5))*ex(.5,.09*1200/f)*a for f,a in[(1180,1),(1873,.6),(2790,.4),(4110,.2)])),.002,.2),(norm(bp(nz(.3),1500,7000)*ex(.3,.07,.03)),.02,.2)),.2)))
for i in range(2): S[f'osso{i}']=fade(norm(room(mix((bones(.16),0,.9),(norm(thump(130,55,.3,.08)),.01,.8),(norm(bp(nz(.25,.5),200,900)*ex(.25,.05)),.015,.6),(bones(.1),.11,.35)),.12)))
# --- vento do golpe
def vento(d,f0,f1,br,p):
    t=T(d)/d; env=np.power(t,2.2)*np.power(1-t,1.3); env/=env.max(); x=nz(d,.3); y=np.zeros(len(x)); st=n(.004); f=f0+(f1-f0)*np.sin(np.pi*np.minimum(1,t*1.15)); z1=z2=0.
    for i in range(len(x)):
        w=2*np.sin(np.pi*min(f[i],9000)/R); hi=x[i]-z2-br*z1; z1+=w*hi; z2+=w*z1; y[i]=z1
    return norm(hp(y*env,120),p)
for i in range(3): S[f'vento{i}']=vento(j(.17,.21),380,j(1500,1900),.7,.5)
for i in range(3): S[f'ventoF{i}']=vento(j(.28,.33),200,j(900,1200),.55,.8)
for i in range(2): S[f'ventoC{i}']=mix((vento(.34,150,j(700,900),.5,.85),0,1),(norm(bp(nz(.3),1200,4500)*np.sin(np.pi*T(.3)/.3)**2),.03,.16))
# --- pano, pés, queda
for i in range(3): d=j(.14,.2); S[f'pano{i}']=norm(bp(nz(d,.2),700,5200)*np.sin(np.pi*T(d)/d)**2*(1+.6*lp(nz(d),60)),.35)
def pe(wet):
    a=thump(j(130,160),j(70,85),.14,.02); b=bp(nz(.12),350,2600)*ex(.12,.018,.002); c=bp(nz(.16),1800,6500)*ex(.16,.035,.014); ls=[(norm(a),0,.7),(norm(b),0,.4),(norm(c),.012,.12)]
    if wet: ls.append((norm(bp(nz(.2),2200,8000)*ex(.2,.045,.01)*(1+lp(nz(.2),140)*2)),.006,.42))
    return fade(norm(mix(*ls),.6))
for i in range(4): S[f'pe{i}']=pe(0)
for i in range(4): S[f'peM{i}']=pe(1)
def queda():
    return fade(norm(room(sat(mix((norm(thump(95,38,.6,.16,.05)),0,1),(norm(bp(nz(.35,.7),120,700)*ex(.35,.075)),.002,.9),(norm(bp(nz(.3),900,4500)*ex(.3,.05,.004)),.004,.3),(norm(thump(120,60,.3,.05)),.105,.45),(norm(bp(nz(.2,.5),200,1200)*ex(.2,.035)),.107,.35),(norm(thump(140,75,.2,.03)),.19,.22),(norm(bp(nz(.3),1000,5000)*np.sin(np.pi*T(.3)/.3)**2),.2,.1)),2.6),.16)))
for i in range(2): S[f'queda{i}']=queda()
S['joelho']=fade(norm(room(sat(mix((norm(thump(140,62,.25,.05)),0,1),(norm(bp(nz(.15,.5),250,1400)*ex(.15,.02)),0,.6)),2),.1),.8))
for i in range(2): d=.55; S[f'arrasto{i}']=norm(bp(nz(d,.3),500,3800)*np.sin(np.pi*T(d)/d)**1.5*(1+1.5*np.maximum(0,lp(nz(d),18)*3)),.35)
# --- respiração (sopro com formantes, sem voz)
def sopro(d,fs,at,p,br=.25):
    t=T(d); e=np.minimum(1,t/at)*np.exp(-np.maximum(0,t-at)/(d*.32)); x=nz(d,.2); y=sum(norm(bp(x,f*(1-br),f*(1+br)))*g for f,g in fs); return fade(norm(y*e,p))
for i in range(4): k=j(.93,1.08); S[f'sopro{i}']=sopro(j(.16,.22),[(2600*k,.6),(4800*k,1),(1300*k,.35)],.012,.4)
for i in range(3): k=j(.9,1.1); S[f'dor{i}']=norm(mix((sopro(j(.24,.32),[(620*k,1),(1150*k,.8),(2500*k,.4)],.02,1),0,1),(norm(lp(sg.sawtooth(2*np.pi*np.cumsum(np.linspace(128*k,84*k,n(.2))*(1+.03*lp(nz(.2),40)))/R),900)*np.sin(np.pi*T(.2)/.2)**.8),.004,.42)),.55)
S['folego']=norm(mix((sopro(.5,[(900,.8),(1700,1),(3000,.4)],.22,.6),0,1),(sopro(.6,[(600,1),(1250,.8),(2600,.3)],.1,.8),.62,1)),.35)
# --- objetos
def madeira():
    y=[(norm(thump(210,95,.25,.04)),0,.8),(norm(bp(nz(.2),400,3000)*ex(.2,.03)),0,.8)]
    for _ in range(11): f=j(240,1150); t=T(.12); y.append((norm(sum(np.sin(2*np.pi*f*m*t)*ex(.12,.022/m**.5)/m for m in(1,2.71,4.2))),j(.02,.55)**1.3,j(.12,.5)))
    return fade(norm(room(mix(*y),.15)))
def vidro():
    y=[(norm(hp(nz(.12),2500)*ex(.12,.014)),0,.8),(norm(thump(300,160,.1,.02)),0,.3)]
    for _ in range(38): f=j(2300,9500); d=j(.05,.22); y.append((norm(np.sin(2*np.pi*f*T(d))*ex(d,d*.22)+.5*np.sin(2*np.pi*f*1.51*T(d))*ex(d,d*.15)),float(rg.exponential(.13)),j(.04,.26)))
    return fade(norm(room(mix(*y),.16),.8))
for i in range(2): S[f'madeira{i}']=madeira(); S[f'vidro{i}']=vidro()
# --- letreiros e interface
S['forte']=norm(mix((norm(np.sin(2*np.pi*np.cumsum(np.linspace(90,210,n(.28)))/R)*np.linspace(0,1,n(.28))**2),0,.5),(norm(bp(nz(.28),500,2400)*np.linspace(0,1,n(.28))**3),0,.5)),.45)
S['nocaute']=fade(norm(room(sat(mix((norm(thump(110,31,1.5,.5,.08)),0,1),(norm(bp(nz(.6,.8),90,900)*ex(.6,.14)),0,.7),(norm(bp(nz(1.2,.3),300,5000)*ex(1.2,.32,.004)),0,.18),(norm(sum(np.sin(2*np.pi*f*T(1.4)+j(0,6))*ex(1.4,.5) for f in(55,82.4,110,116.5))),.01,.35)),2.2),.3,.7)),.2)
S['vs']=fade(norm(room(sat(mix((vento(.32,180,1500,.5,.6),0,1),(norm(thump(150,42,.9,.26)),.3,1),(norm(sum(np.sin(2*np.pi*f*T(1.1))*ex(1.1,.3*300/f**.9*2) for f in(233,349,587,911,1433))),.3,.32),(norm(bp(nz(.5),400,6000)*ex(.5,.07)),.3,.35)),1.8),.3,.6)),.15)
def gongo():
    t=T(2.2); y=sum(a*np.sin(2*np.pi*f*t+j(0,6))*np.exp(-t/d) for f,a,d in[(622,1,.9),(626,.6,.9),(1244,.55,.6),(1688,.5,.45),(2360,.35,.3),(3110,.25,.2),(4300,.16,.12)]); return norm(mix((y*np.minimum(1,t/.0006),0,1),(norm(hp(nz(.05),2000)*ex(.05,.006)),0,.5)))
S['gongo']=fade(norm(room(mix((gongo(),0,1),(gongo(),.24,.9)),.2,.6),.8),.3)
S['uiMove']=norm(mix((norm(np.sin(2*np.pi*1450*T(.05))*ex(.05,.007)),0,.6),(norm(bp(nz(.03),2500,7000)*ex(.03,.003)),0,.5)),.35)
S['uiOk']=norm(room(mix((norm(thump(320,140,.16,.03)),0,.8),(norm(bp(nz(.1),900,4500)*ex(.1,.012)),0,.5),(norm(np.sin(2*np.pi*880*T(.2))*ex(.2,.035)),.012,.25)),.1),.55)
S['uiVolta']=norm(mix((norm(thump(210,95,.14,.03)),0,.8),(norm(bp(nz(.06),500,2200)*ex(.06,.01)),0,.4)),.45)
S['uiLuta']=fade(norm(room(sat(mix((norm(thump(130,40,.8,.22)),0,1),(norm(bp(nz(.4),300,4500)*ex(.4,.05)),0,.6),(vento(.3,250,2200,.6,.5),.02,.6)),2),.25,.5)),.1)
S['vitoria']=fade(norm(room(mix(*[(norm(sum(lp(sg.sawtooth(2*np.pi*f*q*T(d)),1800)*np.minimum(1,T(d)/.012)*np.exp(-T(d)/(d*.6)) for q in(.997,1,1.004) for f in ch)),o,g) for ch,o,d,g in[((146.8,220,293.7),0,.28,.7),((146.8,220,349.2),.3,.28,.75),((174.6,261.6,440),.6,1.3,1)]],(norm(thump(120,45,.6,.2)),0,.8),(norm(thump(120,40,.9,.3)),.6,1)),.3,.7)),.3)
S['derrota']=fade(norm(room(mix(*[(norm(sum(lp(sg.sawtooth(2*np.pi*f*q*T(d)),900)*np.minimum(1,T(d)/.03)*np.exp(-T(d)/(d*.6)) for q in(.996,1,1.005) for f in ch)),o,g) for ch,o,d,g in[((146.8,174.6,220),0,.6,.8),((116.5,146.8,174.6),.6,1.4,1)]],(norm(thump(100,36,1,.35)),.6,1)),.3,.7)),.3)
S['coracao']=norm(mix((norm(thump(70,42,.25,.06)),0,1),(norm(thump(62,38,.25,.05)),.2,.7)),.8)
# ================= sons gravados (Kenney Impact Sounds e pacote de 150 efeitos, CC0) por cima dos sintetizados =================
K='/home/claude/mat/ken/Audio/';Z='/home/claude/mat/comb/'
def arq(f,rate=1.,at=.006):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(int(R/rate)),'-f','f32le','-'],capture_output=True).stdout,'<f4').astype(float)
    p=np.abs(x).argmax();e=np.maximum.accumulate(np.abs(x))/np.abs(x).max();a=max(int(np.argmax(e>.12)),p-n(.014));x=x[a:].copy();k=n(.0015);x[:k]*=np.linspace(0,1,k);return norm(x)
kk=lambda nm,i,r=1.: arq(f'{K}{nm}_{i%5:03d}.ogg',r)
def grav(*ls,g=1.7,wet=.1):
    m=norm(mix(*ls)); q=norm(bp(m,380,4200)); w=np.sqrt((m[:n(.08)]**2).mean()/((q[:n(.08)]**2).mean()+1e-9)); return fade(norm(room(sat(norm(hp(m,48)+q*min(w,1.6)*.62),g),wet)))
for i in range(4): S[f'cara{i}']=grav((kk('impactPunch_medium',i,j(.98,1.1)),0,1),(S[f'cara{i}'],0,.6),(hp(kk('impactPlank_medium',i,1.25),500),.001,.22))
for i in range(4): S[f'caraF{i}']=grav((kk('impactPunch_heavy',i,j(.94,1.04)),0,1),(kk('impactPunch_medium',i+1,.9),.002,.6),(S[f'caraF{i}'],0,.6),(hp(kk('impactWood_heavy',i,1.1),700),.003,.3),(hp(kk('impactMining',i,.9),900),.004,.16),g=2.3,wet=.16)
for i in range(3): S[f'corpo{i}']=grav((kk('impactSoft_medium',i,.95),0,.8),(lp(kk('impactPunch_medium',i+2,.92),1500),0,.9),(S[f'corpo{i}'],0,.55))
for i in range(3): S[f'corpoF{i}']=grav((kk('impactSoft_heavy',i,.95),0,.8),(kk('impactPunch_heavy',i+2,.86),0,1),(S[f'corpoF{i}'],0,.6),g=2.3,wet=.15)
for i in range(3): S[f'perna{i}']=grav((kk('impactPunch_medium',i,1.18),0,.9),(kk('impactGeneric_light',i,1.),0,.4),(S[f'perna{i}'],0,.75))
for i in range(3): S[f'bloq{i}']=grav((kk('impactPunch_medium',i+1,1.3),0,.7),(kk('impactGeneric_light',i+1,.85),0,.5),(S[f'bloq{i}'],0,.5))
for i in range(2): S[f'queda{i}']=grav((kk('impactSoft_heavy',i+2,.8),0,1),(kk('impactPunch_heavy',i,.75),.004,.8),(S[f'queda{i}'],0,.7),(kk('impactGeneric_light',i,.8),.11,.35),g=2.2,wet=.2)
S['joelho']=grav((kk('impactSoft_medium',3,.9),0,1),(kk('impactPlank_medium',1,1.),0,.35),(S['joelho'],0,.5))*.85
for i in range(4): S[f'pe{i}']=fade(norm(mix((kk('footstep_wood',i),0,.8),(S[f'pe{i}'],0,.35)),.5)); S[f'peM{i}']=fade(norm(mix((kk('footstep_concrete',i),0,.8),(S[f'peM{i}'],0,.5)),.5))
for i in range(2): S[f'madeira{i}']=fade(norm(room(mix((kk('impactWood_heavy',i,.85),0,1),(kk('impactPlank_medium',i,.9),.05,.8),(kk('impactWood_medium',i+2,.9),.13,.6),(S[f'madeira{i}'],0,.5)),.15),.9)); S[f'vidro{i}']=fade(norm(room(mix((arq(glob.glob(Z+'03*/BreakGlass_0%d*'%(i+1))[0]),0,.9),(kk('impactGlass_heavy',i),0,.6),(kk('impactGlass_medium',i+2,1.1),.09,.4),(S[f'vidro{i}'],0,.45)),.15),.85))
# ---- uma faixa só, com um estalo de sincronia no começo
out=[np.zeros(n(.1))]; out[0][0:0]=0; sync=np.zeros(n(.2)); sync[n(.05):n(.05)+40]=.95*np.hanning(40); buf=[sync]; pos=len(sync); idx={}
for k,x in S.items():
    x=np.concatenate([x,np.zeros(n(.09))]); idx[k]=[round((pos-n(.05)-20)/R,4),round((len(x)-n(.09))/R,4)]; buf.append(x*.92); pos+=len(x)
sp=np.concatenate(buf); wf.write('golpes.wav',R,(sp*32000).astype(np.int16)); json.dump(idx,open('golpes.json','w'),separators=(',',':'))
