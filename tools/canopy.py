"""Scanned foliage arranged along shoots. Produce albedo, coverage and
rotated tangent normals for the four high-frequency deciduous cutouts."""
import math
import random
from functools import lru_cache
from PIL import Image, ImageDraw
import numpy as np
from scipy import ndimage as nd
from sources import cache,Path

SIZE = 1152
out = Path('public/salvage')
out.mkdir(exist_ok=True,parents=True)

@lru_cache(maxsize=2)
def leaves(long):
    root = cache/('island_tree_01' if long else 'shrub_01')
    stem = 'island_tree_01_leaves' if long else 'shrub_01'
    def image(kind):
        return np.array(Image.open(root/'textures'/(stem+'_'+kind+'_1k.jpg')),dtype=np.float32)
    albedo = image('diff')
    normal = image('nor_gl')[:,:,:2]/127.5-1
    alpha = np.array(Image.open(root/'alpha.png'),dtype=np.float32)
    alpha /= np.max(alpha)
    shapes,count = nd.label(alpha>.61)
    sprites=[]
    for number,(y,x) in enumerate(nd.find_objects(shapes),1):
        if number not in (range(1,9) if long else (1,13,15,36,37,61)):continue
        mask = (shapes[y,x]==number)
        a = alpha[y,x]*nd.maximum_filter(mask,3)
        v,h = mask.shape
        # Attached end at u=0, direction up. Line each petiole up with
        # the centreline of the last few pixels of the original scan.
        lower = mask[round(v*.97):]
        shoot = np.nonzero(lower)[1].mean()/h
        centre = np.nonzero(mask[v//2])[0].mean()/h
        rgb = albedo[y,x]
        # Equalise source exposures without stripping vein and spot detail.
        rgb = rgb*(107/np.mean(rgb[:,:,1][mask]))**.63
        sprites.append((Image.fromarray(np.dstack([rgb.clip(0,255),255*a]).astype('uint8')),
             Image.fromarray(np.dstack([((normal[y,x]+1)*127.5).clip(0,255),np.full_like(a,120),255*a]).astype('uint8')),
             shoot,centre))
    return sprites

def foliage(layer):
    rng=random.Random(2719+layer*701)
    r=rng.uniform
    main=Image.new('RGBA',(SIZE,SIZE))
    detail=Image.new('RGBA',main.size)
    draw=ImageDraw.Draw(main)
    ridges=ImageDraw.Draw(detail)
    def stick(path,width,pale):
        for j,(p,q) in enumerate(zip(path,path[1:])):
            n=int(width*(1-j*.871/len(path)))+1
            draw.line([p,q],fill=(53,39,24),width=n+1)
            draw.line([p,q],fill=tuple(int(c*pale) for c in (111,93,58)),width=max(1,n//2))
            ridges.line([p,q],fill=(119,144,184),width=n+1)

    def leaf(x,y,h,angle,long,brightness):
        rgb,normal,k,c=rng.choice(leaves(long))
        w=round(h*(r(.294,.59) if long else r(.39,.986)))
        # Angle in screen space, pointing from the petiole toward the tip.
        a=angle+math.pi/2
        co,si=math.cos(a),math.sin(a)
        offs=(w*(.5-k)*co+h*.49*si,w*(.5-k)*si-h*.49*co)
        def rotate(pic):
            return pic.resize((w,round(h)),Image.Resampling.LANCZOS).rotate(-math.degrees(a),Image.Resampling.BICUBIC,expand=True)
        nx,ny=r(-.36,.36),r(-.32,.32)
        aged=rng.random()**5
        tint=np.array([.934+.365*aged,1.-aged*.153,1.186-aged*.231])*brightness
        col=np.asarray(rotate(rgb),np.float32)
        col[:,:,:3]*=tint
        u=round(x+offs[0]-col.shape[1]*.5)
        v=round(y+offs[1]-col.shape[0]*.5)
        main.alpha_composite(Image.fromarray(col.clip(0,255).astype('uint8')),(u,v))
        # Independent roll, pitch and a fold at each midrib. Rotate
        # the actual normal field along with the photographed lamina.
        norm=np.asarray(normal.resize((w,round(h)),Image.Resampling.BILINEAR),np.float32).copy()
        sx=(norm[:,:,0]/127.5-1)*.441+nx+np.tanh((np.arange(w)/w-c)*11)*r(-.43,.42)
        sy=(norm[:,:,1]/127.5-1)*.441+ny+(np.arange(norm.shape[0])[:,None]/h-.5)*r(-.6,.35)
        norm[:,:,0]=127.5+127.5*(co*sx+si*sy)
        norm[:,:,1]=127.5+127.5*(-si*sx+co*sy)
        norm[:,:,2]=r(76,158)
        norm=Image.fromarray(norm.clip(0,255).astype('uint8')).rotate(-math.degrees(a),Image.Resampling.BICUBIC,expand=True)
        detail.alpha_composite(norm,(u,v))

    def at(p,a,d):
        return (p[0]+math.cos(a)*d,p[1]+math.sin(a)*d)
    def twig(p,angle,length,radius,count,width,long,shade):
        path=[p]
        swing=r(-.67,.67)
        for i in range(count):
            theta=angle+i/count*swing+r(-.27,.27)
            path.append(at(path[-1],theta,length/count))
        stick(path,width,shade)
        # A shoot is sparse at the base, crowded and smaller at its tip.
        for i in range(count):
            t=i/count
            a=angle+t*swing
            h=radius*r(.69,1.31)*(1-.36*t)
            b=shade*r(.831,1.13)*(.85+.24*t)
            for s in [-1,1]:
                if rng.random()<.14:continue
                size=h*r(.74,1.137)
                d=a+s*(r(.592,1.62)-.363*t)
                leaf(*at(path[i],a,r(0,.5)*length/count),size,d,long,b)
        leaf(*path[-1],radius*r(.44,.81),angle+swing+r(-.43,.43),long,shade*1.12)

    if layer<=34:
        broad=layer==34
        n=6 if broad else 9
        p=(SIZE*.495,SIZE*.669)
        for i in range(n):
            a=(i+r(.024,.856))*math.tau/n-math.pi/2
            h=r(.612,.94)
            root=at(p,a,r(0,91))
            end=(SIZE*.5+math.cos(a)*440*h,SIZE*.491+math.sin(a)*424*h)
            d=math.atan2(end[1]-root[1],end[0]-root[0])
            length=math.dist(root,end)
            mid=at(root,d+.23,length*.46)
            stick([p,root,mid,end],r(5,11),r(.73,1.13))
            shoots=4 if broad else 7
            for j in range(shoots):
                t=(j+r(.08,.87))/shoots
                side=1 if j%2 else -1
                twig(at(root,d,length*t),d+side*r(.47,1.414),r(89,205)*(1-t*.416),
                     r(79,121) if broad else r(55,88),rng.randint(3,6),3.11,not broad,r(.7,1.)+.18*t)
            twig(end,d,r(48,102),r(63,98),4,3.8,not broad,r(.98,1.119))
    else:
        dense=layer==35
        for i in range(9 if dense else 5):
            start=r(23,SIZE-23)
            height=r(.28,1)*SIZE
            dx=r(-253,259)
            a=r(-6.28,6.28)
            shoot=[(start+dx*j/24+27*math.sin(j*.47+a),height*j/24) for j in range(25)]
            shade=r(.581,1.118)
            stick(shoot,r(4,8),shade)
            for j in range(1,25):
                s=(-1)**j
                fall=1-.49*j/24
                twig(shoot[j],math.pi*.5+s*r(.51,1.477),r(57,134)*fall,
                     r(63,109)*fall,rng.randint(1,3),2.28,False,shade*r(.87,1.16))
    main=main.resize((512,512),Image.Resampling.LANCZOS)
    flat=Image.new('RGB',(256,256),(128,128,156))
    small=detail.resize((256,256),Image.Resampling.LANCZOS)
    flat.paste(small,(0,0),small)
    main.save(out/(str(layer)+'.webp'),quality=91,method=5)
    flat.save(out/(str(layer)+'-n.webp'),quality=89,method=5)
    coverage=np.mean(np.asarray(main)[:,:,3]>100)
    print('foliage',layer,'coverage %.3f'%coverage)
    return main
if __name__=='__main__':
    sheet=Image.new('RGB',(1024,1024),'#555154')
    for i in range(4):
        image=foliage(33+i)
        sheet.paste(image,((i%2)*512,(i//2)*512),image)
    sheet.save('.work/branches.jpg',quality=93)
