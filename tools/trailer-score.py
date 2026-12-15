"""Score and mix SLOP HILL at 48 kHz. Run from the game root."""
import json
from functools import lru_cache
from pathlib import Path
import subprocess as sp
import numpy as np
import scipy.signal as dsp
from scipy.ndimage import maximum_filter1d, gaussian_filter1d
import soundfile as sf

out = Path('.work/slop-hill-30-mix')
out.mkdir(parents=True, exist_ok=True)
sr, fps, length = 48000, 30, 30
rng = np.random.default_rng(417)
tau = 2*np.pi
start, silences = {}, []
frame = 0
for cut in json.loads(Path('tools/trailer-cut.json').read_text()):
    start[cut['scene']] = frame/fps
    if 'quiet' in cut:
        silences.append(((cut['end']-cut['quiet'])/fps, cut['end']/fps))
    if 'lead' in cut:
        start[cut['scene']] += cut['lead']/fps
        silences.append((frame/fps, start[cut['scene']]))
    frame = cut['end']
assert frame == length*fps and sr % fps == 0
time = np.arange(length*sr)/sr
# Read the exchange's actual switching edges at the two filmed clock
# positions. The new cut has no speech or telephone dialogue tracks.
model = json.loads(sp.check_output(['node', '--input-type=module', '-e', """
import {shots} from './tools/trailer-scenes.mjs'
import {ringing} from './app/deliveries.js'
import {jangle,knocks,tap} from './app/mail-sounds.js'
import foley from './app/foley.js'
import sounds from './app/sounds.js'
import {writeFileSync} from 'node:fs'
for(const [name,fn] of Object.entries({jangle,knocks,tap}))
  writeFileSync('.work/slop-hill-30-mix/'+name+'.f32',fn())
const light={}
for(const name of ['square','caller']){
  const {clock}=shots[name]
  const pulses=light[name]=[]
  let on=false
  for(let i=0;i<2000;i++){
    const current=ringing(0,clock+(i+.5)/1000)
    if(current&&!on)pulses.push(i/1000)
    on=current
  }
}
console.log(JSON.stringify({foley,sounds,light,bolt:shots.ship.flash}))
"""]))
fx, music = [np.zeros((len(time), 2)) for _ in range(2)]
church, room = [np.zeros(len(time)) for _ in range(2)]
splices = [0, *(a for a,b in silences), length]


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
    assert 0 <= at < length and -1 <= pan <= 1
    assert x.ndim == 1 and len(x) and np.isfinite(x).all()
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
    if name in ['jangle', 'knocks', 'tap']:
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
    assert 0 <= a < len(x) and span > 0 and speed > 0, (name, offset, span)
    x = x[a:a+round(span*hz)]
    return dsp.resample(x, round(len(x)*sr/(hz*speed)))


def sound(name, at, db, pan=0, speed=1, wet=0, offset=0, span=None, reverse=False, **kwargs):
    x = read(name, offset, span, speed)
    if reverse:
        x = x[::-1]
    place(x, at, db, pan, wet, **kwargs)


# Two primes beat against each other on the bell. The bowed notes follow
# its hum tone, minor third and twelfth, with a little pitch drift.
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


def held(source, at, span, db, side, speed, offset, width, reverse=False, wet=.52):
    # Stretch a short field recording without a looping pulse. Each
    # overlapping window retains the resonances of a slightly different
    # section of the recording. Randomise phase only on this distant layer.
    src = read(source, offset, width, speed)
    n = 8192
    count = round(sr*span)
    hop = n//4
    win = np.hanning(n)
    x = np.zeros(count+n)
    for p in range(0, count, hop):
        k = round((len(src)-n)*p/count)
        bins = np.fft.rfft(src[k:k+n]*win)
        phase = rng.uniform(-np.pi, np.pi, len(bins))
        x[p:p+n] += win*np.fft.irfft(abs(bins)*np.exp(1j*phase))
    body = band(x[n//2:count+n//2], 49, 5621)
    if reverse:
        body = body[::-1]
    place(body, at, db, side, wet, music, span*.28, span*.33)


def exchange(scene, db, side, wet):
    pulses = model['light'][scene]
    assert len(pulses) == 2 and abs(pulses[1]-pulses[0]-.634) < .0011
    for i,t in enumerate(pulses):
        at = start[scene]+t
        # The ringing remains at the exchange rate while the tail takes
        # on the pitch of the submerged bell.
        place(band(read('jangle'), 560, 5180), at, db-.7*i, side, wet, release=.19)
        sound('metal4', at-.008, db+5, side, .79, -.21, peak=True)
        sound('jangle', at+.042, db-14, -side, .499, .747, release=.28)
        sound('jangle', at+.143, db-20, -.51, .993, .37)


garden, cinema, ward = [start[k] for k in ('garden','screen','ward')]
ship, vigil, wheel = [start[k] for k in ('ship','vigil','wheel')]
nave, masks, yard, span = [start[k] for k in ('nave','faces','yard','span')]
caller, answer, coast = [start[k] for k in ('caller','answer','coast')]
assert len(silences)==3 and abs(masks-20)<.05

# The square. Under the rain, one of the two bells hangs in the air
# long after the hammer has stopped. Someone is close enough to breathe.
for side in [-1,1]:
    sound('rain', 0, -34.4, side*.81, 1+side*.048, -.146, 4+side*2, 5.99, attack=.126, release=1.1)
    sound('wind', .06, -34.9, side*.62, .892+side*.07, 0, 12+side*7, 5.38, attack=1.23, release=1.1)
exchange('square', -28.1, .218, .681)
held('jangle', .691, 4.873, -36.8, -.32, .236, 0, .58)
strings(.12, 5.912, bell/8, -28.7, -.069, 1.62)
sound('breath0', 1.824, -32.8, -.17, .818, -.178, attack=.087, release=.55)
sound('splash1', 2.143, -34, .46, .87, -.32)
sound('metal0', 2.512, -25, .41, .626, -.56, peak=True)
sound('boot1', 2.598, -28.8, .3, .843, .29)
# The knock comes from inside the glasshouse. A second set answers
# from the opposite side in the empty auditorium.
sound('heart', garden+.036, -12.8, -.061, .831, -.29, peak=True)
sound('boot2', garden+.56, -28.3, -.184, .756, .471)
sound('creak', garden+.054, -30, -.42, .676, .687, .03, 1.482, attack=.081, release=.392)
held('creak', garden-.416, 3.176, -34, .46, .694, .892, .899, True)
strings(garden-.072, 3.176, bell*.498, -34.3, -.059, .321)
sound('knocks', 4.287, -10.7, .623, .939, .683, peak=True)
sound('tap', 4.292, -15, .694, .723, .41, peak=True)
sound('drag', 4.676, -34.8, .523, .65, .733, attack=.074, release=.58)
sound('sleeve1', 4.666, -31, -.125, .764, -.12)
rise(5.097, cinema+.017, -35, -.41)

# The cinema. The dry sprocket sound jumps a tooth as the film cuts.
sound('reel', cinema-.253, -30.1, .361, .899, -.36, attack=.218, release=.034)
sound('reel', cinema+1.932, -29.3, .061, .827, -.41, span=.37, release=.113)
sound('static', cinema-.017, -38, .22, .894, -.19, 1.24, 2.12, attack=.173, release=.131)
sound('hollow', cinema+.047, -28.8, .1, .831, .669, dest=music)
metal(cinema+.004, bell*1.192, -32.461, -.16, 2.718)
metal(cinema+.942, bell*1.007, -33.87, .38, 2.02)
sound('creak', cinema+1.372, -29, -.2, 1.17, -.66, 2.751, .726, release=.281)
sound('knocks', cinema+1.617, -12.3, -.86, .943, -.366, peak=True)
sound('drag', cinema+1.659, -31.4, -.21, .94, -.316, attack=.093, release=.476)
strings(cinema+.377, 4.15, bell*.251, -29.3, .017, .064)
held('clang0', cinema+1.18, 3.23, -32.5, .3, .538, 0, 1.083, True)
# Hospital mains hum. The fluorescent ballast struggles once before
# the room goes dark. Dip the harmonics with the light in the picture.
sag = ward+1.635
t = clock(silences[0][0]-ward)
voltage = 1-.89*(envelope(t,1.622,1.669)-envelope(t,1.733,1.803))
mains = 59.86*t + .097*np.sin(1.67*t)
filament = sum(np.sin(tau*h*mains)/h for h in (2,4,6,8,12))
hum = voltage*(filament+.031*noise(t,948,3740))
place(hum, ward, -35.7, -.22, -.26, attack=.074, release=.024)
sound('sleeve0', ward+.026, -32.3, -.722, .521, -.43, attack=.061)
sound('breath1', ward+.431, -29.6, .173, .767, -.17, reverse=True)
sound('creak', ward+1.347, -29.6, .17, 1.459, -.39, 2.681, .816, release=.171)
rise(ward+.395, sag, -33.7, -.11)
sound('switch', sag-.019, -14.5, -.22, 1.341, -.23, peak=True)
sound('static', sag+.085, -28.4, .213, 1, -.237, 1.19, .11)
accent(sag+.079, -11.7, bell/6.27, .714)
sound('static', silences[0][0]-.162, -27.1, -.037, 1, -.28, 1, .162, attack=.125)
sound('switch', silences[0][0]-.103, -11.4, -.17, 1.523, peak=True)

# Low water, high water. Time the recorded thunderclap to the first
# bolt. At the change of tide leave only its low, submerged tail.
for side in [-1,1]:
    sound('rain', ship, -32.8, .759*side, .977+side*.037, -.16, 12+side*6, 2.173, attack=.066, release=.148)
    sound('wind', ship+.063, -35, .59*side, .958, 0, 12+side*5, 2.184, attack=.174, release=.26)
sound('fire', ship+.016, -28.6, -.603, .876, -.17, 1.73, 1.769, attack=.107, release=.45)
sound('heart', ship+.138, -14.673, -.047, .793, -.135, peak=True)
horn = band(read('signal', 0, 2.3, .918), 39, 424)
place(horn, ship+.109, -26.3, .227, .679, music, .132, .42)
held('clang2', ship+.048, 2.169, -29.8, -.627, .473, 0, 1.079, True)
bolt = ship+model['bolt']
sound('thunder', bolt-1.445, -22.9, .011, 1, .473, 0, 1.91, attack=.56, release=.181)
sound('collapse', bolt+.049, -9.7, .04, .721, .631, peak=True)
accent(bolt+.096, -8.46, 42.4, 2.64)
place(band(read('thunder', 1.432, 2.736, .74), 35, 392), vigil, -24.82, -.02, .49, attack=.12, release=1.65)
for side in [-1,1]:
    wave = read('wave'+str(int(side>0)), 0, None, .759+side*.09)
    place(band(wave,57,1117), vigil-.038, -27.6, side*.689, .37, attack=.17, release=.62)
sound('splash0', vigil+.42, -29.7, -.59, .58, .739)
sound('splash1', vigil+1.419, -31.75, .493, .821, .618)
metal(vigil+.409, bell*.5, -29.2, -.36, 3.18, full=True)
metal(vigil+1.16, bell*.596, -32.4, .166, 3.3)
strings(vigil+.137, 5.637, bell/8, -28.47, .132, .389)

# Ferris wheel to rose window. A slowed metal hinge opens into the
# pitches of the bell. Footsteps echo without a visible source.
held('creak', wheel-.468, 2.643, -31.6, .352, .453, 1.719, 1.612)
sound('creak', wheel-.231, -28.7, -.3, .532, .666, .725, 1.399, release=.575)
for side in [-1,1]:
    sound('wind', wheel-.661, -33.7, side*.718, .9+side*.134, .31, 11+side*5, 2.347,
          attack=.789, release=.516)
metal(wheel-.118, bell*1.192, -30.5, .182, nave-wheel+.126, True, True)
strings(wheel-.384, 4.073, bell*.251, -32, .045, .636)
rise(wheel+.741, nave+.017, -32.1, -.33)
accent(nave, -9.6, 47.8, 1.882)
metal(nave+.009, bell, -25.9, .06, 4.416, full=True)
sound('tread1', nave+.217, -16.7, .322, .797, .906, peak=True)
sound('tread0', nave+1.179, -13.4, -.19, .914, .817, peak=True)
held('clang0', nave+.197, masks-nave, -34.2, -.182, .443, .12, 1.387, True)
strings(nave+.416, masks-nave+.096, bell*.372, -30.53, .069, .073)
strings(masks-.46, 3.39, bell*.596, -32.2, -.16, .111)
# Five distances for a single exhalation, heard just before the tilt.
for side,speed in zip([-.62,.49,.14,-.29,.73],[.542,.764,.871,1.164,.613]):
    sound('tollerAir', masks-.594+.319*speed, -35.29, side, speed, .476, span=.782, attack=.147, release=.244)
sound('tollerCall', masks-.046, -24.18, .035, .816, .526, span=.926, release=.42)
sound('metal5', masks+.051, -13.79, -.11, .522, .822, peak=True)
accent(masks+.024, -10.61, 51.3, .844)

# A backward rush through the churchyard and under the tracks. Shift
# the gravel into metal and let a dragging scrape pass from ear to ear.
for side in [-1,1]:
    sound('rain', yard-.228, -32.8, side*.667, .91+side*.06, -.06, 8+side*5, 3.154, attack=.353)
    sound('wind', yard-.126, -33, -.72*side, .875+.077*side, .167, 12+side*6, 2.351, attack=.212)
for i,at in enumerate([yard+.036, yard+.468, yard+.864, yard+1.246, span+.019, span+.358, span+.706]):
    ground = ('stone' if i<4 else 'metal')+str((4+i)%6)
    side = (-1 if i%2 else 1)*.23
    sound(ground, at, -17.7+i*.32, side, .756+.007*i, .644, peak=True)
    sound('boot'+str(i%4), at+.018, -30.9+i*.527, side, .983, -.33, release=.32)
    sound('heart', at, -19.1+.63*i, -side*.25, .921+.073*i, -.114, dest=music, peak=True)
for i,at in enumerate([vigil+1.025, wheel+.068, wheel+1.207, nave, nave+.866, nave+1.62, masks]):
    sound('heart', at, -20.91+.47*i, (-1)**i*.069, .773+.053*i, -.14, dest=music, peak=True)
sound('splash1', yard+.888, -32.7, -.421, .737, -.193)
sound('sleeve2', yard+1.237, -31, .38, .854, -.34)
accent(span+.023, -10.82, 42.69, 1.059)
end = silences[1][0]
for i in range(4):
    sound('drag', span-.331+.25*i, -33.86+1.513*i, -.74+.456*i, .72+.07*i, .478, .026, .794, release=.237)
held('clang1', yard+.013, 2.742, -32.3, -.41, .796, 0, 1.46, True)
strings(yard-.177, end-yard+.243, bell*1.007, -32.6, .301, .062)
rise(span-.647, end, -30.2, .391)
metal(span-.26, bell*1.485, -28.426, -.194, end-span+.26, True)
sound('switch', end-.072, -15.28, .063, 1.62, -.146, peak=True)

# Back at the call box there is no score. The exchange sounds
# much closer. The second ring dies before the intake of breath.
sound('rain', caller+.008, -39.1, .671, .932, -.117, 14, 2.256, attack=.264, release=.274)
sound('rain', caller+.042, -38.6, -.67, .853, -.077, 3, 2.141, attack=.169, release=.417)
exchange('caller', -27.7, -.333, .177)
sound('switch', caller+1.355, -19.42, -.308, 1.09, -.253, peak=True)
sound('breath2', answer-1.288, -28.89, .236, .873, -.137, span=1.037, reverse=True, attack=.213, release=.151)
sound('clerkAir', answer-.731, -36.3, .283, .724, -.231, span=.42, attack=.327, release=.055)
sound('creak', answer-.659, -30.921, .279, .81, -.19, 2.814, .277, release=.118)

# The answer lasts half a second. The transient starts with the
# cut, the tearing sound follows the head and the bass lands last.
sound('clang0', answer, -11.3, -.239, 1.181, .349, peak=True)
sound('collapse', answer+.018, -10.25, .106, .866, -.297, peak=True)
sound('clerkPain', answer+.016, -22.43, .131, .791, -.283)
sound('creelPain', answer+.014, -27.14, -.149, .893, .27)
sound('swing0', answer+.195, -25.92, .4, .772, -.114)
sound('creak', answer+.157, -28.6, -.231, 1.292, .417, .91, .653)
sound('jangle', answer+.064, -26.89, .317, .363, .49, reverse=True)
accent(answer+.23, -10.36, 51.624, .716)
sound('switch', silences[2][0]-.093, -10.625, -.04, 1.205, -.117, peak=True)

# A single toll over water. The very last sound is the same little
# tap that accompanied the first knock in the garden.
accent(coast, -9.46, bell/8, 2.83)
metal(coast+.006, bell, -25.6, .09, 3.787, full=True)
metal(coast+.119, bell*.498, -26.1, -.24, 3.72, full=True)
sound('wave1', coast+.109, -28.45, -.679, .673, .112, release=.56)
sound('wave0', coast+.296, -30.18, .733, .547, .163, attack=.16, release=.612)
sound('tap', 29.276, -19.3, .493, .721, .24, peak=True)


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
# Gate the room and the distant bell too. The silent intervals come
# from the picture edit, including the short break before the title.
# Pull away from the sources just before the knocks. Narrow the sound
# field with the picture at the screen, and hold back the last breath.
def ride(points):
    fader = np.full(len(time), float(points[0][1]))
    for (a,lo),(b,hi) in zip(points,points[1:]):
        assert a < b
        fader += (hi-lo)*envelope(time,a,b)
    return gain(fader[:,None])


score = ride([(0,-1), (2.2,-2.1), (4.14,-8), (4.91,-6), (cinema,-.2),
              (7.32,-3), (8.43,-5), (9.634,0), (14.09,0), (15.394,-3.9),
              (16.63,-1.4), (nave,.5), (18.416,-1.7), (19.927,-1),
              (22.719,0), (26.842,0), (27.33,-1.6), (29.1,-2.6)])
perspective = ride([(0,-.95), (2.42,-1.35), (3.637,-3.4), (4.074,-7.43),
                    (4.246,-3.729), (4.914,-3.1), (5.386,-4.164), (cinema,-.45),
                    (7.23,-2.773), (7.354,.1), (8.371,-4.652), (8.913,-4.225),
                    (9.647,0), (13.48,0), (15.771,-2.21), (nave,-.39),
                    (18.115,-1.67), (19.77,-.55), (21.371,-.631), (23.289,.4),
                    (caller,-1.59), (25.184,-1.063), (25.858,-5.29), (26.023,-9.23),
                    (answer,0), (26.49,0), (coast,-1), (28.424,-1.329)])
width = ride([(0,.1), (4.29,1.27), (cinema,-1.986), (7.374,1.125),
              (ward,-1.083), (ship,.157), (vigil,1.296), (nave,0),
              (22.,1.198), (caller,-.983), (answer,1.523), (coast,.342)])
output = (fx + air)*perspective + music*score
mid = np.mean(output, axis=1, keepdims=True)
output = mid + width*(output-mid)
for cut, new in silences:
    output *= (1-envelope(time,cut-.014,cut)+envelope(time,new,new+.018))[:,None]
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
captions = [
    (.1, 2.712, '[a telephone rings in the rain]'),
    (garden, 4.156, '[wet footsteps]'),
    (4.277, 5.633, '[three knocks to the right]'),
    (cinema, 7.32, '[projector rattles]'),
    (7.35, 8.691, '[three knocks to the left]'),
    (8.81, silences[0][0], '[electrical hum falters and stops]'),
    (ship+.146, 12.729, '[distant foghorn]'),
    (bolt, 14.928, '[thunder gives way to rushing water]'),
    (wheel, 16.832, '[metal creaks]'),
    (nave, masks-.399, '[a church bell tolls, footsteps echo]'),
    (masks-.327, yard+.178, '[a chorus of groans]'),
    (yard+.221, span-.034, '[running footsteps on gravel]'),
    (span, silences[1][0], '[metal scrapes past, then silence]'),
    (caller+.272, answer-.184, '[a telephone rings, then a sharp breath]'),
    (answer-.119, silences[2][0], '[a sudden screech]'),
    (coast, 29.522, '[a bell fades into the surf]'),
]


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
