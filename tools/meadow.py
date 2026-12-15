"""Bent grasses from the individual photographed blades of grass_medium_02."""
import math
import random
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage
from sources import cache

def specimens():
    root=cache/'grass_medium_02'
    c=np.asarray(Image.open(next((root/'textures').glob('*diff*'))),dtype=np.float32)
    a=np.asarray(Image.open(root/'alpha.png'),dtype=np.float32)
    labels,_=ndimage.label(a>.55*a.max())
    result=[]
    for i,(y,x) in enumerate(ndimage.find_objects(labels),1):
        keep=labels[y,x]==i
        if keep.sum()<5300 or keep.shape[0]<399:continue
        # Remove each blade's original bend, retaining the longitudinal
        # stripes, tears and transitions from green to bleached straw.
        row=np.arange(y.start,y.stop)
        left=keep.argmax(axis=1)
        right=keep.shape[1]-1-keep[:,::-1].argmax(axis=1)
        pick=lambda u:c[row,x.start+(left*(1-u)+right*u).astype(int)]
        centre=(.54*pick(.54)+.23*pick(.25)+.23*pick(.76))[::-1]
        # Some tips fold back over themselves, leaving empty space in
        # the middle of a scan line. Use the nearest intact tissue there.
        empty=centre.mean(axis=1)<42
        neighbours=ndimage.distance_transform_edt(empty,return_distances=False,return_indices=True)[0]
        result.append(centre[neighbours])
    return result

samples=specimens()
def meadow(style):
    rng=random.Random(66043+style)
    r=rng.uniform
    image=Image.new('RGBA',(1536,1536))
    normals=Image.new('RGB',image.size,(128,128,176))
    colour=ImageDraw.Draw(image)
    bump=ImageDraw.Draw(normals)
    def rgb(c):
        return tuple(int(min(255,max(0,q))) for q in c)
    def stroke(p,q,c,n,w):
        colour.line([p,q],fill=rgb(c),width=max(1,int(w)))
        bump.line([p,q],fill=rgb(n),width=max(1,int(w)))
    def offset(p,a,d):
        return p[0]+math.sin(a)*d,p[1]-math.cos(a)*d
    def tiller(p,angle,h,blade,burn,seed):
        width=r(6,25) if not seed else r(5,9)
        curl=r(-.63,.63)
        sway=r(-.26,.26)
        light=r(.552,.916)
        tint=np.array([[.773,1.051,.613],[1.024,.917,.731],[.769,.973,.648]][style])
        if burn:tint=np.array([1.19,.929,.749])
        lean=r(-.56,.56)
        q=p
        for k in range(20):
            t=k/20
            a=angle+t*(.79*angle+curl)+sway*math.sin(math.pi*t)
            if seed:a=angle*.77+curl*t*t*.61
            v=offset(q,a,h/20)
            w=width*(1-.911*t**1.721)*(.64+.36*math.cos(t*5.2+lean))
            f=light*(.269+.816*t**.595)
            c=blade[int(t*len(blade))]*tint*f
            spread=math.sin(lean*4+4*t)
            n=[128+72*spread,128-42*math.sin(a),168+28*spread]
            stroke(q,v,c,n,w)
            if w>=6.:
                d=math.copysign(w*.31,spread)
                stroke((q[0]+d,q[1]),(v[0]+d,v[1]),c*1.241,[159,96,145],w*.341)
            q=v
        return q,a
    def spike(q,a):
        h=r(84,162)
        k=r(-.381,.327)
        tone=np.array([192,152,93])*r(.623,1.26)
        for j in range(12):
            t=j/12
            u=a+t*k
            d=h/12
            end=offset(q,u,d)
            stroke(q,end,tone*[.78,.828,.89],[99,154,173],3)
            for s in [-1,1]:
                f=u+s*r(.241,.886)*(1-t*.56)
                v=offset(q,f,r(13,51)*(1-.66*t))
                stroke(q,v,tone*.624,[101,151,230],1.91)
                w=offset(v,f*.51+u*.49,r(9,27))
                stroke(v,w,tone*r(.71,1.19),[146+26*s,117,177],r(3,6))
                stroke(w,offset(w,f,r(12,42)),tone*1.11,[107,131,223],1.29)
            q=end
    def flower(q,a):
        t=r(.42,1.)
        radius=r(11,24)
        daylight=np.array([222,219,189])*r(.721,1.04)
        for j in range(12):
            b=j*math.pi/6
            x=math.sin(b)*radius
            y=math.cos(b)*radius*t
            stroke(q,(q[0]+x,q[1]+y),daylight*r(.81,1.12),[128+x,128+y,141],r(3,6))
        x,y=q
        colour.ellipse((x-5,y-5*t,x+5,y+5*t),fill=(208,146,41))
    for i in range(348 if style==0 else 259):
        seed=style and i<(19 if style==1 else 14)
        h=r(587,1258) if seed else r(167,1114 if i<77 else 776)
        p=(768+r(-476,476),1546)
        angle=(p[0]-768)/1075+r(-.439,.447)
        if seed:angle*=.64
        specimen=rng.choice(samples)
        pos,b=tiller(p,angle,h,specimen,rng.random()<.181,seed)
        if not seed:continue
        if style==1:spike(pos,b)
        else:flower(pos,b)
    return image.resize((512,512),Image.Resampling.LANCZOS),normals.resize((256,256),Image.Resampling.LANCZOS)
