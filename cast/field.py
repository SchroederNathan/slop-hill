"""Small localized SDF volumes for palm webs, joint pads and other soft transitions."""
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification as fs

from model import unit, sat


class Clay:
    def __init__(self, low, high, step):
        self.low, self.step = np.asarray(low, dtype='f8'), step
        self.shape = np.ceil((high-self.low)/step).astype(int)+1
        self.d = np.full(self.shape, 1.e3, 'f4')

    def patch(self, low, high, softness, cut=False):
        margin = softness*1.55+self.step*2.5
        lo = np.maximum(0, np.floor((low-margin-self.low)/self.step).astype(int))
        hi = np.minimum(self.shape, np.ceil((high+margin-self.low)/self.step).astype(int)+1)
        assert np.all(hi>lo)
        buf = self.d[tuple(map(slice, lo, hi))]
        points = [np.arange(a, b, dtype='f4')*self.step+float(p) for a, b, p in zip(lo, hi, self.low)]
        def merge(other):
            here = -buf if cut else buf
            if softness:
                h = np.maximum(0., softness-np.abs(here-other))
                field = np.minimum(here, other)-h*h*(.25/softness)
            else:
                field = np.minimum(here, other)
            buf[:] = -field if cut else field
        return merge, np.ix_(*points)

    def ellipsoid(self, c, radii, blend, angles=None, cut=False):
        c, r = np.asarray(c, dtype='f4'), np.asarray(radii, dtype='f4')
        if angles is None:
            axes, ext = np.eye(3, dtype='f4'), r
        else:
            axes = np.asarray(angles, dtype='f4')
            ext = np.sqrt(np.sum((r[:, None]*axes)**2, axis=0))
        apply, grid = self.patch(c-ext, c+ext, blend, cut)
        p = [a-v for a, v in zip(grid, c)]
        u = [sum(e*a for e, a in zip(ax, p) if e != 0)/v for ax, v in zip(axes, r)]
        d = np.sqrt(sum(v*v for v in u))
        denom = np.sqrt(sum((a/b)**2 for a, b in zip(u, r)))
        scale = np.where(denom>1.e-4, d/np.maximum(denom, 1.e-4), r.min())
        apply((d-1.)*scale)

    def stroke(self, a, b, r0, r1, blend, cut=False):
        a, b = np.asarray(a, dtype='f4'), np.asarray(b, dtype='f4')
        apply, grid = self.patch(np.minimum(a-r0, b-r1), np.maximum(a+r0, b+r1), blend, cut)
        p = [v-x for v, x in zip(grid, a)]
        line = b-a
        l2 = np.dot(line, line)
        u = sum(x*v for x, v in zip(p, line))/l2
        d2 = np.maximum(0., sum(x*x for x in p)-u*u*l2)
        # A cone tangent to two spheres with different radii.
        g = r1-r0
        t = sat(u+g*np.sqrt(d2/(l2*max(1.e-9, l2-g*g))))
        apply(np.sqrt(sum((x-t*v)**2 for x, v in zip(p, line)))-(r0+g*t))

    def bake(self):
        for along in range(3):
            assert np.all(np.take(self.d, [0, self.shape[along]-1], axis=along) > 0), along
        verts, ids, _, _ = marching_cubes(self.d, 0., gradient_direction='ascent', allow_degenerate=False)
        p = verts.astype('f8')*self.step+self.low
        # Check the enclosed signed volume. All external normals must face out.
        a, b, c = p[ids].transpose(1, 0, 2)
        if (a*np.cross(b, c)).sum() < 0:
            ids = ids[:, ::-1].copy()
        return p, ids


def collapse(surface, triangles):
    v, f = surface
    if len(f) <= triangles:
        return v.copy(), f.copy()
    vp, fp = fs.simplify(v.copy(), f.copy(), target_count=triangles, agg=6)
    assert len(fp) and len(fp) < triangles*1.4
    return vp.copy(), fp.copy()


if __name__ == '__main__':
    from model import normals
    clay = Clay([-5, -9, -5], [5, 9, 5], .128)
    clay.ellipsoid([0, 0, 0], [3.3, 5.7, 2.6], .7)
    clay.stroke([0, -5, 0], [0, -7, 0], 1.3, .56, 1.2)
    clay.ellipsoid([0, 3, 2.5], [1.2, 2.1, 1.], .3, cut=True)
    data = clay.bake()
    for count in [12000, 3000, 800, 200]:
        p, f = collapse(data, count)
        orientation = np.sum(unit(p)*normals(p, f), axis=1)
        print(len(p), len(f), orientation.mean())
        assert orientation.mean() > .72
