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

# Two escapement clicks per frame, two shutter beats and a soft gear whine.
tau=2*np.pi
motor=.123*np.cos(tau*t*72)+.043*np.cos(tau*t*180)
motor+=.084*signal.sosfilt(signal.butter(1,5963,fs=sr,output='sos'),rng.normal(size=len(t)))
for i in range(12):
    a=i/6+rng.uniform(-.0013,.0016)
    for delay,pitch,power in [(0,511,.74),(.014,1624,.95),(.054,387,.53),(.081,1161,.42),(.101,574,.23)]:
        dt=(t-a-delay)%2
        noise=signal.sosfilt(signal.butter(2,[397,4771],fs=sr,output='sos',btype='bandpass'),rng.normal(size=len(t)))
        motor+=power*np.exp(-128*dt)*(.72*noise+.43*np.sin(dt*tau*pitch))
save('reel',motor,.167)

# Ten loops of the print. Everything is folded back at the boundary so
# the low rubbing note in the carriage has no audible loop point.
length=35
mix=np.zeros(sr*length)
t=np.arange(mix.size)/sr
pick=rng.uniform
def band(size,lo,hi):
    y=signal.sosfilt(signal.butter(2,[lo,hi],fs=sr,output='sos',btype='bandpass'),rng.standard_normal(size))
    return y/np.sqrt(np.mean(y*y))

def distance(wave,at):
    j=round(sr*at)
    mix[(j+np.arange(len(wave)))%len(mix)]+=wave

def swell(when,duration,root,gain):
    v=np.arange(round(duration*sr))/sr
    env=np.sin(np.pi*v/duration)**2
    pressure=band(v.size,1.16,4.4)
    bow=band(v.size,130,3164)
    tension=tau*np.cumsum(root*(1.+.0096*env+.0016*pressure-.0062*np.cos(v*.941)))/sr
    tone=np.zeros_like(v)
    for i,f in enumerate([1,2.0021,3.0045,4.0073,6.0711,8.063,11.131]):
        ring=(1.+.41*np.sin(v*pick(1.03,4.25)+pick(0,6.3)))
        tone+=np.sin(f*tension+pick(0,tau))*ring/(1+.724*i)**1.51
    distance(gain*env*(tone+.043*bow)*(.89+.094*pressure),when)

for cue in [(29.8,13,48.9,.211),(3.6,14,73.121,.22),(11.,8.81,103.3,.088),
            (13.,9.7,49.48,.22),(16.,14.8,48.727,.197),(21.,6.61,143.201,.032),
            (29.,8.7,97.13,.06),(3.,15.,292.1,.013),(5.7,9.2,309.5,.037),
            (7.,3.87,878.38,.011),(22.,11.,146.81,.048),(30.,7.24,148.931,.038)]:
    swell(*cue)
# Unequal axles over rail joints, heard below the projection room.
rail=band(len(t),71,293)*.043+band(len(t),33,77)*.041+band(len(t),964,3851)*.0043
mix+=rail*(.661+.33*np.cos(tau*t/7))**1.04
for j in range(20):
    v=np.arange(sr)/sr
    for offset in (0,.229,.796,1.026):
        dt=offset+1.75*j
        rattle=np.sin(tau*v*pick(129,131))+band(v.size,181,1407)*.869
        distance(.188*(.62+.397*np.cos(tau*dt/17.5))*np.exp(-v*18)*rattle,dt+pick(.0,.017))

# Two knocks on the pane. The single answer arrives from a thicker glass.
for at,scale in [(5.12,.53),(21.37,.721),(31.05,.39)]:
    for dt,g,base in [(0.,1.,381.8),(.236,.79,387.1),(1.241,.587,279.37)]:
        v=np.arange(sr)/sr
        knock=.16*band(v.size,536,6533)*np.exp(-v*228)
        for k,partial in enumerate([1.,1.4181,1.9638,2.5432,3.6534,5.2918,7.6534]):
            knock+=np.sin(tau*v*base*partial)*np.exp(-v*(21+9*k))/(1+.76*k)
        distance(g*scale*knock,at+dt)
mix=signal.sosfilt(signal.butter(2,[34,4523],fs=sr,btype='bandpass',output='sos'),mix)
ir=rng.normal(size=sr*4)*np.exp(-np.arange(sr*4)*2.819/sr)*.0084
ir[:int(.038*sr)]=0
echo=signal.fftconvolve(mix,ir)
mix+=echo[:mix.size]
mix[:ir.size-1]+=echo[mix.size:]
save('matinee',np.tanh(mix*.91),.149)
