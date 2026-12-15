"""Produce a local, captioned VHF drama. Only the mixed MP3s ship."""
from pathlib import Path
from kokoro_onnx import Kokoro
import subprocess, json, hashlib
import scipy.signal as dsp
import numpy as np
import soundfile as sf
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
# Broken transmissions caught by the surviving civil receivers. The final
# exchange deliberately echoes a detail from the first call.
calls=[
  ('Anthea  /  Outer bar','af_sarah',.937,[
    'Morrow Quay, do you read me?',
    'This is Anthea. We can see a fire in the middle of your street.',
    'If that’s a person down there, please stay by the radio.',
    'My little boy wants to know if the diner still has the red seats.'
  ]),
  ('Irene  /  Roof watch','am_michael',.958,[
    'I’ve got a boat on the far side of the wall. Running dark.',
    'Nine, maybe ten people on deck. They keep turning back at the reef.',
    'The clinic roof is dry. I’ve got beds for all of them.',
    'Somebody get them through that gap.'
  ]),
  ('Gull Line  /  Operator','bm_george',.946,[
    'I used to bring the mail in on nights like this.',
    'Get up to the bridge of the Hesper. The old fog signal still works.',
    'Two long blasts. They’ll know which way to steer.',
    'Take the plank off the westbound track. Mind the handrail.'
  ]),
  ('Anthea  /  Pilot channel','af_sarah',.923,[
    'Hello? There’s a light moving on the bridge.',
    'We’re stopped. I can hear the stones rolling along the bottom.',
    'Sound your horn twice if you have a way in.',
    'Please.'
  ]),
  ('Anthea  /  Inbound','af_sarah',.967,[
    'There you are.',
    'We’re through. We’re through the wall.',
    'I can see the street now. Look, Ben. Just like I told you.',
    'They still have the red seats.'
  ]),
  ('Anthea  /  Landing Three','af_sarah',.915,[
    'Look, Ben. Two little red funnels.',
    'He kept asking me if the little boat would be all right.',
    'All that water coming over the side, and that was what he was worried about.',
    'Thank you for bringing her home.'
  ]),
  ('Tess  /  18 Heron Row','bf_emma',.946,[
    'The post?',
    'Oh, that’s my sister’s writing. I’d know it anywhere.',
    'Look at the date on this thing.',
    'That’s next Thursday.'
  ]),
  ('Arthur  /  7 Orchard Lane','bm_daniel',.934,[
    'Haven’t heard that flap in years.',
    'Wait a minute. There’s apple seed sewn into the fold.',
    'Tell Amos we’ve got the old variety back, will you?'
  ]),
  ('Nell  /  61 Cable Row','af_heart',.944,[
    'You came from the yellow plane?',
    'They used to call the phone box in the square, as they flew over.',
    'Some evenings I still hear it ring.'
  ]),
  ('Mae  /  Exchange Square','bf_isabella',.948,[
    'Hello? Is that Morrow Quay?',
    'This is flight seven one five. I can see you by the phone box.',
    'Look up. We’re right above you.',
    'Hang on. There’s a yellow plane in the street.',
    'I can see the number on the wing.',
    'That’s my number.'
  ])
]
def filterband(x,f1,f2,sr):
    return dsp.sosfilt(dsp.butter(3,[f1,f2],btype='bandpass',fs=sr,output='sos'),x)
rng=np.random.default_rng(183)
records=[]
for i,(speaker,voice,speed,lines) in enumerate(calls):
    sr=24000
    chunks=[np.zeros(int(sr*.42))]
    captions=[]
    for n,line in enumerate(lines):
        speech=line.replace('Morrow Quay','Morrow Key').replace('Anthea','Ann Thea')
        seed=hashlib.sha256((speech+voice+str(speed)).encode()).hexdigest()[:16]
        raw=work/(seed+'.wav')
        if not raw.exists():
            x,sr=synth.create(speech,voice=voice,speed=speed,lang='en-gb' if voice.startswith('b') else 'en-us')
            sf.write(raw,x,sr)
        x,sr=sf.read(raw)
        x=x/max(.021,np.sqrt(np.mean(x*x)))*.124
        start=sum(map(len,chunks))/sr
        captions.append([round(start,3),round(start+len(x)/sr+.186,3),line])
        chunks.extend([x,np.zeros(int(sr*(.43+.237*rng.random())))])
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
    # The last exchange comes from a few metres away on the dock.
    if i==5:
        dry=filterband(audio,116,9410,sr)
        mix=np.tanh((dry+.074*np.roll(dry,807)+.036*np.roll(dry,2294))*2.5)*.872
    if 6<=i<=8:
        # Reflections from a narrow entrance hall, muffled by a wooden door.
        dry=filterband(audio,127,3260,sr)
        for lag,gain in [(361,.162),(720,.121),(1342,.082),(2071,.043)]:
            dry+=np.roll(dry,lag)*gain
        mix=np.tanh(dry*2.23)*.798
    data=work/('mixed-'+str(i)+'.wav')
    sf.write(data,mix,sr)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(data),'-map_metadata','-1','-b:a','64k',str(out/('call'+str(i)+'.mp3'))],check=True)
    records.append(dict(speaker=speaker,duration=round(len(t)/sr,3),captions=captions))
    print(i,speaker,round(len(t)/sr,2),'s',flush=True)
Path('world/voices.js').write_text('// Generated by tools/voice.py\nexport default '+json.dumps(records,ensure_ascii=False,indent=2)+'\n')
