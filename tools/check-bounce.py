"""Compare the compressed angular irradiance to independent path traces.

Run after tools/bake.mjs has written the local triangle stream.
"""
import json
import sys
from PIL import Image
from pathlib import Path
import subprocess
import numpy as np

rng=np.random.default_rng(97)
# Include shaded interiors with lamps, window reveals and tree canopies,
# deep shadow under the viaduct, ship railings and open water.
boxes=[
    (12.3,19.3,.45,3.6,11.9,26.5), (33.8,46.3,.7,3.2,-17.6,-9.2),
    (18.6,28.31,.51,3.7,92.14,107.1),(-14.2,-5.2,1.6,5.4,6.8,8.7),
    (4.7,9.6,.84,5.64,7.41,33.61),(-5.5,5.8,.81,5.8,14.7,31.5),
    (-38.6,-14.7,11.4,16.5,-21.7,-4.13),(-40.1,-34.1,18.3,20.4,-50.4,-43.8),
    (-62,-37,1.2,7.32,-107,-96.4),(-113.2,-98.29,5.66,8.74,97.4,118.1),
    (-30.3,-22.7,1.4,8.5,11.,27.7),(-21.2,-14.43,.6,3.77,1.84,8.8)]
positions=[]
for x0,x1,y0,y1,z0,z1 in boxes:
    positions.extend(rng.uniform((x0,y0,z0),(x1,y1,z1),(18,3)))
d=rng.normal(size=(10,3))
normals=np.concatenate([np.eye(3),-np.eye(3),d/np.linalg.norm(d,axis=1)[:,None]])
axes=np.array([[.31,0,1],[-.31,0,1],[0,.31,1],[0,-.31,1]])
axes/=np.linalg.norm(axes,axis=1)[:,None]
normals=np.concatenate([normals,axes,np.roll(axes,1,axis=1),np.roll(axes,2,axis=1)])
m,n=len(positions),len(normals)
if '--read' not in sys.argv:
    command=['clang++','-std=c++20','-O3','-ffast-math','-pthread','tools/tracer.cpp','-o','.work/check-bounce']
    subprocess.run(command,check=True)
    stream=f'{m} {n}\n'+'\n'.join(' '.join(map(str,p)) for p in positions+list(normals))
    subprocess.run(['.work/check-bounce','1024','256','7','4','--verify'],text=True,input=stream,check=True)
probe=np.fromfile('.work/probe-audit.rgba','uint8').reshape(m,6,4).astype(np.float64)
ref=np.fromfile('.work/probe-audit.rgb','float32').reshape(m,n,10)
irr=ref[:,:,:9].reshape(m,n,3,3)
weights=np.array([.213,.715,.072])
truth=np.concatenate((ref[:,:,9:],irr@weights),axis=2)
# Repack as a small real PNG, with six bands of four slices. Add queries
# on either side of cell boundaries to test trilinear sampling in WebGL.
grid=np.array([9,4,6])
assert np.prod(grid)==m
q=probe.reshape(grid[1]*grid[2],grid[0],6,4)
Image.fromarray(np.concatenate(np.moveaxis(q,2,0),axis=1).astype('uint8')).save('.work/probe-audit.png')
order=np.arange(m)
centres=np.column_stack([order%9,order//54,(order//9)%6])
samples=rng.uniform((0,0,0),grid-1,(m,3))
samples[:m//4]=np.clip(centres[:m//4]+.0001,0,grid-1)
base=np.floor(samples).astype(int)
frac=samples-base
mix=np.zeros_like(probe)
for offset in np.ndindex(2,2,2):
    x,y,z=np.minimum(grid-1,base+offset).T
    amount=np.prod(np.where(offset,frac,1-frac),axis=1)
    mix+=probe[x+9*(z+6*y)]*amount[:,None,None]
probe=np.concatenate([probe,mix])
l0=np.concatenate(((probe[:,0,3:]/255)**2,((probe[:,:3,:3]/255)**2@weights)*.5),axis=1)
coeff=(probe-128)/120
vectors=np.concatenate([coeff[:,3:6,:3],coeff[:,None,3:6,3]],axis=1)
vectors[:,1:]/=3
vectors/=np.maximum([.018,.000316,.000316,.000316],np.sqrt(l0))[:,:,None]
length=np.linalg.norm(vectors,axis=2)
x=np.einsum('ndi,ki->nkd',vectors,normals)
y=np.minimum(1,length[:,None,:])
x=np.clip(x,-y,y)
projected=np.maximum(0,4*x)
linear=np.maximum(0,1+2*x)
ratio=x/np.maximum(.001,y)
quadratic=np.maximum(0,1+2*x+.625*y*np.maximum(0,2*y-1)*(3*ratio**2-1))
cap=np.where(y<=.75,.5*(1+np.sqrt(np.maximum(0,1-4*y*y/3))),np.sqrt(np.maximum(0,3*y*(1-y))))
positive=projected+(np.maximum(0,cap-np.abs(x))**2/np.maximum(.001,cap))
second=coeff[:,1:3,3]/np.sqrt(3)/np.maximum(.018,np.sqrt(l0[:,:1]))+1/3
second=np.column_stack((second,1-np.sum(second,axis=1)))
diagonal=(second-1/3)@(normals**2).T
off=x[:,:,0]**2-(vectors[:,0,:]**2)@(normals**2).T
corrected=positive.copy()
corrected[:,:,0]=np.clip(1+2*x[:,:,0]+1.875*(diagonal+.8*off),0,4)
flat=np.ones_like(x)
flat[:,:,0]+=.7*normals[:,1]
for label,shape in [('Flat',flat),('Linear',linear),('Quadratic',quadratic),('Sky second',corrected),('Positive',positive)]:
    delta=(l0[:,None,:]*shape)[:m]-truth
    rmse=np.sqrt(np.mean(delta**2,axis=(0,1)))
    print(f'{label:12}   RMS',np.round(rmse,6))
    if label=='Flat':baseline=rmse
    if label=='Sky second':
        assert np.all(rmse<baseline*[.31,.94,.72,.75]),(rmse,baseline)
print(f'{m} positions, {n} normals and {m*n*1024:,} independent reference paths')

# Estimate the tilt response of each texel from its encoded gradient.
tilts=(np.fromfile('.work/probe-audit.tilt','uint8').reshape(m,n,3,4)[:,:,1:,3].astype(float)-128)/64
energy=truth@np.array([.219,1.58,1.58,1.58])
for k in range(3):
    axis=(k+2)%3
    x=np.cross(normals[axis],normals[1 if axis!=1 else 2])
    y=np.cross(normals[axis],x)
    group=slice(16+4*k,20+4*k)
    response=tilts[:,axis]@np.stack([x,y])@normals[group].T
    actual=energy[:,group]
    base=energy[:,axis:axis+1]
    predicted=base*(1+np.clip(response,-.73,1.31))
    rmse=np.sqrt(np.mean((predicted-actual)**2))
    flat=np.sqrt(np.mean((base-actual)**2))
    print('Tilt axis',axis,'RMS',round(flat,6),'→',round(rmse,6))
    assert rmse<.85*flat

gain=np.array([[.71,.84,.97],[.58,.37,.28],[1,1,1]])
colours=(probe[:,:3,:3]/255)**2*gain
lit=np.einsum('mkl,mlc->mkc',corrected[:,:,1:],colours)
open_sky=l0[:,:1]*corrected[:,:,0]
expected=np.concatenate([lit,open_sky[:,:,None]],axis=2)
pixels=np.sqrt(np.clip(expected,0,1))*255
np.rint(pixels.transpose(1,0,2)).astype('uint8').tofile('.work/probe-audit.expected')
Path('.work/probe-audit.json').write_text(json.dumps(dict(normals=normals.tolist(),grid=grid.tolist(),
    sites=np.concatenate([centres,samples]).tolist())))
subprocess.run(['node','tools/check-probes.mjs'],check=True)
