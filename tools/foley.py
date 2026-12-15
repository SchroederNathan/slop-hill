"""Render the operator's clothes and the three visitors to a gapless mono reel.

The street recordings in tools/sound.py supply the surface noise. The pulses,
consonants, brass, airy friction and moving formants are synthesized here. Run
from the game root with numpy, scipy, soundfile and ffmpeg installed.
"""
import json
import subprocess
from pathlib import Path
import numpy as np
import scipy.signal as dsp
import soundfile as sf

rate = 32000
tau = 2 * np.pi
rng = np.random.default_rng(417031)
r = rng.uniform
stream = []
cuts = {}
audio_root = Path('public/audio')
audio, hz = sf.read(audio_root / 'sounds.mp3')
assert hz == rate and audio.ndim == 1
library = json.loads(Path('app/sounds.js').read_text().split('export default ')[1])

def field(seconds):
    return np.arange(round(rate * seconds)) / rate

def pitch(freq):
    return tau / rate * np.cumsum(freq)

def unit(x):
    return x / max(1e-7, np.sqrt((x*x).mean()))

def band(x, low, high, n=2):
    return dsp.sosfilt(dsp.butter(n, (low, high), btype='bandpass', fs=rate, output='sos'), x)

def grain(t, low, high):
    return unit(band(rng.normal(size=t.size), low, high))

def swell(t, attack, release, delay=0):
    age = np.maximum(0, t-delay)
    return -np.expm1(-age/attack)*np.exp(-age/release)

def softclip(x, drive=1.6):
    return np.tanh(drive*x)/drive

def mix(clip, name, start, amount, speed=1, at=0, fade=.05, length=None):
    left, duration = library[name]
    n = round(rate*start)
    read = min(len(clip)-n, round((duration-at)/speed*rate))
    if length is not None:
        read = min(read, round(length*rate))
    if read < 1:
        return
    point = (left+at)*rate + np.arange(read)*speed
    i = np.floor(point).astype(int)
    assert i.min() >= 0 and i.max()+1 < len(audio)
    part = audio[i]+(audio[i+1]-audio[i])*(point-i)
    part *= np.minimum(1, (read-np.arange(read))/(fade*rate))*np.minimum(1, np.arange(read)/70)
    clip[n:n+read] += part*amount

def write(name, x, level=.162):
    assert name not in cuts and np.isfinite(x).all()
    x = band(x, 32, 13200)
    x[:27] *= np.linspace(0, 1, 27)
    x[-880:] *= np.linspace(1, 0, 880)
    rms = max(np.sqrt(np.mean(w*w)) for w in np.array_split(x, max(1,len(x)//3200)))
    x = softclip(x * level / rms, 1.3)
    x *= min(1.62, .884/np.max(abs(x)))
    cuts[name] = [round(sum(map(len, stream))/rate,6), round(len(x)/rate,6)]
    stream.extend([x,np.zeros(2880)])

def weight(t, frequency, tail=.059, delay=0):
    q = np.maximum(0., t-delay)
    freq = frequency*(.916+1.421*np.exp(-48*q))
    wave = np.sin(pitch(freq))
    return (wave+.39*np.sin(pitch(1.917*freq))+.36*grain(t,39,151))*swell(q,.00198,tail)

def impacts():
    for i in range(4):
        t=field(.493)
        # The metal fittings come after the cuff, and the top end of the
        # impact disappears much earlier than the sound in the chest.
        leather = grain(t,186,809)*swell(t,.0021,.037)+.434*grain(t,2409,5709)*swell(t,.0011,.015)
        glove = weight(t,r(59,87)) + .49*leather
        cuff = grain(t,278,1173)*swell(t,.017,.099,.023)
        bruised = glove+.278*cuff+.917*weight(t,117,.029,.009)
        mix(bruised,'stone'+str(i),.008,1.27,r(.681,.984))
        mix(bruised,'splash'+str(i%2),.011,.647,r(1.21,1.73))
        write('strike'+str(i),bruised,.284)
        hard = .53*glove+.13*cuff+.813*leather+.52*grain(t,1800,7847)*swell(t,.001,.019,.004)
        mix(hard,'metal'+str(i),.007,.61,.744)
        mix(hard,'sand'+str(i),.041,.447,1.21)
        write('brick'+str(i),hard,.224)
        write('catch'+str(i),.841*weight(t,r(92,133))+.516*leather+.58*cuff,.231)
        body = .84*glove+1.11*weight(t,r(43,54),.108,.012)+.442*cuff
        mix(body,'sand'+str(i),.046,.886,.727)
        write('hurt'+str(i),body,.284)
        # A moving broad band with a much shorter, higher cuff transient.
        t=field(.31)
        v = np.exp(-((t-.081)/.049)**2)
        cut = grain(t,162,439)*v+.41*grain(t,690,1712)*v*v
        cut += .188*grain(t,1953,4982)*np.exp(-((t-.056)/.025)**2)
        mix(cut,'sand'+str(5-i),.013,.85,1.35)
        write('swing'+str(i),cut,.137)
        t=field(.438)
        lift=(.49*grain(t,241,1262)+.188*grain(t,1655,4348))*swell(t,.066,.102)
        lift*=.86+.31*np.sin(t*52+1.54*np.sin(t*6.8))
        mix(lift,'sand'+str(i),.08,1.2,.97)
        mix(lift,'switch',.188,.171,1.237,length=.184)
        write('sleeve'+str(i),lift,.136)
    t=field(.797)
    write('heart',weight(t,57.1,.05)+.64*weight(t,76.1,.045,.197),.168)
    t=field(.913)
    x=weight(t,49,.097)+.63*weight(t,96,.042,.103)
    mix(x,'splash1',.017,.975,.576)
    mix(x,'stone0',.016,1.383,.581)
    mix(x,'sand1',.137,.798,.741)
    write('collapse',x,.247)

def metal(t, base, decay, partials):
    x = np.zeros_like(t)
    for f,amp in partials:
        q = tau*f*base*t+r(0,tau)
        z = np.sin(q)+.69*np.sin(q*(1+r(.0017,.0067)))
        x += amp*z*swell(t,.0016,decay/(.71+.19*f))
    return x
bell = [(.499,.851),(1,1),(1.193,.31),(1.51,.366),(1.991,.523),(2.56,.218),(2.998,.141),(4.113,.17)]
brass = [(.916,.576),(1,1),(1.747,.52),(2.589,.437),(3.287,.329),(4.143,.415)]

def patter():
    for i in range(4):
        t=field(.974)
        heel = .497*weight(t,r(64,81),.063)+.161*grain(t,67,851)*swell(t,.027,.131)
        mix(heel,'sand'+str(i),0,1.311,.61)
        mix(heel,'stone'+str(i+2),.12,.667,.93)
        mix(heel,'splash'+str(i%2),.012,.41,.83)
        for k in range(3):
            p = np.maximum(0,t-.087-.05*k)
            heel += .019*metal(p,r(744,1274),.057,brass)
        write('boot'+str(i),heel,.156)
        t=field(.707)
        tips = np.zeros_like(t)
        for k in range(3):
            delay=.06*k+r(0,.043)
            p=np.maximum(0,t-delay)
            tips+=.14*grain(t,713,1466)*swell(p,.001,.022)+.152*weight(t,r(109,167),.033,delay)
            mix(tips,'stone'+str((k+i)%6),delay,.541,r(1.126,1.71))
        mix(tips,'splash1',.02,.256,1.342)
        write('crawl'+str(i),tips,.129)
        t=field(1.96)
        bellstep=weight(t,r(38.2,51.4),.112)+.15*grain(t,147,465)*swell(t,.016,.129)
        mix(bellstep,'stone'+str(i),.014,1.332,.536)
        mix(bellstep,'metal'+str(i+1),.117,.39,.479)
        bellstep+=.146*metal(np.maximum(0,t-.12),r(163,168),.456,bell)
        write('tread'+str(i),bellstep,.22)
    t=field(1.469)
    drag=.271*grain(t,112,419)*swell(t,.145,.449)
    drag+=.124*grain(t,371,1892)*swell(t,.237,.358)
    drag*=.82+.27*np.sin(t*42+.43*np.sin(t*11))
    mix(drag,'creak',0,.38,.842,.431,fade=.332)
    mix(drag,'sand4',.011,.79,.473)
    write('drag',drag,.117)
    t=field(4.23)
    write('hollow',metal(t,163.52,.823,bell)+.191*grain(t,47,233)*swell(t,.111,.988),.196)
def reed(t,f0,formants,noise=.3,crackle=.4):
    # Slowly varying flow, pitch jitter and irregular double pulses.
    f = f0 * (1+.026*grain(t,3.4,29)+.032*grain(t,44,83))
    phase = pitch(f)
    glottis = (np.sin(phase)+.071)**3
    g = np.tanh(4.23*glottis) * (.816+crackle*np.sin(.504*phase))
    b = noise*grain(t,179,7844)
    src = unit(g)+b
    x = .271*unit(band(src,56,862))+.253*b
    # Cross-fade narrow resonances to move a vowel without zipper noise.
    v=(.5-.5*np.cos(np.linspace(0,tau,t.size)+.6))
    for low,high,spread,level in formants:
        a=unit(band(src,low-spread,low+spread))
        c=unit(band(src,high-spread,high+spread))
        x+=level*(a+v*(c-a))
    return x

def creel(t, short):
    w=.84+.28*np.sin(49*t+.467*np.sin(15.41*t))
    f=(201 if short else 119)*w*(1+.322*np.sin(t*5.67))
    x=reed(t,f,[(232,428,51,.51),(781,1043,67,.71),(1756,2094,127,.46)],.818,.392)
    x*=.227+.83*np.maximum(0,np.sin(61*t+5*np.sin(t*15)))**.46
    for k in range(11):
        dt=r(.014,.237 if short else 1.155)
        y=np.maximum(0,t-dt)
        hertz=r(422,1663)
        bubble=np.sin(tau*hertz*y*(1.+y*6.61))
        x += .812*bubble*swell(y,.0016,.034)
    mix(x,'splash0',.017,.912,.83)
    return x
def clerk(t, short):
    f=(93 if short else 57)*(1+.374*np.sin(t*3.1-.27)+.103*np.sin(32*t))
    x=reed(t,f,[(236,429,61,.67),(695,897,123,.64),(1457,1106,103,.39),(2417,2677,321,.198)],.542,.664)
    x+=.431*grain(t,521,1423)*np.sqrt(.52+.48*np.sin(41*t))
    mix(x,'creak',.093,.84,.688,1.83)
    return x
def toller(t,short):
    modes=[(228,174,56,.77),(469,608,71,.576),(1199,1302,89,.469)]
    x=np.zeros_like(t)
    for i in range(3):
        f=(71.7 if short else 56.4)*[1,1.516,1.039][i]
        f=f*(.974+.09*np.sin(t*4.144-.331*i)+.074*np.sin(2.77*t))
        x+=reed(t,f,modes,.238,.166)*(.78-.147*i)
    x+=metal(t,164,.931,bell)*.283
    return x

def throats():
    for group,voice in [('clerk',clerk),('creel',creel),('toller',toller)]:
        for suffix,duration,attack,release in [
                ('Heard',2.444,.129,.743),('Pain',.873,.022,.167),('Stir',3.14,.261,1.1),
                ('Call',1.876,.283,.517),('Air',2.77,.388,.87)]:
            t=field(duration)
            notes=voice(t,suffix in ['Pain','Call'])
            throat=softclip(notes,.93)
            if suffix=='Air':
                throat=.35*throat+.514*grain(t,163,1129)*(.76+.187*np.sin(39*t))
            if suffix=='Stir':
                throat*=.816+.319*np.sin(7.425*t+1.06)
            throat*=swell(t,attack,release)
            if suffix=='Heard':throat*=.906+.467*np.cos(8.464*t)
            write(group+suffix,throat,.174 if suffix!='Air' else .12)
    for k in range(3):
        t=field(1.76)
        f=106+r(2,13)*np.sin(5.613*t)
        y=reed(t,f,[(561,388,137,.72),(1099,782,123,.438),(1496,1677,116,.31)],.696,.13)
        y*=swell(t,.011,.121)
        y+=.137*grain(t,426,1555)*swell(t,.041,.237,.221)
        write('gasp'+str(k),y,.153)
        breath=grain(t,311,821)+.553*grain(t,1113,1521)+.31*grain(t,1461,2321)
        breath*=swell(t,r(.056,.152),.348)
        breath*=.94+.116*np.sin(t*121)+.17*np.sin(t*26)
        write('breath'+str(k),breath,.124)

def publish():
    track=np.concatenate(stream)*.852
    assert np.isfinite(track).all() and np.max(np.abs(track))<.97
    outfile=audio_root/'foley.mp3'
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(rate),'-ac','1','-i','-',
        '-map_metadata','-1','-b:a','112k',outfile],input=track.astype('<f4').tobytes(),check=True)
    decoded,hz=sf.read(outfile)
    assert hz==rate and len(decoded)==len(track)
    assert np.isfinite(decoded).all() and np.max(np.abs(decoded))<1
    for name,(start,seconds) in cuts.items():
        clip=decoded[round(start*rate):round((start+seconds)*rate)]
        assert abs(clip).max()>.11 and np.std(clip)>.009, name
    Path('app/foley.js').write_text('// Generated by tools/foley.py\nexport default '+json.dumps(cuts,indent=1)+'\n')
    print(len(cuts),'sounds,',len(decoded)/rate,'seconds,',round(abs(decoded).max(),4),'peak',outfile.stat().st_size,'bytes')

if __name__=='__main__':
    impacts()
    patter()
    throats()
    publish()
