"""Periodic skin, hide, metalwork and mourning cloth. One map spans 36 centimetres."""
from pathlib import Path

import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter
from scipy.spatial import cKDTree
from PIL import Image

from model import sat,smooth,gauss,vec,unit

out=Path('public/cast')
out.mkdir(parents=True,exist_ok=True)
rng=np.random.default_rng(417)
N=1024
tau=2*np.pi
y,x=np.mgrid[:N,:N].astype('f4')/N


def grid(f,h=None,warp=None):
    h=h or f
    q=rng.standard_normal((h,f),dtype=np.float32)
    u,v=warp if warp is not None else (x,y)
    sample=map_coordinates(q,(v*h,u*f),order=3 if max(f,h)<111 else 1,mode='grid-wrap')
    return (sample-sample.mean())/sample.std()


def fractal(f=4.,fall=.68,h=1.,warp=None):
    total=np.zeros_like(x)
    a=1.
    while f<=N*1.02 and f*h<=N*1.02:
        total+=a*grid(int(f),max(1,int(f*h)),warp)
        a*=fall
        f*=2.
    return total/total.std()


def cells(count,warp=None):
    u,v=warp if warp is not None else (x,y)
    points=rng.random((count,2))
    region=cKDTree(points,boxsize=(1.,1.))
    where=np.column_stack([(u%1).ravel(),(v%1).ravel()])
    dist,nearest=region.query(where,k=2,workers=4)
    d=dist.reshape((N,N,2)).astype('f4')*np.sqrt(count)
    return d[...,0],d[...,1]-d[...,0],nearest[:,0].reshape(N,N)


def noise():
    return rng.standard_normal(x.shape,dtype=np.float32)


def field(f,amp=.016):
    return x+amp*fractal(f,.526),y+amp*fractal(f,.526)


def dotted(n,thin,thick):
    dots=np.zeros_like(x)
    xp,yp=rng.integers(0,N,(2,n))
    dots[yp,xp]=rng.uniform(.331,1.,n)
    dots=gaussian_filter(dots,thin,mode='wrap')*(tau*thin*thin)
    return sat(dots+thick*gaussian_filter(dots,thin*2.1,mode='wrap'))


board=Image.new('RGB',(6*292,292*2))
def maps(index,name,dye,mark,wear,h,rough,amount):
    # Negative forward difference of height in texel units. Derivatives
    # wrap just like the colour field, including the four corners.
    u=(np.roll(h,1,1)-np.roll(h,-1,1))*amount
    v=(np.roll(h,1,0)-np.roll(h,-1,0))*amount
    n=unit(vec(u,v,1.))
    data=[vec(dye,mark,wear),vec(.5+.5*n[...,0],.5+.5*n[...,1],rough)]
    for j,surface in enumerate(data):
        assert np.isfinite(surface).all()
        pixels=np.rint(sat(surface)*255).astype('u1')
        image=Image.fromarray(pixels)
        target=out/(name+('-n' if j else '')+'.webp')
        image.save(target,quality=93 if j else 91,method=5)
        with Image.open(target) as check:
            p=np.array(check)
            assert p.shape==(N,N,3)
            board.paste(check.crop((236,389,528,681)),(index*292,j*292))
            error=np.abs(p.astype('f4')-pixels)
            print(target,target.stat().st_size,'MAE',round(float(error.mean()),3),flush=True)


def flesh():
    warp=field(6,.02)
    pores=dotted(36271,.918,.32)
    freckle=sat(dotted(2604,1.83,.84)+.726*dotted(326,5.1,.55))
    capillary=cells(82,warp)[1]
    vein=gauss(capillary*42.)
    branch=gauss(cells(621,field(11,.009))[1]*26.)*gauss(capillary*7.)
    stain=fractal(5,.724)
    veins=sat(vein*(.51+.163*stain)+branch*.37)
    ripple=fractal(24,.633,.44,warp)
    grooves=gauss(cells(17302,field(68,.0019))[1]*9.)
    rough=fractal(97)
    shine=gauss(.63*stain)
    h=.23*rough+.586*ripple-.893*pores+veins*.831-.387*grooves+.09*noise()
    dye=.536+.056*stain+.034*ripple+.027*rough-.216*freckle-.138*pores-.1*veins-.039*grooves
    red=.401+.097*stain+veins*.443+.17*freckle+.067*ripple
    maps(0,'tissue',dye,red,.058+veins*.991+.49*freckle,h,.392+.064*rough-.104*shine+.032*noise(),.409)


def thread(warp,rows,cols,n,diagonal=0.):
    u,v=warp
    a,b=(u+v*diagonal)*tau*rows,v*tau*cols
    strand=(np.cos(a)*np.cos(b*.5)+np.sin(a*.5)*np.sin(b))
    weft=.588*np.cos(a)+.49*np.cos(b)+.766*strand
    rib=np.sin(a*.5+b*.5)*.47+.24*np.sin(a+b*2.)
    return weft+rib*.38+n*.281


def cloth():
    warp=field(8,.005)
    weave=thread(warp,182,148,noise())
    damage=fractal(3,.778)
    scuff=fractal(29,.871,.17)
    fleck=dotted(6518,1.32,.47)
    damp=smooth(.11,1.35,damage)
    dye=.478+.063*damage+.049*scuff+.083*weave+.23*fleck
    maps(1,'duck',dye,.395+.182*damage,.356+.089*weave+.187*scuff,
         .334*weave+.285*damage+.19*scuff+.46*fleck,.767+.038*weave-.168*damp,.372)
    warp=field(3,.0022)
    weave=thread(warp,116,134,noise(),.5)
    lint=fractal(171,.813,.113)
    hair=fractal(127,.891,.258,(y+warp[0],warp[1]))
    pills=dotted(92781,.729,.55)
    fuzz=hair*.477+lint*.443+.381*noise()
    texture=.343*weave+.276*fuzz+.26*damage+.148*pills
    maps(2,'serge',.458+.16*texture+.052*fuzz,.394+.137*scuff+.05*damage,
         .297+.119*lint+.194*pills,texture,.856+.041*fuzz-.079*damp,.366)


def cured():
    warp=field(21,.0066)
    d,crack,ids=cells(13204,warp)
    grain=rng.uniform(-1.,1.,13204).astype('f4')[ids]
    hard=gauss(crack*10.3)
    deep=.67*gauss(cells(213,field(9,.016))[1]*26.)
    wrinkle=fractal(21,.733,.34)
    pits=smooth(1.337,1.798,fractal(36,.733))
    rough=fractal(156,.684)
    peel=sat(.491*pits+.384*deep+.117*grain)
    relief=.224*grain-.33*d-.66*hard-.844*deep+.19*rough+.31*wrinkle-.43*pits
    maps(3,'hide',.52+.086*wrinkle+.082*rough-.061*hard-.19*deep+.094*peel,
         .531+.14*grain+.051*rough,.136+.761*peel,relief,.41+.078*wrinkle+.121*hard+.373*peel,.321)


def aged():
    patina=fractal(4,.762)
    speckle=fractal(67,.821)
    u,v=field(14,.0042)
    ding=gauss(fractal(39,.556,.114,(v+2*u,u))/.039)
    scrub=fractal(64,.87,.149)
    etch=smooth(.74,1.42,patina-.119*speckle)
    pits=smooth(.771,1.44,speckle+.681*patina)
    h=.19*patina+.049*noise()-.43*ding-.313*pits-.282*etch+.121*scrub
    maps(4,'oxide',.524+.072*patina+.064*scrub-.15*pits,.206+.619*etch+.162*pits,
         .271+.18*scrub+.169*patina+.217*ding,h,.296+.069*scrub+.28*etch+.138*pits,.59)
    warp=field(12,.014)
    wave=np.cos(tau*(warp[1]*32.+warp[0]*8.))
    pearl=fractal(12,.67,.34,warp)
    d,lines,_=cells(69,field(6,.023))
    mark=gauss(lines*76.)*smooth(-.66,1.116,pearl)
    pores=dotted(9036,.85,.411)
    h=.32*pearl+.093*wave+.073*noise()-.94*pores-.516*mark
    maps(5,'nacre',.5+.066*pearl+.018*wave-.24*mark-.237*pores,
         .437+.118*pearl+.243*mark,.113+.81*mark+.46*pores,
         h,.283+.057*pearl+.127*pores+.132*mark,.463)


if __name__=='__main__':
    flesh()
    cloth()
    cured()
    aged()
    board.save('.work/finishes.png')
