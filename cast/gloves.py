"""The operator's leather gloves, wrinkled cuffs and three-hand wristwatch."""
from functools import lru_cache
from math import pi, tau

import numpy as np
from scipy.spatial import cKDTree
from scipy.interpolate import PchipInterpolator

from model import (X, Y, Z, CANVAS, LEATHER, BRASS, RUBBER, WOOL, CORD, THREAD, INK, GLASS,
                   smooth, sat, gauss, mix, shade, rgb, vec, unit, blend)
from hands import hand_shape, hand, proportions, influences, names
from tailor import stud, patch

LUME = 14


@lru_cache(None)
def dorsum():
    # Use the original surface for the facing. Each LOD keeps the same
    # pattern and narrow raised piping even as the leather is simplified.
    p = hand_shape('work')[0]
    p = p[(p[:, 0] > 6.) & (p[:, 1] > -114.)]
    return cKDTree(p[:, 1:]), p[:, 0]


def height(y, z):
    tree, x = dorsum()
    d, ids = tree.query(np.stack(np.broadcast_arrays(y, z), -1), k=9)
    w = 1./(.37+d*d)
    return (w*x[ids]).sum(-1)/w.sum(-1)


def glove(m, side, s):
    base, basis = hand(m, side, s, 'work')
    def weights(p):
        w = influences(p.reshape(-1, 3), 'work', s)[0]
        return {key: values.reshape(p.shape[:-1]) for key, values in w.items()}
    if m.lod >= 3:
        return
    # Waxed pigskin patch with a double row of dark binding and a
    # yellow saddle stitch. The ridges end before the finger joints.
    t = np.linspace(0., 1., m.steps(35, 11))[:, None]
    u = np.linspace(-1., 1., m.steps(33, 9))[None, :]
    y = -8.-67.*t+6.4*u*u*t+2.7*u
    z = (.88+.134*t)*u*(29.+4.8*np.sin(t*pi))+.07*y
    h = height(y, z)
    hem = np.minimum((1.-abs(u))*31., 63.*np.minimum(t, 1.-t))
    channel = .583*np.cos(z*.49+.089*y)+.348*np.cos(.71*z+.048*y)
    pad = (1.18+1.41*smooth(0., 3., hem)+channel+.41*np.sin(1.849*y+.27*z))
    p = vec(h+pad, y, z)
    patina = .96+.19*channel-.28*gauss((hem-3.2)*.781)+.15*smooth(2., .27, hem)
    m.grid(base+p@basis, shade('554238', patina), LEATHER, weights(p), reverse=side<0, loop=False)
    if m.lod<2:
        for line in [p[0], p[-1], p[:, 0], p[:, -1]]:
            skin = weights(line[:, None])
            m.tube(base+line@basis, .00141, '261d1b', LEATHER, skin, sides=6)
        for line in [p[2], p[-3], p[:, 2], p[:, -3]]:
            knots = line+X*.42
            skin = weights(knots[:, None])
            m.tube(base+knots@basis, .00058, lambda t, a, v: mix('b99b6e', '372517', .78*np.sin(47*t)**12),
                   THREAD, skin, sides=5)
        for i in [-1, 0, 1]:
            line = p[10:-4, p.shape[1]//2+i*(p.shape[1]//5)]+X*.21
            m.tube(base+line@basis, .00136, '775f47', LEATHER, weights(line[:, None]), 6)
    # Reinforced knuckle welts. Each follows the leather underneath
    # instead of being parented rigidly to the proximal phalanx.
    joints, sizes = proportions('work')
    for i in range(1, 5):
        a, b, c, d = joints[i]
        r = sizes[i, 0]
        t = np.linspace(0., 1., m.steps(17, 6))[:, None]
        u = np.linspace(-1.18, 1.18, m.steps(14, 6))[None, :]
        soft = np.sin(pi*t)**.46
        v = a+vec((r+5.8+1.88*soft)*np.cos(u*.86), 14.-31.*t, (r-1.13)*np.sin(u)*(.86+.19*soft))
        v[..., 0] -= 3.7*(1.-soft)+2.24*t
        tone = .98-.27*np.sin(t*pi*4)**10+.09*np.sin(5.*u)
        m.grid(base+v@basis, shade('43362c', tone), LEATHER, weights(v), loop=False, reverse=side<0)
        if m.lod==0:
            for line in (v[:, 0], v[:, -1], v[-1]):
                m.tube(base+line@basis, .00091, '82684e', THREAD, weights(line[:, None]), sides=5)
        if m.lod>=2:
            continue
        # Run the gusset out to the fingertip, tucked under the seam
        # between the padded back and the darker palm.
        for sign in [-1., 1.]:
            path = np.array([a+(b-a)*.41, b, (b+c)*.5, c, (c+d)*.5, d,
                             d-5.7*Y, d-7.38*Y-1.81*X])
            rad = [r*.79, sizes[i, 1]*.91, sizes[i, 1]*.79, sizes[i, 2]*.93,
                   sizes[i, 2]*.811, sizes[i, 3]*.861, sizes[i, 3]*.61, 0.]
            path += np.array(rad)[:, None]*(.332*X+1.043*sign*Z)
            m.tube(base+path@basis, .00102, '765740', THREAD, weights(path[:, None]), sides=5)


def cuff(m, side, s):
    joint = 'Cuff'+s
    base = m.rig['Wrist'+s]
    turn = np.linspace(0., tau, m.steps(52, 13), endpoint=False)
    def loop(u, h, lift=0.):
        a = .0337+h*.068+lift
        b = .0391+h*.055+lift
        return base+vec(side*np.sin(u)*a, h, np.cos(u)*b)
    y = np.linspace(-.013, .101, m.steps(52, 9))[:, None]
    u = turn[None, :]
    seam = .0018*np.cos(u*19.)+.00114*np.sin(y*196.+2.*np.cos(u*3.))
    edge = .00191*gauss((y-.004)*283.)
    q = loop(u, y, .57*seam+.82*edge)
    m.grid(q, shade('494036', .921+seam*61+edge*57.), WOOL,
           blend('Wrist'+s, joint, smooth(-.019, .027, y)), reverse=side<0)
    # Roll the knit under the palm. Close the throat of the cuff even
    # when viewed from the heel of the hand.
    join = blend('Wrist'+s, joint, smooth(-.019, .027, y[0]))
    end = base+vec(side*.014*np.sin(u), -.007, .021*np.cos(u))
    turn_in = loop(u, -.0145, -.0031)
    m.grid(np.vstack([end,turn_in,q[:1]]), '34271e', WOOL, join, reverse=side<0)
    m.tube(turn_in[0], .00219, '6e5141', LEATHER, join, sides=7, closed=True)
    for h, w, c in ((.0027, .0027, '765f4a'), (.013, .0026, '302622'), (.025, .0017, '412f22')):
        m.tube(loop(turn, h, .00156), w, c, LEATHER, blend('Wrist'+s, joint, smooth(-.019, .027, h)), 7, closed=True)
    if side<0:
        v = loop(u, np.linspace(.03, .058, m.steps(9, 4))[:, None], .0035)
        m.grid(v, '352820', LEATHER, joint, reverse=True)
        for h in (.029, .059):
            m.tube(loop(turn, h, .0035), .0019, '796241', CORD, joint, 6, closed=True)
        patch(m, base+[side*.042, .044, .004], -X, [.026, .0114], .005, '69462c', LEATHER, joint)
        stud(m, base+[side*.045, .044, .016], -X, .007, joint)
    else:
        # Leather watch strap with a keeper, two rows of sewing and a
        # buckle on the underside.
        v = loop(u, np.linspace(.033, .058, m.steps(11, 4))[:, None], .0034)
        m.grid(v, '282421', LEATHER, joint)
        for h in (.0342, .0568):
            m.tube(loop(turn, h, .0037), .0008, 'a6855f', THREAD, joint, 6, closed=True)
        patch(m, base+[-.042, .046, 0.], -X, [.018, .015], .004, '866334', BRASS, joint)
        patch(m, base+[-.044, .046, 0.], -X, [.016, .012], .006, '433631', LEATHER, joint)


def watch_origin(r):
    return r['Wrist_L']+np.array([.044, .0455, 0.])


def dial(m):
    joint = 'Cuff_L'
    p = watch_origin(m.rig)
    def at(x, y, z):
        return p+vec(z, -x, -y)
    def latitude(r, depth):
        a = np.linspace(0., tau, m.steps(72, 14), endpoint=False)[None]
        rows = vec(np.sin(a)*r, np.cos(a)*r, depth)
        return at(*np.moveaxis(rows, -1, 0))
    for side in [-1, 1]:
        for sign in [-1., 1.]:
            m.tube([at(side*.009, sign*.016, .001), at(side*.011, sign*.023, -.0002),
                    at(side*.011, sign*.026, -.004)], .00293, '867d6a', BRASS, joint, 9, rows=7)
    shape = np.array([[.0001, -.008], [.019, -.007], [.0218, -.004], [.0222, .0002],
                      [.0218, .004], [.0191, .0047], [.0183, .0044], [.0179, .0029], [.0001, .0027]])
    shell = latitude(shape[:, 0:1], shape[:, 1:2])
    m.grid(shell, 'b29d7c', BRASS, joint)
    m.ring(p+.0041*X, X, .021, .00163, '87816c', BRASS, joint, 72, 10)
    m.ring(p+.0045*X, X, .01773, .00064, 'c6ad84', BRASS, joint, 72, 9)
    face = latitude(np.array([.00001, .01784])[:, None], .00383)
    m.grid(face, '1d2926', INK, joint, reverse=True)
    # Two ridges at the crown and a little fluted button.
    m.tube([at(.021, 0., 0.), at(.0249, 0., 0.)], [.00191, .00321], '978564', BRASS, joint, 14)
    for x in (.0248, .0238):
        m.ring(at(x, 0., 0.), Y, .00257, .00067, 'b8a278', BRASS, joint, 18, 6)
    if m.lod>=2:
        return
    for i in range(60):
        if i%5 and m.lod:
            continue
        a = i*tau/60.
        r = .01362 if i%5==0 else .01561
        w = .000761 if i%5==0 else .000218
        for off in ([.00128, -.00128] if i==0 else [0.]):
            strip = [at(np.sin(a)*t+np.cos(a)*off, np.cos(a)*t-np.sin(a)*off, .00412)
                     for t in (r, .01655)]
            m.tube(strip, w, 'e8dba4', LUME if i%5==0 else THREAD, joint, 7, flatten=.57)
    if not m.lod:
        # The old exchange stamp. Three copper links above the pivot.
        for i in [-1,0,1]:
            m.ring(at(i*.00253,.00756,.0042), X, .00159, .000219, 'c9b287', BRASS, joint, 14, 5)
        for j in range(9):
            size = .00023+.00038*abs(np.sin(j*1.14))
            m.tube([at((j-4)*.000767, .00488+t, .0042) for t in [-size, size]],
                   .000252, 'a7b0a4', THREAD, joint, 4)
    # At rest it's 04.17 and thirty seconds. Thin red seconds hand above
    # the lume and below the bent pin and split crystal.
    for bone, h, width, reach, z, dye, surface in [
            ('Hours', 4+17.5/60., .00107, .0109, .00456, 'efe1aa', LUME),
            ('Minutes', 17.5/5., .000761, .0156, .00493, 'efe1aa', LUME),
            ('Seconds', 6., .000413, .0131, .00543, 'fb6930', THREAD)]:
        a = h*tau/12.
        radius = np.array([-.0037, .0074, reach])
        m.tube(at(np.sin(a)*radius, np.cos(a)*radius, z), [width*.62, width, width*.3],
               dye, surface, bone, 8, flatten=.57)
    stud(m, at(0., 0., .00566), X, .00149, joint, 'd3a862', False)
    # A fine split in the crystal coming from eleven o'clock.
    fractures = [[[-11.6, 12.7], [-7.2, 9.82], [-6.94, 6.05], [-4.33, 4.1], [-3.16, -2.07]],
                 [[-6.94, 6.05], [-8.71, 4.06], [-8.27, 2.89], [-10., .89]]]
    for curve in fractures:
        line = np.array(curve)*.001
        m.tube(at(*line.T, .00573), [.00019, .00008], '877f76', GLASS, joint, 4)
