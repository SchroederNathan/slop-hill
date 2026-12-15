"""Score and mix The Bell Below at 48 kHz. Run from the game root."""
import json
from functools import lru_cache
from pathlib import Path
import subprocess as sp
import numpy as np
import scipy.signal as dsp
from scipy.ndimage import maximum_filter1d, gaussian_filter1d
import soundfile as sf

out = Path('.work/trailer')
out.mkdir(parents=True, exist_ok=True)
sr, fps, length = 48000, 24, 30
rng = np.random.default_rng(417)
tau = 2*np.pi
start = {}
frame = 0
for cut in json.loads(Path('tools/trailer-cut.json').read_text()):
    if cut['scene'] != 'black':
        start[cut['scene']] = frame/fps
    frame = cut['end']
assert frame == length*fps and sr % fps == 0
time = np.arange(length*sr)/sr
# Use the same telephone escapement and clapper contact times as the engine.
model = json.loads(sp.check_output(['node', '--input-type=module', '-e', """
import {lines} from './app/telephone.js'
import {strikes} from './app/bell.js'
import {jangle,knocks} from './app/mail-sounds.js'
import foley from './app/foley.js'
import sounds from './app/sounds.js'
import calls from './world/voices.js'
import {writeFileSync} from 'node:fs'
for(const [name,fn] of Object.entries({jangle,knocks}))
  writeFileSync('.work/trailer/'+name+'.f32',fn())
console.log(JSON.stringify({foley,sounds,lines,strikes,calls}))
"""]))
dialogue, fx, music = [np.zeros((len(time), 2)) for _ in range(3)]
church, room = [np.zeros(len(time)) for _ in range(2)]
captions = []
splices = [0, 10.524, 23.751, length]


def clock(seconds):
    return np.arange(round(sr*seconds))/sr


def envelope(t, a, b):
    return np.sin(.25*tau*np.clip((t-a)/(b-a), 0, 1))**2


def band(x, low, high):
    return dsp.sosfilt(dsp.butter(3, [low, high], 'bandpass', fs=sr, output='sos'), x)


def noise(t, lo, hi):
    a = band(rng.normal(size=len(t)), lo, hi)
    return a/np.std(a)


def gain(db):
    return 10**(db/20)


def place(x, at, db, pan=0, wet=0, dest=fx, attack=.001, release=.01, peak=False):
    # Match sustained sources by RMS, hard transients by peak.
    level = np.max(np.abs(x)) if peak else np.sqrt(np.mean(x*x))
    assert level > 1e-7
    t = np.arange(len(x))/sr
    amp = envelope(t, 0, attack)*envelope(t, len(x)/sr, len(x)/sr-release)
    x = x*amp*gain(db)/level
    begin = round(at*sr)
    cut = next(x for x in splices if x > at)
    end = min(begin + len(x), round(cut*sr))
    x = x[:end-begin]
    dest[begin:end] += x[:, None]*np.sqrt([1-pan, 1+pan])
    if wet:
        send = church if wet > 0 else room
        send[begin:end] += abs(wet)*x


@lru_cache(None)
def audio(name):
    if name in ['jangle', 'knocks']:
        return np.fromfile(out/(name+'.f32'), '<f4').astype(float), 32000
    return sf.read('public/audio/'+name+'.mp3')


def read(name, offset=0, span=None, speed=1):
    source, pos = name, 0
    for bank in ['foley', 'sounds']:
        if name in model[bank]:
            source = bank
            pos, duration = model[bank][name]
            span = (duration-offset) if span is None else min(span, duration-offset)
    x, hz = audio(source)
    a = round((pos+offset)*hz)
    if span is None:
        span = (len(x)-a)/hz
    x = x[a:a+round(span*hz)]
    return dsp.resample(x, round(len(x)*sr/(hz*speed)))


def sound(name, at, db, pan=0, speed=1, wet=0, offset=0, span=None, reverse=False, **kwargs):
    x = read(name, offset, span, speed)
    if reverse:
        x = x[::-1]
    place(x, at, db, pan, wet, **kwargs)


def voice(number, src, end, at, db, lo, hi, drive, wet):
    x = read('call'+str(number), src, end-src)
    dry = band(x, 86, 10240)
    # The dispatcher speaks through an overloaded line. Nell gets closer
    # each time. The last line sits right at the centre of the headphones.
    x = np.tanh(drive*band(x, lo, hi))/drive
    x = .82*band(x, lo, hi)+.18*dry
    place(x, at, db, 0, -wet, dialogue, .026, .06)
    place(x, at+.079, db-25, .5, .71, dialogue)
    for first,last,words in model['calls'][number]['captions']:
        if src <= first <= end:
            if number==4 and first<1:
                a,b = words.split('. ',1)
                captions.append((.276,2.062,'[watch ticking]\n'+a+'.'))
                captions.append((2.136,last+at,b+'\n[telephone rings]'))
            elif number==9 and first<17:
                captions.append((10.842,last+at-src,'[dial clicking]\n'+words))
            else:
                captions.append((first+at-src, last+at-src, words))


voice(4, 0, 9.75, .48, -21.7, 280, 3900, 2.36, .166)
voice(9, 16, 20.78, 10.976, -21.4, 175, 6520, 1.47, .128)
voice(12, 0, 2.446, 23.94, -23.1, 96, 9800, 1.06, .062)

# Two ticks on Kit's wrist, pitched just apart. A fainter phantom tick
# threads through the scene changes until the operator disconnects.
def tick(at, db, tune, pan):
    t = clock(.14)
    x = sum(np.sin(tau*t*f*tune)*a*np.exp(-t/d)
            for f,a,d in [(917,.63,.0051),(1984,.6,.008),(4137,.48,.011),(6435,.27,.018)])
    x += .35*noise(t, 1530, 9490)*np.exp(-t/.004)
    place(x, at, db, pan, -.2, attack=.00031, peak=True)
    place(x, at+.027, db-8, pan, peak=True)


for i in range(10):
    tick(.9+i, -15.8 if i < 2 else -26.3, [1,.878][i % 2], (-1)**i*.186)
sound('sleeve1', .064, -36, -.21, .593, -.27)
sound('switch', .323, -17.7, .171, .903, -.31, peak=True)
sound('static', .346, -42, -.15, 1, -.06, attack=.019, release=.4)
sound('static', 6.782, -42, .16, .904, -.06, span=3.328, release=.071)
sound('wind', .07, -34.5, -.56, .847, offset=3, span=9.11, attack=1.43, release=1.3)
sound('wind', .56, -34.5, .52, .937, offset=14.1, span=9.66, attack=1.74, release=1.7)
square = start['square']
for side in [-1, 1]:
    sound('rain', square-.442, -40, side*.64, 1+side*.038, -.14, offset=2+side, span=3.62,
          attack=.786, release=.641)
for a in [.43, 1.064]:
    sound('jangle', square+a, -32, -.077, .993, .84, release=.17)
sound('creak', 3.774, -39, .43, .745, .91, span=1.169, attack=.224, release=.381)
# The projector and the clatter on the soundtrack cross the cut.
for at in [4.721, 6.721]:
    sound('reel', at, -35.5, -.48, 1, -.421, span=min(2, 7.984-at),
          attack=.16 if at<5 else .004, release=.164 if at>5 else .004)
sound('hollow', 5.04, -30.4, .112, .572, .617, dest=music, release=.4)
sound('metal2', 7.817, -19.7, .211, .683, .733, peak=True)
sound('clerkAir', 8.048, -34, .208, .742, .784, attack=.469, release=.47)
sound('drag', 9.483, -31, .187, 1.481, .39)
sound('static', 10.293, -24.2, .117, .818, -.13, span=.17, attack=.144)
sound('switch', 10.454, -11.6, .03, 1.267, peak=True)
# Model the return spring, pawl and individual pulses as the dial winds back.
for dial in model['lines']['9']:
    def sync(n):
        return n+start['receiver']-8.988
    at, release, stop = [sync(dial[k]) for k in ['at', 'release', 'end']]
    sound('metal4', at, -17.7, -.11, .853, -.146, peak=True)
    sound('creak', at, -38, -.016, .83, -.34, span=.83*dial['wind'], release=.07)
    sound('switch', release, -21, .13, 1.17, -.35, peak=True)
    for i in range(dial['n']):
        sound('metal'+str(i), release+.096+i*.1, -19.2, .061, 2.069-i*.061, -.3, peak=True)
    sound('switch', stop, -17.7, -.013, 1.361, -.31, peak=True)
sound('knocks', 12.918, -17.4, .58, 1.167, .425, peak=True)
sound('static', 10.821, -43, -.224, .716, span=3.62, attack=.06, release=.43)
sound('thunder', 14.124, -31.2, .204, .955, .33, span=8.269, release=1.29)
sound('fire', 15.436, -31.5, -.416, .871, -.19, span=3.323, attack=.856, release=.717)
for side in [-1, 1]:
    sound('rain', 12.38, -37, side*.718, .941+side*.048, -.173, offset=7+side*4, span=7.725,
          attack=1.06, release=.755)
    sound('wind', 12.867, -32.7, side*.48, .851+side*.073, offset=10+side*6, span=9.913,
          attack=1.06, release=2)
sound('clerkHeard', 16.34, -29, .137, .832, .733, attack=.142, release=.67)
for i, a in enumerate([16.548,17.54]):
    sound('boot'+str(i), a, -25.5, .23, .825, .27)
sound('creelCall', 18.704, -25.9, .081, .893, .4, release=.28)
for i, a in enumerate([18.366,18.686,18.981,19.164,19.38]):
    sound('crawl'+str(i % 4), a, -29+i*.49, (-1)**i*.441, .889+.143*i, -.229)
sound('creak', 19.657, -32, -.185, .962, .671, span=2.713, release=1.12)
sound('tollerHeard', 20.228, -27.6, -.304, .77, .64, attack=.68)
sound('tollerCall', 21.423, -25, .268, .863, .724)
sound('gasp1', 22.331, -25, -.068, 1.086, -.24)
sound('clerkCall', 22.812, -22.6, .081, .891, .421)
sound('swing0', 23.464, -21, -.263, .786, -.11)
sound('breath0', 23.961, -33.8, -.163, .699, -.091, attack=.093, release=.48)
sound('rain', 24.197, -41, .382, .922, offset=11, span=2.61, attack=.258, release=.143)
sound('clerkAir', 25.453, -36.4, .146, 1, -.371, span=1.291, attack=.418, release=.043)
sound('wave1', 26.726, -28.7, -.451, .656, .097, release=.619)
sound('wave0', 27.254, -31, .624, .572, .189, attack=.18, release=.582)

# A four-note figure from the church bell's minor third and two nearly
# unison primes. Tune the other instruments to the same imperfect scale.
bell = 296.72
modes = [(.497,.121,13.6),(.501,.079,12.8),(1,.143,9.5),(1.007,.071,10.2),
         (1.192,.143,8.21),(1.499,.072,6.6),(2.008,.119,5.77),(2.537,.056,4.43),
         (2.98,.043,3.35),(3.19,.081,2.97),(4.113,.037,1.45),(5.38,.046,.86)]


def metal(at, hz, db, pan, duration, backward=False, full=False):
    t = clock(duration)
    x = np.zeros_like(t)
    partials = modes if full else [(1,.69,4.79),(1.003,.32,5.16),(2.004,.29,3.4),
                                   (3.72,.176,1.73),(5.14,.127,1.075),(7.2,.082,.29)]
    for step, weight, decay in partials:
        phase = tau*hz*step*(t+.000047*np.sin(3.1*t))
        x += weight*np.sin(phase)*np.exp(-5.3*t/decay)
    x += .19*noise(t, 519, 4603)*np.exp(-152*t)
    if backward:
        x = x[::-1]
    place(x, at, db, pan, .674, music, .13 if backward else .002, .006 if backward else .28)


def strings(at, span, root, db, bend=0, fade=.32):
    # Layer independent detuned, bowed voices. Let the upper partials
    # slip in and out of phase as the bow pressure rises.
    t = clock(span)
    for side in [-1, 1]:
        drift = noise(t, .7, 5.3)
        pressure = np.clip(.65+.21*noise(t, .32, 2.3), .12, 1.)
        freq = root*(1+.0037*side+.0023*drift+.0029*np.sin(27.24*t+side)
                     + bend*envelope(t, span*.079, span))
        phase = tau*np.cumsum(freq)/sr
        x = np.zeros_like(t)
        for k in range(1, 14):
            a = .26+pressure*(.29+.23*np.cos(t*(k*.26+.2)+k*2.89))
            x += a*np.sin(phase*k + rng.uniform(0,tau))*(1+.53*np.cos(k*2.495))/k**1.18
        x *= .59+.61*pressure
        x += noise(t, 943, 4385)*.013*pressure**2
        place(x, at, db-3, side*.58, .59, music, min(span*.42,1.8), fade)


def accent(at, db, hz=46, long=1.54, pan=0):
    t = clock(long)
    x = np.sin(tau*(hz*t+2.97*(1-np.exp(-26*t))))*np.exp(-4.16*t/long)
    x += .264*noise(t, 49, 262)*np.exp(-9*t/long)
    x += .141*noise(t, 386, 1413)*np.exp(-39*t/long)
    place(x, at, db, pan, .219, music, .003, .123, peak=True)
    sound('clang1', at, db-6, -.117, .46, .73, span=.68, dest=music, peak=True, release=.51)


def rise(a, b, db, side):
    t = clock(b-a)
    x = noise(t, 56, 592)+.56*noise(t, 962, 4288)+.16*noise(t, 4288, 9886)
    x *= (t/(b-a))**3
    place(x, a, db, side, .471, music, .22, .028)
    sound('hollow', a, db+1.4, -.39*side, 4.222/(b-a), .421, reverse=True, dest=music, release=.014)


strings(.04, 10.44, bell/8, -31.2)
strings(1.18, 8.88, bell/4, -32.9, .013, 1.7)
strings(4.96, 5.531, bell*.596, -33, -.033)
strings(7.4, 3.136, bell*.5, -32, .047, .1)
for a, ratio, db, side in [(.111,1.007,-35,-.2),(2.25,1.499,-36,.37),
                           (5.,1.192,-34,-.21),(7.833,1,-34,.32)]:
    metal(a, bell*ratio, db, side, 3.3)
accent(2.243, -13.1, bell/6.01, 2.33)
rise(3.864, 5, -39, -.61)
rise(8.736, 10.483, -35, .48)
sound('heart', 10.778, -17.5, -.05, .783, -.25, peak=True)
strings(10.894, 5.24, bell/4, -33, -.165, .76)
metal(11.042, bell*1.192, -35, -.216, 3.1)
rise(12.031, 13.249, -33.9, .37)
accent(13.245, -10.9, 41, 2.56)
metal(13.847, bell/2, -33, .48, 3.68, full=True)
strings(13.27, 10.49, bell/8, -29, -.042, .13)
strings(15.09, 8.67, bell*.372, -30, .131, .09)
strings(18.19, 5.57, bell*.596, -30.7, -.067, .07)
strings(20.67, 3.11, bell*.75, -28.6, .418, .04)
# An accelerando scored directly against the cuts. The low pulse starts
# beneath the line about the ship and disappears with the picture.
for i,a in enumerate([14.212,15.216,16.081,16.907,17.689,18.375,19.065,19.75,
                      20.353,20.866,21.379,21.824,22.217,22.543,22.836,23.091,23.317,23.514]):
    sound('heart', a, -20+.41*i, (-1)**i*.09, .913+.046*i, -.117, dest=music, peak=True)
for a,db,hz in [(16.08,-10.9,48.8),(18.366,-10.6,51.7),(19.75,-11.8,37.6),
                (20.353,-9.9,44.9),(22.499,-10.3,42.3),(23.57,-9,44)]:
    accent(a, db, hz, .98)
rise(14.93, 16.079, -31.3, -.37)
rise(17.589, 18.37, -31, .47)
rise(19.46, 20.353, -30.3, -.5)
rise(21.347, 23.745, -27.1, .174)
metal(17.13, bell*.5, -31.6, -.344, 3.213, True, True)
for k, delay in enumerate(model['strikes']):
    at = start['clapper']+.287+delay
    metal(at, bell, -24-5*k, (-1)**k*.2, 3.826, full=True)
    sound('metal2', at, -13.7-4*k, (-1)**k*-.47, .623, .773, peak=True)
metal(22.011, bell*1.48, -29, .36, 1.74, True)
# The phone lamp goes out. A single answering bell hangs over the water.
coast = start['coast']
sound('switch', 25.633, -22.1, -.36, .733, -.49, peak=True)
metal(26.256, bell*.497, -35.6, .07, .511, True, True)
accent(coast, -8.9, bell/8, 2.78)
metal(coast+.009, bell, -25.1, .098, 3.61, full=True)
metal(coast+.177, bell/2, -26.1, -.17, 3.31, full=True)
tick(29.424, -19.2, .878, -.151)

# Stereo early reflections and decorrelated, high-frequency damped tails.
def space(bus, duration, predelay, early):
    t = clock(duration)
    wet = np.zeros_like(fx)
    for i in range(2):
        tail = (noise(t, 112, 3461)*np.exp(-6.7*t/duration)
                + .45*noise(t, 3461, 7541)*np.exp(-14*t/duration))
        tail *= envelope(t, predelay, predelay+.069)
        tail *= .56/np.linalg.norm(tail)
        for a,level in early:
            tail[round((a+.0017*i)*sr)] += level
        for a, b in zip(splices, splices[1:]):
            lo, hi = round(a*sr), round(b*sr)
            wet[lo:hi,i] = dsp.oaconvolve(bus[lo:hi], tail)[:hi-lo]
    return wet


air = space(room, 1.1, .021, [(.012,.34),(.026,.3),(.063,.24)])
air += space(church, 4.42, .042, [(.047,.31),(.109,.26),(.179,.24),(.25,.13)])
# Two hard disconnects. Kill *all* long tails at the splice, so the
# caller is completely alone rather than competing with the crescendo.
speech = maximum_filter1d(np.abs(dialogue[:,0]), round(sr*.24))
duck = np.interp(speech,[.025,.174],[1,.738])
output = dialogue + (fx + music + air)*dsp.oaconvolve(duck, np.hanning(8001)/4000, mode="same")[:,None]
for fade, cut, new in [(10.472,10.524,10.749),(23.731,23.751,23.916)]:
    dry = np.clip(envelope(time,fade,cut)-envelope(time,new,new+.078),0,1)
    output *= (1-dry[:,None])
output *= envelope(time,29.961,29.196)[:,None]
output = dsp.sosfilt(dsp.butter(2,26,btype='highpass',fs=sr,output='sos'),output,axis=0)
assert np.isfinite(output).all()
sf.write(out/'mix.wav', output, sr, subtype='FLOAT')

# Linked 5 ms look-ahead limiter. Recheck the AAC true peak on export.
def loudness(audio):
    cmd = ['ffmpeg','-hide_banner','-f','f32le','-ac','2','-ar',str(sr),'-i','pipe:0',
           '-af','ebur128=peak=true','-f','null','-']
    report = sp.run(cmd, input=audio.astype('<f4').tobytes(), capture_output=True, check=True)
    stats = report.stderr.decode().rsplit('Summary:',1)[1]
    return float(stats.split('I:')[1].split()[0]),float(stats.split('Peak:')[1].split()[0])


level, peak = loudness(output)
amount = -15.5-level
for _ in range(3):
    raw = gain(amount)*output
    amp = np.max(np.abs(raw),axis=1)
    guard = maximum_filter1d(amp,round(sr*.018))
    reduction = np.minimum(1, gain(-1.88)/np.maximum(.001,guard))
    mastered = raw*gaussian_filter1d(reduction, .002*sr)[:,None]
    measured, true_peak = loudness(mastered)
    print('LUFS / dBTP', measured, true_peak, 'peak reduction', round(20*np.log10(min(reduction)),1))
    if abs(-15.5-measured) <= .12:
        break
    amount += -15.5-measured
assert true_peak < -1.1 and -16 < measured < -15
sf.write(out/'master.wav', mastered, sr, subtype='PCM_24')
for a,b,words in [(15.63,17.45,'[thunder over the harbour]'),(18.4,19.739,'[claws scraping]'),
                  (20.35,21.92,'[church bell tolls]'),(22.419,23.746,'[a shriek cuts off]'),
                  (26.76,29.387,'[bell fading into surf]')]:
    captions.append((a,b,words))


def stamp(t, separator):
    ms = round(1000*t)
    return f'00:00:{ms//1000:02}{separator}{ms%1000:03}'


for extension, separator in [('srt',','),('vtt','.')]:
    lines = ['WEBVTT\n'] if extension=='vtt' else []
    end = 0
    for i,(a,b,label) in enumerate(sorted(captions)):
        assert a >= end and a < b <= 30, (label,a,b,end)
        lines.append(f'{i+1}\n{stamp(a,separator)} --> {stamp(b,separator)}\n{label}\n')
        end = b
    (out/('trailer.'+extension)).write_text('\n'.join(lines))
