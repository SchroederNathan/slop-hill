"""Shared stitching, metalwork and shoe details."""
from math import pi, tau

import numpy as np
from scipy.interpolate import PchipInterpolator

from model import (X, Y, Z, LEATHER, RUBBER, BRASS, THREAD, CORD, CANVAS, WOOL, INK,
                   blend, chain, unit, vec, gauss, smooth, sat, shade, mix)


def tangent_basis(normal, vertical=Y):
    z = unit(normal)
    x = unit(np.cross(vertical if abs(z@vertical)<.999 else X, z))
    return np.array([x, np.cross(z, x), z])


def stud(m, p, n, r, skin, alloy='b8965d', segmented=True):
    frame = tangent_basis(n)
    m.ellipsoid(p, [r, r, r*.43], alloy, BRASS, skin, 14, 7, axes=frame)
    if not segmented or m.lod > 1:
        return
    m.ring(p+frame[2]*(r*.249), frame[2], .77*r, .109*r, alloy, BRASS, skin, 16, 5)
    if not m.lod:
        for q in (-.23, .23):
            at = p+(q*frame[0]+.408*frame[2])*r
            m.ellipsoid(at, [r*.153, r*.153, r*.051], '1b1711', INK, skin, 6, 4, axes=frame)
        m.tube([p+(q*frame[0]+.459*frame[2])*r for q in (-.21, .21)], r*.096,
               '463229', THREAD, skin, 5)


def patch(m, centre, normal, size, depth, color, surface, bone, corners=.18, orient=Y):
    # A rounded rectangular face with a stitched bevel at the rim.
    basis = tangent_basis(normal, orient)
    u = np.linspace(0, tau, m.steps(28, 12), endpoint=False)[None, :]
    def arch(v):
        return np.sign(v)*np.abs(v)**corners
    d = np.array([-.48, -.27, .23, .37, .45, .52])[:, None]
    bevel = np.array([.96, 1., 1., .98, .91, .001])[:, None]
    v = vec(arch(np.sin(u))*bevel*size[0], arch(np.cos(u))*bevel*size[1], d*depth)
    m.grid(centre+v@basis, color, surface, bone, reverse=True)
    return basis


def trouser_leg(m, side, suffix):
    # The trouser pulls across the kneecap and bunches at the upper boot.
    keys = np.array([
        [.159, .146, -.012, .051, .052],
        [.241, .147, -.009, .056, .061],
        [.28, .144, -.009, .07, .074],
        [.321, .141, .001, .065, .074],
        [.382, .136, .004, .067, .077],
        [.47, .132, .025, .055, .064],
        [.505, .134, .037, .061, .069],
        [.537, .132, .042, .063, .071],
        [.586, .128, .028, .066, .072],
        [.687, .124, .006, .073, .083],
        [.822, .114, -.011, .079, .089],
        [.95, .095, -.031, .094, .105],
        [1.065, .057, -.035, .069, .068],
    ])
    curve = PchipInterpolator(keys[:, 0], keys[:, 1:])
    def shape(u, y):
        x, z, w, d = np.moveaxis(curve(y), -1, 0)
        c, s = np.cos(u), np.sin(u)
        tuck = np.sin(y*122+5.7*c+side*1.23+1.68*np.sin(3.6*y+3.*u))
        tuck += .51*np.sin(y*133-8.3*c+side*.72)
        squash = (.91*gauss((y-.305)*15)+gauss((y-.528)*10.3)*(.709-.41*c)
                  +.44*gauss((y-.874)*11))
        seam = gauss(c*9.)
        fold = .0057*tuck*squash+.0028*np.cos(u*7.-y*9.71)+.0023*seam
        v = vec((x+s*(w+fold))*side, y, z+c*(d+fold))
        dye = mix('343329', '71644d', sat(1.18-y)*.427+.25*seam)
        return v, shade(dye, .97+fold*15.)
    def skin(y):
        return chain(y, [(.119, 'Ankle'+suffix), (.224, 'Knee'+suffix), (.46, 'Knee'+suffix),
                         (.625, 'Hip'+suffix), (.926, 'Hip'+suffix), (1.058, 'Hips')])
    u = np.linspace(0., tau, m.steps(34, 10), endpoint=False)[None, :]
    y = np.linspace(keys[0, 0], keys[-1, 0], m.steps(90, 20))[:, None]
    v, dye = shape(u, y)
    m.grid(v, dye, WOOL, skin(y), reverse=side<0)
    if m.lod < 2:
        line = shape(pi*.5+.034, y[:, 0])[0]
        m.tube(line, .00193, '6b604b', THREAD, skin(y), 5, flatten=.61)
    if m.lod < 2 and side==1:
        # A crooked repair on one knee.
        t = np.linspace(0., 1., m.steps(11, 6))[:, None]
        u = np.linspace(-.75, .72, m.steps(16, 7))[None, :]
        y = .465+.128*t+.017*u+.005*np.sin(3.*u)
        v, dye = shape(u, y)
        v += .0036*vec(np.sin(u)*side, 0., np.cos(u))
        m.grid(v, shade('524c37', .89+.26*t), CANVAS, skin(y), loop=False)
        for line in [v[0], v[-1], v[:, 0], v[:, -1]]:
            m.tube(line, .00173, 'a58d62', THREAD, skin(line[:, 1:2]), 5)


def shoe(m, side, s):
    ankle, toe, lower = 'Ankle'+s, 'Toe'+s, 'Knee'+s
    profile = np.array([
        [.006, .150, .057, .067, .163],
        [.016, .150, .057, .073, .166],
        [.03, .151, .058, .074, .165],
        [.034, .151, .058, .069, .161],
        [.039, .151, .057, .071, .162],
        [.049, .151, .056, .069, .159],
        [.072, .151, .053, .066, .148],
        [.081, .151, .044, .064, .139],
        [.085, .151, .027, .063, .121],
        [.101, .15, -.002, .059, .087],
        [.131, .15, -.01, .063, .075],
        [.16, .151, -.01, .06, .069],
        [.218, .15, -.008, .065, .0695],
        [.238, .149, -.008, .066, .071],
        [.24, .149, -.008, .065, .07],
        [.245, .149, -.008, .07, .0755],
        [.258, .149, -.008, .069, .075],
        [.266, .149, -.008, .057, .062],
    ])
    curve = PchipInterpolator(profile[:, 0], profile[:, 1:])
    def points(u, h):
        x, z, w, d = np.moveaxis(curve(h), -1, 0)
        c, sn = np.cos(u), np.sin(u)
        shaft = smooth(.069, .149, h)
        f = .59+shaft*.382
        bumps = .00291*np.sin(114*h+3*c+.58*np.sin(6*u))+.0014*np.sin(h*173-5*c+.7*side)
        bumps *= smooth(.064, .129, h)*(1.-smooth(.19, .25, h))
        fore = smooth(-.13, .77, c)*(1.-shaft)
        px = x+(w+bumps)*np.sign(sn)*np.abs(sn)**f*(.91+.122*fore)-.0123*fore
        pz = z+(d+bumps)*np.sign(c)*np.abs(c)**f
        rise = .009*smooth(.119, .21, pz)+.0067*gauss((pz-.014)*26.)
        return vec(side*px, h+rise*(1.-shaft), pz)
    def skin(q):
        return blend(blend(ankle, toe, smooth(.087, .177, q[..., 2])),
                     lower, .93*smooth(.136, .247, q[..., 1]))
    u = np.linspace(0, tau, 2*m.steps(26, 8), endpoint=False)[None]
    for low, high, surface in ((0, 4, RUBBER), (4, 17, LEATHER)):
        n = m.steps(14 if not low else 46, 5 if not low else 10)
        y = np.sort(np.unique(np.r_[np.linspace(profile[low, 0], profile[high, 0], n),
                                   profile[low:high+1, 0]]))[:, None]
        v = points(u, y)
        dye = mix('271b17', '82583c', .38+.32*np.sin(u*4.61+y*71)*np.sin(u*2.63-y*51))
        wet = smooth(.16, .04, y+.014*np.cos(7*u))
        m.grid(v, '292322' if not low else mix(dye, '131515', .64*wet),
               surface, skin(v), wet, reverse=side<0)
        if not low:
            bottom = v[0]
            length = len(bottom)//2+1
            strip = np.stack((bottom[:length], bottom[(-np.arange(length))%len(bottom)]), 1)
            m.grid(strip, '241f20', RUBBER, skin(strip), reverse=side<0, loop=False)
    if m.lod > 1:
        return
    for y in (.016, .033, .043, .234, .248):
        line = points(u[0], y)
        m.tube(line, .00224 if y<.12 else .00274, '705539' if y==.043 else '2f241f',
               THREAD if y==.043 else RUBBER, lambda t, a, v: skin(v), 5, closed=True)
    # Stitch around the toe cap. The needle holes travel with the toe.
    for h in (.072, .0747):
        row = np.linspace(-1.17, 1.17, m.steps(42, 12))
        line = points(row, h+.003*np.cos(4.*row))+.001*vec(side*np.sin(row), .64, np.cos(row))
        m.tube(line, .00097, '61472f', THREAD, lambda t, a, v: skin(v), 5)
    # Tongue, folded facing, eyelets and a real crossed cord.
    t = np.linspace(0., 1., m.steps(26, 12))[:, None]
    a = np.linspace(-.65, .65, m.steps(15, 6))[None, :]
    h = .093+.153*t
    v = points(a, h)+vec(.004*side*np.sin(a), 0., .005*np.cos(a))
    m.grid(v, '49382d', LEATHER, skin(v), loop=False, reverse=side<0)
    for u0 in (-1., 1.):
        border = points(.65*u0, h[:, 0])+[side*.0023*u0, 0., .004]
        m.tube(border, .00297, '816148', LEATHER, lambda t, a, v: skin(v), 5)
    lace = []
    for i in range(6):
        a = np.array([-.326, .326])
        pair = points(a, .107+i*.0238)+vec(.002*a, 0., .007)
        lace.append(pair)
        if m.lod==0:
            for p in pair:
                m.ring(p, Z, .004, .00147, '917350', BRASS, skin(p), 11, 4)
    for i, (a, b) in enumerate(zip(lace, lace[1:])):
        for j in range(2):
            start, end = a[j], b[1-j]
            path = [start, (start+end)*.5+Z*(.008+j*.0045), end]
            m.tube(path, .00291, '837158', CORD, lambda t, u, v: skin(v), 7, 9)
    if m.lod==0:
        for z in np.linspace(-.088, .193, 11):
            lift = .009*smooth(.119, .21, z)+.0067*gauss((z-.014)*26.)
            pos = np.array([(.149-.012*smooth(.028, .165, z))*side, .007+lift, z])
            patch(m, pos, -Y, [.0495, .0085], .013, '221e1b', RUBBER, skin(pos), .307, Z)
