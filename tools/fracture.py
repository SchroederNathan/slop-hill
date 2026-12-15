"""Silhouettes of the different pieces of glass still held by putty."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import random
import numpy as np

rng=random.Random(144)
# Hand traced in pane space. Leave a variety of shoulders and long splinters
# on the sides. Extend a few thin fractures out to the nearest frame.
edges=[
 [(-1,7),(14,12),(7,22),(27,21),(25,15),(61,32),(49,17),(105,34)],
 [(-1,87),(21,43),(9,49),(17,29),(36,9),(39,38),(48,24),(48,46),(81,19),(103,18)],
 [(-1,3),(21,35),(33,33),(52,67),(51,39),(62,50),(77,25),(76,33),(81,22),(101,7)],
 [(-1,42),(25,67),(31,49),(18,31),(36,46),(39,37),(37,29),(71,48),(76,40),(87,44),(104,34)],
 [(-1,33),(16,6),(20,7),(31,28),(63,37),(58,18),(62,19),(84,5),(95,22),(95,5),(106,4)],
 [(-1,1),(13,9),(29,5),(26,14),(37,23),(83,26),(65,8),(86,16),(101,6)],
 [(-1,28),(13,39),(24,37),(34,32),(46,31),(43,23),(55,29),(73,15),(77,33),(101,14)],
 [(-1,4),(12,6),(8,10),(11,23),(26,31),(30,40),(38,48),(72,66),(81,51),(101,52)],
]
size=768
def point(p):
    return tuple(round(t*size/100) for t in p)

def profile(i):
    mask=Image.new('L',(size,size),0)
    line=Image.new('L',(size,size),0)
    a=ImageDraw.Draw(mask)
    b=ImageDraw.Draw(line)
    for side in range(4):
        edge=edges[(i+side*3)%len(edges)]
        r=[.38,.55,.95,1.17][i//4] if side==0 else rng.uniform(.076,.43)
        if side==2 and i%4==1: r=.652
        pts=[(x,y*r) for x,y in edge]
        a.polygon([point(p) for p in [(-1,-1),*pts,(101,-1)]],255)
        if r>.19:
            for x,y in rng.choices(pts[1:-1],k=2):
                u=x+rng.uniform(-18,18)
                v=y*rng.uniform(.28,.74)
                b.line([point(p) for p in [(x,y),(u,v),(u+rng.uniform(-7,9),0)]],rng.randint(115,244),width=rng.randint(1,4))
                b.line([point(p) for p in [(u,v),(u-2,v-3),(u+1,0)]],103,width=1)
        mask=mask.transpose(Image.Transpose.ROTATE_90)
        line=line.transpose(Image.Transpose.ROTATE_90)
        a,b=ImageDraw.Draw(mask),ImageDraw.Draw(line)
    rim=mask.filter(ImageFilter.FIND_EDGES)
    intensity=Image.fromarray(np.maximum(np.array(rim.filter(ImageFilter.MaxFilter(3))),np.array(line)))
    tile=Image.merge('RGB',(mask,intensity,line))
    return tile.transpose([Image.Transpose.ROTATE_90,Image.Transpose.FLIP_LEFT_RIGHT,
                           Image.Transpose.ROTATE_180,Image.Transpose.ROTATE_270][i%4])

if __name__=='__main__':
    sheet=Image.new('RGB',(1024,1024))
    for i in range(16):
        tile=profile(i).resize((256,256),Image.Resampling.LANCZOS)
        cover=np.asarray(tile)[:,:,0].mean()/255
        assert .07<cover<.92, cover
        sheet.paste(tile,(i%4*256,i//4*256))
    out=Path('public/surface/remnants.webp')
    sheet.save(out,method=6,lossless=True)
    sheet.resize((512,512)).save('.work/ref/shards.png')
    print('16 fracture masks',out.stat().st_size,'bytes')
