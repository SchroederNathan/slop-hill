"""An articulated hand. Local +X is the back, -Y is distal, +Z points to the thumb."""
from functools import lru_cache
from math import pi

import numpy as np

from field import Clay, collapse
from model import (X, Y, Z, SKIN, CANVAS, LEATHER, THREAD, ENAMEL, RUBBER, GUM,
                   unit, sat, smooth, gauss, shade, mix, rgb, chain, vec)

names = ('Thumb', 'Index', 'Middle', 'Ring', 'Little')
# Saddle or knuckle, two joints and pulp centre in millimetres.
raw = np.array([
    [[-9, -21, 23], [-17, -51, 43], [-25, -74, 55], [-29, -90, 61]],
    [[4, -93, 30], [3, -133, 35], [-1, -156, 37], [-5, -171, 37]],
    [[7, -98, 9.5], [5, -142, 10.6], [0, -169, 10.5], [-5, -185.8, 10.3]],
    [[5, -93, -10.4], [2, -134, -12.6], [-3, -159.5, -14.5], [-10, -175, -15.4]],
    [[.3, -84, -29.4], [-4, -116, -35], [-11, -135, -37.7], [-19, -147, -38]],
], dtype='f8')
radiuses = np.array([
    [14., 12.3, 10.6, 9.87],
    [10., 9.21, 7.85, 7.76],
    [10.6, 9.29, 7.88, 7.95],
    [10., 8.8, 7.76, 7.71],
    [9.3, 7.85, 6.67, 6.58],
])


@lru_cache(None)
def proportions(form):
    p, r = raw.copy(), radiuses.copy()
    if form == 'work':
        p[:, :, 2] *= 1.092
        r += 1.44
        # Extra space for the folded leather between the fingers.
        p[1:, 1:, 2] += np.array([4., 1., -1.8, -4.])[:, None]
    if form == 'tide':
        p[1:, 1:, 1] += (p[1:, 1:, 1]-p[1:, :1, 1])*.612
        p[1:, 1:, 2] += np.array([[5., 9., 14.], [1.93, 2.9, 3.14],
                                   [-2., -3.7, -6.1], [-6., -11., -13.1]])
        p[1:, 1:, 0] += np.array([[4., 5., -.4], [3.7, 3.1, -.5],
                                   [.81, -1.7, -6.61], [1.14, -2.53, -5.8]])
        p[0, 1:, :] += np.array([[-.9, -3., 3.], [-3.2, -8., 11.], [-5., -21., 14.]])
        r[1:, 1:] *= np.array([1.09, .982, .82])
    return p, r


def at_wrist(rig, side, suffix, scale=1., axes=None):
    if axes is None:
        axes = np.eye(3)
    return rig['Wrist'+suffix], np.diag([side, 1, 1])@axes*(scale*.001)


def finger_bones(rig, side, suffix, form='tide', scale=1., axes=None):
    base, basis = at_wrist(rig, side, suffix, scale, axes)
    for finger, line in zip(names, proportions(form)[0]):
        parent = 'Wrist'+suffix
        for j, p in enumerate(line[:3]):
            key = finger+str(j+1)+suffix
            rig.add(key, parent, base+p@basis)
            parent = key


@lru_cache(None)
def hand_shape(form):
    work = form == 'work'
    tide = form == 'tide'
    thickness = 1.5 if work else 0.
    d = Clay([-58, -259, -69], [40, 54, 94], 1.18 if tide else 1.03)
    ball, bone = d.ellipsoid, d.stroke
    ball([1, 5, 1], [21.4+thickness, 32, 31.9+thickness], 1.)
    ball([1, -22, 0], [18.1+thickness, 40., 32.2+thickness], 9.)
    ball([0., -60, 1.], [16.6+thickness, 40.2, 40.+thickness], 10.)
    ball([-9.2, -38, 14], [13.+thickness, 28.5, 17.6], 8.6)
    ball([-11.4, -46.5, -21.2], [10.1+thickness, 35., 15.], 7.)
    ball([-8., -80, 5.2], [12.02+thickness, 20., 31.4], 6.83)
    ball([1, -76, -23.3], [13.+thickness, 19., 16.42], 8.14)
    # Web at the thenar eminence and folds between the heads of the metacarpals.
    ball([-8., -57., 30.], [9.8+thickness, 20., 14.], 5.2)
    bone([-13, -51, 40], [-4, -76, 29], 9.62, 8.3, 6.42)
    fingers, sizes = proportions(form)
    for i, (joints, widths) in enumerate(zip(fingers, sizes)):
        a, b, c, e = joints
        w0, w1, w2, w3 = widths
        if i:
            bone([7., -8., a[2]*.54], a, 10.21+thickness, w0+1.6, 6.3)
            # A long extensor tendon runs from each knuckle down the back.
            bone([18., -8., a[2]*.26], a+X*(w0+.68), 1.82, 3.6, 3.92)
            bone(a-X*11.+Y*17, a-X*8., w0+.91, w0-.86, 4.9)
            if i < len(names)-1:
                other = fingers[i+1, 0]
                bone(a-4.*Y, other-3.*Y, w0*.94, w0*.86, 3.5)
            if work:
                ball(a+8.*X, [8., w0+3., w0-1.], 4.2)
        for k, (start, end, w, wn) in enumerate(zip(joints, joints[1:], widths, widths[1:])):
            slim = (.68 if tide else .86) if i and k < 2 else .91
            belly = (start+end)*.5
            bone(start, belly, w*.93, slim*(w+wn)*.5, 4. if k==0 else 2.2)
            bone(belly, end, slim*(w+wn)*.5, wn*.95, 2.4)
            if i and k < 2:
                ball(end+[.93, .11, -.06], [wn*.961, wn*1.24, wn], 1.86)
                # Indent the palmar side of each flexion fold.
                if not work:
                    q = end-X*(wn+.12)
                    bone(q-Z*wn*.65, q+Z*wn*.65, .95, .95, .93, cut=True)
        ball(e-X, [w3, w3*1.01, w3*.957], 1.31)
    return d.bake()


def influences(p, form, suffix):
    joints, radii = proportions(form)
    relative = {}
    nearest, crease, tip = [], [], []
    for i, (pts, r) in enumerate(zip(joints, radii)):
        lengths = np.linalg.norm(np.diff(pts, axis=0), axis=1)
        distances = np.r_[0., np.cumsum(lengths)]
        along, error = np.zeros(len(p)), np.full(len(p), 1.e8)
        for j in range(3):
            a, b = pts[j:j+2]
            v = unit(b-a)
            proj = (p-a)@v
            clamp = np.clip(proj, 0., lengths[j])
            d2 = np.sum((p-(a+clamp[:, None]*v))**2, 1)
            u = proj if j==0 else np.maximum(0., proj)
            along = np.where(d2 < error, distances[j]+u, along)
            error = np.minimum(error, d2)
        t = np.exp(-error/(94. if i else 161.))
        bend = np.zeros(len(p))
        for j in range(3):
            z = (along-distances[j])/r[j]
            bend += gauss(z*.67)
        k = 18. if i==0 else 13.8
        w = chain(along, [(-k, 'Wrist'+suffix), (k, '1'), (distances[1]-r[1]*1.1, '1'),
                          (distances[1]+r[1]*1.1, '2'), (distances[2]-r[2]*1.16, '2'),
                          (distances[2]+r[2]*1.13, '3')])
        if not i:
            # The thumb lies over the palm in a grasp. A projection onto
            # its first joint must never take the palm with it.
            space = p[:, 2]-.23*p[:, 0]-.341*np.maximum(-p[:, 1]-22., 0.)
            t *= smooth(13., 29., space)
        relative[names[i]] = (w, t)
        nearest.append(t)
        crease.append(bend)
        tip.append(smooth(distances[1], distances[-1]+6., along))
    x, y, z = p.T
    palm = smooth(-103., -69., y)*smooth(57., 26., z-.29*x+.18*(y+55.))
    total = np.sum(nearest, 0)+palm*.27+.00001
    joints = {'Wrist'+suffix: np.ones(len(p))}
    for finger, (w, t) in relative.items():
        influence = t/total
        if finger==names[0]:
            influence *= smooth(14., 34., space)
        for k in range(1, 4):
            a = w[str(k)]*influence
            joints[finger+str(k)+suffix] = a
            joints['Wrist'+suffix] -= a
    tip, crease = (np.sum(np.array(v)*nearest, 0)/total for v in (tip, crease))
    return joints, tip, crease


def nail(m, i, suffix, base, basis, form):
    all_pts, sizes = proportions(form)
    a, b = all_pts[i, 2:]
    radius = sizes[i, -1]
    normal = unit(X+.93*Z if not i else X)
    axis = unit(b-a)
    across = unit(np.cross(axis, normal))
    up = unit(np.cross(across, axis))
    u = np.linspace(-1.28, 1.28, m.steps(11, 4))[None, :]
    t = np.linspace(0, 1, m.steps(15, 5))[:, None]
    salt = np.sin(11.*u+1.92*i)+.4*np.cos(13.*u+2.16*i)
    offset = -1.84+3.69*t+.22*np.cos(2*u)-.05*t*t*salt
    height = .84+.243*np.sin(t*pi)-.183*t**4
    low = b+(axis*offset[..., None]+up*(height*np.cos(u))[..., None]+
             across*(np.sin(u)*(.92-.5*t**3))[..., None])*radius
    dye = mix('82543e', 'ecd298', smooth(.41, 1., t+.064*salt))
    name = names[i]+'3'+suffix
    m.grid(base+low@basis, shade(dye, .94+.06*salt), ENAMEL, name, loop=False,
           reverse=np.linalg.det(basis)<0)
    if m.lod==0:
        line = low[2,:]-up*.61
        m.tube(base+line@basis, .82*np.linalg.norm(basis[0]), '71463d', GUM, name, sides=5)


def hand(m, side, suffix, form='tide', scale=1., axes=None):
    base, basis = at_wrist(m.rig, side, suffix, scale, axes)
    p, f = collapse(hand_shape(form), [18320, 6640, 2140, 580][m.lod])
    weights, ends, knuckles = influences(p, form, suffix)
    x, y, z = p.T
    age = .36*np.sin(.44*z+.23*y+.21*x)+.64*np.sin(.057*y-.312*x+.108*z)
    if form=='work':
        back = smooth(1., 13., x)
        c = mix('392b24', '625749', back)
        c = mix(c, 'a48a64', (.08+.28*knuckles)*back)
        c = mix(c, '1f211f', ends**2*.76)
        material = LEATHER
    else:
        c = mix('987d69', 'c1ad87', smooth(-18, 21., x))
        c = mix(c, '71484a', sat(.29*knuckles+.47*ends+.18*age))
        c = mix(c, '38212b', ends**3*.811)
        material = SKIN
    if np.linalg.det(basis)<0:
        f = f[:, ::-1]
    m.add(base+p@basis, f, shade(c, .959+.061*age), material, weights, sat(knuckles*.67))
    if form=='tide' and m.lod < 3:
        for i in range(5):
            nail(m, i, suffix, base, basis, form)
    return base, basis


if __name__ == '__main__':
    for form in ['work', 'tide']:
        pts, radii = proportions(form)
        for level, n in enumerate((18320, 6640, 2140, 580)):
            v, f = collapse(hand_shape(form), n)
            weights, _, _ = influences(v, form, '')
            assert min(np.min(t) for t in weights.values()) > -1.e-6
            assert np.max(abs(np.sum(list(weights.values()), 0)-1.)) < 1.e-6
            for s, line in zip(names, pts):
                d = np.linalg.norm(v-line[-1], axis=1)
                assert weights[s+'3'][d.argmin()] > .85, (s, v[d.argmin()])
            # A curl should never bridge the palm and a fingertip.
            ids = np.column_stack((f.ravel(), np.roll(f, -1, axis=1).ravel()))
            a, b = ids.T
            from scipy.spatial.transform import Rotation
            posed = v*weights['Wrist'][:, None]
            for s, line in zip(names, pts):
                R, d = np.eye(3), np.zeros(3)
                for j, pivot in enumerate(line[:3]):
                    bend = Rotation.from_rotvec([.29, .08, -.24] if s=='Thumb' else
                                               [.03, .04, [-.98, -1.06, -.64][j]]).as_matrix()
                    d += R@(pivot-bend@pivot)
                    R = R@bend
                    posed += (v@R.T+d)*weights[s+str(j+1)][:, None]
            dif = np.linalg.norm(posed[a]-posed[b], axis=1)-np.linalg.norm(v[a]-v[b], axis=1)
            # Lower detail bridges whole joints with longer triangle edges.
            assert dif.max() < [7., 9., 12., 14.][level], (v[a[dif.argmax()]], v[b[dif.argmax()]], dif.max())
            print(form, level, len(f), round(dif.max(), 3))
