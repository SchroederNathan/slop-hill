"""Build botanical cutouts from photographed leaves with branches, stems and variation."""
from sources import cache,Path,json
from PIL import Image,ImageDraw,ImageEnhance
import numpy as np
import random,math
from scipy import ndimage

work=Path('.work/salvage')
out=Path('public/salvage')
base=len(json.load(open(work/'layers.json')))
index=base
rng=random.Random(198)
r=rng.uniform
def cutouts(k):
    path=cache/k
    raw=Image.open(next((path/'textures').glob('*diff*'))).convert('RGBA')
    alpha=Image.open(path/'alpha.png').convert('L')
    mask=np.array(alpha)>148
    label,n=ndimage.label(mask)
    res=[]
    for j,(y,x) in enumerate(ndimage.find_objects(label)):
        if min(y.stop-y.start,x.stop-x.start)<110:continue
        if (label[y,x]==j+1).sum()<10000:continue
        if max(y.stop-y.start,x.stop-x.start)>490: continue
        col=raw.crop((x.start,y.start,x.stop,y.stop))
        col.putalpha(Image.fromarray(((label[y,x]==j+1)*255).astype('uint8')))
        res.append(col)
    return res
leaves=cutouts('shrub_01')
print('cutouts',len(leaves))
def leaf(im,x,y,width,angle,factor):
    orig=rng.choice(leaves)
    l=orig.resize((max(3,int(width*r(.68,1.18))),max(3,int(width*r(.85,1.48)))),Image.Resampling.BICUBIC)
    l=ImageEnhance.Brightness(l).enhance(factor)
    l=l.rotate(angle*180/math.pi,Image.Resampling.BICUBIC,expand=True)
    im.alpha_composite(l,(round(x-l.width/2),round(y-l.height/2)))
def send(im,name):
    global index
    im=im.resize((512,512),Image.Resampling.LANCZOS)
    im.save(out/(str(index)+'.webp'),quality=90,method=5)
    n=Image.new('RGB',(256,256),(128,128,196))
    n.save(out/(str(index)+'-n.webp'))
    print(name,index)
    index+=1
def cluster(dense):
    im=Image.new('RGBA',(1024,1024))
    draw=ImageDraw.Draw(im)
    k=18 if dense else 7
    for i in range(k):
        t=(i+.51)*math.tau/k
        x0,y0=512,663
        x1=512+math.cos(t)*r(230,403)
        y1=503+math.sin(t)*r(247,392)
        points=[]
        for j in range(9):
            u=(j+.1)/8.2
            points.append((x0+(x1-x0)*u+math.sin(t+u*3)*22,y0+(y1-y0)*u-62*math.sin(u*math.pi)))
        draw.line(points,fill=(71,55,27,255),width=rng.randrange(4,12))
        for j,(x,y) in reversed(list(enumerate(points))):
            for s in [-1,1]:
                d=r(18,66)
                a=t+s*1.14+r(-.35,.35)
                leaf(im,x+math.cos(a)*d,y+math.sin(a)*d,r(66,158) if not dense else r(58,145),a,r(.61,1.014)*(.72+i*.36/k))
    return im
for k in ['jacaranda_tree','tree_small_02']:
    centres=np.load(work/(k+'.npy'))
    centres.tofile(work/(k+'.centres'))
send(cluster(True),'crown')
send(cluster(False),'branch')
for c in range(2):
    im=Image.new('RGBA',(1024,1024))
    for i in range(6 if c else 11):
        x0=r(75,978)
        y1=r(300,968)
        x1=r(72,963)
        hue=r(.66,1.)
        prev=(x0,0)
        for j in range(23):
            u=j/22
            y=y1*u
            x=(x1-x0)*u+x0+math.sin(12*u+c+i)*34
            ImageDraw.Draw(im).line([prev,(x,y)],(82,77,36),width=6)
            if j or c==0:leaf(im,x+(1 if j%2 else -1)*r(7,52),y,r(37,121)*(1.1-u*.32),r(-.77,.77)+math.pi,r(.7,1.02)*hue)
            prev=x,y
    send(im,'ivy')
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
sheet.save('.work/ref/leaf-atlas.jpg',quality=90)
