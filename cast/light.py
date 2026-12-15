"""Compile and use the same SAH triangle intersection code as the town bake."""
from pathlib import Path
import subprocess

import numpy as np


def irradiance(p, n, faces, samples=96):
    binary = Path('.work/rigs/cast-light')
    sources = [Path('tools/cast-light.cpp'), Path('tools/trace-tree.hpp')]
    if not binary.exists() or any(q.stat().st_mtime > binary.stat().st_mtime for q in sources):
        binary.parent.mkdir(exist_ok=True, parents=True)
        subprocess.run(['clang++', '-std=c++20', '-O3', '-ffast-math', '-pthread', str(sources[0]), '-o', str(binary)], check=True)
    header = np.array([len(p), len(faces), samples], '<u4')
    data = header.tobytes()+p.astype('<f4').tobytes()+n.astype('<f4').tobytes()+faces.astype('<u4').tobytes()
    result = subprocess.run([str(binary)], input=data, stdout=subprocess.PIPE, check=True)
    fields = np.frombuffer(result.stdout, dtype='<f4').reshape(len(p), 2)
    assert np.all((fields >= -1.e-4) & (fields <= 1.0001))
    return fields.clip(0, 1)


if __name__ == '__main__':
    # Two planes. The energy left in a crease follows a known cosine
    # integral over distance to the far plane along each sampled direction.
    for d in (.002, .011, .026, .054, .128, .21):
        p = np.array([[0., 0., 0.], [0., d, 0.], [-2., d, -2.], [2., d, -2.], [0., d, 2.]])
        n = np.tile([0., 1., 0.], (5, 1))
        fields = irradiance(p, n, np.array([[2, 3, 4]]), 1024)
        distances = (d-.00049)/np.sqrt(np.arange(.00005, 1., .0001))
        reference = 1.-np.mean(np.exp(-28.4*distances)*(distances < .157))
        assert abs(fields[0, 0]-reference) < .002
        assert fields[1, 0] == 1
        print(f'{d:6.3f} m   {fields[0,0]:.5f}   expected {reference:.5f}')
