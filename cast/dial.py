"""Ink, scratches and moisture for Kit's 44 mm wristwatch. Coordinates in mm."""
from pathlib import Path
from io import BytesIO
from math import pi, sin, cos
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont

root = Path('public/type')
rng = np.random.default_rng(417)
n = 2048
k = n/48
ink = Image.new('L',(n,n))
pin = ImageDraw.Draw(ink)


def font(name, height):
    t = TTFont(root/(name+'.woff2'))
    t.flavor = None
    file = BytesIO()
    t.save(file)
    file.seek(0)
    return ImageFont.truetype(file,round(k*height))


def place(x,y):
    return ((24+x)*k,(24-y)*k)


def line(draw, points, width, value):
    draw.line([place(x,y) for x,y in points], fill=value, width=max(1,round(width*k)))


def circle(draw, x,y,r, width, value):
    draw.ellipse([place(x-r,y+r),place(x+r,y-r)], outline=value, width=max(1,round(width*k)))


def words(label, y, height, advance, brightness):
    face = font('text',height)
    for i,letter in enumerate(label):
        pin.text(place((i-.5*(len(label)-1))*advance,y),letter,fill=brightness,font=face,anchor='mm')


face = font('text',3.01)
for i in range(60):
    a = pi*i/30
    x,y = sin(a),cos(a)
    # Fine outer chapter and paint inset in the brass bezel.
    if i%5==0:
        pin.text(place(x*11.55,y*11.55+.115),str(i//5 or 12),anchor='mm',fill=208,font=face,stroke_width=1)
    for r,s,w,v in [(16.7,17.06,.105,163),(18.93,19.56 if i%5 else 20.01,.087 if i%5 else .23,159)]:
        line(pin,[(r*x,r*y),(s*x,s*y)],w,v)
    for f in [.25,.5,.75]:
        b = pi*(i+f)/30
        line(pin,[(r*sin(b),r*cos(b)) for r in (16.4,16.87)],.043,101)
for r,amount,w in [(9.72,86,.037),(13.02,142,.052),(13.27,91,.033),
                   (16.99,122,.05),(17.24,105,.047),(18.8,150,.073),(20.19,173,.058)]:
    circle(pin,0,0,r,w,amount)
words('MORROW',-5.72,2.34,1.42,223)
words('17 JEWELS',-7.67,1.154,.656,176)
for s in [-1,1]:
    line(pin,[(s*3.38,-7.7),(s*4.38,-7.7)],.046,183)
    line(pin,[(s*1.93,0),(s*2.36,0)],.055,171)

scratches = Image.new('L',(n,n))
scar = ImageDraw.Draw(scratches)
for i in range(1460):
    centre = rng.uniform(-23,23,size=2)
    r = np.linalg.norm(centre)
    if r<17.48 and i%5: continue
    angle = rng.normal(.48,.19) if r<17.52 and i%3 else rng.uniform(-pi, pi)
    direction = [cos(angle),sin(angle)]
    length = rng.lognormal(-.69,.73)
    line(scar,[centre,centre+length*np.array(direction)],rng.uniform(.009,.036),int(rng.uniform(44,163)))

# Branches cross the long split already modelled above the second hand.
def fissure(points,width):
    for a,b in zip(points,points[1:]):
        count = max(2,int(np.linalg.norm(np.array(b)-a)*6))
        p = np.linspace(a,b,count)+rng.normal(size=(count,2))*.032
        line(scar,p,width,int(rng.uniform(174,243)))


for path in [
    [(-11.6,12.7),(-7.2,9.82),(-6.94,6.05),(-4.33,4.1),(-3.16,-2.07),(-3.84,-3.12)],
    [(-6.94,6.05),(-8.71,4.06),(-8.27,2.89),(-10.,.89),(-10.8,.68)],
    [(-7.34,9.88),(-6.73,11.73),(-5.88,12.72),(-5.47,15.28),(-5.71,16.47)],
    [(-8.47,10.75),(-9.62,10.33),(-11.18,10.84),(-13.47,10.61)],
    [(-8.7,4.02),(-10.98,4.61),(-12.91,3.79),(-14.22,3.85)],
    [(-4.33,4.1),(-1.44,3.97),(-.65,4.87)],
    [(-4.8,4.55),(-4.14,6.31),(-4.39,7.11)],
    [(-3.85,1.39),(-3.31,1.04),(-2.16,1.35)]]:
    fissure(path,.053)

# Height field for tiny separate beads. Its screen-space derivatives give
# the crystal a different reflected highlight as the wrist turns.
water = np.zeros((n,n),dtype='float32')
for j in range(440):
    r = min(.78,rng.lognormal(-2.11,.79))
    x,y = rng.uniform(-23,23,size=2)
    if np.hypot(x,y)<9 and r>.18: continue
    u,v = place(x,y)
    x0,x1 = int(u-r*k*1.5),round(u+r*k*1.5)
    y0,y1 = int(v-r*k*1.5),round(v+r*k*1.5)
    a,b = np.mgrid[y0:y1,x0:x1]
    d = ((a-v)/(r*k*rng.uniform(1,1.284)))**2+((b-u)/(r*k))**2
    value = (np.maximum(1-d,0)**.68)*min(.98,r**.46)
    water[y0:y1,x0:x1] = np.maximum(water[y0:y1,x0:x1],value)
wear = Image.new('L',(n,n))
dots = ImageDraw.Draw(wear)
for i in range(16300):
    x,y = rng.uniform(-23,23,2)
    r = rng.lognormal(-3.72,.641)
    dots.ellipse([place(x-r,y+r),place(x+r,y-r)],fill=int(rng.uniform(42,239)))
film = np.maximum(np.asarray(scratches), np.asarray(wear)*.414)
fields = [ink,Image.fromarray(film.astype('uint8')),Image.fromarray((water*255).astype('uint8'))]
atlas = Image.merge('RGB',[a.resize((1024,1024),Image.Resampling.LANCZOS) for a in fields])
atlas = Image.fromarray(((np.asarray(atlas).astype('uint16')+6)//12*12).clip(0,255).astype('uint8'))
atlas.save('public/cast/dial.webp',lossless=True,method=6)
