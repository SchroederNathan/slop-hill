"""A drowned procession wrapped around a bronze warning bell."""
from math import tau, pi
import sys

import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.spatial.transform import Rotation

from model import (Rig, X, Y, Z, SKIN, GUM, ENAMEL, CANVAS, WOOL, RUBBER, LEATHER, BRASS,
                   CORD, HAIR, INK, GLASS, SHELL, THREAD, smooth, sat, gauss, unit, vec,
                   shade, mix, blend, chain, rgb, loft)
from tailor import stud, tangent_basis, patch
from hands import finger_bones, hand
from glb import export
from procession import gown, shawl

sides = [(1,'_L'),(-1,'_R')]
# Angle of pitch, yaw and cant. All masks look in slightly different
# directions, as if drawn to calls on separate lines.
masks = [
    ('Proxy', [.022,2.447,.213], [9,-6,-12], 1.18),
    ('Near_L', [.299,2.307,.166], [-8,27,-19], .831),
    ('Near_R', [-.283,2.359,.159], [12,-23,24], .942),
    ('Far_L', [.471,2.161,.078], [18,66,-29], .792),
    ('Far_R', [-.497,2.127,.042], [6,-61,36], .754),
]
axes = {k: Rotation.from_euler('xyz',r,degrees=True).as_matrix().T for k,_,r,_ in masks}


def rig():
    r = Rig()
    r.add('Hips','Root',[0.,1.187,-.051])
    r.add('Waist','Hips',[.004,1.351,-.096])
    r.add('Frame','Waist',[.0,1.553,-.161])
    r.add('Yoke','Frame',[-.006,2.116,-.089])
    r.add('Mast','Yoke',[.013,2.265,.041])
    r.add('Bell','Yoke',[.006,2.069,.067])
    r.add('Clapper','Bell',[.006,1.936,.067])
    for name,p,_,size in masks:
        r.add(name,'Mast' if name=='Proxy' else 'Yoke',np.asarray(p)-axes[name][2]*.021)
    for side,s in sides:
        r.add('Hip'+s,'Hips',[side*.154,1.16,-.048])
        r.add('Knee'+s,'Hip'+s,[side*.175,.624,.042])
        r.add('Ankle'+s,'Knee'+s,[side*.203,.122,-.003])
        r.add('Toe'+s,'Ankle'+s,[side*.203,.052,.173])
        r.add('Train'+s,'Hips',[side*.156,1.116,-.237])
        r.add('Fringe'+s,'Train'+s,[side*.201,.583,-.368])
        r.add('Ribs'+s,'Frame',[side*.207,1.806,-.227])
        r.add('Shoulder'+s,'Yoke',[side*.434,2.007,.024])
        r.add('Elbow'+s,'Shoulder'+s,[side*.618,1.42,-.062])
        r.add('Wrist'+s,'Elbow'+s,[side*.613,.873,.169])
        r.add('Shawl'+s,'Shoulder'+s,[side*.45,1.981,-.082])
        r.add('Flounce'+s,'Shawl'+s,[side*.643,1.303,-.193])
        r.add('Braid'+s,'Yoke',[side*.263,2.151,.083])
        r.add('Knot'+s,'Braid'+s,[side*.395,1.642,.162])
        finger_bones(r,side,s,'tide',1.489)
    return r


shape = np.array([
    [-.153,.013,.031,.049],[-.142,.044,.049,.045],[-.12,.069,.064,.037],
    [-.082,.089,.087,.018],[-.024,.111,.109,.0],[.023,.109,.116,-.001],
    [.068,.114,.116,.003],[.121,.108,.112,.002],[.144,.089,.087,.013],
    [.159,.05,.066,.017],[.164,.02,.061,.016]
])
blank = PchipInterpolator(shape[:,0],shape[:,1:])


def porcelain(a,y,index):
    w,d,z=np.moveaxis(blank(y),-1,0)
    sn,cs=np.sin(a),np.cos(a)
    x=w*sn
    z=z+d*cs
    bone=np.abs(x)
    # The lighter ridge around each recessed eye is broken on one side.
    eyex=.0445+.00187*np.cos(index*4.3)
    lid=y-.022-(bone-.044)*.136-sign_bias(x,index)*.00136
    reach=(bone-eyex)/.0327
    orbital=gauss(reach)*gauss(lid/.029)
    brow=gauss(reach*.817)*gauss((lid-.031+.00638*reach*reach)/.0139)
    eye=gauss(reach*.88)*gauss((lid+.003)/.012)
    shut=lid+.006-.0053*reach*reach
    lash=gauss(shut/.00286)*gauss(reach**2*1.17)
    z+=.012*brow-.023*orbital+.0097*eye-.0047*lash
    z+=.0045*gauss((lid+.014)/.007)*gauss(reach*.933)
    bridge=.0094+.0046*gauss((y+.028)*27.34)
    z+=.0286*gauss(x/bridge)*gauss((y+.007)/.0523)
    z+=.027*gauss(x/.0165)*gauss((y+.024)/.015)
    nostrils=gauss((bone-.0139)/.0049)*gauss((y+.035+.23*(bone-.014))/.0029)
    z+=.017*gauss((bone-.018)/.00987)*gauss((y+.03)/.0081)-.009*nostrils
    z+=.0063*gauss((bone-.006)/.0045)*gauss((y+.045)/.013)
    # Flattened cheeks, hollow temples and an unusually narrow, almost
    # whistling mouth. The glaze is worn away down to black clay inside.
    z+=.017*gauss((bone-.068)/.029)*gauss((y+.018-.09*bone)/.024)
    z-=.019*gauss((bone-.077)/.017)*gauss((y+.063)/.026)
    z+=.0091*gauss((bone-.041)/.04)*gauss((y+.074)/.043)
    z+=.0122*gauss(x/.036)*gauss((y+.126)/.0193)
    z-=.0047*gauss((bone-.035+.34*(y+.065))/.0063)*gauss((y+.054)/.029)
    centre=-.077-.00236*np.cos(index*2.46)
    dy=y-centre+.003*gauss(x/.0054)-.0057*gauss((bone-.011)/.007)
    sx=.018 if index==0 else .024
    sy=.0167 if index==0 else .0041+.0071*(index%2)
    lip=np.sqrt((x/sx)**2+(dy/sy)**2)
    z+=.01071*gauss((lip-1.139)/.276)+.0092*gauss(lip*.682)
    z-=.043*smooth(.871,.559,lip)
    z+=.0018*np.sin(39.*x+12.*y+index)+.00065*np.sin(177.*y-43.*x+1.1*index)
    z=mix_scalar(d*cs+np.moveaxis(blank(y),-1,0)[2],z,smooth(.01,.71,cs))
    # Old firing cracks and black streaks in the low spots.
    shade0=mix('b3a489','eee3c8',.48+.153*np.sin(14.21*a+28.6*y+index)+.14*np.cos(47*y-12*a))
    shade0=mix(shade0,'5a4739',.67*orbital+.094*gauss((y+.089)/.017))
    shade0=mix(shade0,'513930',.63*gauss((lip-.844)*2.31))
    puddle=gauss((bone-eyex+.00571*np.sin(31*y+index*3.3))/.0048)*smooth(.019,.011,lid)
    puddle*=smooth(-.128,-.041,y)
    stain=sat(lash+.55*puddle+.97*nostrils+smooth(.946,.637,lip))
    shade0=mix(shade0,'17171a',stain*smooth(.13,.83,cs))
    aged=gauss((np.abs(a)-1.63)*7.)+gauss((y+.147)*163.)
    shade0=mix(shade0,'524a36',.49*sat(aged))
    return vec(x,y,z),shade0


def mix_scalar(a,b,t):
    return a+(b-a)*t


def sign_bias(x,index):
    return np.sin(index*2.41+x*84.)


def mask(m, index):
    name,at,_,size=masks[index]
    basis=axes[name]
    origin=np.array(at)
    near=index==0
    def place(q):
        return origin+size*q@basis
    ys=np.linspace(-.153,.164,m.steps(138 if near else 81,14))[:,None]
    a=np.linspace(-1.68,1.68,m.steps(131 if near else 76,11))[None,:]
    p,dye=porcelain(a,ys,index)
    q=place(p)
    m.grid(q,dye,ENAMEL,name,loop=False)
    back=origin-basis[2]*(.044*size)
    m.ellipsoid(back,np.array([.117,.163,.115])*size,'2c2924',WOOL,name,25,18,axes=basis)
    yoke=np.array([origin[0]*.61,2.086,-.038])
    seam=back-basis[2]*size*.041
    neck=[yoke,(yoke+seam)*.5-.026*Z,seam,back]
    def neck_skin(t,u,v):
        return blend('Mast' if near else 'Yoke',name,smooth(.09,.827,t))
    def neck_warp(v,t,u,r):
        return v+r*(.0073*np.sin(15*u+1.2*np.sin(7.6*t))+.0035*np.sin(49*t+u*5.))[...,None]
    m.tube(neck,np.array([.099,.077,.093,.093])*size,'624e3d',SKIN,neck_skin,25,26,deform=neck_warp)
    if m.lod<3:
        for line in [q[:,0],q[:,-1],q[0],q[-1]]:
            m.tube(line,size*.00368,'7e6b4f',SHELL,name,5)
        for side,s in sides:
            eye=np.linspace(-.726,.706,m.steps(22,7))
            x=.0445+.00187*np.cos(index*4.3)+eye*.0327
            y=.016+(x-.044)*.136+eye**2*.0053+sign_bias(x*side,index)*.00136
            w=blank(y)[:,0]
            a=np.arcsin(x/w)*side
            seam=place(porcelain(a,y,index)[0]+.0017*Z)
            m.tube(seam,.00084+.0011*(1.-eye**2),'1c1718',INK,name,5)
            if near and m.lod<2:
                for j in range(5):
                    f=round((len(seam)-1)*(.18+j*.153))
                    point=seam[f]
                    path=[point-.006*basis[1],point+.0048*basis[2],point+.009*basis[1]]
                    m.tube(path,.00087,'604738',THREAD,name,6,8)
            if m.lod<2:
                p=place(porcelain(side*1.283,.041,index)[0])
                stud(m,p,side*basis[0]+.33*basis[2],size*.0092,name,'82704a',False)
    if m.lod>=2:
        return
    rng=np.random.default_rng(617+index)
    for i in range(12 if near else 6):
        start=rng.choice([-1.,1.])*rng.uniform(.25,1.43)
        high=rng.uniform(.086,.16) if i%2 else rng.uniform(-.09,.035)
        u=np.linspace(0.,1.,m.steps(19,9))
        y=high-u*rng.uniform(.04,.131)
        y=np.maximum(y,-.152)
        a=start*(1.-u*rng.uniform(.28,.91))+.051*np.sin(u*11.86+i)+.037*rng.normal(size=len(y))
        pts=porcelain(a,y,index)[0]
        pts+=.00047*vec(np.sin(a),0.,np.cos(a))
        m.tube(place(pts),size*(.00031+.00066*(1.-u)),'5f5140',INK,name,4)
    if near and m.lod==0:
        for side,s in sides:
            for j in range(2):
                t=np.linspace(0.,1.,46)
                x=side*(.035+.016*j+.004*np.sin(8.91*t+2*j))
                y=.013-t*(.084+.022*side+.008*j)
                a=np.arcsin(x/blank(y)[:,0])
                tears=place(porcelain(a,y,index)[0])
                m.tube(tears,.0016+.00083*np.sin(28.*t),'332a24',GUM,name,7)


def wimple(m,index):
    name,at,_,scale=masks[index]
    basis=axes[name]
    origin=np.asarray(at)
    # The inside of the hood meets the mask behind its rim. Widely spaced
    # knife pleats surround the top, then fold towards the neck.
    a=np.linspace(-2.78,2.78,m.steps(89 if not index else 54,19))[None]
    k=np.linspace(0.,1.,m.steps(21,6))[:,None]
    w=np.sin(a)
    h=np.cos(a)
    folds=np.sin((16+index)*a+1.83*k+.53*np.cos(7*a+.62*k))
    folds+=.5*np.cos((30+2*index)*a-3.17*k-.644*np.cos(5*a))
    billow=np.sin(k*pi)
    ruffle=.0087*folds*billow**.42
    x=(.096+.049*billow+ruffle-.013*k)*w
    y=(.138+.064*billow+ruffle)*h+.021-.027*k
    z=.015-.18*k+.041*np.cos(a)*billow+.67*ruffle+.041*h
    q=origin+vec(x,y,z)@basis*scale
    dye=mix('18191a','464239',.54+.147*folds)
    m.grid(q,dye,WOOL,name,loop=False)
    if m.lod<3:
        ridge=q[int(.27*(len(q)-1))]
        m.tube(ridge,.0043*scale,'826b42',THREAD,name,6)
        if m.lod==0:
            for line in (q[:,0],q[:,-1]):
                m.tube(line,.0026,'786344',CORD,name,5)
    if m.lod<2:
        rng=np.random.default_rng(680+index)
        for i in range(19 if not index else 7):
            a=rng.choice([-1.,1.])*rng.uniform(.84,2.52)
            v=(a+2.78)/5.56
            p=q[len(q)//2,int(v*(q.shape[1]-1))]
            t=np.linspace(0.,1.,m.steps(13,6))
            l=rng.uniform(.121,.361)
            x=.017*np.sin(t*9.1+i*3.51)*t
            z=.011*np.cos(t*8.3+i*1.38)*t
            path=p+vec(x,-l*t,z)
            t0=rng.uniform(.00087,.00287)
            m.tube(path,t0*(1.-t*.854),'241e19',HAIR,name,4)


def foundry(m):
    # A lathed bell with a separate return surface. The wall is thickest
    # at the striking ring and thinner at the middle of the waist.
    profile=np.array([
        [.003,1.972],[.041,1.969],[.057,1.954],[.109,1.938],[.112,1.926],
        [.114,1.911],[.119,1.911],[.119,1.899],[.112,1.894],
        [.115,1.867],[.119,1.812],[.13,1.747],[.151,1.682],[.191,1.617],
        [.196,1.618],[.198,1.606],[.219,1.579],[.229,1.571],[.23,1.562],
        [.222,1.558],[.2,1.561],[.178,1.588],[.151,1.652],[.11,1.751],
        [.099,1.829],[.093,1.902],[.076,1.919],[.024,1.931],[.002,1.93]
    ])
    x,z=.006,.067
    a=np.linspace(0.,tau,m.steps(86,18),endpoint=False)[None,:]
    u=np.linspace(0.,len(profile)-1,m.steps(64,22))[:,None]
    r,y=PchipInterpolator(np.arange(len(profile)),profile)(u).transpose(2,0,1)
    chip=.0023*np.sin(6*a+8.*u)*gauss((u-17.4)*.94)
    r=r+chip-.0094*gauss((np.sin(a-.524)*27.))*gauss((u-17.41)*.71)
    v=vec(x+r*np.sin(a),y,z+r*np.cos(a))
    rust=.39*np.sin(11*a+2.71*u)+.43*np.sin(4*a+2.*np.sin(u*.611))+.272*np.cos(23*a-u*.674)
    dye=mix('695232','b08e54',.47+.46*rust)
    dye=mix(dye,'38534b',smooth(.04,.72,rust+.096*np.cos(a*71.+u*1.836)))
    dye=mix(dye,'403826',smooth(19.,23.,u)*.967)
    m.grid(v,dye,BRASS,'Bell',reverse=True)
    if m.lod<3:
        for height,radius in [(1.592,.216),(1.611,.197),(1.716,.141),(1.729,.137),
                              (1.866,.116),(1.884,.114),(1.9,.119)]:
            m.ring(np.array([x,height,z]),Y,radius,.0031,'c4a861',BRASS,'Bell',54,7)
    if m.lod<2:
        a=np.linspace(0.,tau,m.steps(132,72),endpoint=False)
        for sign in (-1.,1.):
            y=1.791+.038*np.sin(a*12.)*sign
            r=.126+.184*(1.791-y)
            nodes=vec(x+r*np.sin(a),y,z+r*np.cos(a))
            m.tube(nodes,.00293,'957849',BRASS,'Bell',5,closed=True)
        for i in range(12):
            a=(i+.5)*tau/12.
            normal=vec(np.sin(a),0.,np.cos(a))
            spot=np.array([x,1.81,z])+.12*normal
            stud(m,spot,normal,.0092,'Bell','ad9351',False)
    # Crown, swinging clapper and leather suspension straps.
    m.ring(np.array([x,2.009,z]),Z,.053,.015,'64533d',BRASS,'Bell',33,11)
    m.tube([[x,1.943,z],[x,1.863,z],[x,1.636,z],[x,1.532,z],[x,1.436,z]],
           [.026,.021,.017,.023,.008],'443725',BRASS,'Clapper',17,23)
    m.ellipsoid([x,1.546,z],[.056,.074,.056],'923d21',BRASS,'Clapper',25,17,detail=1.)
    for side,s in sides:
        path=[[.264*side,2.116,-.082],[.196*side,2.069,-.017],[.094*side,2.051,.06],
              [.011*side,2.044,.057]]
        m.tube(path,.0249,'422b20',LEATHER,'Yoke',12,16,flatten=.72)
    m.ring(np.array([x,2.068,z]),X,.04,.014,'80663a',BRASS,'Yoke',25,9)


def ribcage(m):
    # The heavy timber arch has grown a fan of tapered whalebone ribs.
    body=[(1.112,0.,-.073,.191,.102),(1.274,0.,-.101,.248,.137),
          (1.376,.004,-.175,.246,.112),(1.511,-.01,-.213,.173,.084),
          (1.673,.0,-.249,.164,.079),(1.843,.0,-.207,.196,.103),
          (1.963,.0,-.157,.249,.117),(2.058,.0,-.098,.349,.14),
          (2.147,.0,-.064,.383,.137),(2.211,.006,-.028,.239,.109),
          (2.241,.011,-.006,.093,.083)]
    p,a,y=loft(body,m.steps(62,17),m.steps(43,13))
    r=.0091*np.sin(14*a+1.81*np.cos(y*16.8))+.0056*np.cos(a*3.51+y*61.)
    p+=r[...,None]*vec(np.sin(a),0.,np.cos(a))
    def spine(y):
        return chain(y,[(1.161,'Hips'),(1.347,'Waist'),(1.571,'Frame'),(1.84,'Frame'),
                        (2.109,'Yoke'),(2.24,'Mast')])
    m.grid(p,shade('4c3929',.87+r*9.),SHELL,spine(y))
    for side,s in sides:
        scale=np.array([side,1.,1.])
        line=np.array([[.168,1.261,-.141],[.244,1.39,-.229],[.271,1.662,-.177],
                       [.305,1.856,-.119],[.38,2.039,-.076],[.251,2.119,-.053]])*scale
        m.tube(line,[.077,.068,.049,.055,.073,.097],'68422f',SHELL,
               lambda t,a,v:spine(v[...,1]),17,38)
        # A dark, uneven pectoral diaphragm behind the bell.
        q=np.linspace(0.,1.,m.steps(37,13))[:,None]
        u=np.linspace(0.,1.,m.steps(28,8))[None,:]
        y=1.321+.741*q+.031*u*u
        fold=.008*np.sin(u*31.+q*8.3)+.0068*np.cos(q*53.+8.3*u)
        x=(.042+.244*u+.034*q+.011*np.sin(7.*q))*side
        z=-.217+.095*u*u+fold+.041*np.cos(q*5.84)
        p=vec(x,y,z)
        m.grid(p,shade('483027',.92+fold*6.),SKIN,spine(y),loop=False,reverse=side<0)
        for j in range(7):
            h=j/6
            start=1.32+.108*j+.021*np.sin(side*j)
            x=.144+.068*h
            w=.311+.076*np.sin(h*1.937)
            drift=.063-.084*h
            line=np.array([[x,start,-.232],[.262+.037*h,start+.019,-.178],[w,start+.031,-.031],
                           [w-.016,start+.017,.121],[w-.076,start+drift-.026,.226],
                           [.143+.086*np.sin(pi*h),start+drift-.044,.292],
                           [.109+.091*np.sin(pi*h),start+drift+.006,.313]])*scale
            line[:,1]+=.013*np.sin(np.arange(len(line))*2.679+j*4.731+side)
            def helix(v,t,a,n):
                r=(.00184*np.sin(a*7.+t*4.3)+.00123*np.cos(t*66.+j))*(1-t**3)
                return v+r[...,None]*n
            def skin(t,a,v):
                return blend(spine(v[...,1]),'Ribs'+s,smooth(.15,.519,t))
            def dye(t,a,v):
                color=mix('613d2b','d5bd90',smooth(.06,.74,t+.048*np.sin(51.*t)))
                color=mix(color,'633b27',.28*gauss((t-.627)*26.)+.18*gauss((t-.884)*33.))
                return shade(color,.885+.061*np.cos(a*6.+8.1*t)+.047*np.sin(a*2.+57.7*t))
            r=np.array([.049,.047,.039,.031,.023,.016,.0015])*(.881+.162*np.cos(j*2.3))
            if side<0 and j in (2,5):
                line=line[:-1]
                r=r[:-1]
                line[-1]=line[-2]+(line[-1]-line[-2])*.69
                r[-1]=.0114
            p=m.tube(line,r,dye,SHELL,skin,17,35,axis=Y,flatten=.676,deform=helix)
            if m.lod<2:
                for index in [round(len(p)*.26),round(len(p)*.414)]:
                    pin=p[index]
                    m.tube(pin,.00321,'3e2820',CORD,skin(index/(len(p)-1),0,pin.mean(0)),6,closed=True)
        # Desiccated cords between the arches.
        if m.lod<3:
            rng=np.random.default_rng(405+side)
            for k in range([16,11,5][m.lod]):
                x=(.311+.039*rng.random())*side
                z=rng.uniform(-.033,.173)
                t=np.linspace(0,1,m.steps(21,6))
                length=rng.uniform(.091,.331)
                y=rng.uniform(1.654,2.0)-t*length
                q=vec(x+.026*np.sin(t*7.07+k),y,z+.047*np.sin(t*8.3+k*2.14))
                q[:,0]-=.082*side*np.exp(-t*12.)
                radius=rng.uniform(.0017,.0065)*(.5+.49*np.cos(t*5.41)**4)
                m.tube(q,radius,'854c34' if k%3 else '3e2c20',CORD,
                       blend(spine(q[:,1:2]),'Ribs'+s,.61),6)
        # Tarnished support straps over the top of the shoulders.
        shackle=np.array([[.071,2.169,.024],[.186,2.167,.091],[.36,2.117,.088],
                          [.446,2.083,.038],[.486,2.06,-.044]])*scale
        m.tube(shackle,[.046,.064,.071,.06,.021],'4e3828',LEATHER,'Yoke',17,23)
    foundry(m)


def sculpt(m):
    ribcage(m)
    gown(m)
    shawl(m)
    for index in range(len(masks)):
        mask(m,index)
        wimple(m,index)


if __name__=='__main__':
    export('Toller',rig(),sculpt,samples=12 if '--draft' in sys.argv else None)
