"""The Clerk's split ferry coat and the numbered returns pinned to it."""
from math import tau, pi

import numpy as np
from scipy.interpolate import PchipInterpolator

from model import (X, Y, Z, CANVAS, WOOL, BRASS, THREAD, SKIN, GUM, LEATHER, CORD, INK,
                   vec, smooth, sat, gauss, mix, shade, unit, chain, blend, loft)
from tailor import stud, patch, tangent_basis

sides = ((1, '_L'), (-1, '_R'))
spine = [(.986, 'Hips'), (1.185, 'Belly'), (1.369, 'Ribs'), (1.599, 'Chest')]
fabric = np.array([
    [.519, .006, -.074, .278, .204],
    [.741, .008, -.022, .266, .213],
    [.969, .006, -.032, .226, .169],
    [1.081, 0., -.042, .184, .134],
    [1.202, -.003, -.042, .144, .111],
    [1.293, .001, -.032, .152, .118],
    [1.398, .008, -.026, .184, .148],
    [1.517, .001, -.005, .224, .166],
    [1.589, -.004, .011, .245, .165],
    [1.667, -.009, .016, .261, .137],
    [1.709, -.009, .022, .218, .124],
    [1.745, -.017, .031, .129, .109],
    [1.792, -.013, .041, .102, .093],
])
cut = PchipInterpolator(fabric[:, 0], fabric[:, 1:])


def coat_skin(p, side, s):
    x, y, z = np.moveaxis(p, -1, 0)
    hips = chain(y, spine)
    draw = smooth(1.023, .799, y)*smooth(-.059, .062, side*x)
    skirts = blend('Hip'+s, 'Tail'+s, .87*smooth(.029, -.152, z)+.072)
    lower = blend(hips, skirts, draw)
    shoulder = smooth(1.46, 1.681, y)*smooth(.067, .239, side*x)
    return blend(lower, 'Clavicle'+s, shoulder*.92)


def line_angle(t, y, side):
    notch = smooth(1.496, 1.747, y)*.758
    split = smooth(.948, .593, y)
    start = -.114+notch+side*(.193+.077*np.sin(y*4.83+3.)+.049*np.cos(5.4*y))
    start += split*(.531-.061*side+.058*np.sin(y*25.))
    end = pi-split*.096+.044*np.sin(9.4*y)*side
    return start+(end-start)*t


def surface(t, y, side, out=0.):
    a = line_angle(t, y, side)
    sn, c = np.sin(a), np.cos(a)
    x, z, w, d = np.moveaxis(cut(y), -1, 0)
    wind = smooth(1.141, .669, y)
    # Darts flow from the shoulders, pulling across the lower ribs.
    broad = np.cos(11.*a+4.87*y+side+1.1*np.sin(y*11.61+3.*a))
    pleat = np.sin(19.*a+5.67*y+.84*np.cos(4.*a-9.13*y))
    diag = 49.*y+5.13*c+1.731*np.sin(a*4.+y*18.2)*np.cos(12.*y)+side
    gather = np.sin(diag)+.567*np.cos(2*diag+.71*a)+.36*np.sin(diag*3.71+a)
    r = (.0067+.012*wind)*broad+.00371*pleat+.00093*np.sin(37*a+23*y)
    r += .0069*gather*(.337+gauss((y-1.246)*7.6))*(.46+.54*sn*sn)
    r -= .005*gauss((a-1.53)*24.)+.0056*gauss((y-1.101)*83.)
    r += out+(.005 if side==1 else -.005)*smooth(.36, .077, t)
    x = x+side*sn*(w+r)+.009*wind*np.cos(4*a+12.*y)
    z = z+c*(d+r)-.016*wind*np.sin(5.*a+7.*y)
    y = y+side*.012*smooth(1.4, 1.674, y)*sn*sn
    p = vec(x, y, z)
    streaks = .36*np.cos(a*35.+y*3.1)+.53*np.sin(11.9*a+y*16.)+.27*gather
    wet = smooth(1.08, .687, y+.073*streaks)
    salt = gauss(23.*(y+.062*streaks-.881))
    dye = mix('253232', '50605a', .51+streaks*.101+1.48*r)
    dye = mix(dye, '191916', .78*wet)
    dye = mix(dye, '87836b', salt*(.29+streaks*.086))
    patina = .19*smooth(1.61, 1.737, y)+.36*gauss(t*98.)+.21*gauss((t-1.)*112.)
    dye = mix(dye, '7a6c4f', patina)
    return p, shade(dye, sat(.901+(r-out)*6.4)+.04), wet


def hem(t, side):
    wave = .061*np.cos(t*10.62+side*1.89)+.032*np.sin(23.5*t+side*4.7)
    tear = gauss((t-.176)*51.)+.74*gauss((t-.681)*64.)+.47*gauss((t-.537)*76.)
    return .718+wave+.018*np.sin(221*t+side*.314)+tear*.118+.041*side


def layers(m):
    y = np.linspace(.897, 1.756, m.steps(46, 11))[:, None]
    a = np.linspace(0, tau, m.steps(46, 14), endpoint=False)[None]
    x, z, w, d = np.moveaxis(cut(y), -1, 0)
    wrinkles = np.cos(a*6.7-y*71.+.232*np.sin(a*4))*.0062+.004*np.cos(16*a)
    p = vec(x+np.sin(a)*(w*.793+wrinkles), y, z+np.cos(a)*(d*.752+wrinkles))
    m.grid(p, shade('312e23', .91+wrinkles*8.), WOOL, chain(y, spine))
    p, u, y = loft([(.85, 0., -.022, .145, .099), (.965, .001, -.031, .167, .106),
                    (1.127, 0., -.042, .129, .088)], m.steps(13, 6), m.steps(28, 10))
    m.grid(p, '383125', WOOL, 'Hips')
    # The rib at the neck closes the gap to the undershirt.
    p, u, y = loft([(1.572, -.003, .026, .144, .121), (1.682, -.011, .031, .136, .127),
                    (1.732, -.011, .037, .125, .118), (1.761, -.009, .053, .113, .105),
                    (1.773, -.009, .048, .081, .08)], m.steps(35, 8), m.steps(86, 15))
    knit = .0057*np.cos(117*y+np.sin(4*u)+3.6*np.cos(u))+.00218*np.sin(35*u)
    p += vec(np.sin(u), .0, np.cos(u))*knit[..., None]
    m.grid(p, shade('443f2e', .924+knit*18.), WOOL, blend('Chest', 'Neck', .46*smooth(1.691, 1.79, y)))
    for side, s in sides:
        t = np.linspace(0, 1, m.steps(70, 15))[None, :]
        v = np.linspace(0, 1, m.steps(107, 21))[:, None]
        h = hem(t, side)
        y = h+(1.755-h)*v
        p, dye, wet = surface(t, y, side)
        m.grid(p, dye, CANVAS, coat_skin(p, side, s), wet,
               loop=False, reverse=side<0)
        if m.lod < 3:
            for i, q in enumerate([p[:, 0], p[:, -1], p[0], p[-1]]):
                m.tube(q, .0037 if i==0 else .0023, '544931' if i==0 else '453c2b',
                       LEATHER if i==0 else THREAD, lambda t, a, v: coat_skin(v, side, s),
                       6, flatten=.69)
            # Lapel, folded out in front. It has its own free corner.
            t0 = np.linspace(0, 1, m.steps(17, 5))[None]
            va = np.linspace(0, 1, m.steps(32, 9))[:, None]
            sy = 1.449+va*.267+t0*.036-.15*t0*va**5
            f = t0*(.023+.13*va**.647)
            lapel, _, _ = surface(f, sy, side, .008+.026*np.sin(va*pi)*t0)
            m.grid(lapel, shade('455048', .86+.16*np.cos(va*11.4+t0*8.)), CANVAS,
                   coat_skin(lapel, side, s), loop=False, reverse=side<0)
            for q in [lapel[:, -1], lapel[-1]]:
                m.tube(q, .0026, '897250', THREAD, lambda t, a, v: coat_skin(v, side, s), 5)
        if m.lod < 2:
            rng = np.random.default_rng(4845+side)
            for i in range(53 if m.lod==0 else 21):
                k = rng.uniform(.002, .998)
                sy = hem(k, side)+rng.uniform(.0, .013)
                start = surface(k, sy, side)[0]
                l = rng.uniform(.011, .091)*(.73+.47*np.sin(k*31.87))
                bend = rng.uniform(-.013, .013)
                path = [start, start-Y*l*.43+X*bend+Z*.004, start-Y*l+X*bend*.51]
                m.tube(path, [.0019, .00113, .00037], '756851', THREAD,
                       coat_skin(start, side, s), 4, 7)
    for j in range(2, 6):
        if m.lod==3:
            break
        for side in [1, -1]:
            y = .986+.093*j
            t = .046 if side==1 else .165
            p = surface(t, y, side, .007 if side==1 else .01)[0]
            w = chain(y, spine)
            stud(m, p, Z+.19*X*side, .014, w, 'b19657' if j%3 else '7f7358')


def sleeves(m, side, s):
    # Dressed and bare contours share a seam at the elbow. One sleeve has
    # been torn off, exposing the abnormally long flexors of the forearm.
    cap = 1.672+.013*side
    raw = np.array([
        [.662, .414, .112, .023, .028], [.709, .414, .106, .034, .045],
        [.755, .411, .092, .035, .044], [.815, .398, .073, .033, .042],
        [.901, .39, .052, .035, .044], [.985, .381, .016, .046, .054],
        [1.071, .357, -.011, .049, .059], [1.172, .342, -.046, .043, .053],
        [1.248, .327, -.041, .049, .055], [1.427, .292, .003, .061, .063],
        [1.565, .268, .022, .069, .074], [cap, .234, .034, .074, .078],
        [cap+.065, .214, .033, .027, .038]
    ])
    cloth = np.array([
        [.776, .403, .084, .055, .067], [.804, .401, .078, .054, .062],
        [.858, .393, .065, .059, .064], [.933, .382, .038, .069, .072],
        [1.061, .358, -.011, .077, .085], [1.158, .344, -.046, .065, .076],
        [1.221, .337, -.045, .063, .082], [1.347, .313, -.025, .072, .074],
        [1.468, .292, .004, .075, .081], [1.551, .265, .019, .082, .092],
        [1.612, .251, .028, .086, .108], [cap, .231, .027, .093, .103],
        [cap+.044, .21, .014, .077, .078], [cap+.063, .191, .014, .047, .052],
        [cap+.071, .17, .012, .003, .006],
    ])
    def skin(q):
        x, y, z = np.moveaxis(q, -1, 0)
        arm = chain(y, [(.687, 'Wrist'+s), (.786, 'Elbow'+s),
                        (1.088, 'Elbow'+s), (1.281, 'Shoulder'+s)])
        seam = smooth(cap-.121, cap+.046, y-.11*(x*side-.2))
        return blend(arm, 'Clavicle'+s, seam*(.47+.53*smooth(.295, .188, side*x)))
    exposed = PchipInterpolator(raw[:, 0], raw[:, 1:])
    cover = PchipInterpolator(cloth[:, 0], cloth[:, 1:])
    def tissue(u, y):
        x, z, w, d = np.moveaxis(exposed(y), -1, 0)
        c, sn = np.cos(u), np.sin(u)
        tension = np.sin(9*u+y*5.4)+.46*np.cos(18*u-y*14.74)
        ridges = .0035*tension+.00173*np.cos(6*u+y*15.2)
        flow = .0017*np.cos(36*u-y*24.1+1.23*np.sin(5.*u+21*y))
        r = ridges+flow
        return vec(side*(x+sn*(w+r)), y, z+c*(d+r)), tension
    def folds(u, y, radial=0.):
        x, z, w, d = np.moveaxis(cover(y), -1, 0)
        c, sn = np.cos(u), np.sin(u)
        loose = 1.-smooth(cap-.072, cap+.064, y)
        kink = .34+.73*gauss((y-1.195)*9.73)+.61*gauss((y-.874)*22.)
        phase = y*79.+c*6.9+side*2.087+np.cos(7.*u-14.72*y)
        lump = np.sin(phase)+.46*np.cos(1.37*phase+5.3*u)+.29*np.cos(y*181.+3.4*c)
        creases = .0061*kink*lump+.00376*np.sin(7*u+17.34*y+side)
        r = radial+loose*creases
        p = vec(side*(x+sn*(w+r)), y, z+c*(d+r))
        dye = mix('1f2625', '5b6558', .48+.13*lump+.069*np.sin(19*u-y*39.1))
        return p, dye
    u = np.linspace(0, tau, m.steps(41, 10), endpoint=False)[None]
    edge = .776 if side==1 else 1.079+.031*np.sin(u*7.)+.026*np.cos(3.*u)+.029*np.sin(14.*u+.765)
    y = np.linspace(.662, max(.854, np.max(edge)+.034), m.steps(52, 12))[:, None]
    bare, fibre = tissue(u, y)
    color = mix('a79073', 'bba886', smooth(.742, 1.114, y+.051*fibre))
    color = mix(color, '614345', .54*gauss((y+.024*fibre-.809)*27.))
    m.grid(bare, shade(color, .98+.068*fibre), SKIN, skin(bare), reverse=side<0)
    t = np.linspace(0, 1, m.steps(87, 19))[:, None]
    y = edge+(cap+.071-edge)*t
    p, color = folds(u, y)
    m.grid(p, color, CANVAS, skin(p), reverse=side<0)
    if m.lod < 3:
        for v in (p[0], p[-2]):
            m.tube(v, .00293, '635640', LEATHER, lambda t, a, z: skin(z), 5, closed=True)
        outer = p[:, int(round(p.shape[1]*.301))]
        m.tube(outer, .00273, '544938', THREAD, lambda t, a, z: skin(z), 6)
    if side == 1:
        y = np.linspace(.772, .847, m.steps(9, 4))[:, None]
        cuff, _ = folds(u, y, .005)
        m.grid(cuff, '443a2b', LEATHER, skin(cuff), reverse=side<0)
        if m.lod<2:
            for h in (.783, .831, .841):
                v = folds(u[0], h, .006)[0]
                m.tube(v, .00138, '97764d', THREAD, lambda t, a, z: skin(z), 5, closed=True)
            for h in (.795, .823):
                v = folds(1.126, h, .008)[0]
                stud(m, v, [.9, .14, .45], .009, skin(v))
    elif m.lod<2:
        rng = np.random.default_rng(2719)
        t = np.linspace(0, 1, m.steps(8, 3))
        for v in p[0]:
            below = rng.uniform(.026, .103)
            strand = v+vec(.013*np.sin(4.*t)*t, -below*t, .006*np.cos(t*5.)*t)
            m.tube(strand, .00073+.00132*(1.-t), '6c624c', THREAD, skin(v), 4)
        # Overlapping strips of gauze slip down the exposed forearm.
        for j in range(4):
            n = np.linspace(-.012, .014, m.steps(8, 3))[:, None]
            y = .828+.021*j+n+.019*np.sin(u+j*.733)+.0022*np.sin(6*u+j*1.3)
            v, ridges = tissue(u, y)
            v += (.0041+j*.0008)*vec(side*np.sin(u), 0., np.cos(u))
            m.grid(v, shade('877253', .93+.093*ridges+.14*np.sin(n*411.)), WOOL,
                   skin(v), reverse=side<0)
            m.tube(v[0], .0016, 'b09568', THREAD, lambda t, a, z: skin(z), 4, closed=True)
    if m.lod<2:
        # Stripes that identified the last watch on the car deck.
        for height, width in ((1.436, .036), (1.492, .009)):
            h = height+np.linspace(0., width, m.steps(8, 4))[:, None]+.016*np.sin(u)
            band, _ = folds(u, h, .0032)
            stripe = mix('635538', 'bea764', .57+.31*np.sin(13*u+side))
            m.grid(band, stripe, CANVAS, skin(band), reverse=side<0)


def coat(m):
    layers(m)
    for side, s in sides:
        sleeves(m, side, s)


# Three labelled claim checks. The pivots sit in the holes, so a tag can
# swing from a rigid connection to the coat without stretching the metal.
checks = [
    ('Four', 4, [.115, 1.583, .191], [.43, .18, 1.], -.23, 'b08c48'),
    ('One', 1, [.143, 1.543, .172], [.73, .07, 1.], .17, '816b46'),
    ('Seven', 7, [.09, 1.516, .188], [.22, -.11, 1.], -.16, 'ba9858'),
]


def pins(r):
    for name, number, p, n, tilt, dye in checks:
        r.add(name, 'Chest', p)


digits = {4: [[(.18, .65), (-.49, -.135), (.45, -.135)], [(.18, .65), (.18, -.65)]],
          1: [[(-.323, .36), (.086, .65), (.086, -.65)], [(-.243, -.65), (.36, -.65)]],
          7: [[(-.42, .631), (.44, .631), (-.21, -.65)], [(-.24, -.01), (.293, -.01)]]}


def tickets(m):
    # The cord loops through the left epaulette and all three eyelets.
    for i, (name, number, pos, n, tilt, dye) in enumerate(checks):
        x, y, z = tangent_basis(n, Y+X*tilt)
        base = np.array(pos)
        centre = base-y*.027
        width = .0218
        if m.lod<3:
            frame = patch(m, centre, z, [width, .032], .004, dye, BRASS, name, .598, y)
            if m.lod<2:
                m.ring(base+z*.0022, z, .00445, .0016, 'd3b164', BRASS, name, 13, 5)
                m.ellipsoid(base+z*.00222, [.00367, .00367, .00058], '281c12', INK, name, 10, 5, axes=frame)
                m.ring(base+y*.005, x, .0075, .00146, '977447', BRASS, 'Chest', 16, 5)
                for stroke in digits[number]:
                    q = np.array([centre+.028*(x*s+y*t)-.0021*y+.00221*z for s, t in stroke])
                    for a, b in zip(q, q[1:]):
                        m.tube([a, b], .00159, '271f17', INK, name, 7, flatten=.71)
                        if not m.lod:
                            m.tube([a-.0019*y, b-.0019*y], .00048, 'f7dc94', BRASS, name, 5)
        else:
            m.ellipsoid(centre, [width, .032, .003], dye, BRASS, name, 9, 8, axes=[x, y, z])
        if m.lod < 3:
            anchor = np.array([.134+i*.016, 1.727-.003*i, .076])
            mid = np.array([.138+i*.011, 1.673, .16-.007*i])
            bend = np.array([pos[0]+.007*(i-1), 1.626, .207-.011*(i%2)])
            cord = [anchor, mid, bend, base+y*.011]
            m.tube(cord, .00304, '8b6e43' if i!=1 else '653c26', CORD, 'Chest', 7, 23)
            if m.lod==0:
                for sign in (-1, 1):
                    def twist(v, t, u, radial):
                        angle = sign*3.14+t*138.
                        return v+.0027*vec(np.sin(angle), 0., np.cos(angle))
                    m.tube(cord, .00089, 'b59761', THREAD, 'Chest', 4, 104, deform=twist)


def belt(m):
    # A worn web belt with a free end passed back through the keeper.
    def buckle_skin(t):
        return chain(t, spine)
    for side, s in sides:
        t = np.linspace(0., 1., m.steps(65, 12))[None]
        k = np.linspace(-.034, .034, m.steps(11, 4))[:, None]
        h = 1.103+.013*np.sin(4.*t+.2*side)+k
        p = surface(t, h, side, .0117)[0]
        m.grid(p, '513826', LEATHER, buckle_skin(h), reverse=side<0, loop=False)
        if m.lod<2:
            for q in (p[1], p[-2]):
                m.tube(q, .00143, '96754d', CORD, buckle_skin(q[:, 1:2]), 5)
            for location in (.29, .746):
                start = np.linspace(location-.012, location+.012, m.steps(7, 3))[None]
                h = 1.103+.013*np.sin(4.*start+.2*side)+k*1.254
                q = surface(start, h, side, .017)[0]
                m.grid(q, '3d2c1f', LEATHER, buckle_skin(h), reverse=side<0, loop=False)
        # Folded pocket with a pointed flap at the lower edge.
        if m.lod < 3:
            t = np.linspace(.154, .419, m.steps(23, 7))[None]
            for flap in (False, True):
                v = np.linspace(0, 1, m.steps(18 if not flap else 9, 4))[:, None]
                h = .995-.157*(t-.25)
                h = h-(1.-v)*(.185 if not flap else .045+.029*gauss((t-.273)*13.))
                radial = .007+.009*np.sin(pi*v)+(.014 if flap else 0.)
                q = surface(t, h, side, radial)[0]
                m.grid(q, '4a5347' if flap else '344337', CANVAS, coat_skin(q, side, s),
                       loop=False, reverse=side<0)
                if m.lod<2:
                    for line in (q[0], q[:, 0], q[:, -1]):
                        m.tube(line, .00221, '705f46', CORD, lambda t, a, v: coat_skin(v, side, s), 5)
            up = q[2, q.shape[1]//2]
            stud(m, up, [.83*side, .0, .59], .009, coat_skin(up, side, s))
    if m.lod<3:
        p = np.array([.026, 1.106, .115])
        axis = tangent_basis([.142, .12, 1.])
        skin = buckle_skin(p[1])
        x, y, n = axis
        patch(m, p-.004*n, n, [.057, .032], .008, '61452e', LEATHER, skin, .245)
        corners = np.array([p+.049*s*x+.03*t*y for s, t in ((-1, 1), (1, 1), (1, -1), (-1, -1))])
        for a, b in zip(corners, np.roll(corners, -1, axis=0)):
            m.tube([a, b], .0049, '9c814d', BRASS, skin, 9)
        m.tube([p-.035*y, p+.034*y], .0038, '8c7c58', BRASS, skin, 9)
        m.tube([p-.006*x, p+.03*x+n*.009, p+.059*x], .0036, 'c9a569', BRASS, skin, 8, 7)


def tabs(m):
    for side, s in sides:
        if m.lod>=3:
            return
        v = np.linspace(0., 1., m.steps(17, 6))[:, None]
        u = np.linspace(-1., 1., m.steps(14, 4))[None]
        y = 1.741+.011*side+.003*np.cos((v-.31)*9.64)-.039*v**4-.0081*u**2
        p = vec(side*(.114+.165*v-.02*(1-v)**4*(1-np.abs(u))), y, .026+.043*u)
        m.grid(p, '524931', CANVAS, 'Clavicle'+s, reverse=side<0, loop=False)
        stud(m, np.array([side*.124, 1.747+side*.012, .028]), Y,
             .0121, 'Clavicle'+s, '967447')
        if m.lod < 2:
            for line in [p[0], p[:, 0], p[:, -1]]:
                m.tube(line, .0023, '92703d', THREAD, 'Clavicle'+s, 5)
        for scale in (.68, .765, .85):
            line = p[round(scale*(len(p)-1))]
            m.tube(line, .0046, 'b39656', CORD, 'Clavicle'+s, 6)
