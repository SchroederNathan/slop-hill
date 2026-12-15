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


def haunt(m,side,s):
    keys=np.array([
        [.836,.613,.172,.037,.048],[.885,.612,.164,.052,.062],[.964,.615,.133,.064,.073],
        [1.091,.618,.084,.069,.081],[1.25,.617,.036,.088,.097],[1.343,.616,-.022,.097,.104],
        [1.416,.613,-.062,.071,.095],[1.486,.6,-.073,.089,.113],
        [1.64,.577,-.061,.107,.129],[1.815,.503,-.024,.132,.126],
        [1.922,.462,.012,.146,.157],[2.011,.422,.016,.154,.15],
        [2.09,.386,-.009,.12,.11],[2.134,.359,-.035,.054,.077]
    ])
    def weights(p):
        y=p[...,1]
        return chain(y,[(.851,'Wrist'+s),(.983,'Elbow'+s),(1.312,'Elbow'+s),
                        (1.544,'Shoulder'+s),(1.924,'Shoulder'+s),(2.132,'Yoke')])
    curve=PchipInterpolator(keys[:,0],keys[:,1:])
    def folds(y,a,edge=0.):
        x,z,w,d=np.moveaxis(curve(y),-1,0)
        kind=.6+.401*smooth(1.58,1.22,y)
        flesh=.0061*np.cos(9.*a+10.*y)+.0033*np.sin(17.*a-11.6*y)
        lichen=.0041*np.sin(67.*y+3.46*np.cos(6.*a)+2.16*side)
        r=(flesh+lichen)*kind+edge
        return vec((x+(w+r)*np.sin(a))*side,y,z+(d+r)*np.cos(a)),r
    y=np.linspace(.836,2.134,m.steps(76,16))[:,None]
    a=np.linspace(0.,tau,m.steps(36,10),endpoint=False)[None]
    v,r=folds(y,a)
    c=mix('ae956f','35271d',smooth(.91,1.36,y-.031*np.sin(8.*a)))
    m.grid(v,shade(c, .93+r*9.),SKIN,weights(v),reverse=side<0)
    t=np.linspace(0.,1.,m.steps(61,12))[:,None]
    edge=1.29+.093*np.cos(a)+.039*np.sin(8.*a)+.033*np.sin(15.*a+side)
    y=edge+t*(2.132-edge)
    v,r=folds(y,a,.031+.024*smooth(1.52,1.204,y))
    dye=mix('282323','5e3d30',smooth(1.61,1.267,y))
    m.grid(v,shade(dye,.8+3.*r),CANVAS,weights(v),reverse=side<0)
    threads(m,v[0],weights,671+side,n=37,reach=.211)
    if m.lod<3:
        m.tube(v[0],.0038,'87724d',THREAD,lambda t,a,v:weights(v),6,closed=True)
        # Bone beads in three rough bracelets. The strings are a little
        # looser than the bend at the wrist.
        for i in range(3):
            y=.938+.033*i+.011*np.cos(a[0]*2.+i*.81)
            row=folds(y,a[0],.008)[0]
            m.tube(row,.0047,'493426',CORD,lambda t,a,v:weights(v),5,closed=True)
            if m.lod<2:
                for j in range(14):
                    p=row[int(len(row)*j/14)]
                    dye='b9a87d' if (i+j)%3 else '846b49'
                    m.ellipsoid(p,[.014,.012,.014],dye,SHELL,weights(p),8,6)
    base,basis=hand(m,side,s,'tide',1.489)
    if m.lod<2:
        for i,key in enumerate(['Index','Middle','Ring','Little']):
            if i==2 and side==1:
                continue
            name=key+'1'+s
            p=m.rig[name]
            n=unit(m.rig[key+'2'+s]-p)
            m.ring(p+n*.029,n,.0139,.0042,'b59957',BRASS,name,17,6)
            if i==1:
                stud(m,p+.029*n+.014*X*side,X*side,.008,name,'b8995b',False)


def shawl(m):
    # A wet black mantle. Pleats radiate from the neckline down past the
    # elbows. The hanging portion lags the shoulder on its own joints.
    keys=np.array([
        [.439,.004,-.254,.682,.358],[.786,.003,-.229,.724,.319],
        [1.065,.0,-.217,.766,.311],[1.357,.0,-.182,.788,.327],
        [1.581,.004,-.156,.757,.331],[1.835,.011,-.093,.679,.315],
        [1.991,.0,-.043,.599,.287],[2.079,.018,-.047,.561,.272],
        [2.145,.009,-.022,.481,.234],[2.19,.003,-.016,.373,.207],
        [2.241,.015,.006,.229,.166],[2.308,.006,.031,.127,.113],
    ])
    curve=PchipInterpolator(keys[:,0],keys[:,1:])
    for side,s in sides:
        def weight(v):
            x,y,z=np.moveaxis(v,-1,0)
            back=chain(y,[(1.166,'Hips'),(1.641,'Frame'),(2.086,'Yoke'),(2.277,'Mast')])
            hanging=chain(y,[(1.094,'Flounce'+s),(1.624,'Shawl'+s),
                             (1.943,'Shoulder'+s),(2.111,'Yoke')])
            return blend(back,hanging,smooth(.17,.671,x*side))
        def silk(t,y,edge=0.):
            x,z,w,d=np.moveaxis(curve(y),-1,0)
            dip=smooth(2.134,1.787,y)
            root=.387+.206*dip+.624*smooth(1.63,1.033,y)
            a=root+(pi+.019-root)*t
            c,sn=np.cos(a),np.sin(a)
            spiral=18.*a+.776*np.sin(6.43*y+a*4.)+1.28*np.cos(4.26*y+3.*a+side)
            wire=np.sin(spiral)+.46*np.sin(spiral*2.+y*7.81)
            ripple=np.sin(23.*y+5.768*c+1.43*np.cos(9.*a))
            r=(.0217*wire+.0076*ripple)*(.521+.536*dip)+edge
            x=x+side*sn*(w+r)
            z=z+c*(d+r)+.13*smooth(.477,.044,t)*dip-.054*(1.-c*c)
            y=y+.0117*sn*side
            p=vec(x,y,z)
            grime=.53*np.cos(52*a+11*y)+.268*wire+.22*ripple
            color=mix('141716','31393b',.523+.134*grime)
            color=mix(color,'493d2f',.737*smooth(1.304,.723,y+.131*grime))
            return p,color
        t=np.linspace(0.,1.,m.steps(69,15))[None]
        u=np.linspace(0.,1.,m.steps(83,15))[:,None]
        hem=1.232-.573*t+.134*np.cos(9.46*t+side)+.073*np.cos(34.16*t+side)+.041*np.sin(141.*t)
        hem=np.maximum(hem,.489)
        y=hem+(2.296-hem)*u
        v,dye=silk(t,y)
        m.grid(v,dye,WOOL,weight(v),loop=False,reverse=side<0)
        threads(m,v[0],weight,4413+side,.276,62)
        if m.lod<3:
            for index in [0,1,2]:
                row=v[:,index]
                m.tube(row,.0034,'88734e' if index!=1 else '4a3122',CORD,
                       lambda t,a,v:weight(v),6)
            # Red embroidered outer border.
            t0=np.linspace(.011,.112,m.steps(11,4))[None]
            y0=1.396+.776*u+.068*np.sin(13.4*t0+side)
            band=silk(t0,y0,.008)[0]
            m.grid(band,'49231f',CANVAS,weight(band),loop=False,reverse=side<0)
            m.tube(band[:,-1],.0037,'bd9752',CORD,lambda t,a,v:weight(v),6)
            if m.lod<2:
                for j in range(12):
                    f=round((j+.3)*len(band)/12)
                    line=band[f]
                    at=line[len(line)//2]
                    stud(m,at,np.array([.77*side,.231,.641]),.0093,weight(at),'a88a48',False)
        if m.lod<2:
            # A split at the back is held together by blind stitches.
            for a in (.947,.981):
                line=silk(a,1.077+u[:,0]*1.111,.0047)[0]
                m.tube(line,.00311,'564534',CORD,lambda t,a,v:weight(v),5)
            for i in range(12):
                tip=np.linspace(.945,1.,m.steps(11,5))
                y=1.587+.044*i-.013*side*smooth(.945,1.,tip)
                line=silk(tip,y,.006)[0]
                line[-1,0]=.003*side+.009
                m.tube(line,.00268,'92754a',THREAD,lambda t,a,v:weight(v),6)
        # Tattered silk braid and tassels.
        anchor=np.array([[.174,2.196,.112],[.382,2.062,.244],[.417,1.821,.297],
                         [.394,1.632,.243],[.454,1.462,.284],[.492,1.298,.314]])*[side,1.,1.]
        def tie(t,a,v):
            return chain(t,[(.033,'Yoke'),(.267,'Braid'+s),(.399,'Braid'+s),(.73,'Knot'+s)])
        for sign in [-1.,1.]:
            def twist(v,t,a,r):
                return v+sign*.0063*vec(np.sin(71.*t),.13*np.cos(71.*t),np.cos(71.*t))
            m.tube(anchor,.00743,'957446' if sign<0 else '463324',CORD,tie,8,76,deform=twist)
        knot='Knot'+s
        m.ellipsoid(anchor[-1],[.031,.042,.032],'796039',BRASS,knot,16,11)
        if m.lod<2:
            rng=np.random.default_rng(126+side)
            for i in range(19):
                a=i*tau/19
                end=anchor[-1]+vec(.033*np.sin(a),-rng.uniform(.14,.205),.033*np.cos(a))
                path=[anchor[-1],.5*(anchor[-1]+end)+.006*Z,end]
                m.tube(path,[.0054,.0033,.0021],'886738' if i%3 else '604222',THREAD,knot,4,7)
        haunt(m,side,s)
