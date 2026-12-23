"""Trilha original do manifesto (120 BPM, 36 s): caminhada cresce até 11,5 s, silêncio, virada em 12 s, final em 32 s. Tudo sintetizado."""
import os, numpy as np, soundfile as sf
SR=48000; D=36; N=D*SR; rng=np.random.default_rng(3); B=.5
def tt(d): return np.arange(int(d*SR))/SR
def fil(x,lo=None,hi=None):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); g=np.ones_like(f)
    if lo: g*=1/np.sqrt(1+(lo/np.maximum(f,1))**6)
    if hi: g*=1/np.sqrt(1+(f/hi)**6)
    return np.fft.irfft(X*g,len(x))
def env(d,a,r): t=tt(d); return np.minimum(t/a,1)*np.exp(-t/r)
def serra(f,d): t=tt(d); return sum(np.sin(2*np.pi*f*h*t+h)/h for h in range(1,int(min(40,9000/f))+1))*.6
drums=np.zeros((N,2)); mus=np.zeros((N,2)); sub=np.zeros((N,2)); fx=np.zeros((N,2))
def por(b,x,t,g=1.,pan=0.):
    i=int(round(t*SR)); x=x[:max(0,N-i)]
    if i<0: x=x[-i:]; i=0
    b[i:i+len(x),0]+=x*g*np.sqrt((1-pan)/2)*1.414; b[i:i+len(x),1]+=x*g*np.sqrt((1+pan)/2)*1.414
t=tt(.42); kick=np.sin(2*np.pi*(48*t+ (150-48)*.028*(1-np.exp(-t/.028))))*np.exp(-t/.13)+.25*fil(rng.normal(size=len(t)),2500)*np.exp(-t/.004)
kick=np.tanh(kick*1.7)
t=tt(.3); palma=fil(rng.normal(size=len(t)),900,7500)*(np.exp(-t/.075)+.7*np.exp(-np.abs(t-.012)/.003)+.7*np.exp(-np.abs(t-.024)/.003))*.5
def hat(d,r): return fil(rng.normal(size=int(d*SR)),7500)*env(d,.0008,r)
passo_=fil(rng.normal(size=int(.12*SR)),90,900)*env(.12,.001,.018)*2.2+np.sin(2*np.pi*82*tt(.12))*env(.12,.001,.03)*.7
def impacto(d=2.2):
    t=tt(d); return np.tanh((np.sin(2*np.pi*(38*t+3.2*(1-np.exp(-t/.05))))*np.exp(-t/.55)*1.5+fil(rng.normal(size=len(t)),60,2600)*np.exp(-t/.28)*.7))
def subida(d):
    t=tt(d); x=t/d; n=rng.normal(size=len(t)); return (fil(n,1200,5000)*x**2+fil(n,4000)*x**3.2)*.7
def vento(d=.3): t=tt(d); return fil(rng.normal(size=len(t)),500,4800)*np.sin(np.pi*t/d)**2
AC=[[57,60,64,69],[53,57,60,65],[48,55,60,64],[55,59,62,67]]; hz=lambda m:440*2**((m-69)/12)
def acorde(ns,d,r,corte): x=sum(serra(hz(n)*(1+c),d) for n in ns for c in(-.004,.004))/len(ns); return fil(x,120,corte)*env(d,.004,r)
# 1) caminhada
for i in range(23): por(drums,passo_,i*B,.62,.25*(-1)**i)
for b in range(6):
    m=[45,41,48,43][b%4]
    for s in range(8): 
        tm=b*2+s*.25
        if tm<11.5: por(mus,fil(serra(hz(m-0),.24),40,260+130*b)*env(.24,.004,.1),tm,.30+.035*b)
    por(mus,acorde([n for n in AC[b%4]],2,1.4,500+320*b),b*2,.10+.025*b)
for i in range(46):
    if i*.25<11.5 and i>=12: por(drums,hat(.08,.018),i*.25,.10+.006*i*.5,.3*(-1)**i)
for i in range(8,23): por(drums,kick,i*B,.32+.02*i)
for i in range(24): 
    tm=10+i*.0625
    if tm<11.5: por(drums,palma,tm,.05+.011*i)
por(fx,subida(3.4),8.1,.42); FL=[2.5,4,5.5,7,7.5,7.75,9,9.5,10]
for a in FL: por(fx,vento(.22),a-.16,.35); por(drums,impacto(.5)[:int(.5*SR)]*env(.5,.001,.16),a,.62); por(mus,acorde([69,72,76],.4,.12,5200),a,.42); por(fx,vento(.16),a+.4,.14)
por(fx,subida(.5)[::1],11.5,.5)
# 2) virada: 12 a 32
for i in range(40):
    a=12+i*B
    if a not in (17.5,31.5): por(drums,kick,a,.92)
    if i%2: por(drums,palma,a,.62)
    por(drums,hat(.16,.05),a+.25,.34,.15)
    for s in(0,.125,.375): por(drums,hat(.05,.012),a+s,.11,-.3+.6*(s>.2))
for b in range(10):
    a=12+b*2; r=[45,41,36,43][b%4]; 
    for s,l in[(0,.2),(.375,.16),(.75,.2),(1,.2),(1.375,.16),(1.625,.14),(1.75,.2)]:
        x=np.tanh(fil(serra(hz(r),l+.06),35,620)*1.6)*env(l+.06,.004,.16); por(sub,x,a+s,.62); por(sub,np.sin(2*np.pi*hz(r)*tt(l+.06))*env(l+.06,.006,.2),a+s,.5)
    for s in(0,.375,.75,1.25,1.625): por(mus,acorde([n+12 for n in AC[b%4]],.5,.13,3800),a+s,.40,.35*(-1)**int(s*8))
    por(mus,acorde(AC[b%4],2,2.5,1500),a,.20)
    if b>=3:
        for s in range(16): por(mus,np.sin(2*np.pi*hz(AC[b%4][[0,2,3,1][s%4]]+24)*tt(.2))*env(.2,.002,.06),a+s*.125,.085,.5*np.sin(s))
for a in(12,18,22,26,32): por(fx,impacto(),a,.85); por(fx,fil(rng.normal(size=int(2.4*SR)),5200)*env(2.4,.002,.6),a,.16)
for a in(17,21,25,29,31): por(fx,subida(1),a,.30)
for a in(13,14,15,21.5,25.5,29.5,30,30.5,31): por(fx,vento(.24),a-.17,.36); por(fx,impacto(.6)*env(.6,.001,.2),a,.4)
# toques das cenas
def tic(f=1500): return np.sin(2*np.pi*f*tt(.06))*env(.06,.0008,.012)+hat(.06,.006)*.5
for i in range(10): por(fx,tic(2100+90*(i%3)),18.3+i*.05,.11)
def sino(f): t=tt(.9); return (np.sin(2*np.pi*f*t)+.4*np.sin(2*np.pi*f*2.76*t)*np.exp(-t/.1))*np.exp(-t/.22)
por(fx,tic(900),20.5,.4); por(fx,sino(880),20.62,.16,-.3); por(fx,sino(1174.7),20.97,.16,.3)
for i in range(4): por(fx,tic(700+60*i),22.15+i*.12,.25); por(fx,sino(659*2**([0,3,7,12][i]/12)),24.5+i*.25,.11)
for i in range(4): por(fx,sino(587*2**([0,4,7,12][i]/12)),26.25+i*.383,.12)
# 3) final
por(drums,passo_*1.6+impacto(.5)[:len(passo_)]*.6,32.5,.8)
for a,ac in((32,AC[1]),(34,AC[2])): por(mus,fil(sum(serra(hz(n),2.6) for n in ac)/4,90,1900)*np.minimum(tt(2.6)/.03,1)*np.exp(-tt(2.6)/1.5),a,.34)
for i in range(8): por(mus,np.sin(2*np.pi*hz([65,69,72,77,72,76,79,84][i])*tt(.8))*env(.8,.003,.3),32+i*.25+.5,.10,.4*(-1)**i)
por(fx,tic(1000),33.4,.35); por(fx,sino(1046.5),33.45,.16)
# respiro com o bumbo + sala + master
duck=np.ones(N)
for i in range(40):
    a=int((12+i*B)*SR); n=int(.3*SR); duck[a:a+n]=np.minimum(duck[a:a+n],.25+.75*(np.arange(n)/n)**.7)
mus*=duck[:,None]; sub*=duck[:,None]
ir=np.stack([rng.normal(size=int(1.3*SR))*np.exp(-tt(1.3)/.3) for _ in(0,1)],1); ir/=np.sqrt((ir**2).sum(0)); L=2**int(np.ceil(np.log2(N+len(ir))))
sala=np.stack([np.fft.irfft(np.fft.rfft(mus[:,c]*.8+fx[:,c]*.5+drums[:,c]*.12,L)*np.fft.rfft(ir[:,c],L),L)[:N] for c in(0,1)],1)
mut=np.ones(N); a,b=int(11.62*SR),int(11.99*SR); mut[a:b]=np.linspace(1,.15,b-a)
m=(drums+mus+sub+fx+sala*.35)*mut[:,None]; m=np.tanh(m*.62)
f=int(1.1*SR); m[-f:]*=(np.linspace(1,0,f)**1.5)[:,None]; m/=np.abs(m).max()*1.05
sf.write("bruta.wav",m.astype("float32"),SR)
