"""Build botanical cutouts from photographed leaves with branches, stems and variation."""
from sources import cache,Path,json
from PIL import Image,ImageDraw
import numpy as np
import random,math
from canopy import foliage

work=Path('.work/salvage')
out=Path('public/salvage')
base=len(json.load(open(work/'layers.json')))
index=base
rng=random.Random(198)
r=rng.uniform
for k in range(4):
    foliage(base+k)
index+=4
def send(im,name):
    global index
    im=im.resize((512,512),Image.Resampling.LANCZOS)
    im.save(out/(str(index)+'.webp'),quality=90,method=5)
    n=Image.new('RGB',(256,256),(128,128,196))
    n.save(out/(str(index)+'-n.webp'))
    print(name,index)
    index+=1
for style in range(3):
    im=Image.new('RGBA',(1024,1024))
    draw=ImageDraw.Draw(im)
    for i in range(370 if style==0 else 174):
        h=r(205,878) if i<70 else r(78,548)
        x0=512+r(-358,358)
        f=(x0-512)/512+r(-.44,.44)
        dx=f*r(.1,.9)*h
        dy=h*(1.-abs(f)*.27)
        colour=np.array([[103,127,48],[169,139,78],[101,122,61]][style])*r(.51,1.27)
        w=r(4,15) if style!=1 else r(2.4,7)
        for j in range(15):
            u=j/15;v=(j+1)/15
            def point(t):return (x0+dx*t**1.68,1036-dy*t+abs(f)*h*.34*t**3)
            c=tuple(np.clip(colour*(.31+.81*u**.68),0,255).astype(int))
            draw.line([point(u),point(v)],c,width=max(1,int(w*(1.-u**1.6))))
        x,y=point(1)
        if style==1 and i<46:
            for j in range(11):
                draw.ellipse((x-2+j*f*2,y-j*4-5,x+6+j*f*2,y-j*4+4),fill=(196,176,131))
        if style==2 and i<24:
            for j in range(9):
                a=j*math.tau/9
                u,v=x+math.sin(a)*8,y+math.cos(a)*7
                draw.ellipse((u-5,v-6,u+5,v+6),fill=(228,218,189))
            draw.ellipse((x-4,y-4,x+5,y+5),fill=(232,167,41))
    send(im,'meadow')
sheet=Image.new('RGB',(4*256,2*256),(78,75,69))
for i in range(base,index):
    image=Image.open(out/(str(i)+'.webp')).resize((256,256))
    sheet.paste(image,((i-base)%4*256,(i-base)//4*256),image)
Path('.work/ref').mkdir(exist_ok=True)
sheet.save('.work/ref/leaf-atlas.jpg',quality=90)
