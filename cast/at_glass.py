"""Fit an open hand against a pane and prepare type for the evacuation reel."""
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
from fontTools.ttLib import TTFont

from hands import hand_shape, influences, names, proportions

root = Path('.work/train')
root.mkdir(exist_ok=True, parents=True)
for font in ('text', 'head', 'type'):
    face = TTFont('public/type/'+font+'.woff2')
    face.flavor = None
    face.save(root/(font+'.ttf'))

p, f = hand_shape('plain')
w = influences(p, 'plain', '')[0]
pose = p*w['Wrist'][:, None]
for i, (name, row) in enumerate(zip(names, proportions('plain')[0])):
    R, t = np.eye(3), np.zeros(3)
    for k, pivot in enumerate(row[:3]):
        # Spread the fingers from the knuckle. Extend the distal joints
        # until all four fingertips make contact with the glass.
        rot = Rotation.from_rotvec([
            [-.11, -.184, -.062, .106, .249][i] if k == 0 else 0.,
            -.33 if not i and not k else 0.,
            ([.31, .062, .007][k] if not i else [.035, .084, .023][k] + .01*i),
        ]).as_matrix()
        t += R@(pivot-rot@pivot)
        R = R@rot
        pose += (p@R.T+t)*w[name+str(k+1)][:, None]
# Compress the pads at the glass. There should still be narrow slits of
# light between fingers, even in a low resolution projector print.
pose[:, 0] = np.maximum(pose[:, 0], -13.)+13.
pose[:, 0] *= .89
np.savez(root/'glass.npz', p=pose*.001, f=f)
print(len(p), len(f))
