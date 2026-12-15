"""Small surface and rig builder. Y is up. A figure at rest faces +Z."""
from dataclasses import dataclass
from math import tau

import numpy as np
from scipy.interpolate import CubicSpline, PchipInterpolator

from light import irradiance

SKIN, GUM, ENAMEL, CANVAS, WOOL, RUBBER, LEATHER, BRASS, CORD, HAIR, INK, GLASS, SHELL, THREAD = range(14)
X, Y, Z = np.eye(3)


def sat(a):
    return np.clip(a, 0., 1.)


def smooth(a, b, x):
    v = sat((x-a)/(b-a))
    return v*v*(3.-2.*v)


def gauss(x):
    return np.exp(-x*x)


def unit(v):
    return v / np.maximum(1.e-12, np.linalg.norm(v, axis=-1, keepdims=True))


def vec(x, y, z):
    return np.stack(np.broadcast_arrays(x, y, z), -1)


def rgb(c):
    if isinstance(c, str):
        return np.array(list(bytes.fromhex(c.lstrip('#'))), dtype='f8')
    return np.asarray(c, dtype='f8')


def shade(c, value):
    return rgb(c) * np.asarray(value)[..., None]


def mix(a, b, fraction):
    return rgb(a)+shade(rgb(b)-rgb(a), fraction)


def chain(t, knots):
    """Interpolate across successive blend zones. A bone may have a plateau."""
    if len(knots) == 1:
        return {knots[0][1]: 1.}
    result, last = {}, 1.
    for (start, joint), (end, _) in zip(knots, knots[1:]):
        f = smooth(start, end, t)
        result[joint] = result.get(joint, 0.) + last - f
        last = f
    joint = knots[-1][1]
    result[joint] = result.get(joint, 0.) + last
    return result


def blend(one, two, t):
    if isinstance(one, str):
        one = {one: 1}
    if isinstance(two, str):
        two = {two: 1}
    return {k: one.get(k, 0)*(1-t) + two.get(k, 0)*t for k in dict.fromkeys([*one, *two])}


def normals(p, f):
    a, b, c = p[f[:, 0]], p[f[:, 1]], p[f[:, 2]]
    area = np.cross(b-a, c-a)
    # Angle weighting preserves the shape across thin triangles and cap fans.
    value = np.zeros_like(p, dtype='f8')
    v = unit(area)
    for i, (s, t, u) in enumerate([(a, b, c), (b, c, a), (c, a, b)]):
        angle = np.arccos(np.sum(unit(t-s)*unit(u-s), axis=1).clip(-1, 1))
        np.add.at(value, f[:, i], v*angle[:, None])
    small = np.linalg.norm(value, axis=1) < 1.e-8
    if np.any(small):
        fallback = np.zeros_like(value)
        for i in range(3):
            fallback[f[:, i]] = v
        value[small] = fallback[small]
    return unit(value)


@dataclass
class Bone:
    name: str
    parent: int
    p: np.ndarray


class Rig:
    def __init__(self):
        self.bones = []
        self.index = {}
        self.add('Root', None, [0., 0., 0.])

    def add(self, name, parent, position):
        assert name not in self.index
        self.index[name] = len(self.bones)
        p = np.asarray(position, dtype='f8')
        assert p.shape == (3,) and np.isfinite(p).all()
        self.bones.append(Bone(name, -1 if parent is None else self.index[parent], p))
        return p

    def __getitem__(self, name):
        return self.bones[self.index[name]].p

    def skin(self, shape, recipe):
        if isinstance(recipe, str):
            recipe = {recipe: 1}
        indices = [self.index[key] for key in recipe]
        weights = np.column_stack([np.broadcast_to(a, shape).ravel() for a in recipe.values()])
        assert np.all(weights >= -1.e-6) and np.isfinite(weights).all()
        if len(indices) < 4:
            weights = np.pad(weights, ((0, 0), (0, 4-len(indices))))
            indices += [0]*(4-len(indices))
        rank = np.argsort(-weights, 1, kind='stable')[:, :4]
        joints = np.asarray(indices, dtype='u1')[rank]
        w = np.take_along_axis(weights, rank, axis=1)
        total = w.sum(axis=1, keepdims=True)
        assert total.min() > 1.e-7
        # The largest influence absorbs rounding so the weights add to
        # exactly one after normalized byte lookup, even on mobile GPUs.
        w = np.rint(255.*w/total).astype('i4')
        w[:, 0] += 255-w.sum(axis=1)
        joints[w == 0] = 0
        return joints, w.astype('u1')


class Model:
    def __init__(self, rig, level):
        self.rig = rig
        self.lod = level
        self.res = [1., .58, .31, .165][level]
        self.count = 0
        self.parts = []
        self.sections = {}

    def steps(self, target, minimum=3):
        return max(minimum, round(target*self.res))

    def mark(self, name):
        self.sections[name] = self.count

    def add(self, p, faces, dye, material, skin, detail=0., uv=None):
        p = np.asarray(p)
        assert p.shape[-1] == 3 and np.isfinite(p).all()
        shape = p.shape[:-1]
        joints, weights = self.rig.skin(shape, skin)
        color = np.broadcast_to(rgb(dye), p.shape).reshape(-1, 3)
        if uv is None:
            uv = [0., 0.]
        st = np.broadcast_to(uv, (*shape, 2)).reshape(-1, 2)
        detail = np.broadcast_to(detail, shape).ravel()
        material = np.broadcast_to(material, shape).ravel()
        faces = np.asarray(faces).reshape(-1, 3)
        assert faces.min() >= 0 and faces.max() < len(joints)
        self.parts.append((p.reshape(-1, 3), color, st, joints, weights,
                           material, detail, faces+self.count))
        self.count += len(joints)
        return p

    def grid(self, p, dye, material, skin, detail=0., uv=None, reverse=False, loop=True, closed=False):
        rows, cols = p.shape[:2]
        key = np.arange(rows*cols).reshape(rows, cols)
        if loop:
            key = np.concatenate((key, key[:, :1]), axis=1)
        if closed:
            key = np.concatenate((key, key[:1]), axis=0)
        a, b, c, d = key[:-1, :-1], key[:-1, 1:], key[1:, 1:], key[1:, :-1]
        faces = np.stack((a, b, d, b, c, d), axis=-1).reshape(-1, 3)
        if reverse:
            faces = faces[:, ::-1]
        return self.add(p, faces, dye, material, skin, detail, uv)

    def finish(self, samples=None):
        p, color, st, joints, weights, material, detail, faces = [np.concatenate(a) for a in zip(*self.parts)]
        assert np.isfinite(color).all() and np.isfinite(st).all() and np.isfinite(detail).all()
        assert weights.sum(axis=1).min() == weights.sum(axis=1).max() == 255
        # Eliminate zero-area faces at pinches before computing normals.
        a, b, c = (p[faces[:, i]] for i in range(3))
        valid = np.linalg.norm(np.cross(b-a, c-a), axis=1) > 2.e-11
        faces = faces[valid]
        mask = np.bincount(faces.ravel(), minlength=len(p)) > 0
        if not mask.all():
            p, color, st, joints, weights, material, detail = [a[mask] for a in (p, color, st, joints, weights, material, detail)]
            faces = (mask.cumsum()-1)[faces]
        n = normals(p, faces)
        assert np.linalg.norm(n, axis=1).min() > .999
        samples = [96, 72, 64, 48][self.lod] if samples is None else samples
        visibility, thin = irradiance(p, n, faces, samples).T if samples else (np.ones(len(p)), np.zeros(len(p)))
        tissue = np.column_stack([material, np.rint(255*visibility), np.rint(255*thin), np.rint(255*sat(detail))])
        return dict(positions=p.astype('<f4'), normals=n.astype('<f4'), colors=color.clip(0., 255.),
                    uv=st.astype('<f4'), joints=joints, weights=weights, tissue=tissue.astype('u1'), indices=faces.astype('<u4'))

    def ellipsoid(self, centre, radii, dye, material, skin, sides=16, rows=10,
                  axes=None, detail=0., deform=None):
        u = np.linspace(0, tau, self.steps(sides, 5), endpoint=False)[None, :]
        t = np.linspace(-tau/4+.004, tau/4-.004, self.steps(rows, 4))[:, None]
        disk = np.cos(t)
        p = vec(np.sin(u)*disk, np.sin(t), np.cos(u)*disk)*radii
        if deform is not None:
            p = deform(p, u, t)
        if axes is not None:
            p = p @ np.asarray(axes)
        p += centre
        return self.grid(p, dye, material, skin, detail)

    def tube(self, nodes, radii, dye, material, skin, sides=9, rows=None,
             axis=None, detail=0., closed=False, flatten=1., twist=0., deform=None):
        nodes = np.asarray(nodes, dtype='f8')
        if closed:
            nodes = np.vstack([nodes, nodes[0]])
        if rows is None:
            rows = len(nodes)
        else:
            rows = self.steps(rows, min(4, rows))
        arc = np.r_[0., np.cumsum(np.linalg.norm(np.diff(nodes, axis=0), axis=1))]
        assert np.all(np.diff(arc) > 1.e-8), nodes
        knots = arc/arc[-1]
        s = np.linspace(0, 1, rows, endpoint=not closed)
        if len(nodes) == rows and not closed and rows > 2:
            s = knots
        curve = CubicSpline(knots, nodes, bc_type='periodic' if closed else 'natural')
        path, tangent = curve(s), unit(curve(s, 1))
        if axis is None or np.linalg.norm(np.cross(axis, tangent[0])) < .01:
            axis = np.eye(3)[np.argmin(abs(tangent[0]))]
        x, z = np.empty_like(path), np.empty_like(path)
        # Parallel transport keeps a seam on the same side even when
        # the spine of the tube crosses a vertical tangent.
        for i, n in enumerate(tangent):
            trial = axis if i == 0 else x[i-1]
            if abs(trial @ n) > .9999:
                trial = np.eye(3)[np.argmin(abs(n))]
            z[i] = unit(np.cross(trial, n))
            x[i] = np.cross(n, z[i])
        radius = np.asarray(radii)
        if radius.ndim:
            dist = knots if len(knots) == len(radius) else np.linspace(0, 1, len(radius))
            radius = PchipInterpolator(dist, radius)(s)
        u = np.linspace(0, tau, self.steps(sides), endpoint=False)[None, :] + twist*s[:, None]
        radial = np.sin(u)[..., None]*x[:, None] + flatten*np.cos(u)[..., None]*z[:, None]
        t = s[:, None]
        v = path[:, None]+radial*radius.reshape(-1, 1, 1)
        if deform:
            v = deform(v, t, u, radial)
        def field(a):
            return a(t, u, v) if callable(a) else a
        return self.grid(v, field(dye), material, field(skin), field(detail), closed=closed)

    def ring(self, centre, axis, span, radius, dye, material, skin, segments=24, sides=8, detail=0.):
        normal = unit(np.asarray(axis))
        x = unit(np.cross(normal, np.eye(3)[np.argmin(abs(normal))]))
        z = np.cross(x, normal)
        t = np.linspace(0, tau, self.steps(segments, 7), endpoint=False)[:, None]
        outer = centre + span*(x*np.sin(t)+z*np.cos(t))
        return self.tube(outer, radius, dye, material, skin, sides, axis=normal, detail=detail, closed=True)


def loft(keys, count, sides, start=0., sweep=tau):
    """Interpolate y, centre xz and radii xz. The rings need not be circular."""
    keys = np.asarray(keys)
    assert np.all(np.diff(keys[:, 0]) > 0)
    u = np.linspace(start, start+sweep, sides, endpoint=sweep != tau)[None, :]
    y = np.linspace(*keys[[0, -1], 0], count)[:, None]
    x, z, w, d = PchipInterpolator(keys[:, 0], keys[:, 1:])(y).transpose(2, 0, 1)
    p = vec(x+w*np.sin(u), y, z+d*np.cos(u))
    return p, u, y


if __name__ == '__main__':
    rig = Rig()
    rig.add('Hinge', 'Root', [0., 1., 0.])
    for lod in range(4):
        m = Model(rig, lod)
        m.ellipsoid([0., 0., 0.], [.103, .14, .129], 'e6dcc3', SKIN, 'Root')
        m.tube([[0., .27, 0.], [.01, .49, 0.], [.01, 1.17, .003]], [.105, .07, .058],
               'be5824', GUM, lambda t, u, v: blend('Root', 'Hinge', t), sides=16, rows=19)
        m.ring(np.array([0., 1.6, 0.]), Z, .088, .004, '3c483f', BRASS, 'Hinge')
        data = m.finish(16)
        p, n = data['positions'], data['normals']
        dot = np.sum(n[p[:, 1] < .2]*unit(p[p[:, 1] < .2]), axis=1)
        assert dot.min() > .78
        print(lod, len(p), len(data['indices']), dot.min())
