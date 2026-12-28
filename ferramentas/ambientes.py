# sons de fundo dos 10 cenários, sem chuva. saída: som/amb_*.mp3
import subprocess,sys
src=open('som_base.py').read(); exec(src[:src.index("S={}")]); exec("def j(a,b): return float(rg.uniform(a,b))"); exec(src[src.index("def loop("):src.index("LA=12")]); LA=12
rg=np.random.default_rng(21)
def poe(y,q,t,g):
    i=n(t); q=q[:max(0,len(y)-i)]; y[i:i+len(q)]+=q*g
def ronco(d,f=150): return norm(lp(nz(d,1.7),f))
def grilos(d,g=.05,f0=4300):
    y=np.zeros(n(d))
    for k in range(3):
        f=f0*j(.88,1.12); per=j(.55,.9); t=j(0,per)
        while t<d-.3:
            for p in range(3): poe(y,np.sin(2*np.pi*f*T(.022))*np.hanning(n(.022)),t+p*.034,g*(.4+.6/(k+1)))
            t+=per*j(.96,1.05)
    return y
def carro(d=3.4,f=420): t=T(d); return norm(lp(nz(d,1.3),f))*np.exp(-((t-d/2)/(d*.19))**2)
def zumb(d,f=120): t=T(d); return np.sin(2*np.pi*f*t)+.35*np.sin(4*np.pi*f*t)+.12*np.sin(6*np.pi*f*t)
def rua(d):
    y=ronco(d)*.34+grilos(d,.035)
    for t in(1.2,7.1): poe(y,carro(),t,j(.16,.24))
    return y
def quadra(d):
    y=ronco(d,200)*.22+zumb(d)*.02+grilos(d,.05); poe(y,carro(4),4,.1); return y
def praia(d): # ondas graves e lentas
    y=ronco(d,130)*.16; w=norm(lp(nz(d,1.5),520)); t=T(d); return y+w*(.08+.42*np.maximum(0,np.sin(2*np.pi*t/6-1))**2)
def feira(d):
    v=norm(bp(nz(d,.6),280,1500)*np.maximum(0,lp(nz(d),4)*30)); y=ronco(d,240)*.18+lp(v,1200)*.13
    for _ in range(9):
        f=j(2500,3800); t0=j(0,d-1)
        for k in range(int(j(2,5))): t=T(.09); poe(y,np.sin(2*np.pi*np.cumsum(f*(1+.18*np.sin(np.pi*t/.09)))/R)*np.hanning(len(t)),t0+k*.13,j(.015,.04))
    return y
def metro(d):
    y=ronco(d,95)*.5+zumb(d,60)*.03; t=T(5); r=norm(lp(nz(5,1.6),210))*np.exp(-((t-2.5)/1.1)**2); poe(y,r,4,.5)
    for k in range(6): poe(y,thump(120,60,.2,.05),5+k*.31,.1); poe(y,thump(120,60,.2,.05),5.11+k*.31,.07)
    return y
def academia(d):
    y=ronco(d,170)*.16; t=.5
    while t<d-1: poe(y,room(lp(thump(150,58,.35,.09)+.3*bp(nz(.35),200,700)*ex(.35,.04),600),.5,.8),t,j(.12,.3)); t+=j(.45,1.7)
    for k in range(26): poe(y,lp(bp(nz(.06),300,1100)*ex(.06,.012),900),6+k*.115,.1)
    return y
def posto(d):
    y=ronco(d,140)*.24+zumb(d)*.035+grilos(d,.04,3900); poe(y,carro(5,300),1.5,.3); poe(y,carro(4,380),7.5,.18); return y
def ferro(d):
    w=norm(bp(nz(d,1.2),110,420)*(1+lp(nz(d),.3)*7)); y=w*.24+ronco(d,120)*.2
    for _ in range(4):
        f=j(240,420); t=T(1.3); poe(y,room(sum(np.sin(2*np.pi*f*q*(1+.03*np.sin(2*np.pi*j(1,2)*t))*t)*g for q,g in((1,1),(2.76,.5),(5.4,.2)))*np.hanning(len(t)),.6,1),j(0,d-2.5),j(.015,.035))
    return y
fs=dict(rua=rua,quadra=quadra,praia=praia,feira=feira,metro=metro,academia=academia,posto=posto,ferro=ferro)
for nm,f in fs.items():
    x=loop(f(LA+2),LA); x=x/np.sqrt(np.mean(x**2))*.125; x=np.tanh(x*1.2)/1.2; x=np.concatenate([x[-n(.2):],x,x[:n(.2)]]); wf.write(f'/tmp/amb_{nm}.wav',R,(np.clip(x,-1,1)*32000).astype(np.int16))
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'/tmp/amb_{nm}.wav','-ac','1','-b:a','56k',f'/home/claude/bdb/som/amb_{nm}.mp3'],check=True)
def med(p):
    subprocess.run(['ffmpeg','-v','error','-y','-i',p,'-ac','1','-ar','44100','/tmp/m.wav'],check=True); r,x=wf.read('/tmp/m.wav'); x=x/32768; X=np.abs(np.fft.rfft(x))**2; f=np.fft.rfftfreq(len(x),1/r); return round(float(np.sqrt(np.mean(x**2))),3), round(float(X[f>1500].sum()/X.sum()*100),2)
subprocess.run('cp /home/claude/bom-de-briga/BDB/prototipo-1/som/amb_rua.mp3 /tmp/old_rua.mp3; cp /home/claude/bom-de-briga/BDB/prototipo-1/som/amb_quadra.mp3 /tmp/old_q.mp3',shell=True)
for p in ['/tmp/old_rua.mp3','/tmp/old_q.mp3']+[f'/home/claude/bdb/som/amb_{k}.mp3' for k in list(fs)+['bar','laje']]: print(p.split('/')[-1],med(p))
