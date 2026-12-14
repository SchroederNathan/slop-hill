"""Cut the Mariners' rose from a shared drawing for glass and transmitted sun."""
from math import cos, sin, pi, sqrt
from random import Random
from PIL import Image, ImageDraw
from scipy.ndimage import map_coordinates, gaussian_filter
import numpy as np

S = 3
N = 1024
D = S * N
rng = Random(74593)
noise = np.random.default_rng(944)
lead = '#100f12'
deep = ['#345194','#31437d','#374889','#2b5e95','#292c64','#3458a1','#385ea1']
jade = ['#38afb4','#45b69e','#2c6d7a','#448ba1','#3e94b7','#356f92']
wine = ['#bf473d','#952840','#9c3543','#be4944','#d25239','#dd6a34']
gold = ['#f6c354','#da7638','#fcc65c','#f1a741','#f0af4e','#e38633']
white = ['#ede8b6','#ffffcb','#ebf4e1','#c1ddde','#fff4b6','#fad683']
im = Image.new('RGB', (D,D), lead)
d = ImageDraw.Draw(im)

def v(point):
    return tuple(round(S*(512+a)) for a in point)

def pol(r,t):
    return (r*cos(t),r*sin(t))

def line(points,w=2,colour=lead):
    d.line([v(p) for p in points],colour,max(1,round(w*S)),joint='curve')

def poly(points,palette,w=3):
    d.polygon([v(p) for p in points],rng.choice(palette) if isinstance(palette,list) else palette)
    line([*points,points[0]],w)

def circle(x,y,r,palette,w=2.5):
    c=rng.choice(palette) if isinstance(palette,list) else palette
    d.ellipse([v((x-r,y-r)),v((x+r,y+r))],c,lead,round(S*w))

def arc(r,a,b,n=6):
    return [pol(r,a+(b-a)*i/n) for i in range(n+1)]

def ring(a,b,n,colors,shift=0,w=2):
    for j in range(n):
        t=(j+shift)*2*pi/n
        e=t+2*pi/n
        poly(arc(b,t,e)+arc(a,e,t),colors[j%len(colors)],w)

def star(x,y,r,n=8):
    pts=[]
    for i in range(2*n):
        a=i*pi/n
        h=r*(.371 if i%2 else 1 if i%4==0 else .633)
        pts.append((x+h*cos(a),y+h*sin(a)))
    poly(pts,white,1.7)
    circle(x,y,3.663,gold,1.2)

# A cut horizon viewed through a wheel of compass points.
circle(0,0,352,deep)
for j in range(92):
    a=j/92*2*pi
    b=a+2*pi/92
    x,y=0,-76
    end=(x+537*cos(a+.018),y+537*sin(a+.018))
    p=(x+537*cos(b+.018),y+537*sin(b+.018))
    poly([(x,y),end,p],([gold,deep,jade,deep,deep,deep,deep,white][j%8]),2.1)
for i in range(51):
    t=2*pi*i/51
    length=rng.uniform(129,282)
    def ray(t,h):return (h*cos(t),h*sin(t)-76)
    poly([ray(t,62),ray(t+.057,length),ray(t+.12,64)],gold if i%2 else wine,2.2)
for i in range(35):
    t=i*2*pi/35
    q=(i+1)*2*pi/35
    poly([(r*cos(a),r*sin(a)-76) for a,r in ((t,94),(t+.071,128),(q,94),(t+.05,89))],white if i%5==2 else gold,2)
circle(0,-76,91,gold,4)
circle(0,-76,80,white,3)
for i in range(15):
    t=i*2*pi/15
    for s in [-1,1]:
        line([(0,-76),(s*79*cos(t),-76+79*sin(t))],1.67)
circle(0,-76,27,'#fff8ce',2.5)

# Five rows of overlapping breakers. Each crest is two pieces of glass.
for row in range(6):
    h=42+row*49
    pts=[]
    for i in range(-4,4):
        x=i*107+(row%2)*53-34
        ph=rng.randint(-8,8)
        def wave(t):
            return h+ph-21*cos(2*pi*t)+6*sin(4*pi*t)
        hill=[(x+j*107/16,wave(j/16)) for j in range(17)]
        keel=[(x+j*107/16,wave(j/16)+54-9*sin(j*pi/16)) for j in range(16,-1,-1)]
        poly(hill+keel,jade if (i+row)%2 else deep,3)
        poly(hill+[(xx,yy+9+8*sin(j*pi/16)) for j,(xx,yy) in enumerate(reversed(hill))],white if (row+i)%3==1 else jade,2.2)

# The little packet boat is the same two-masted silhouette on the quay crest.
poly([(-181,31),(181,31),(123,98),(79,124),(-89,124),(-138,96)],wine,5)
poly([(-187,21),(187,21),(175,44),(-175,44)],gold)
for i in range(10):
    x=-130+i*28.85
    circle(x,65,8.35,white,2.5)
poly([(-119,84),(122,84),(98,105),(-87,105)],deep,3)
for i in range(7):
    x=-123+i*39
    line([(x,41),(x*0.73,103)],1.6)
for x,y,r,side in [(-35,-206,1.,-1),(64,-134,.693,1)]:
    poly([(x-4,y),(x+4,y),(x+6,24),(x-4,24)],gold,2.6)
    poly([(x,y),(x+side*55*r,y+12),(x,y+25)],wine,2.8)
    def curve(t,u):
        return (x+side*r*(8+u*(139*t+19*sin(t*pi))),y+33*r+t*187*r-12*r*u*sin(pi*t))
    for j in range(6):
        for i in range(3):
            a,b=j/6,(j+1)/6
            s,t=i/3,(i+1)/3
            poly([curve(a,s),curve(a,t),curve(b,t),curve(b,s)],gold if i==0 else white,1.9)
    line([curve(0,0),curve(1,1),curve(1,0),curve(0,0)],4)
    line([(x,y),(x+.992*side*184*r,26)],2.6)
for j in [0,1]:
    x=-30
    poly([(x+6,-169+j*87),(x+6,-89+j*87),(x+63,-89+j*87)],white,2.1)
for i in range(-2,3):
    x=83*i
    points=[(x-49+4*j,127+12*sin(pi*j/12)) for j in range(24)]
    line(points,11,lead)
    line(points,5.2,'#dab64d')

# Mask the scene outside the centre medallion and join each painted panel
# to a pair of alternating leaves around the perimeter.
mask=Image.new('L',(D,D),0)
ImageDraw.Draw(mask).ellipse([v((-242,-242)),v((242,242))],255)
im=Image.composite(im,Image.new('RGB',(D,D),lead),mask)
d=ImageDraw.Draw(im)
ring(242,257,92,[gold,white,gold,gold],0,2.7)
ring(256,284,144,[wine,deep,jade,wine],0,2.35)
for i in range(24):
    t=i*pi/12
    a=t-pi/24
    b=t+pi/24
    pts=arc(284,a,b,6)+arc(443,b,a,9)
    poly(pts,deep if i%2 else jade,4)
    poly([pol(285,t),pol(337,a+.014),pol(380,t),pol(337,b-.014)],wine if i%2 else deep,2.6)
    poly([pol(381,t),pol(409,a+.011),pol(450,t),pol(409,b-.011)],white if i%2 else gold,3)
    p=pol(340,t)
    circle(*p,27.3,gold,2.9)
    circle(*p,20.1,deep if i%2 else wine,2.8)
    star(*p,16.43)
    q=pol(406,t)
    circle(*q,13.8,wine if i%2 else jade,2.1)
    for j in [-1,1]:
        poly([pol(358,t+j*.087),pol(372,t+j*.058),pol(398,t+j*.108),pol(379,t+j*.124)],gold if i%2 else wine,2.45)
    circle(*pol(299,a),10,white,2)
    if i%2:line([pol(258,a),pol(452,a)],5.5)
ring(446,456,96,[gold],0,2.1)
ring(456,475,192,[jade,deep,deep,jade],0,2)
ring(475,492,96,[gold,white,wine,gold],.5,2)
ring(492,507,144,[wine,deep],0,2.7)
for j in range(16):
    q=pi*j/8
    circle(*pol(467,q),15.2,white,3)
    circle(*pol(467,q),7.8,wine,2.2)
for i in range(33):
    t=rng.random()*2*pi
    r=rng.uniform(110,506)
    path=[pol(r,t)]
    for j in range(rng.randint(2,5)):
        r-=rng.uniform(4,19)
        t+=rng.uniform(-.046,.059)
        path.append(pol(r,t))
    line(path,1.01,'#322d2d')
for i in range(12):
    t=rng.uniform(0,2*pi)
    r=rng.uniform(303,466)
    poly([pol(r,t),pol(r+19,t+.003),pol(r+36,t+.028),pol(r+7,t+.04)],'#fff4db',1.45)

# Ripples from rolling the molten sheet, trapped air and uneven lead seams.
def field(n,sigma=0):
    m=noise.standard_normal((n,n)).astype('f')
    if sigma:m=gaussian_filter(m,sigma)
    u=Image.fromarray(m).resize((N,N),Image.Resampling.BICUBIC)
    p=np.asarray(u)
    return p/max(1e-6,p.std())

a=np.asarray(im.resize((N,N),Image.Resampling.LANCZOS)).astype('f')/255.
Y,X=np.mgrid[:N,:N]
warp=[t+field(43)*.48+field(191)*.28+field(N)*.071 for t in (Y,X)]
a=np.stack([map_coordinates(a[:,:,k],warp,order=1,mode='reflect') for k in range(3)],axis=-1)
seed=field(16)*.042+field(52)*.067+field(163)*.112+field(406)*.039+field(N)*.048
a=np.maximum(0,a)*(1.+seed[:,:,None])
a+=np.maximum(0,field(593)-2.)[:,:,None]*.112
a*=np.where(((X-512)**2+(Y-512)**2)<508**2,1.,.141)[:,:,None]
m=Image.fromarray(np.round(np.clip(a,0,1)*255).astype('uint8'))
m.save('public/surface/mariners.webp',method=6,quality=95)
print('Mariners rose',m.size)

