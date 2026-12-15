"""Render the landline, intercepts and overheard conversations with matched captions."""
from pathlib import Path
from kokoro_onnx import Kokoro
import subprocess, json, hashlib
import scipy.signal as dsp
import numpy as np
import soundfile as sf
from lines import calls, nell
out=Path('public/audio')
out.mkdir(exist_ok=True)
work=Path('.work/recordings')
work.mkdir(exist_ok=True)
root='https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/'
def weights(name, sha):
    file=work/name
    if not file.exists():subprocess.run(['curl','-fsSL',root+name,'-o',file],check=True)
    assert hashlib.sha256(file.read_bytes()).hexdigest()==sha
    return str(file)
synth=Kokoro(weights('kokoro-v1.0.onnx','beb0d1848dee9a49da392cc3df26958d46cfa35d321edf434f52949153f0df3a'),
             weights('voices-v1.0.bin','bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d'))


def performance(voice):
    if isinstance(voice, tuple):
        a, b, t = voice
        style = (1.-t)*synth.get_voice_style(a) + t*synth.get_voice_style(b)
        return style, 'en-us'
    return voice, 'en-gb' if voice.startswith('b') else 'en-us'


def say(line, voice, speed):
    speech=line.replace('Morrow Quay','Morrow Key').replace('N. Vale','En Vale')
    seed=hashlib.sha256((speech+repr(voice)+str(speed)).encode()).hexdigest()[:16]
    raw=work/(seed+'.wav')
    if not raw.exists():
        actor,language=performance(voice)
        x,sr=synth.create(speech,voice=actor,speed=speed,lang=language)
        assert sr==24000 and len(x)>sr*.3
        sf.write(raw,x,sr)
    x,sr=sf.read(raw)
    assert sr==24000
    x=filterband(x,63,10500,sr)
    return x/max(.006,np.sqrt(np.mean(x*x)))*.121


def filterband(x,f1,f2,sr):
    return dsp.sosfilt(dsp.butter(3,[f1,f2],btype='bandpass',fs=sr,output='sos'),x)
rng=np.random.default_rng(183)
records=[]
for i,(speaker,voice,speed,lines) in enumerate(calls):
    sr=24000
    chunks=[np.zeros(int(sr*.42))]
    captions=[]
    for n,line in enumerate(lines):
        x=say(line,voice,speed)
        start=sum(map(len,chunks))/sr
        captions.append([round(start,3),round(start+len(x)/sr+.186,3),line])
        pause=.38+.263*rng.random()
        if i==9 and n==2:pause=2.079
        if (i,n) in [(1,0),(4,2),(9,4),(10,2),(12,2),(13,2),(14,2),(14,3)]:pause+=.731
        chunks.extend([x,np.zeros(int(sr*pause))])
    audio=np.concatenate(chunks)
    t=np.arange(len(audio))/sr
    source=filterband(audio,312,3600,sr)
    source+=np.roll(source,119)*.162+np.roll(source,896)*.063
    source=np.tanh(source*3.4)*.702
    noise=filterband(rng.standard_normal(len(t)),628,6310,sr)
    bed=filterband(rng.standard_normal(len(t)),79,391,sr)
    dropout=np.ones_like(t)
    for j in range(31):
        at=rng.uniform(0,t[-1])
        dropout-=rng.uniform(.07,.695)*np.exp(-((t-at)/rng.uniform(.001,.046))**2)
    gate=(t>.136)&(t<t[-1]-.219)
    pop=np.abs(np.gradient(gate.astype(float)))
    burst=dsp.lfilter([1],[1,-.99946],pop)
    hiss=(.021+(1.-np.clip(dropout,0,1))*.076)*noise
    mix=gate*(source*dropout+hiss+bed*.018+.0016*np.sin(2*np.pi*1440*t))+burst*noise*.243
    mix=np.clip(filterband(mix,237,4140,sr),-.916,.916)
    # The carbon microphone puts Nell in a very small space, with her
    # previous words coming up again through the line a little too slowly.
    if voice==nell or i in (4,13):
        dry=filterband(audio,142 if voice==nell else 227,5371 if voice==nell else 4106,sr)
        shift=14*np.sin(2*np.pi*t*.31)+9*np.cos(2*np.pi*t*.487)
        distant=np.interp(t*sr-3369+shift,np.arange(len(t)),dry,left=0,right=0)
        mix=np.tanh((dry+.064*distant+.061*np.roll(dry,716)+.058*np.roll(dry,1199))*2.17)*.761
        mix+=gate*(.0071*bed+.0057*noise+.0037*np.sin(2*np.pi*119.931*t))
        if i==9:
            # Two knocks under the table. A single knock from across it.
            at=captions[2][1]+.097
            for delay,f,g in [(0.,263,.342),(.241,237,.297),(1.036,181,.219)]:
                dt=np.maximum(0.,t-at-delay)
                q=6.2831853*dt*f
                mix+=g*(np.sin(q)*np.exp(-dt*38)+.52*np.sin(2.317*q)*np.exp(-dt*76)+
                        .719*np.sin(4.372*q)*np.exp(-dt*122))
                mix+=g*.53*noise*(dt>0.)*np.exp(-dt*110)
        if i==14:
            # Across the last line, the telephone filter falls away.
            q=np.clip((t-captions[2][1]+.083)*.79,0,1)
            clear=np.tanh(filterband(audio,76,9161,sr)*2.37)*.754
            mix=mix*(1-q)+q*clear
    # The launch caller is a few metres away inside the empty cabin.
    if i==5:
        dry=filterband(audio,116,9410,sr)
        mix=np.tanh((dry+.074*np.roll(dry,807)+.036*np.roll(dry,2294))*2.5)*.872
    if 6<=i<=8:
        # Reflections from a narrow entrance hall, muffled by a wooden door.
        dry=filterband(audio,127,3260,sr)
        for lag,gain in [(361,.162),(720,.121),(1342,.082),(2071,.043)]:
            dry+=np.roll(dry,lag)*gain
        mix=np.tanh(dry*2.23)*.798
    # Keep the direct voice above the ambience, even for a whispered
    # performance, leaving headroom for the telephone ring and the bell.
    rms=np.sqrt(np.mean(mix**2))
    mix=mix*min(.154/rms,.831/max(abs(mix)))
    assert np.isfinite(mix).all() and .058 < np.sqrt(np.mean(mix**2)) < .177
    data=work/('mixed-'+str(i)+'.wav')
    sf.write(data,mix,sr)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(data),'-map_metadata','-1','-b:a','64k',str(out/('call'+str(i)+'.mp3'))],check=True)
    records.append(dict(speaker=speaker,duration=round(len(t)/sr,3),captions=captions))
    print(i,speaker,round(len(t)/sr,2),'s',flush=True)
Path('world/voices.js').write_text('// Generated by tools/voice.py\nexport default '+json.dumps(records,ensure_ascii=False,indent=2)+'\n')
