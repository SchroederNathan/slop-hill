"""Lobed creeper. Dress four different silhouettes with photographed
leaf tissue, thin raised ribs and the occasional torn or browned rim."""
from canopy import leaves, out, Image, ImageDraw, nd, np
from math import sin, pi
import random

N=512
def leaflet(i):
    r=random.Random(4165+i*135)
    rand=r.uniform
    tip=(rand(.451,.557),.044)
    root=(.5,.793)
    def side(s):
        points=[tip]
        tall=rand(.224,.347)
        for u,v in [(.089,.254),(.143,.331),(.193,.416),(.232,.447),(.311,.418),
                    (.436,tall),(.397,.483),(.362,.551),(.29,.635),
                    (.26,.687),(.31,.744),(.345,.814),(.341,.883),(.277,.852),
                    (.188,.849),(.116,.827),(.059,.784),(0,.793)]:
            x=.5+s*u
            if i==1 and v>.7:v-=.071*s
            if i==2 and v<.6:x=.5+(x-.5)*.881
            points.append((x+rand(-.021,.021),v+rand(-.026,.026)))
        return points
    path=side(1)+side(-1)[:0:-1]
    mask=Image.new('L',(N,N))
    draw=ImageDraw.Draw(mask)
    serrated=[]
    for a,b in zip(path,path[1:]+path[:1]):
        for k in range(7):
            t=k/7
            x,y=[(1-t)*v+t*w for v,w in zip(a,b)]
            serrated.append(((x+rand(-.007,.007))*N,(y+rand(-.005,.005))*N))
    draw.polygon(serrated,255)
    if i in (1,3):
        for k in range(19):
            x,y=r.choice(serrated)
            radius=rand(.003,.031)*N
            draw.ellipse((x-radius,y-radius,x+radius,y+radius),0)
    outline=np.array(mask)
    inside=nd.distance_transform_edt(outline)
    # Map the interior of a CC0 shrub leaf to the new outline. Extend
    # the last covered texel to retain its colour through the cut line.
    rgb,nrm,_,_=leaves(False)[[4,5,3,0][i]]
    a=np.asarray(rgb,np.float32)
    n=np.asarray(nrm,np.float32)
    v,u=np.mgrid[0:N,0:N]/N
    y=(.14+.741*v)*(a.shape[0]-1)
    x=(.5+.686*(u-.5))*(a.shape[1]-1)
    fill=nd.distance_transform_edt(a[:,:,3]<173,return_distances=False,return_indices=True)
    def photo(im):
        return np.stack([nd.map_coordinates(im[tuple(fill)][:,:,j],[y,x],order=1) for j in range(3)],axis=2)
    diffuse=photo(a)
    normal=photo(n)
    ribs=Image.new('L',(N,N))
    stem=ImageDraw.Draw(ribs)
    def vein(p,q,width,children):
        x,y=p
        dx,dy=q[0]-x,q[1]-y
        bend=rand(-.127,.108)
        def at(t):
            curve=bend*sin(t*pi)
            return (x+dx*t+curve*dy,y+dy*t-curve*dx)
        for j in range(16):
            a,b=at(j/16),at((j+1)/16)
            stem.line([a[0]*N,a[1]*N,b[0]*N,b[1]*N],round(147+width*21),max(1,round(width*(1.-.84*j/16))))
        if children:
            for t in [.276,.463,.612,.757,.853]:
                for s in [-1,1]:
                    p=at(t+rand(-.063,.064))
                    reach=(1-t)*rand(.31,.69)
                    vein(p,(p[0]+reach*(dx*.47+dy*s),p[1]+reach*(dy*.47-dx*s)),width*.31,False)
    for j in [0,6,len(path)-6,13,len(path)-13]:
        vein(root,path[j],5.6 if j==0 else 3.1,j in (0,6,len(path)-6))
    petiole=[(.501,.975),(.498,.893),root]
    ImageDraw.Draw(mask).line([(x*N,y*N) for x,y in petiole],255,7)
    stem.line([(x*N,y*N) for x,y in petiole],244,5)
    ridge=nd.gaussian_filter(np.asarray(ribs,np.float32),1.5)/255
    gy,gx=np.gradient(ridge)
    normal[:,:,:2]=(normal[:,:,:2]-127.5)*.73+127.5
    normal[:,:,0]-=431*gx
    normal[:,:,1]+=431*gy
    normal[:,:,2]=122-29*ridge+21*nd.gaussian_filter(normal[:,:,2]/255,4)
    diffuse*=np.array([.764,.947,1.274]) if i!=1 else [1.151,.953,1.107]
    diffuse+=ridge[:,:,None]*[95,84,44]
    border=np.maximum(0,1-inside/9)[:,:,None]
    diffuse*=1+border*[.271,-.04,-.161]
    diffuse=np.dstack([diffuse,np.asarray(mask)])
    col=Image.fromarray(diffuse.clip(0,255).astype('uint8'))
    norm=Image.fromarray(normal.clip(0,255).astype('uint8'))
    return col,norm

def build(layer=123):
    camp=Image.new('RGBA',(1024,1024))
    normals=Image.new('RGB',camp.size,(128,128,141))
    for i in range(4):
        x,y=i%2*512,i//2*512
        image,n=leaflet(i)
        camp.paste(image,(x,y))
        normals.paste(n,(x,y),image)
    camp.resize((512,512),Image.Resampling.LANCZOS).save(out/(str(layer)+'.webp'),quality=95,method=6)
    normals.resize((256,256),Image.Resampling.LANCZOS).save(out/(str(layer)+'-n.webp'),quality=92,method=6)
if __name__=='__main__':
    build()
