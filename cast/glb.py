"""Create a standard skinned GLB, with alternate geometric meshes for play.

The first mesh is a complete, independently usable rigged character. Each
following mesh is fitted to those same joints and inverse bind matrices.
"""
import json
from pathlib import Path
import struct
import subprocess

import numpy as np

from model import Rig, Model, SKIN, blend

TYPE = {np.dtype('f4'): 5126, np.dtype('u4'): 5125, np.dtype('u2'): 5123, np.dtype('u1'): 5121}
FORM = {1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4', 16: 'MAT4'}


class Character:
    def __init__(self, name, rig):
        self.name = name
        self.g = {
            'asset': {'version': '2.0', 'generator': 'The Bell Below'},
            'scene': 0, 'scenes': [{'nodes': [0, len(rig.bones)]}],
            'meshes': [], 'nodes': [], 'accessors': [], 'bufferViews': [],
            'materials': [{'name': 'Dyed fibres and shell', 'doubleSided': True,
                           'pbrMetallicRoughness': {'metallicFactor': .03, 'roughnessFactor': .61}}],
        }
        self.binary = bytearray()
        n = len(rig.bones)
        assert 1 < n <= 255
        transform = np.repeat(np.eye(4, dtype='<f4')[None, :, :], n, 0)
        for i, bone in enumerate(rig.bones):
            local = bone.p.copy()
            if i:
                assert 0 <= bone.parent < i
                local -= rig.bones[bone.parent].p
                self.g['nodes'][bone.parent].setdefault('children', []).append(i)
            transform[i, 3, :3] = -bone.p  # GLB matrix columns
            self.g['nodes'].append({'name': bone.name, 'translation': local.round(8).tolist()})
        self.g['nodes'].append({'name': name, 'mesh': 0, 'skin': 0})
        self.g['skins'] = [{'name': name+' skeleton', 'skeleton': 0, 'joints': list(range(n)),
                            'inverseBindMatrices': self.accessor(transform.reshape(n, 16))}]

    def accessor(self, array, normalized=False, bounds=False, target=None):
        a = np.ascontiguousarray(array)
        assert np.isfinite(a).all()
        view = {'buffer': 0, 'byteOffset': len(self.binary), 'byteLength': a.nbytes}
        ac = {'bufferView': len(self.g['bufferViews']), 'componentType': TYPE[a.dtype],
              'type': FORM[a.shape[1] if a.ndim == 2 else 1], 'count': len(a)}
        if normalized:
            ac['normalized'] = True
        if bounds:
            ac.update(min=a.min(axis=0).tolist(), max=a.max(axis=0).tolist())
        if target:
            view['target'] = target
        self.g['accessors'].append(ac)
        self.g['bufferViews'].append(view)
        self.binary += a.tobytes()
        self.binary += b'\0' * ((-a.nbytes) % 4)
        return len(self.g['accessors'])-1

    def add(self, model, samples=None):
        d = model.finish(samples)
        count = len(d['positions'])
        # Twelve linear bits retain low-albedo gradations in wet cloth.
        c = d['colors']/255.
        c = np.where(c < .04045, c/12.92, ((c+.055)/1.055)**2.4)
        c = np.column_stack([c, np.ones(count)])
        c = np.rint(np.rint(c*4095)*(65535./4095.)).astype('<u2')
        attributes = {}
        for name, v, normalized in [
            ('POSITION', d['positions'], False), ('NORMAL', d['normals'], False),
            ('COLOR_0', c, True), ('JOINTS_0', d['joints'], False),
            ('WEIGHTS_0', d['weights'], True), ('_SURFACE', d['tissue'], True),
        ]:
            attributes[name] = self.accessor(v, normalized, name == 'POSITION', 34962)
        if np.any(d['uv']):
            attributes['TEXCOORD_0'] = self.accessor(d['uv'], False, False, 34962)
        indices = d['indices'].astype('<u4' if count > 65535 else '<u2').ravel()
        primitive = {'attributes': attributes, 'indices': self.accessor(indices, target=34963), 'material': 0}
        self.g['meshes'].append({'name': self.name+'_'+str(model.lod), 'primitives': [primitive]})
        print(self.name, model.lod, count, 'vertices', len(indices)//3, 'triangles', flush=True)

    def write(self, path):
        self.g['buffers'] = [{'byteLength': len(self.binary)}]
        a = json.dumps(self.g, separators=(',', ':')).encode('utf-8')
        a += b' ' * (-len(a) % 4)
        header = struct.pack('<4sIII4s', b'glTF', 2, len(a)+len(self.binary)+28, len(a), b'JSON')
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(header + a + struct.pack('<I4s', len(self.binary), b'BIN\0') + self.binary)


def export(name, rig, sculpt, samples=None, levels=(0, 1, 2, 3), publish=True):
    actor = Character(name, rig)
    for i in levels:
        m = Model(rig, i)
        sculpt(m)
        actor.add(m, samples)
    path = Path('.work/rigs') / (name + '.glb')
    actor.write(path)
    print(name, len(rig.bones), 'joints', path.stat().st_size, 'bytes')
    if publish:
        out = Path('public/cast') / path.name
        out.parent.mkdir(exist_ok=True, parents=True)
        subprocess.run(['node', 'tools/skinpack.mjs', str(path), str(out)], check=True)


if __name__ == '__main__':
    r = Rig()
    r.add('Elbow', 'Root', [0., .46, -.03])

    def test(m):
        m.tube([[0., 0., 0.], [0., .46, -.03], [.2, .89, 0.]], [.018, .053, .039],
               'ae8271', SKIN, lambda t, u, p: blend('Root', 'Elbow', t), rows=32, sides=18)

    export('Test', r, test, 8, publish=False)
