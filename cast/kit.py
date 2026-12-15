"""Kit. Rain slicker over two layers of wool and a stopped watch."""
from math import tau, pi
import sys
import numpy as np
from scipy.interpolate import PchipInterpolator

from model import (Rig, X, Y, Z, CANVAS, WOOL, RUBBER, LEATHER, BRASS, CORD, THREAD,
                   GLASS, INK, smooth, gauss, vec, rgb, shade, mix, blend, chain, loft)
from glb import export
from gloves import glove, cuff, dial, watch_origin
from hands import finger_bones
from tailor import shoe, trouser_leg, patch, stud

sides = [(1, '_L'), (-1, '_R')]
OIL = '544630'
OCHRE = 'a27a41'
HOOD = 15


def armature():
    r = Rig()
    r.add('Hips', 'Root', [0., 1.01, -.031])
    r.add('Belly', 'Hips', [0., 1.167, -.043])
    r.add('Chest', 'Belly', [0., 1.351, -.021])
    r.add('Hood', 'Chest', [0., 1.528, .017])
    for side, s in sides:
        r.add('Clavicle'+s, 'Chest', [.063*side, 1.405, -.013])
        r.add('Shoulder'+s, 'Clavicle'+s, [.198*side, 1.436, -.008])
        r.add('Elbow'+s, 'Shoulder'+s, [.254*side, 1.126, -.024])
        r.add('Wrist'+s, 'Elbow'+s, [.257*side, .855, .02])
        r.add('Cuff'+s, 'Elbow'+s, r['Wrist'+s])
        finger_bones(r, side, s, 'work')
        r.add('Hip'+s, 'Hips', [.099*side, 1.008, -.026])
        r.add('Knee'+s, 'Hip'+s, [.132*side, .535, .038])
        r.add('Ankle'+s, 'Knee'+s, [.151*side, .121, -.014])
        r.add('Toe'+s, 'Ankle'+s, [.155*side, .057, .144])
        r.add('Cord'+s, 'Chest', [.074*side, 1.432, .112])
    for hand in ('Hours', 'Minutes', 'Seconds'):
        r.add(hand, 'Cuff_L', watch_origin(r))
    return r


def sleeve(m, side, s):
    # Wide bell above the knit cuff. The twill bunches in the crook
    # and pulls tight on the outside of the elbow as the hand rises.
    profile = np.array([
        [.917, .257, .015, .036, .042], [.924, .257, .014, .051, .052],
        [.932, .258, .013, .051, .053], [.947, .258, .016, .049, .051],
        [.969, .257, .011, .055, .054], [.996, .257, .003, .059, .058],
        [1.047, .255, -.016, .063, .063], [1.092, .255, -.026, .061, .062],
        [1.13, .254, -.029, .059, .061], [1.167, .249, -.021, .063, .061],
        [1.209, .242, -.018, .059, .061], [1.267, .235, -.016, .07, .069],
        [1.333, .229, -.011, .069, .079], [1.399, .211, -.009, .074, .087],
        [1.452, .195, -.011, .069, .083], [1.482, .175, -.009, .059, .068],
        [1.498, .159, -.009, .037, .052], [1.507, .152, -.009, .0005, .0005],
    ])
    shoulder, elbow, edge = 'Shoulder'+s, 'Elbow'+s, 'Cuff'+s
    curve = PchipInterpolator(profile[:, 0], profile[:, 1:])
    def skin(y):
        return chain(y, [(.937, edge), (1.091, elbow), (1.112, elbow),
                         (1.18, shoulder), (1.363, shoulder), (1.491, 'Clavicle'+s)])
    def cut(u, y, extra=0.):
        x, z, w, d = np.moveaxis(curve(y), -1, 0)
        a, c = np.sin(u), np.cos(u)
        f = np.sin(y*136.+side*.723+4.6*a+1.27*np.sin(u*5.-18.*y))
        gather = np.sin(83.*y-2.21*c+1.731*f+side*2.46)
        swell = .0037*gauss((y-1.107)*16.)*(1.+.422*c)+.00351*gauss((y-.969)*17.)
        pleat = .0031*np.cos(u*6.12+y*19.)*smooth(1.51, 1.23, y)
        hem = gauss((y-.929)*329.)
        seam = gauss((c-.026)*14.)
        delta = (.697*f+gather)*swell+pleat+.003*hem+.0026*seam+extra
        p = vec((x+(w+delta)*a)*side, y, z+(d+delta)*c)
        faded = .19+.36*seam+.214*hem+.21*gauss((y-1.12)*9.8)
        return p, shade(mix(OIL, OCHRE, faded), .984+delta*21.-.053*np.sin(11.*u+74.*y))
    u = np.linspace(0., tau, m.steps(54, 13), endpoint=False)[None, :]
    y = np.linspace(.917, 1.507, m.steps(122, 18))[:, None]
    p, dye = cut(u, y)
    m.grid(p, dye, CANVAS, skin(y), reverse=side<0)
    if m.lod>1:
        return
    for a in [pi*.492, pi*.52, pi*1.5]:
        line = cut(a, y[:, 0], .00073)[0]
        m.tube(line, .00117, '857157', THREAD, skin(y), sides=5)
    for h, c in [(.936, 'b1a081'), (.933, '392914'), (1.306, 'a88b5e')]:
        row = cut(u[0], h, .00137)[0]
        m.tube(row, .00123, c, THREAD, skin(h), sides=6, closed=True)
    # A narrow reflective tape with worn edges and a little hook.
    for h, w, c in [(.954, .0093, 'ad955d'), (1.253, .033, '504633')]:
        y = np.linspace(h, h+w, m.steps(9, 4))[:, None]
        v = cut(u, y, .00246)[0]
        m.grid(v, c, CORD, skin(y), loop=True, reverse=side<0)
    tab = cut(pi*.468, .947, .0042)[0]
    patch(m, tab, X*side, [.027, .011], .006, '44311f', LEATHER, edge)
    stud(m, tab+X*side*.004, X*side, .00677, edge)


def jacket(m):
    p, u, y = loft([
        [.836, 0., -.02, .198, .156], [.87, 0., -.022, .205, .161],
        [.991, 0., -.027, .181, .141], [1.098, 0., -.031, .168, .139],
        [1.177, 0., -.031, .158, .125], [1.277, 0., -.013, .172, .132],
        [1.397, 0., -.011, .177, .137], [1.462, 0., -.012, .182, .118],
        [1.493, 0., -.023, .151, .104], [1.516, 0., -.023, .087, .087],
    ], m.steps(88, 18), m.steps(66, 15))
    nip = gauss((y-1.128)*7.2)
    fold = .53*np.sin(12.*u+8.*y)+.41*np.sin(u*6.-11.*y)+nip*np.sin(y*68.+5.*np.cos(u))
    p[..., 2] += .0113*fold*np.cos(u)
    p[..., 0] += .012*fold*np.sin(u)
    def skin(y):
        return chain(y, [(1.021, 'Hips'), (1.181, 'Belly'), (1.399, 'Chest')])
    m.grid(p, shade(OIL, 1.+fold*.231), CANVAS, skin(y))
    for k in [0, 2, -2]:
        m.tube(p[k], .0051, '574630', LEATHER, skin(y[k]), sides=7, closed=True)
    for x, colour in [(-.014, OCHRE), (0., '221d19'), (.014, OIL)]:
        m.tube(p[:, 0]+Z*.003+X*x, .007, colour, LEATHER, skin(y), sides=7)
    if m.lod<2:
        for i in range(4, len(y)-3, max(2,len(y)//7)):
            stud(m, p[i, 0]+[.012, 0., .011], Z, .0079, skin(y[i]), '948462', False)
        for side, s in sides:
            for centre, size in [([.103*side, 1.011, .091], [.068, .085]),
                                 ([.098*side, 1.321, .098], [.059, .047])]:
                joint='Hips' if centre[1]<1.1 else 'Chest'
                n = np.array([.463*side, 0., .886])
                patch(m, centre, n, size, .036, '5f4a31', CANVAS, joint)
                flap = centre+n*.021+Y*(size[1]-.014)
                patch(m, flap, n, [size[0], .019], .009, '795c3d', CANVAS, joint)
                stud(m, flap+n*.004, n, .0078, joint, segmented=False)
            start = m.rig['Cord'+s]
            nodes = [start, start+vec(.012*side, -.043, .023), start+vec(.021*side, -.148, .037)]
            m.tube(nodes, .00364, '322a23', CORD, 'Cord'+s, sides=7, rows=12)
            m.tube([nodes[-1], nodes[-1]-.022*Y], .0054, '9a8164', BRASS, 'Cord'+s)
    # The hood is visible to the wet road and the lights. The primary
    # camera looks out of the hood, so its inside needn't be rasterised.
    p, u, y = loft([
        [1.43, 0., -.017, .142, .136], [1.499, 0., .008, .128, .142],
        [1.579, 0., .012, .114, .137], [1.713, 0., .012, .107, .137],
        [1.765, 0., -.004, .074, .092], [1.788, 0., -.007, .001, .002],
    ], m.steps(33, 10), m.steps(49, 11))
    rim = (.0051*np.sin(u*9.+13.*y)+.0026*np.sin(13*u-17.*y)+
           .0057*np.sin(y*118.+2.1*np.sin(u*3.))*gauss((y-1.502)*15.2))
    p[..., 0] += np.sin(u)*rim
    p[..., 2] += np.cos(u)*rim
    cut = smooth(.61, .92, np.cos(u))*smooth(1.49, 1.574, y)*smooth(1.754, 1.69, y)
    p[..., 2] -= .051*cut
    neck = blend('Chest','Hood',smooth(1.48,1.586,y))
    m.grid(p, mix(OIL, '0e1111', cut), HOOD, neck)
    arc = np.linspace(0., tau, m.steps(48, 9), endpoint=False)
    edge = vec(.092*np.sin(arc), 1.62+.113*np.cos(arc), .129-.033*np.sin(arc)**2+.009*np.cos(arc))
    m.tube(edge, .009, '382919', HOOD, 'Hood', 7, closed=True)
    m.tube(p[:, p.shape[1]//2], .004, '63513b', HOOD, neck, 5)


def sculpt(m):
    m.mark('Hands')
    for side, s in sides:
        glove(m, side, s)
        cuff(m, side, s)
    dial(m)
    m.mark('Sleeves')
    for side, s in sides:
        sleeve(m, side, s)
    m.mark('Jacket')
    jacket(m)
    m.mark('Boots')
    for side, s in sides:
        trouser_leg(m, side, s)
        shoe(m, side, s)


if __name__ == '__main__':
    export('Kit', armature(), sculpt, samples=12 if '--draft' in sys.argv else None)
