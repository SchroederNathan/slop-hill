"""The Toller’s divided mourning clothes. The train sways separately from the feet."""
from math import tau, pi
import numpy as np
from scipy.interpolate import PchipInterpolator

from model import (X,Y,Z,CANVAS,WOOL,LEATHER,BRASS,RUBBER,CORD,SHELL,SKIN,THREAD,
                   gauss,vec,unit,smooth,mix,shade,loft,sat,chain,blend)
from tailor import stud,patch
from hands import hand

sides=[(1,'_L'),(-1,'_R')]


def sabot(m,side,s):
    ankle,toe,knee='Ankle'+s,'Toe'+s,'Knee'+s
    def weight(p):
        return blend(blend(ankle,toe,smooth(.109,.218,p[...,2])),knee,smooth(.128,.297,p[...,1]))
    shoe=np.array([
        [.002,.201,.066,.079,.198],[.016,.201,.065,.09,.202],
        [.041,.201,.065,.093,.199],[.055,.201,.065,.094,.197],
        [.058,.201,.061,.085,.191],[.082,.201,.059,.087,.19],
        [.099,.201,.05,.082,.178],[.108,.201,.038,.078,.151],
        [.119,.201,.016,.073,.111],[.147,.202,.009,.068,.089],
        [.208,.201,.003,.061,.074],[.238,.198,-.002,.067,.077],
        [.269,.199,-.002,.075,.088],[.308,.197,.004,.071,.078]
    ])
    curve=PchipInterpolator(shoe[:,0],shoe[:,1:])
    u=np.linspace(0.,tau,m.steps(45,14),endpoint=False)[None]
    def contour(h,a,extra=0.):
        x,z,w,d=np.moveaxis(curve(h),-1,0)
        sn,c=np.sin(a),np.cos(a)
        k=.611+.371*smooth(.073,.187,h)
        z=z+(d+extra)*np.sign(c)*np.abs(c)**k
        x=x+(w+extra)*np.sign(sn)*np.abs(sn)**k-.013*smooth(.043,.25,z)
        y=h+.022*smooth(.158,.264,z)+.005*gauss((z-.007)*19.)
        return vec(side*x,y,z)
    for i,j,dye,material in ((0,3,'262522',RUBBER),(3,13,'4c392c',LEATHER)):
        key=shoe[i:j+1,0]
        h=np.unique(np.r_[key,np.linspace(*key[[0,-1]],m.steps(19,5))])[:,None]
        v=contour(h,u)
        m.grid(v,shade(dye,.972+.11*np.sin(13.*u+h*33.21)),material,weight(v),reverse=side<0)
        if i==0:
            disk=v[0]
            q=np.vstack([disk,disk.mean(0)])
            idx=np.arange(len(disk))
            face=np.column_stack([idx,np.roll(idx,-1),idx*0+len(idx)])
            m.add(q,face if side<0 else face[:,::-1],'1a1917',RUBBER,weight(q))
    if m.lod<2:
        for height in (.046,.062,.176,.25):
            p=contour(height,u[0],.002)
            m.tube(p,.004,'78603c',LEATHER,lambda t,a,v:weight(v),6,closed=True)
        for h in (.138,.191,.259):
            a=np.linspace(0.,tau,m.steps(45,17),endpoint=False)[None]
            y=h+np.linspace(-.017,.017,m.steps(6,3))[:,None]+.012*np.sin(a+h*14.)
            v=contour(y,a,.005)
            m.grid(v,'3c2e21',LEATHER,weight(v),reverse=side<0)
            at=contour(h+.012*np.sin(1.31+h*14.),1.31,.009)
            stud(m,at,[side,.01,.276],.012,weight(at))
    keys=np.array([[.232,.202,.003,.056,.068],[.266,.199,.011,.078,.088],
                   [.311,.198,.015,.082,.096],[.379,.191,.017,.078,.083],
                   [.467,.181,.031,.071,.079],[.587,.173,.044,.078,.086],
                   [.631,.176,.036,.081,.084],[.853,.167,.009,.104,.111],
                   [1.048,.149,-.046,.117,.121],[1.253,.11,-.053,.094,.103]])
    p,u,h=loft(keys,m.steps(49,11),m.steps(26,8))
    crease=.0072*np.sin(h*98.+5.3*np.cos(u)+side*.671)+.0031*np.cos(u*9.+h*16.9)
    p+=vec(np.sin(u),0.,np.cos(u))*crease[...,None]
    p[...,0]*=side
    w=chain(h,[(.557,knee),(.723,'Hip'+s),(.997,'Hip'+s),(1.167,'Hips')])
    m.grid(p,shade('302c26',.87+crease*7.),WOOL,w,reverse=side<0)


def threads(m,edge,skin,seed,reach=.192,n=48):
    if m.lod>1:
        return
    rng=np.random.default_rng(seed)
    for i in range([n,n//3][m.lod]):
        p=edge[rng.integers(len(edge))]
        t=np.linspace(0.,1.,m.steps(10,4))
        size=.011+reach*rng.random()**2
        size=min(size,p[1]-.05)
        sway=.011*np.sin(8.*t+i)*t
        line=p+vec(sway,-size*t,.017*np.sin(t*7.35)*t)
        thick=rng.uniform(.00089,.0046)
        color=mix('1b1b18','776042',rng.random())
        m.tube(line,thick*(1.-.87*t),color,THREAD,skin(p),4)


def coat_skin(p,s):
    x,y,z=np.moveaxis(p,-1,0)
    body=chain(y,[(1.194,'Hips'),(1.356,'Waist'),(1.526,'Frame')])
    back=chain(y,[(.42,'Fringe'+s),(.796,'Train'+s),(1.064,'Train'+s),(1.239,'Hips')])
    front=chain(y,[(.526,'Knee'+s),(.784,'Hip'+s),(.991,'Hip'+s),(1.198,'Hips')])
    below=blend(back,front,smooth(-.276,.132,z))
    return blend(below,body,smooth(1.085,1.314,y))


def gown(m):
    keys=np.array([[.042,.003,-.137,.472,.43],[.334,.014,-.106,.467,.407],
                   [.514,-.011,-.076,.444,.395],[.796,.017,-.056,.412,.342],
                   [1.024,-.009,-.058,.336,.284],[1.214,0.,-.066,.302,.253],
                   [1.293,-.008,-.093,.296,.226],[1.388,.004,-.125,.261,.19],
                   [1.443,0.,-.151,.204,.131]])
    curve=PchipInterpolator(keys[:,0],keys[:,1:])
    y=np.linspace(1.284,1.459,m.steps(23,7))[:,None]
    a=np.linspace(0.,tau,m.steps(69,18),endpoint=False)[None]
    r=.0079*np.sin(11.*a+78.71*y)+.0038*np.cos(125.*y-7.13*a)
    w=np.interp(y,[1.284,1.367,1.419,1.459],[.234,.286,.189,.097])
    z=np.interp(y,[1.284,1.367,1.419,1.459],[-.098,-.123,-.174,-.217])
    brim=vec((w+r)*np.sin(a),y,z+(.73*w+r)*np.cos(a))
    m.grid(brim,shade('352c21',.981+r*13.12),LEATHER,chain(y,[(1.35,'Waist'),(1.53,'Frame')]))
    for side,s in sides:
        def pleat(t,y,extra=0.):
            x,z,w,d=np.moveaxis(curve(y),-1,0)
            split=.223*smooth(.98,.293,y)-.011+.048*side
            a=split+(pi+.037-split)*t
            c,sn=np.cos(a),np.sin(a)
            v=1.44-y
            wind=.412+.66*smooth(1.296,.676,y)
            thread=16.*a+1.291*np.sin(8.*a+3.63*v)+.931*np.cos(8.03*v+a*5.+side)
            fold=.0261*np.sin(thread)+.0098*np.sin(thread*2.+3.2*v)+.0031*np.cos(51.*a+8.14*v)
            drag=.0056*np.sin(v*53.4+4.73*sn+.51*side)*smooth(.319,.072,y)
            r=(fold+drag)*wind+extra
            x+=side*sn*(w+r)
            z+=c*(d+r)-.13*smooth(.637,.062,y)*smooth(.43,-.86,c)
            p=vec(x,y,z)
            line=.54*np.cos(31.*a+7.16*y)+.29*np.sin(a*67.+y*14.)+.37*np.sin(19.*a+7.14*y)
            wet=smooth(.703,.233,y+.082*line)
            dye=mix('1c2221','3d4040',.371+fold*9.14+.112*line)
            dye=mix(dye,'39251e',wet*.78)
            dye=mix(dye,'847256',gauss((y+.056*line-.364)*18.)*.39)
            return p,dye,wet
        def bottom(t):
            torn=.073*np.cos(t*19.23+side*.536)+.031*np.sin(t*82.44+side)+.027*np.sin(224*t)
            return .251+torn+.122*np.cos(t*pi)+.114*gauss((t-.206)*39.)
        t=np.linspace(0.,1.,m.steps(76,16))[None]
        u=np.linspace(0.,1.,m.steps(83,16))[:,None]
        h=np.maximum(.094,bottom(t))
        y=h+(1.413-h)*u
        v,dye,wet=pleat(t,y)
        m.grid(v,dye,WOOL,coat_skin(v,s),wet,loop=False,reverse=side<0)
        threads(m,v[0],lambda p:coat_skin(p,s),861+side)
        if m.lod<3:
            for q in (v[:,0],v[0]):
                m.tube(q,.00417,'735136',THREAD,lambda t,a,v:coat_skin(v,s),6)
            # A long strip of faded, tarnished red brocade.
            t=np.linspace(.023,.176,m.steps(18,6))[None]
            y=.302+1.04*u+.079*(t-.091)**2+.021*np.cos(37.*t+side)
            panel,_,_=pleat(t,y,.013)
            color=mix('451e1c','7f442f',.491+.137*np.cos(57.*t+7.67*y)+.19*np.sin(y*11.73+t*34.))
            m.grid(panel,color,CANVAS,coat_skin(panel,s),reverse=side<0,loop=False)
            for q in [panel[:,1],panel[:,-2],panel[0]]:
                m.tube(q,.00387,'a78344',CORD,lambda t,a,v:coat_skin(v,s),5)
            if m.lod<2:
                for j in range(9):
                    index=(j+1)*len(u)//10
                    line=panel[index]
                    m.tube(line,.00186,'a58753',THREAD,lambda t,a,v:coat_skin(v,s),5)
                    q=line[len(line)//2]
                    stud(m,q,[side*.42,.0,.86],.008,coat_skin(q,s),'a99863',False)
                threads(m,panel[0],lambda p:coat_skin(p,s),611+side,.132,26)
        if m.lod<3:
            for k in range(5):
                t=np.linspace(0,1,m.steps(69,17))
                y=1.31+.016*k-.047*np.cos(t*4.3+side*.243)
                f=pleat(t,y,.0147)[0]
                m.tube(f,.0112 if k%2 else .0087,'806549' if k%2 else '39291e',CORD,
                       lambda t,a,v:coat_skin(v,s),6)
        sabot(m,side,s)
