"""Print the film exposed by tools/contact.mjs. Keep players' photos separate."""
from pathlib import Path
from PIL import Image, ImageOps, ImageFilter, ImageDraw
import numpy as np

out=Path('public/studio')
out.mkdir(exist_ok=True)
rng=np.random.default_rng(6143)
for k in ['39','40','41','gulls','steeple','bow','plane','42']:
    source=Image.open('.work/proofs/'+k+'.png').convert('RGB')
    grey=ImageOps.grayscale(source)
    contrast=ImageOps.autocontrast(grey,cutoff=(1,1))
    print_size=(1280,720) if k=='42' else (800,450) if k.isnumeric() else (480,270)
    base=ImageOps.colorize(contrast,'#131517','#f9ebce','#a19276',midpoint=143)
    rgb=Image.blend(base,source,.427 if k=='42' else .14)
    pic=rgb.resize(print_size,Image.Resampling.LANCZOS).filter(ImageFilter.UnsharpMask(1,86,3))
    w,h=pic.size
    y,x=np.ogrid[-1:1:h*1j,-1:1:w*1j]
    noise=rng.normal(0,3 if k=='42' else 4.5,(h,w))
    grain=np.asarray(pic).astype(float)
    grain*=(1-.076*(x*x+y*y))[:,:,None]
    grain+=noise[:,:,None]
    pic=Image.fromarray(grain.clip(0,255).astype('uint8'))
    d=ImageDraw.Draw(pic,'RGBA')
    for _ in range(13):
        x=int(rng.uniform(0,w))
        y=int(rng.uniform(0,h))
        d.line((x,y,x+.817,y+rng.uniform(2,37)),(239,227,211,int(rng.integers(14,57))))
    pic.save(out/('print-'+k+'.webp'),quality=92 if k=='42' else 87,method=6)
