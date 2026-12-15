"""The Creel, a six-footed tide scavenger carrying a collapsed willow pot."""
from math import pi, tau
import sys

import numpy as np
from scipy.interpolate import PchipInterpolator, CubicSpline

from model import (Rig, X, Y, Z, SKIN, GUM, SHELL, BRASS, ENAMEL, CANVAS, HAIR, THREAD,
                   CORD, LEATHER, WOOL, GLASS, INK, vec, unit, gauss, sat, shade, mix,
                   chain, smooth, blend, rgb)
from tailor import tangent_basis, patch, stud
from glb import export

# Torso, hidden basket yoke, throat, two buccal lips and six independent
# chains. A toe is fully extended in the rest pose.
sides = [(1, 'L'), (-1, 'R')]
limbs = [
    [[.204, .458, .288], [.544, .837, .681], [.593, .095, .833]],
    [[.235, .439, -.004], [.715, .809, -.013], [.869, .1, -.046]],
    [[.184, .466, -.256], [.495, .734, -.561], [.688, .097, -.778]],
]


def basis(index, side):
    foot = np.array(limbs[index][-1])
    out = unit(foot*[.82*side, 0., 1.347])
    return np.array([np.cross(Y, out), Y, out])


def rig():
    r = Rig()
    r.add('Keel', 'Root', [0., .477, -.047])
    r.add('Sack', 'Keel', [-.003, .479, -.186])
    r.add('Wicker', 'Keel', [0., .659, -.069])
    r.add('Crown', 'Wicker', [.094, .917, -.261])
    r.add('Throat', 'Keel', [0., .485, .267])
    r.add('Maw', 'Throat', [-.014, .494, .478])
    r.add('Palate', 'Maw', [0., .593, .621])
    r.add('Lower', 'Maw', [0., .397, .59])
    r.add('Crop', 'Keel', [0., .391, .046])
    for side, letter in sides:
        r.add('Lip'+letter, 'Maw', [.136*side, .484, .612])
        r.add('Taster'+letter, 'Maw', [.131*side, .365, .545])
        r.add('Frill'+letter, 'Taster'+letter, [.199*side, .259, .753])
        r.add('Feel'+letter, 'Maw', [.145*side, .615, .529])
        r.add('FeelEnd'+letter, 'Feel'+letter, [.247*side, .825, .793])
        for index, line in enumerate(limbs):
            key = str(index)+letter
            root, elbow, contact = np.asarray(line)*[side, 1., 1.]
            r.add('Arm'+key, 'Keel', root)
            r.add('Crook'+key, 'Arm'+key, elbow)
            r.add('Pad'+key, 'Crook'+key, contact)
            frame = basis(index, side)
            for number in range(3):
                offset = (number-1)*.035
                pos = contact+[offset, -.045, .051-.011*abs(number-1)]@frame
                r.add('Digit'+key+str(number), 'Pad'+key, pos)
                end = pos+[offset*.569, -.007, .063-.014*abs(number-1)]@frame
                r.add('Tip'+key+str(number), 'Digit'+key+str(number), end)
    return r


# At rest the abdomen is squeezed into the mouth of the trap. The lower
# hanging folds breathe on a different joint to the hard ribs above.
body = np.array([
    [-.617, .012, .636, .001, .001],
    [-.609, .012, .636, .051, .043],
    [-.582, .007, .621, .136, .117],
    [-.461, .025, .587, .197, .191],
    [-.32, .009, .576, .244, .257],
    [-.198, .008, .549, .272, .283],
    [-.021, .0, .53, .305, .271],
    [.133, .003, .541, .278, .256],
    [.198, .011, .524, .242, .216],
    [.286, -.007, .507, .227, .199],
    [.377, -.007, .51, .192, .16],
    [.435, -.011, .491, .167, .166],
    [.489, -.017, .494, .158, .138],
    [.514, -.017, .486, .129, .114],
    [.552, -.019, .483, .004, .003],
])
sac = PchipInterpolator(body[:, 0], body[:, 1:])


def bulk(a, z):
    x, y, w, h = np.moveaxis(sac(z), -1, 0)
    sn, c = np.sin(a), np.cos(a)
    lines = np.sin(a*11+z*6.78+1.213*np.cos(6*a-z*23.))
    rings = np.sin(z*55.4+4.782*c+.4*np.cos(z*43.+a*5.))
    fat = .009*lines+.013*rings+.0031*np.sin(a*39+z*94.)
    x = x+sn*(w+fat)
    y = y+c*(h+fat)-.026*gauss((c+.817)*3.)*gauss((z-.024)*6.37)
    return vec(x, y, z), rings, lines


def body_weights(v):
    y, z = v[..., 1], v[..., 2]
    w = chain(z, [(-.32, 'Sack'), (-.036, 'Keel'), (.185, 'Keel'), (.39, 'Throat'), (.55, 'Maw')])
    return blend(w, 'Crop', smooth(.538, .239, y)*gauss((z-.046)*4.074))


def hide(m):
    z = np.linspace(-.617, .552, m.steps(94, 14))[:, None]
    a = np.linspace(0., tau, m.steps(74, 18), endpoint=False)[None, :]
    v, rolls, ripple = bulk(a, z)
    pale = mix('ae9875', '4b352b', smooth(.211, .697, v[..., 1]+.043*rolls))
    dye = mix(pale, '33221d', .183*gauss((rolls+.93)*3.))
    m.grid(v, shade(dye, .912+.124*ripple), SKIN, body_weights(v), reverse=True)
    # Articulated ventral plates overlap towards the rear.
    rng = np.random.default_rng(417)
    for i, dz in enumerate(np.linspace(-.424, .307, [10, 9, 7, 5][m.lod])):
        u = np.linspace(-1., 1., m.steps(32, 9))[None, :]
        t = np.linspace(0., 1., m.steps(12, 4))[:, None]
        a = pi+u*(1.21+.21*np.cos(2.137*i))
        z = dz+.047*u*u+(t-.427)*.104
        p, r, l = bulk(a, z)
        offset = .012*np.sin(t*pi)+.008*t+.018*(1.-u**2)
        p += offset[..., None]*vec(np.sin(a), np.cos(a), -.41)
        shade0 = mix('5e3829', 'd0af86', (.483+.236*t+.17*rng.random())*(1.-.61*u*u))
        m.grid(p, shade(shade0, .936+.057*l), SHELL, body_weights(p), loop=False, reverse=True)
        if m.lod<2:
            m.tube(p[-1], .00277, '5d3028', CORD, lambda t, a, v: body_weights(v), 5)
    if m.lod>1:
        return
    # Silt, pores and shell growth on the sac.
    for i in range(74 if m.lod==0 else 26):
        a = rng.choice([-1.,1.])*rng.uniform(.99, 2.67)
        z = rng.uniform(-.427,.373)
        p = bulk(a,z)[0]
        r = .004+.016*rng.random()**2
        m.ellipsoid(p, [r,r*1.13,r*.83], mix('63432f','d6b165',rng.random()), SHELL, body_weights(p), 9, 7)


def beak_weights(a, k):
    c, sn = np.cos(a), np.sin(a)
    lower = smooth(-.244, -.829, c)
    upper = smooth(.11, .811, c)
    flank = smooth(-.181, .181, sn)
    w = {'Palate': upper, 'Lower': lower, 'LipL': (1.-upper-lower)*flank,
         'LipR': (1.-upper-lower)*(1.-flank)}
    return blend('Maw', w, smooth(.11, 4.16, k)*smooth(14.7, 10.9, k))


funnel = PchipInterpolator(np.arange(16.), np.array([
    [.15, .147, .403], [.192, .151, .47], [.211, .171, .535],
    [.205, .16, .59], [.173, .149, .608], [.152, .142, .647],
    [.138, .139, .678], [.127, .126, .686], [.112, .097, .671],
    [.097, .089, .667], [.091, .079, .636], [.084, .074, .612],
    [.057, .062, .579], [.049, .054, .548], [.025, .036, .52], [.001, .001, .515]
]))


def face(a, k):
    w, h, z = np.moveaxis(funnel(k), -1, 0)
    sn, c = np.sin(a), np.cos(a)
    bow = smooth(0., 4.51, k)*smooth(15., 13., k)
    shell = 1.+.07*np.sin(5.*a-.41*k)+.038*np.cos(8*a+.23*k)
    angle = 28.*a-.665*k+.76*np.sin(a*8.-k*.441)
    ruffle = .0076*np.sin(angle)+.0056*np.sin(57*a+.751*k)+.0029*np.cos(k*5.31+8.*a)
    ruffle *= bow
    x = -.01+(w*shell+ruffle)*sn
    y = .473+(h*(shell-.094*np.cos(a*4.))+ruffle)*c+.012*np.sin(.58*k)
    z = z+ruffle+(.018*np.cos(a*4.)+.032*c+.014*np.sin(a*3.))*bow
    return vec(x, y, z)


def mouth(m):
    a = np.linspace(0., tau, m.steps(157, 27), endpoint=False)[None, :]
    k = np.linspace(0., 15., m.steps(87, 15))[:, None]
    v = face(a, k)
    bands = np.sin(14*a+2.361*k)+.637*np.cos(39*a-1.86*k)
    c = mix('6c5847', 'b4a07e', .42+.287*bands)
    c = mix(c, '46271a', smooth(3.6, 6.1, k+.46*bands))
    c = mix(c, mix('682922', 'c67958', .37+.253*bands), smooth(5.8, 7.1, k+.16*bands))
    c = mix(c, '210e18', smooth(7.77, 10.4, k+.38*bands))
    c = mix(c, '110d12', smooth(10., 12., k))
    m.grid(v, c, np.where(k>6.8,GUM,SHELL), beak_weights(a,k), reverse=True)
    rng = np.random.default_rng(174)
    for j, (n, at, span) in enumerate([(35, 7.97, .061), (27, 9.55, .05), (23, 11.25, .032)]):
        if j>[2,1,0,-1][m.lod]:
            break
        for i in range(n):
            a = (i+rng.uniform(-.2,.2))*tau/n
            k = at+rng.uniform(-.31,.31)
            start = face(a,k)
            v = np.array([-np.sin(a),-np.cos(a),0])
            t = np.linspace(0., 1., m.steps(9,4))
            r = rng.uniform(.0042,.0101)
            reach = span*rng.uniform(.43,1.19)
            p = (start-v*.005+v*(.005+reach)*t[:,None]+
                 Z*(np.sin(t*pi)*.017-.014*t**2)[:,None]+np.cross(v,Z)*(.012*t**2)[:,None])
            c = mix('624132','e1c896',smooth(.183,.84,t))[:,None]
            m.tube(p, r*(1.-.97*t**1.4), c, ENAMEL, beak_weights(a,k), 8, flatten=.62)
    if m.lod<3:
        # Each sucker has a raised collagen rim and a dark pit.
        for i in range([27,15,8][m.lod]):
            a = i*tau/[27,15,8][m.lod]+.071
            k = 4.05+.51*np.sin(a*17.03)
            p = face(a,k)
            axis = unit(vec(np.sin(a), np.cos(a), 1.02))
            radius = .012+.0083*rng.random()
            material = beak_weights(a,k)
            m.ellipsoid(p, [radius,radius,radius*.871], 'b67a51', GUM, material, 11, 8)
            m.ring(p+axis*radius*.689, axis, .714*radius, .196*radius, 'd39769', SKIN, material, 14, 6)
            m.ellipsoid(p+axis*.861*radius,[radius*.51,radius*.51,.00186], '28141b',GUM,material,9,6,
                        axes=tangent_basis(axis))
    for side, letter in sides:
        lobe = np.array([side*.163,.59,.536])
        m.ellipsoid(lobe,[.069,.071,.088],'5c4834',SHELL,'Maw',30,18)
        # A cluster of tiny wet black ocelli peering between the hooks.
        for j in range(5 if m.lod<2 else 1):
            direction = unit(np.array([side*(.34+.55*np.sin(j*2.41)),.38+.46*np.cos(j*2.41),1.]))
            r = [.021,.015,.011,.008,.01][j]*(1.-.22*side)
            p = lobe+direction*np.linalg.norm(direction*[.069,.071,.088])*.961
            m.ellipsoid(p, [r,r,r], '161615', GLASS, 'Maw', 17, 11)
            if m.lod<2:
                m.ring(p+direction*r*.08, direction, r, r*.163, '786748', SHELL, 'Maw', 21, 6)
                m.ring(p+direction*r*.859, direction, r*.467, .039*r, '776841', BRASS, 'Maw', 16, 5)


def barbels(m):
    for side, letter in sides:
        s = np.array([side, 1., 1.])
        key, end = 'Taster'+letter, 'Frill'+letter
        path = np.array([[.122,.38,.496],[.186,.343,.576],[.203,.286,.694],
                         [.199,.259,.753],[.151,.25,.852],[.092,.291,.885],[.067,.349,.878]])*s
        radius = [.052,.043,.032,.028,.018,.011,.0011]
        def skin(t, a, v):
            return chain(v[..., 2], [(.493,'Maw'),(.583,key),(.708,key),(.804,end)])
        def hook(v,t,a,radial):
            return v+radial*(.0032*np.sin(a*7.+3.321*t)+.0028*np.cos(62.*t)*np.sin(t*pi))[...,None]*(1-t[...,None])
        v = m.tube(path,radius,lambda t,a,v:mix('703b2f','b5a779',.26+.52*t+.19*np.sin(61*t)),
                   SHELL, skin, 22, 41, deform=hook)
        if m.lod<2:
            for j in range(2,len(v)-3,3):
                p = v[j,len(v[j])//3]
                q = p+np.array([-.027*side,-.034,-.003])
                m.tube([p, (p+q)*.5, q+.018*Z],[.005,.004,.0003],'896348',ENAMEL,skin,5,6)
            for i in range(2):
                if side==-1 and i==0:
                    continue
                p = path[3:]-[.013*i,.013*i,.008*i]
                p = p+np.array([[.0,0.,.0],[.049*side,-.02,.014],[.038*side,-.053,.039],[.087*side,-.08,.101]])
                m.tube(p,[.017,.009,.005,.0006],'977754',GUM,end,9,16)
        key, end = 'Feel'+letter, 'FeelEnd'+letter
        def barb_skin(t, a, v):
            return chain(t, [(0.,'Maw'),(.122,key),(.318,key),(.58,end)])
        arc = np.array([[.118,.613,.531],[.162,.729,.633],[.247,.825,.793],[.302,.902,.911],
                        [.399,.911,1.031],[.442,.844,1.146],[.43,.786,1.174]])*s
        if side==1:
            arc[3:]+=np.array([[.043, -.039, -.03],[.037,-.051,-.066],[.11,-.019,-.115],[.17,.03,-.127]])
        def spines(v,t,a,r):
            return v+r*(.0014*np.sin(t*181.)+.00053*np.cos(a*8.1))[...,None]*(1.-t[...,None])
        dye = lambda t,a,v:mix('423025','a77645',.61+.255*np.sin(t*181.+.6))
        line = m.tube(arc,[.022,.019,.012,.008,.0046,.0021,.00042],dye,SHELL,barb_skin,12,90,deform=spines)
        if m.lod<2:
            for k in range(4,len(line)-3,3):
                idx = k%2*len(line[k])//2
                p = line[k,idx]
                d = unit(p-line[k].mean(axis=0))
                scale = 1.-k/len(line)
                pos = k/(len(line)-1)
                w = chain(pos,[(0.,'Maw'),(.122,key),(.318,key),(.58,end)])
                m.tube([p,p+.041*scale*d+.009*Z],[.0012*scale+.0004,.00017],'d1b992',HAIR,w,4)
        if m.lod<2:
            # Ragged patches along the temple turn over the bases of the feelers.
            for i in range(9):
                a = side*(.273+.129*i)
                b = face(a,2.42)
                n = unit(vec(np.sin(a),np.cos(a),.56))
                d = n*.037+.014*Z
                m.tube([b-.013*n,b+d*.61,b+d+.026*Z],[.022,.012,.00072],
                       mix('724a36','b2a379',.49+.47*np.cos(i*3.71)),SHELL,'Maw',9,8)


def limb(m, number, side, letter):
    key = str(number)+letter
    proximal, distal, foot = ('Arm'+key,'Crook'+key,'Pad'+key)
    a, b, c = (m.rig[k] for k in (proximal, distal, foot))
    rng = np.random.default_rng(671+number*571+side*76)
    axis = unit((b-a)*[1,0,1])
    cross = np.cross(axis,Y)
    bulge = .45*axis+.56*Y
    scale = [1.,.89,.826][number]
    # The elbow pad joins two lobed shells. Short, irregular chitin
    # spurs point against the direction of the stroke.
    m.ellipsoid(a, np.array([.103,.094,.117])*scale, '694335', SKIN,
                blend('Keel',proximal,.29), 24, 16)
    m.ellipsoid(b, np.array([.068,.084,.076])*scale, '684832', SHELL,
                blend(proximal,distal,.44), 24, 17)
    cap = [b-.038*Y,b+.043*bulge,b+.115*bulge,b+.139*bulge+.022*axis]
    width = np.array([.058,.061,.033,.0013])*scale
    m.tube(cap,width,'a99576',SHELL,blend(proximal,distal,.45),15,15)
    def joint(segment):
        root, tip = (a, b) if segment==0 else (b, c)
        def weights(t, u, v):
            if segment==0:
                return chain(t, [(0.,'Keel'),(.19,proximal),(.859,proximal),(1.149,distal)])
            return chain(t, [(-.122,proximal),(.141,distal),(.894,distal),(1.106,foot)])
        path = root+np.linspace(0,1,8)[:,None]*(tip-root)
        width = np.array([.081,.092,.075,.057,.05,.055,.056,.048] if not segment else
                         [.055,.067,.054,.042,.037,.028,.033,.037])*scale
        arch = np.sin(np.linspace(0.,pi,len(path)))[:,None]
        if not segment:
            path += (.037*Y-.011*axis+.006*cross)*arch
        else:
            path += (.052*axis-.021*cross)*arch
        def deform(v,t,u,radial):
            offset = np.sin(7.*u+4.83*t+side+.529*np.cos(11.*u-11.23*t))
            strip = np.sin(t*67.7+u*4.+.718*np.cos(u*5.+11.*t))
            change = .0048*offset+.0036*strip*(.28+gauss((t-.194)*10.)+gauss((t-.83)*8.))
            return v+radial*change[...,None]
        def dye(t,u,v):
            ring = np.cos(6.*u+t*7.25)
            hue = mix('472a21','b3a07f',.38+.273*ring+.193*np.sin(22.*t+u*6.))
            mark = gauss((t-.277)*28.)+.81*gauss((t-.755)*33.)
            color = mix(hue,'dcc097',mark*.66)
            if segment:
                color = mix(color,'271d1c',smooth(.643,.962,t)*.74)
            return color
        q = m.tube(path,width,dye,SHELL,weights,25,51,axis=cross,flatten=.91,deform=deform)
        if m.lod<2:
            for k in range(2):
                f = .202 if k==0 else .744
                v = q[int(f*(len(q)-1))]
                m.tube(v,.00307,'3e3024',CORD,weights(f,0,0),5,closed=True)
            for j in range(5 if not segment else 8):
                k = round((.151+j*.09)*len(q))
                rank = q[k]@axis
                start = q[k, rank.argmax()]
                w = rng.uniform(.0038,.0114)
                dist = rng.uniform(.021,.07)
                sign = 1 if not segment else -1
                path = [start-.008*axis,start+dist*.49*axis,start+dist*(axis+Y*.68*sign)]
                m.tube(path,[w,.76*w,.00051],'ccb58a',ENAMEL,
                       weights(k/(len(q)-1),0,0),7,7)
            if not m.lod:
                for i in range(3):
                    start = int(rng.uniform(.052, .12)*len(q))
                    stop = int(rng.uniform(.82, .96)*len(q))
                    segment_id = rng.integers(0,q.shape[1])
                    path = q[start:stop,segment_id]
                    t_values = np.arange(start,stop)[:,None]/(len(q)-1)
                    m.tube(path,.00221,'805234',CORD,weights(t_values,0,0),6)
    joint(0)
    joint(1)
    frame = basis(number,side)
    # A wrist and three long inverted fingers spread on contact. Both
    # outer digits can peel independently as the foot comes up.
    m.ellipsoid(c+[0.,-.033,.022]@frame,[.063,.042,.071],
                '453931',SKIN,foot,24,17,axes=frame)
    for k in range(3):
        first, last = 'Digit'+key+str(k),'Tip'+key+str(k)
        start, mid = m.rig[first],m.rig[last]
        spread = k-1
        end = mid+np.array([spread*.016,-.028,.045-.017*abs(spread)])@frame
        path = [c+np.array([spread*.021,-.023,.011])@frame,start,(start+mid)*.5+.0042*Y,mid,end]
        def flex(t,u,v):
            return chain(t,[(.162,foot),(.414,first),(.57,first),(.829,last)])
        dye = lambda t,u,v:mix('534139','87684c',.436+.213*np.sin(t*31.72+2*u))
        m.tube(path,[.028,.022,.014,.018,.0129],dye,SKIN,flex,13,21,flatten=.871)
        if m.lod<3:
            hook = [mid+Y*.009,end+Y*.009,end+np.array([0.,-.009,.014])@frame]
            m.tube(hook,[.012,.0093,.00057],'a68a62',ENAMEL,last,9,10,flatten=.66)
        if m.lod<2:
            m.ellipsoid(start,[.021,.023,.022],'78563c',SHELL,first,10,8)
            row = np.array([start,mid,end])+Y*.014
            m.tube(row,[.0047,.0034,.0016],'a79977',CORD,
                   lambda t,u,v:blend(first,last,smooth(.349,.633,t)),7,11)
    if m.lod<3:
        m.ellipsoid(c+[0.,-.061,.022]@frame,[.042,.031,.044],
                    '211e1a',SKIN,foot,12,8,axes=frame)


def sculpt(m):
    hide(m)
    mouth(m)
    barbels(m)
    for side, letter in sides:
        for k in range(3):
            limb(m,k,side,letter)


if __name__ == '__main__':
    export('Creel', rig(), sculpt, samples=12 if '--draft' in sys.argv else None)
