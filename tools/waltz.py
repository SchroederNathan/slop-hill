"""Original 24-bar waltz and a two-second projector motor loop, in phase with the picture."""
import subprocess
from pathlib import Path
import numpy as np
from scipy import signal
from scipy.io import wavfile as sf
sr=32000
out=Path('public/audio')
rng=np.random.default_rng(36149)
def save(name,x,volume):
    s=.9*x/max(np.max(abs(x)),np.sqrt(np.mean(x*x))/volume)
    f=Path('.work')/(name+'.wav')
    sf.write(f,sr,s.astype(np.float32))
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f,'-b:a','80k','-map_metadata','-1',out/(name+'.mp3')],check=True)
t=np.arange(sr*2)/sr
motor=.18*np.cos(2*np.pi*t*96)+.067*np.cos(2*np.pi*t*160)
motor+=.094*signal.sosfilt(signal.butter(1,5963,fs=sr,output='sos'),rng.normal(size=len(t)))
for i in range(32):
    a=i*.0625+rng.uniform(-.0014,.0016)
    for interval,pitch in [(0,841),(.019,503),(.041,1873)]:
        dt=(t-a-interval)%2
        noise=signal.sosfilt(signal.butter(2,[493,5786],fs=sr,output='sos',btype='bandpass'),rng.normal(size=len(t)))
        motor+=rng.uniform(.52,1.17)*np.exp(-181*dt)*(.67*noise+.43*np.sin(dt*np.pi*2*pitch))
save('reel',motor,.189)
mix=np.zeros(sr*36)
def key(when,n,level,dur):
    t=np.arange(int(sr*min(4,dur+1.36)))/sr
    freq=440*2**((n-69)/12)
    # Slight inharmonicity, felt attack and two strings out of unison.
    p=np.zeros_like(t)
    for harmonic,force in enumerate([1,.45,.29,.136,.082,.043,.019,.011],start=1):
        f=freq*harmonic*(1+harmonic**2*.000135)
        x=2*np.pi*f*t
        env=(1-np.exp(-t*291))*np.exp(-t*(.726+harmonic*.391+freq*.00077))
        phase=rng.uniform(-.22,.22)
        p+=force*env*(np.sin(x+phase)+.579*np.sin(x*1.00162+phase+.14))
    p+=rng.normal(size=len(t))*.036*np.exp(-t*119)
    p*=level*np.exp(-np.maximum(t-dur,0)*17)
    begin=int(sr*max(.003,when+rng.uniform(-.015,.012)))
    mix[begin:begin+len(p)]+=p[:max(0,len(mix)-begin)]
# D minor. A low pulse on the first beat under two soft, shorter chords.
chords={
'd':(38,53,57,62),'B':(34,53,58,62),'F':(41,53,57,60),'C':(36,52,55,60),
'g':(43,50,55,58),'a':(33,52,57,61),'A':(33,52,55,61),'D':(38,54,57,62)}
bars=[
('d',[69,74,77]),('B',[77,76,74]),('F',[72,69,65]),('C',[67,72,76]),
('g',[74,0,70]),('d',[69,65,69]),('a',[73,71,69]),('A',[64,0,67]),
('d',[65,69,74]),('F',[77,0,81]),('B',[82,81,77]),('C',[79,76,72]),
('F',[69,0,72]),('g',[70,74,79]),('a',[76,73,69]),('A',[67,0,64]),
('d',[62,65,69]),('B',[74,0,77]),('g',[79,77,74]),('C',[76,72,67]),
('F',[69,72,77]),('g',[74,70,67]),('A',[69,67,61]),('D',[62,0,0])]
for i,(ch,line) in enumerate(bars):
    t=i*1.5+.051
    bass,*chord=chords[ch]
    key(t,bass,.429,1.026)
    for beat in range(3):
        if beat and i!=23:
            for j,n in enumerate(chord):key(t+.5*beat+.015*j,n,.146-.021*beat,.358)
        n=line[beat]
        if n:key(t+beat*.5,n,.578 if beat==0 else .477,.827 if n and not line[(beat+1)%3] else .473)
    if i==23:
        for j,n in enumerate(chord):key(t+.028*j,n,.273,.916)
        key(t+.129,74,.331,1.058)
    if i in [6,11,14,20]:key(t+.801,line[1]+2,.221,.157)
# Felt and the narrow response of a horn loudspeaker.
sos=signal.butter(2,[112,3986],fs=sr,btype='bandpass',output='sos')
mix=signal.sosfilt(sos,mix)
t=np.arange(sr*2)/sr
ir=np.exp(-3.833*t)*rng.normal(size=len(t))*.0042
ir[:int(.025*sr)]=0
mix+=signal.fftconvolve(mix,ir)[:len(mix)]
mix[-(sr//3):]*=np.linspace(1,0,sr//3)
save('matinee',np.tanh(mix*.797),.189)
