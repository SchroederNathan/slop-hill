"""Check handedness against the captured relief, including WebP encoding."""
from pathlib import Path
from PIL import Image
from scipy.ndimage import gaussian_filter
from sources import surfaces
import numpy as np

def alignment(k):
    p=Path('public/surface')/(k+'-n.webp')
    im=Image.open(p)
    assert im.mode=='RGBA' and im.size==(512,512)
    encoded=np.asarray(im,dtype=np.float32)
    heights=encoded[:,:,3]
    assert heights.min()>=63 and heights.max()>218
    assert np.count_nonzero((heights-63)%4)==0
    g=np.array(np.gradient(gaussian_filter(heights,1.35,mode='wrap')))
    normals=gaussian_filter(encoded[:,:,:2],(1.35,1.35,0),mode='wrap')
    return np.array([np.corrcoef(-g[1-i].ravel(),normals[:,:,i].ravel())[0,1] for i in range(2)])

c=np.array([alignment(k) for k in surfaces])
for name,values in zip(surfaces,c):assert np.mean(values)>.15,(name,values)
assert np.all(np.median(c,axis=0)>.67)
print(len(c),'height fields checked. Median gradient correlation',np.median(c,axis=0))
