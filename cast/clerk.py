"""The Clerk. A left-leaning gait, an old ferry coat and a head that opens like a gill."""
from math import tau, pi
import sys

import numpy as np
from scipy.interpolate import CubicSpline, PchipInterpolator

from model import (Rig, X, Y, Z, SKIN, GUM, ENAMEL, HAIR, CANVAS, WOOL, RUBBER, LEATHER,
                   BRASS, CORD, INK, SHELL, THREAD, GLASS, smooth, sat, gauss, unit, vec,
                   shade, mix, blend, chain, rgb, loft)
from glb import export
from coat import coat, pins, tabs, belt, tickets
from tailor import shoe, trouser_leg
from hands import finger_bones, hand

sides = [(1, '_L'), (-1, '_R')]


def armature():
    r = Rig()
    r.add('Hips', 'Root', [0, 1.031, -.038])
    r.add('Belly', 'Hips', [0, 1.192, -.042])
    r.add('Ribs', 'Belly', [0, 1.386, -.013])
    r.add('Chest', 'Ribs', [-.004, 1.568, .011])
    r.add('Neck', 'Chest', [-.017, 1.752, .052])
    r.add('Nape', 'Neck', [-.004, 1.837, .091])
    r.add('Head', 'Nape', [.018, 1.962, .153])
    r.add('Jaw', 'Head', [.016, 1.909, .22])
    r.add('Tongue', 'Jaw', [.023, 1.879, .222])
    for side, s in sides:
        r.add('Fold'+s, 'Head', [.014+side*.068, 2.081, .229])
        r.add('Clavicle'+s, 'Chest', [side*.056, 1.644, .036])
        r.add('Shoulder'+s, 'Clavicle'+s, [side*.237, 1.672+side*.013, .042])
        r.add('Elbow'+s, 'Shoulder'+s, [side*.341, 1.181, -.049])
        r.add('Wrist'+s, 'Elbow'+s, [side*.413, .704, .109])
        r.add('Hip'+s, 'Hips', [side*.108, 1.017, -.031])
        r.add('Knee'+s, 'Hip'+s, [side*.132, .535, .038])
        r.add('Ankle'+s, 'Knee'+s, [side*.151, .121, -.014])
        r.add('Toe'+s, 'Ankle'+s, [side*.155, .057, .144])
        r.add('Tail'+s, 'Hips', [side*.122, .944, -.116])
        finger_bones(r, side, s, 'tide', 1.314)
    pins(r)
    return r


# From the back of the skull, over the crown, around the edges of the
# opening, behind the teeth and down the inside wall of the pharynx.
profile = np.array([
    [.0004, .0005, -.162, .027],
    [.067, .103, -.146, .026],
    [.114, .168, -.099, .033],
    [.138, .205, -.036, .026],
    [.141, .213, .027, .015],
    [.126, .209, .077, .002],
    [.111, .196, .102, -.008],
    [.093, .181, .123, -.012],
    [.078, .171, .132, -.013],
    [.073, .168, .13, -.012],
    [.069, .164, .142, -.013],
    [.06, .158, .155, -.012],
    [.049, .151, .15, -.013],
    [.046, .146, .14, -.015],
    [.047, .144, .124, -.014],
    [.041, .133, .118, -.012],
    [.034, .117, .104, -.008],
    [.039, .098, .085, -.006],
    [.03, .068, .072, -.01],
    [.0004, .0005, .061, -.016],
])
lip = PchipInterpolator(np.arange(len(profile)), profile)
centre = np.array([.018, 1.977, .153])


def fold_shape(k, a):
    w, h, d, lift = np.moveaxis(lip(k), -1, 0)
    sn, cs = np.sin(a), np.cos(a)
    # The jaw is narrower than the brow. The throat twists to the left
    # as the two fleshy flaps turn back under the jaw.
    opened = smooth(4.9, 11., k)
    taper = 1.+.139*cs+.083*np.cos(2*a+.11*k)+.041*np.sin(3*a-.26*k)
    w = w*taper*(1.-opened*(.423*gauss((cs-.583)*3.9)+.221*gauss((cs+.47)*4.)))
    pole = smooth(.0, 2.7, k)*(1.-smooth(17., 19., k))
    z = d+pole*(-.016*cs+.006*np.cos(a*3+k*.255))
    z += opened*(.011*sn+.014*np.sin(2*a+1.396)-.012*cs)
    x = w*sn-pole*.012*cs+opened*(.0075*np.sin(cs*5+.22*k)-.0045*cs)
    y = h*cs+lift
    x += .014*y*cs+.009*np.sin(1.88*a-.453*k)*smooth(0, 2, k)*(1.-opened)
    # A twisted band of facial fascia. Its smaller transverse wrinkles
    # gather towards the edges of the split.
    groove = a*19+.75*np.sin(7*a+k*.383)+.37*k+np.cos(k*.967+2*a)
    ruffle = .00273*np.sin(groove)+.00137*np.cos(2*groove+.18*k)+.00172*np.sin(41*a-.678*k)
    ruffle *= smooth(1.43, 6.1, k)*(.459+.541*smooth(6., 11., k))
    wrinkle = np.sin(k*6.04+.984*np.sin(8*a)+1.116*np.cos(3*a+.678*k))
    shell = gauss((k-9)*.322)*(.0026*wrinkle+ruffle)
    # Lateral gill depressions rather than eye sockets.
    ear = gauss((np.abs(sn)-1.)*10)*gauss((cs-.228)*3.39)*gauss((k-4.22)*1.53)
    x += sn*(shell+ruffle-.024*ear)
    y += cs*(shell+.00342*np.sin(a*8+k*.413)*smooth(0, 3, k))
    z += ruffle+shell-.021*ear+.006*np.sin(5*a+.73*k)*smooth(1.2, 3., k)
    # Suppress the angular terms at both poles to close the two fans.
    close = smooth(0, .84, k)*(1.-smooth(17.78, 19., k))
    return centre + vec(w*sn+(x-w*sn)*close, h*cs+lift+(y-h*cs-lift)*close, d+(z-d)*close)


def breathing(k, a):
    edge = smooth(4.7, 10.6, k)*(1.-smooth(15.4, 18.6, k))
    lower = smooth(-.27, -.89, np.cos(a))
    side = smooth(-.19, .19, np.sin(a))
    jaw = smooth(1.9, 5.7, k)*lower*.92
    return {'Head': (1.-edge)*(1.-jaw), 'Fold_L': side*edge*(1.-jaw),
            'Fold_R': (1.-side)*edge*(1.-jaw), 'Jaw': jaw}


def head(m):
    count = m.steps(159, 24)
    k = np.linspace(0., 19., m.steps(110, 22))[:, None]
    u = np.linspace(0., tau, count, endpoint=False)[None]
    p = fold_shape(k, u)
    x, y, z = np.moveaxis(p-centre, 2, 0)
    lines = .45*np.sin(13.*u+3.93*k)+.38*np.cos(8.61*k+7.86*np.sin(7*u))+.17*np.sin(77*u+1.28*k)
    pale = mix('8b8274', 'e1ceaa', smooth(-.175, .213, y+.011*np.cos(x*37)))
    under = gauss((k-5.1)*.57)*gauss((np.cos(u)-.23)*4.46)
    pale = mix(pale, '392627', under*(.88+.112*lines))
    pale = mix(pale, '665955', .69*gauss((k-7.)*.5)*gauss((np.cos(u)+.39)*5.1))
    folds = mix('775146', 'b48d76', .5+.433*lines)
    shade0 = mix(pale, folds, smooth(5.71, 10.71, k+.53*lines))
    red = mix('351820', '8b4234', .51+.37*lines+.111*np.sin(29*u))
    shade0 = mix(shade0, red, smooth(10.24, 12.1, k+.69*lines))
    shade0 = mix(shade0, '150e10', smooth(12.86, 16.13, k-.7*lines))
    # Branching blue mottles follow the shape of the temples.
    for sign in (1., -1.):
        t = np.arctan2(np.sin(u-1.63*sign), np.cos(u-1.63*sign))
        phase = np.sin(2.513*k+4.67*t)
        falloff = gauss((k-4.33)*.463)*gauss((t+.18*sign)*1.07)
        vein = np.exp(-19.*abs(t+(.241*np.sin(1.78*k)-.51+.073*phase)*sign))
        branch = np.exp(-34.*abs(t-.433*k*sign+1.52*sign-.033*phase))
        shade0 = mix(shade0, '56404a', falloff*(.46*vein+.37*branch))
    m.grid(p, shade(shade0, .941+.109*lines), np.where(k>11.7, GUM, SKIN), breathing(k, u),
           smooth(6., 14., k), reverse=True)
    # The pale hinge ends echo the shape of mussel shells. Bands of
    # contracted tissue along both lappets are offset and nonuniform.
    for side, end in sides:
        for j in range([11, 8, 5, 2][m.lod]):
            a = side*(.573+j*.178+.073*np.sin(j*3.1431+.37))
            start, stop = 5.+.89*np.sin(j*2.797), 10.25+.327*np.cos(4.312*j)
            t = np.linspace(0, 1, m.steps(23, 5))
            k = start+(stop-start)*t
            ang = a+(1-t)*(.27+.113*np.sin(j*7.362))+.019*np.sin(t*7.4+j)
            ridge = fold_shape(k, ang)
            ridge[:, 0] += .0019*side
            ridge[:, 2] += .00091
            m.tube(ridge, .0006+.00313*np.sin(pi*t)**.57,
                   mix('8a6558', 'ccb498', np.cos(a)*.37+.41), SKIN,
                   breathing(k[:, None], ang[:, None]), 7, flatten=.87)
    teeth(m)
    if m.lod < 3:
        fringe(m)
    neck(m)


def teeth(m):
    rng = np.random.default_rng(2704)
    for row, (depth, n) in enumerate(((12.89, 43), (14.62, 31), (15.61, 27))):
        if row > [2, 1, 0, -1][m.lod]:
            break
        for i in range(n):
            a = (i+rng.uniform(-.236, .236))*tau/n
            v = rng.random(9)
            if v[0]<.15 or (m.lod==2 and i%2):
                continue
            k = depth+.46*v[6]-.2
            base = fold_shape(k, a)
            end = unit(vec(-np.sin(a), -.64*np.cos(a), .39-.83*v[7]))
            reach = (.008+.021*v[1]**2)*(.82+.29*abs(np.sin(a)))*(1-.143*row)
            reach += .011*gauss((np.cos(a)-.84)*7.3)
            across = vec(np.cos(a), -np.sin(a), 0.)
            root = base-end*.005
            t = np.linspace(0, 1, m.steps(8, 4))
            path = root+(reach+.005)*t[:, None]*end+(.003*across+.006*Z)*np.sin(pi*t)[:, None]
            path -= .007*t[:, None]**3*Z
            w = (.00351+.00344*v[4])*(1.-.21*row)
            color = mix('593629', 'e6d5b8', smooth(0., .722, t)*(.69+.308*v[3]))
            m.tube(path, w*(1.-.962*t**1.64), color[:, None], ENAMEL, breathing(k, a),
                   sides=7, axis=across, flatten=.726)
    palate(m)


def palate(m):
    # Two raised lobes close over a crooked seam. The underside stays
    # buried in the jaw when the head and the flexible tip move apart.
    a = np.linspace(0, tau, m.steps(38, 7), endpoint=False)[None]
    t = np.linspace(-pi/2+.003, pi/2-.003, m.steps(41, 7))[:, None]
    y, radius = np.sin(t), np.cos(t)
    front = smooth(.0, .82, np.cos(a))
    arc = np.sin(a)
    seam = gauss((arc-.092*np.sin(5*y)-.079*y)*6.7)*front
    ridge = np.sin(36.*y+2.1*np.sin(4.*a)+.47*np.sin(7.*y+3.*a))
    bulge = .83-.197*y+.062*np.sin(5*y)+.046*ridge
    x = .033*radius*arc*bulge+.0047*np.sin(3.*y-.71)+.007*y
    z = .019*np.cos(a)*radius+.008*y-.005*y*y
    z += radius*front*(.0024*ridge-.009*seam+.0013*np.sin(14.*a+2.3*y))
    p = centre+vec(x+.003, .079*y-.046, .083+z)
    dye = mix('2f131b', '8b4941', sat(.51+.124*ridge+.27*np.cos(8*a-4*y)+.19*y))
    dye = mix(dye, '190f15', .91*seam+.07*(1.-radius))
    m.grid(p, dye, GUM, blend('Jaw', 'Tongue', smooth(-1., -.61, y)))
    # Fine paired frills grow on the inside walls. Their roots and tips
    # take the weights of the surrounding flaps, even in the reach pose.
    for j in range([9, 5, 0, 0][m.lod]):
        for sign in (-1, 1):
            a = sign*(.82+.179*j+.067*np.sin(5*j+sign))
            q = np.linspace(0, 1, m.steps(10, 5))
            k = 12.66+3.86*q
            u = a+.071*np.sin(3*q+2*j+sign)
            ridge = fold_shape(k, u)
            taper = np.sin(q*pi)**.7
            ridge[:, 0] -= sign*.0033*taper
            ridge[:, 2] += .0011*taper
            m.tube(ridge, .00046+.00139*taper,
                   mix('411b1f', 'a76052', .54*taper)[:, None], GUM,
                   breathing(k[:, None], u[:, None]), 5, flatten=.81)


def fringe(m):
    rng = np.random.default_rng(411)
    count = [68, 36, 11][m.lod]
    for i in range(count):
        a = rng.uniform(-1.26, 1.28)
        k = rng.uniform(1.38, 4.976)
        first = fold_shape(k, a)
        side = 1 if a>0 else -1
        thick = rng.uniform(.00034, .00122)
        t = np.linspace(0., 1., m.steps(15, 5))
        s = t[:, None]
        extent = rng.uniform(.043, .266)
        wind = np.sin(s*10.13+i*.37)*rng.uniform(.002, .011)
        tangent = unit(vec(np.sin(a), .7*np.cos(a), -.27))
        flow = first+tangent*(.021*np.minimum(1., s*4.)-.0033)-s*extent*Y
        flow[:, 0] += side*(.052+.069*rng.random())*np.sin(t*pi*.63)+wind[:, 0]*t
        flow[:, 2] -= .09*(1-np.exp(-t*4.3))+.014*np.sin(t*pi*2)*t
        m.tube(flow, thick*(1-.932*t), mix('322927', '473627', rng.random()), HAIR, 'Head', 4)


def neck(m):
    p, u, y = loft([(1.602, 0., .031, .114, .108), (1.718, -.011, .032, .119, .102),
                    (1.792, -.009, .071, .083, .088), (1.84, .003, .101, .076, .091),
                    (1.929, .018, .133, .086, .104)], m.steps(36, 8), m.steps(44, 10))
    folds = np.sin(18*u+24*y)+.71*np.sin(6*u-13*y)
    p += vec(np.sin(u), 0., np.cos(u))*shade(.0048, folds)
    m.grid(p, shade('937a65', .78+.12*folds), SKIN, chain(y, [(1.664, 'Chest'), (1.754, 'Neck'),
            (1.838, 'Nape'), (1.916, 'Head')]))


def sculpt(m):
    m.mark('Face')
    head(m)
    m.mark("Hands")
    for side, s in sides:
        hand(m, side, s, "tide", 1.314)
    m.mark("Lower")
    for side, s in sides:
        trouser_leg(m, side, s)
        shoe(m, side, s)
    m.mark("Coat")
    coat(m)
    tabs(m)
    belt(m)
    tickets(m)


if __name__ == '__main__':
    export('Clerk', armature(), sculpt, samples=12 if '--draft' in sys.argv else None)
