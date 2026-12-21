"""Fra Frosta til Vera — original 20-bar cue for the 40-second Kirkereisen cut."""
from pathlib import Path
import base64, json, wave, subprocess
import numpy as np
here=Path(__file__).resolve().parent
ff=here/'node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe'
rate=48000
rng=np.random.default_rng(3490)
tau=2*np.pi
N=40*rate
music,fx,room=[np.zeros((2,N)) for _ in range(3)]
def axis(d):
    return np.arange(round(d*rate))/rate
def smooth(x):
    x=x.clip(0,1)
    return x*x*(3-2*x)
def send(at,a,gain,pan=0,bus=music,wet=0):
    i=int(at*rate); j=min(i+len(a),N)
    if i<0 or i>=j: return
    seg=a[:j-i]*gain
    for k,kpan in [(0,-1),(1,1)]:
        signal=seg*np.sqrt((1+kpan*pan)/2)
        bus[k,i:j]+=signal
        if wet:room[k,i:j]+=signal*wet
def freq(n):
    return 440*2**((n-69)/12)
def filterednoise(t,f=1):
    a=rng.standard_normal(len(t)+f)
    if f==1:return a[:-1]
    b=np.cumsum(a)
    return (b[f:]-b[:-f])/np.sqrt(f)
def string(at,n,gain=.1,pan=-.38,length=1.34,bright=.92):
    # Two detuned wire courses. The pick transient dies sooner on the upper partials.
    f=freq(n)
    t=axis(length)
    angle=t*tau*f+.009*np.sin(4*t)+.061*(1-np.exp(-70*t))
    a=np.zeros_like(t)
    for k in range(1,min(11,int(17400/f))):
        phase=angle*(k+.000059*k**3)
        harm=(np.sin(phase)+.62*np.sin(phase*1.0019+.4))
        a+=harm*(.81+.19*np.sin(k*1.82))*bright**(k-1)*k**(-1.1)*np.exp(-t*(2.7+.86*k))
    pick=filterednoise(t,6)
    a+=.092*np.exp(-108*t)*pick
    a*=smooth(t/.003)*smooth((length-t)/.079)
    send(at,a,gain,pan,wet=.28)
def low(at,n,d,g):
    t=axis(d+.14)
    a=tau*freq(n)*t+.3*(1-np.exp(-28*t))
    sig=np.sin(a)+.42*np.sin(2*a)+.21*np.sin(3*a+.7)+.12*np.sin(4*a+.8)*np.exp(-6*t)
    send(at,sig*smooth(t/.015)*np.exp(-t*1.47)*smooth((d+.14-t)/.21),g,-.04,wet=.07)
def bowed(at,n,d,gain,pan):
    t=axis(d+.54)
    a=t*tau*freq(n)
    b=np.zeros(len(t))
    for detune in (-.003,.001,.004):
        shift=rng.random()*tau
        phase=a*(1+detune)+.082*np.sin(t*tau*(4.5+rng.random())+shift)+shift
        b+=np.sin(phase)+.34*np.sin(2*phase)+.17*np.sin(3*phase)+.1*np.sin(4*phase)
    b*=smooth(t/.37)*smooth((d+.53-t)/.61)*(.92+.08*np.sin(5*t))
    send(at,b,gain*.46,pan,wet=.53)
def pipe(at,n,lenBeat,level):
    d=lenBeat*.5
    t=axis(d+.07)
    f=freq(n)
    v=smooth(t/.18)
    a=f*t*tau-.32*(1-np.exp(-80*t))+.25*v*np.sin(5.2*tau*t)+.015*np.sin(21*tau*t)
    air=filterednoise(t,11)
    sig=(np.sin(a)+.195*np.sin(2*a+.34)+.105*np.sin(3*a+.6)+.046*np.sin(4*a))*(1+.016*air)
    sig+=(.014+.092*np.exp(-39*t))*air
    sig*=smooth(t/.03)*smooth((d+.07-t)/.116)*(.95+.05*np.cos(5.2*tau*t))
    send(at,sig,level,.15,wet=.4)
def beat(at,gain,style):
    t=axis(.58)
    if style==0:
        # low frame drum
        a=tau*(60*t+1.94*(1-np.exp(-42*t)))
        x=(np.sin(a)+.25*np.sin(a*1.74))*np.exp(-11*t)+.1*filterednoise(t,18)*np.exp(-72*t)
    elif style==1:
        x=(np.sin(tau*187*t)+.48*np.sin(tau*276*t))*np.exp(-26*t)
        x+=.76*filterednoise(t,4)*np.exp(-24*t)+.46*filterednoise(t)*np.exp(-62*abs(t-.016))
    else:
        x=filterednoise(t)
        x=np.diff(x,prepend=0)*np.exp(-34*t)*.69
    send(at,x*smooth(t/.003),gain,.32 if style==2 else -.13,wet=.13)
def chime(at,f,g,d,pan=.0):
    t=axis(d)
    w=t*tau*f
    a=np.sin(w)+.26*np.sin(w*2.008)*np.exp(-5*t)+.09*np.sin(w*3.06)*np.exp(-11*t)
    send(at,a*smooth(t/.007)*np.exp(-t*6.45/d),g,pan,fx,.37)
def bell(at,f,g):
    for ratio,vol,d in [(.5,.47,3.7),(1,1,3.3),(1.19,.34,2.3),(1.5,.23,1.9),(2.003,.52,1.45),(2.75,.16,.5),(4.14,.085,.27)]:
        t=axis(d)
        a=np.sin(t*tau*ratio*f)+.32*np.sin(t*tau*(ratio*f+1.14))
        send(at,a*smooth(t/.009)*np.exp(-6.2*t/d),g*vol,.13,fx,.55)
# Root, open voicing, and melody. A bar lasts two seconds.
chords={'G':(31,[50,55,59,62,67]),'D':(38,[50,57,62,66,69]),'E':(40,[52,55,59,64,67]),
        'C':(36,[48,55,60,64,67]),'B':(35,[50,55,59,62,67]),'A':(33,[52,57,60,64,69])}
bars='G D E C G C D G B C A D E C D G C G D G'.split()
melodies=[
 [],[(2.5,62,.5),(3,66,.5),(3.5,69,.5)],
 [(0,71,1.4),(1.5,69,.5),(2,67,1),(3,64,.93)],
 [(0,67,1.4),(1.5,64,.5),(2,62,1.9)],
 [(0,62,.5),(.5,67,.5),(1,71,1.43),(2.5,69,.5),(3,67,1)],
 [(0,72,1.46),(1.5,71,.5),(2,69,1),(3,67,.9)],
 [(0,66,.92),(1,64,.44),(1.5,62,.5),(2,69,1.36),(3.5,66,.5)],
 [(0,67,1.5),(2,62,.5),(2.5,67,.5),(3,71,.92)],
 [(0,74,1.41),(1.5,71,.48),(2,69,.44),(2.5,67,.5),(3,62,.89)],
 [(0,64,.94),(1,67,.92),(2,72,1.64)],
 [(0,71,1),(1,69,1.84)],[],
 [],[(0,64,.92),(1,67,1.35)],[(2,62,.5),(2.5,66,.47),(3,69,.9)],
 [(0,71,1.37),(1.5,69,.5),(2,67,.99),(3,62,.51),(3.5,64,.5)],
 [(0,67,.92),(1,69,.5),(1.5,71,.48),(2,72,1.5),(3.5,71,.5)],
 [(0,74,1.39),(1.5,71,.47),(2,67,1.8)],
 [(0,69,1.46),(1.5,67,.46),(2,66,.93),(3,62,.88)],
 [(0,67,2.7)]]
for i,key in enumerate(bars):
    at=i*2
    root,notes=chords[key]
    level=[.65,.74,.88,.88,1,.98,1,.95,1,.95,.8,.63,.89,.63,.74,1,1,1,.95,.88][i]
    quiet=i in [0,1,10,11,13,14,19]
    for j in [0,2,3]:
        bowed(at,notes[j]-(12 if j==0 else 0),1.96,.037*level,[-.6,0,.21,.59][j])
    for b,n,d in melodies[i]:
        pipe(at+b*.5,n,d,.107*level)
        if i>=15 or i in [5,7]:
            string(at+b*.5+.015,n-12,.060*level,.41,length=1.17)
    low(at,root,1.48 if quiet else .7,.186*level)
    if i!=19:
        low(at+1.04,root+7,.56,.10*level)
    for j,k in enumerate([0,2,1,3,1,2,4,3]):
        if (i==19 and j>2) or (quiet and j in (3,5,7)): continue
        shift=.016 if j%2 else 0
        string(at+j/4+shift+rng.random()*.011,notes[k],(.137 if j%2==0 else .090)*level,-.36)
    if i==19:
        for j,n in enumerate(notes[2:]):string(at+.055*j,n+12,.069,.34,1.86)
    if not quiet:
        for b in [.5,1.5]:
            for j,n in enumerate(notes[1:4]):
                string(at+b+.019*j,n+.02,.067*level,.54,.295,.73)
    if i in [0,1,19]:continue
    for j in range(8):
        if quiet and j%2: continue
        beat(at+j*.25+.017*(j%2),(.027 if j%2 else .038)*level,2)
    if i not in [11,13]:
        for b in ([0] if quiet else [0,.765,1.0]):
            beat(at+b,(.213 if b==0 else .123)*level,0)
        for b in ([1.5] if quiet else [.51,1.516]):
            beat(at+b,.102*level,1)
    if i in [6,9,14,16]:
        beat(at+1.76,.11,0)

# Mix the same field recordings as in the game and recreate its Web Audio one-shots.
bank=json.loads((here.parent/'src/lyd.json').read_bytes())
mp3=base64.b64decode(bank['mp3'])
raw=subprocess.run([ff,'-hide_banner','-loglevel','error','-i','pipe:0','-f','f32le','-ar',str(rate),'-ac','1','pipe:1'],input=mp3,stdout=subprocess.PIPE,check=True)
audio=np.frombuffer(raw.stdout,dtype='<f4')
def clip(name,at,gain,pan=0,speed=1,sec=None,start=0,fade=.015,tail=.072):
    a,n=bank['clips'][name]
    a*=rate/bank['rate'];n*=rate/bank['rate']
    data=audio[int(a):int(a+n)]
    x=np.arange(rate*start,min(n,rate*(start+speed*sec)) if sec else n,speed)
    source=np.interp(x,np.arange(len(data)),data)
    dur=len(source)/rate
    t=axis(dur)
    rms=np.sqrt(np.mean(source**2))
    source=source/max(rms,.02)
    source*=smooth(t/fade)*smooth((dur-t)/tail)
    send(at,source,gain,pan,fx,.1)
clip('waves',0,.020,-.19,sec=5,fade=.27,tail=1.06)
clip('engine',0,.018,.38,sec=4.28,fade=.4,tail=.7)
clip('horn',.43,.033,.29,.93,tail=.27)
clip('grove',3.67,.011,-.28,sec=16.87,fade=.82,tail=1.28)
clip('grove',4,.006,.49,sec=15.8,start=14,fade=1,tail=1)
for at,n,g in [(4.15,11,.028),(16.04,8,.022),(28.95,4,.024)]:
    for j in range(n):
        clip(('grass' if at>28 else 'gravel')+str(j%4),at+.262*j,g,(-1)**j*.16,1+rng.uniform(-.07,.09))
for i,f in enumerate([1047,1568]):chime(5.03+.074*i,f,.115,.81)
bell(7.03,392,.093);bell(7.59,294,.071)
clip('bark',15.29,.039,-.24)
clip('bark',17.38,.029,.35,.91)
clip('mower',17.88,.027,.08,1.04,sec=2.29,fade=.29,tail=.27)
clip('brook',19.61,.023,-.21,.9,sec=5.68,fade=.62,tail=.57)
clip('cast',22.02,.039,.25)
clip('cast',23.62,.030,-.4,1.36)
clip('splash',24.62,.056,.2,1.1,sec=1.17,tail=.6)
for n,at in enumerate([26.01,26.78]):
    clip('gravel'+str(n),at,.054,-.12,1.84)
    for f,g,d in [(571,.07,.11),(1463,.09,.37),(2311,.045,.24),(3742,.026,.14)]:
        chime(at,f*(1+.018*np.sin(n*2.3)),g,d,.25)
clip('grove',26.68,.014,.11,start=18,sec=7.86,fade=.89,tail=1.7)
for i,f in enumerate([392,494,587]):chime(28.18+i*.11,f,.105,.57)
clip('bleat0',30.46,.054,.15,1.07)
for i,f in enumerate([659,988,1319,1568]):chime(31.35+i*.10,f,.061,.76)
clip('waves',33.08,.014,.23,sec=6.92,start=7.3,fade=1,tail=1.06)
bell(34.36,392,.073);bell(34.92,294,.057)
for i,f in enumerate([784,988,1175,1568]):chime(38.05+i*.082,f,.054,1.03)
# A short stereo room for the music, with a longer diffuse tail for the bells.
def ambience(x,k):
    dur=1.88
    t=axis(dur)
    impulse=filterednoise(t,3+k)*smooth((t-.025)/.06)*np.exp(-3.3*t)
    impulse*=.58/np.linalg.norm(impulse)
    for j,delay in enumerate([.031,.062,.117,.17,.26]):
        impulse[round((delay+.003*k)*rate)]+=.25/(1+j*.48)
    L=1<<(len(t)+N-1).bit_length()
    return np.fft.irfft(np.fft.rfft(impulse,L)*np.fft.rfft(x,L),L)[:N]
for k in [0,1]:
    music[k]+=ambience(room[k]*.7+room[1-k]*.3,k)
time=axis(40)
for start,end,g in [(0,2,.88),(7,8,.85),(15.13,15.71,.81),(22,24.97,.81),(25.77,27,.75),(30.23,31.37,.81)]:
    music*=1-(1-g)*smooth((time-start+.21)/.21)*smooth((end+.33-time)/.33)
mix=music+fx
mix*=smooth(time/.13)*smooth((40-time)/1.04)
mix=.923*np.tanh(mix*1.78)
with wave.open(str(here/'lydspor.wav'),'wb') as w:
    w.setparams((2,2,rate,0,'NONE','not compressed'))
    w.writeframes((mix.T*32767).astype('<i2').tobytes())
print('Stereo',N/rate,'s, peak',round(np.max(abs(mix)),3),'RMS',round(np.sqrt(np.mean(mix**2)),3))
