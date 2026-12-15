"""Condensation on cold glass. Pack skin contact, fog, and the order in
which a finger draws through the fog. The palm is in millimetres."""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.interpolate import CubicSpline

rng = np.random.default_rng(714)
n = 576
shape = (n, n)
def noise(r):
    src = rng.normal(size=shape)
    src = gaussian_filter(src, r)
    return (src-src.mean())/src.std()
def sat(a):
    return np.clip(a, 0., 1.)
def ease(width, a):
    t = sat(.5+a/width)
    return t*t*(3-2*t)

grain = noise(.52)
mottle = noise(2.3)
damp = noise(12.)
y, x = np.mgrid[:n, :n]*228/n
x = x-114+.17*noise(2.)+.07*grain+.71*noise(17.)
y = y+.14*noise(2.)+.61*noise(22.)
mark = np.zeros(shape)
ridges = np.zeros(shape)

def impression(x0, y0, rx, ry, inclination, pressure, whorl=0.):
    global mark, ridges
    theta = np.radians(inclination)
    u = np.cos(theta)*(x-x0)-np.sin(theta)*(y-y0)
    v = np.sin(theta)*(x-x0)+np.cos(theta)*(y-y0)
    # Uneven whorls curve around the pad. The pressure drops out in
    # the centre of the palm and over the folds between phalanges.
    d = np.hypot(u/rx,v/ry)
    t = sat(1.-d*d)*pressure
    e = np.hypot(u*(1.+.13*whorl),.85*v+whorl*2.45)
    ridge = .5+.5*np.sin(9.31*e+.44*mottle+whorl)
    ridges = np.where(t>mark, ridge, ridges)
    mark = np.maximum(mark,t)

# A left palm, pressed from the far side. Each fingertip comes down
# separately. Keep negative spaces between the thumb and the first pad.
for data in [
    (-28,39,7.8,11.7,12,.96),(-24.8,58,7.4,9.,10,.64),(-21.3,80.8,8.1,13.1,9,.71),
    (-5,25,8.5,12.,5,1.),(-3.5,47,7.2,9.7,6,.68),(-1.2,72.6,8.8,15.,3,.66),
    (18.5,32,7.6,11.9,-7,.93),(16.1,54,7.0,9.,-6,.76),(14.6,77,8.,14.,-6,.74),
    (43.,57.,6.4,9.6,-18,.895),(38.6,75,6.,8.1,-17,.61),(31.9,93.2,6.6,11.3,-18,.572),
    (-61,102,10.2,15.8,33,.963),(-50.9,123.6,9.,10.6,21,.549)]:
    impression(*data, whorl=rng.uniform(-1.,1.))
for data in [
    (-22.,108.,15.1,14.3,-4,.86),(-4.,103.8,17.6,13.6,2,.87),(14.7,105.4,15.8,13.7,-12,.893),
    (25.,115.,12.,13.,-3,.86),(23.,145.,14.,35.,-7,.74),(14.,172.,15.1,16.7,-4,.923),
    (-17.,161.,17.3,27.,29,.854),(-29.3,143.2,13.8,25.5,33,.893),
    (-14.,131.,19.1,19.,32,.34),(6.,123.,29.,21.,3,.29),(-1.,176.3,22.,12.,11,.626)]:
    impression(*data)
for a,b,c in [(115,-.134,.008),(126,.441,.0053),(148,-.91,.037),(181,.151,.0127)]:
    line = abs(y-a-b*x-c*x*x)
    mark *= .33+.67*ease(.739,line-.637)
contact = ease(.467,mark-.238+.05*damp+.072*mottle+.09*grain)
contact *= sat(mark*7.26)*(.614+.347*ridges)*sat(.97+.19*grain+.133*damp)
contact = sat(contact+.282*gaussian_filter(contact,(6.4,1.38)))
steam = np.exp(-((x/72.)**2+((y-115)/106.)**2)**1.45)
steam = sat(steam*(.847+.104*damp+.072*mottle+.137*grain)+.318*gaussian_filter(contact,11.))
steam *= ease(.109,np.minimum.reduce([x+114,114-x,y,228-y])/228)
img=np.rint(63*np.dstack([contact,steam,np.zeros_like(steam)]))/63
# Words are traced in time, including loops and small slips. A dark
# ridge gathers along either side of the path as the water is pushed out.
strokes=[
  [(23,137),(26,86),(29,55),(31,50),(45,85),(68,135),(70,139),(72,103),(76,49)],
  [(82,118),(100,106),(112,91),(103,88),(88,102),(86,127),(101,136),(125,117)],
  [(122,116),(146,71),(149,48),(143,48),(134,73),(131,113),(139,134),(162,111)],
  [(160,114),(181,74),(186,48),(180,41),(171,67),(164,108),(169,126),(181,132),(200,116)]
]
x += 114
time=np.ones(shape)*2.
weight=np.zeros(shape)
for i,path in enumerate(strokes):
    p=np.array(path)
    t=np.r_[0.,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
    c=CubicSpline(t,p)
    for v in np.linspace(0.,t[-1],int(t[-1]*.85)):
        u,w=c(v)
        a,b=max(0,int((u-12)*n/228)),min(n,int((u+12)*n/228))
        l,h=max(0,int((w-12)*n/228)),min(n,int((w+12)*n/228))
        s=np.s_[l:h,a:b]
        d=np.hypot(x[s]-u,y[s]-w)
        r=3.52+.482*np.sin(v*.086+i)-1.05*(2*v/t[-1]-1)**8+.21*grain[s]
        inside=d<r
        score=(i+v/t[-1])/4
        time[s]=np.minimum(time[s],np.where(inside,score,2.))
        weight[s]=np.maximum(weight[s],ease(.83,1.62-abs(d-r-1.61)))
writing=sat((time+.043)*.837)
# Copy on its own layer so the maps can be sampled independently.
scrape=np.dstack([writing,weight,np.rint(15*sat(.57+.136*grain+.12*mottle+.141*damp))/15])
atlas=np.concatenate((img,scrape),axis=1)
output=Image.fromarray(np.rint(255*atlas).astype('uint8'))
output.save('public/studio/steam.webp',lossless=True,method=5)
thumb=Image.fromarray(np.rint(255*np.hstack([sat(.7*contact+.42*steam),sat(1.-.631*weight)*(time>1)])).astype('uint8'))
thumb.resize((940,470)).save('.work/draw-cold.png')
print('Steam atlas',output.size,Path('public/studio/steam.webp').stat().st_size)
