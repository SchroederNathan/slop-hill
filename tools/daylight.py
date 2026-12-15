"""Store diffuse sky, directional bounce and interior lamps in two samplers."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

atlas,rows,x,y=map(int,sys.argv[1:])
for name,w,h in [('atlas',atlas,atlas),('probes',x,y)]:
    layers=np.fromfile('.work/'+name+'.rgba','uint8').reshape(h,w,3 if name=='atlas' else 6,4)
    if name=='atlas':
        assert not np.any(layers[rows:,:,:,:3])
        layers=layers[:rows]
    for i in range(3):
        assert layers[:,:,i,:3].max()>32
    planes=np.moveaxis(layers,2,0)
    out=np.concatenate(planes,axis=0 if name=='atlas' else 1)
    path=Path('public/light/'+name+'.png')
    Image.fromarray(out).save(path,optimize=True)
    print(name,out.shape,path.stat().st_size,'bytes')
