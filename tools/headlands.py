"""Shape the drowned coast beyond the quay and bake directional relief for it."""
from pathlib import Path
import json
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from PIL import Image

out = Path('public/surface')
rng = np.random.default_rng(160831)
half = 768
z, x = np.mgrid[-half:half+1, -half:half+1].astype(np.float32)

def sat(q):
    return np.clip(q,0,1)

def ramp(a,b,p):
    t=sat((p-a)/(b-a))
    return t*t*(3-2*t)

def field(p,u=x,v=z):
    # Reproducible displaced noise bases, in metres.
    n=int(2*half/p)+16
    cells=rng.standard_normal((n,n),dtype=np.float32)
    return map_coordinates(cells,[v/p+n*.5,u/p+n*.5],order=3,mode='grid-mirror')

def relief():
    u=x+field(63)*13+field(19)*4.65+field(7)*1.41
    v=z+field(71)*18+field(24)*6.3+field(8)*1.283
    fjord=np.zeros_like(x)
    for a,b,scale in [(174,98,.59),(71,51,.26),(31,18,.128),(14,9,.070),(6,5,.034),(3,2,.018)]:
        f=field(a,u+.45*v,v*a/b)
        fjord+=scale*(.964-np.abs(f))
    ragged=field(72,u,v)*5.42+field(51)*4.23+field(22,u,v)*2.53+field(6)*1.098
    def bank(px,pz,sx,sz,h,angle,exponent):
        a=np.cos(angle)
        b=np.sin(angle)
        d=(u-px)*a+(v-pz)*b
        r=(v-pz)*a-(u-px)*b
        dr=np.sqrt((d/sx)**2+(r/sz)**2)
        q=1-dr
        return (h*(np.maximum(0,q)**exponent)+np.minimum(q,0)*52.)+ragged*.839
    # Steep glacial notches with a wide navigable sound through the centre.
    outer=np.maximum.reduce([
        bank(-440,-470,376,231,141,-.646,.661),
        bank(-109,-607,369,156,88,.179,.681),
        bank(440,-402,337,209,116,.773,.781),
        bank(391,-66,232,322,148,-.37,.712),
        bank(-460,239,309,431,161,-.51,.92),
        bank(149,608,675,412,193,-.073,.78),
        bank(-499,-39,319,362,134,.016,.77)
    ])
    distal=np.minimum(1,np.hypot(x,z)*.00335)
    h=outer*(.719+fjord*.611)+ragged*1.198*distal
    # The smaller skerries are low enough to see across from the gallery.
    for params in [(-162,-267,84,34,21,-.673,.594),(225,-238,72,51,39,.531,.649),
                   (82,-315,94,27,19,.274,.538),(-66,-386,141,56,35,-.108,.685),
                   (-281,-154,127,57,56,-.184,.558),(264,-155,102,44,42,.391,.659)]:
        h=np.maximum(h,bank(*params))
    # All three landward edges of town extend onto rising wooded terraces.
    away=np.maximum(np.abs(x),z)-152.
    bench=8.61+16.36*sat(away/94)+.69*ragged+14*fjord
    bench*=ramp(-5,55,away)
    bench-=ramp(-85,-147,z-.62*away+ragged*.27)*32
    bench-=ramp(199,337,away)*73.
    h=np.maximum(h,bench)
    h=np.minimum(h,-7.+np.maximum(np.maximum(away,-z-182),0)*1.39)
    # Compress the remote peaks and retain a wide view of the sea from the cut.
    h*=.541+.162*ramp(-315,-100,z)
    h-=1.74*ramp(-95,-259,z)
    north=ramp(-93,-301,z)
    h-=north*ramp(253,14,np.abs(x-51))*ramp(-398,-239,z)*14
    h+=field(4)*.614+field(2)*.269
    h-=ramp(184,135,np.maximum(np.abs(x),z))*ramp(-115,-83,z)*1.07
    return h.astype('float32')

def shade(h):
    m=gaussian_filter(h,1.1)
    dz,dx=np.gradient(m)
    length=np.sqrt(1+dx*dx+dz*dz)
    slope=1/length
    light=sat((.17*dx+.429-.805*dz)/length)
    occlusion=sat(.733+(m-gaussian_filter(m,6))*.081+(m-gaussian_filter(m,17))*.038)
    # March the solar horizon over the relief. The skyline also shades the trees.
    shadow=np.zeros_like(m)
    for i in list(range(2,24,3))+list(range(24,138,7))+list(range(138,311,18)):
        landing=np.roll(m,(-i,int(.17/.805*i)),axis=(0,1))-.533*i
        np.maximum(shadow,ramp(-.087,.241+i*.027,landing-m),out=shadow)
    cloud=ramp(-.618,.97,field(137)+.17*field(31))
    grit=field(4.62)*.101+rng.standard_normal(h.shape,dtype=np.float32)*.067+field(25)*.087
    rock=ramp(.86,.63,slope+.43*grit)*.97
    high=ramp(74.,154.,h+grit*51)
    pale=high*ramp(.49,.84,slope+grit*.57)
    trees=(1.-rock*.774)*ramp(.21,3.9,h)*(1.-high)
    trees*=ramp(144,187,np.hypot(x,z))
    trees*=ramp(-1.26,-.176,field(25)+.47*field(9))
    start=ramp(0.,8.,h+2*grit)
    tint=1.+grit
    stone=np.array([.095,.104,.103])
    heather=np.array([.067,.076,.033])
    spruce=np.array([.019,.034,.031])
    grey=rock[...,None]
    base=heather*(1-grey)+stone*grey
    base+=((stone-heather)*(1-start[...,None]))
    base=base*(1-trees[...,None])+spruce*trees[...,None]
    base=base*(1.-pale[...,None])+np.array([.342,.361,.372])*pale[...,None]
    skylight=occlusion*(.19+.104*slope)
    sunlight=light*(1-.916*shadow)*(.493+.507*cloud)*.934
    colour=base*(skylight[...,None]*np.array([.697,.831,1.])+sunlight[...,None]*[1.,.748,.496])
    colour*=tint[...,None]
    colour*=ramp(-2.4,-.34,h)[...,None]
    pixels=(np.sqrt(sat(colour*2.28))*255).astype('uint8')
    Image.fromarray(pixels[:-1,:-1]).save(out/'relief.webp',quality=88,method=5)
    elevation=(np.clip((h+9.)*190,0,65535)).astype('<u2')
    wooded=(sat(trees)*255).astype('uint8')
    a=slice(None,None,4)
    with open(out/'range.bin','wb') as f:
        elevation[a,a].tofile(f)
        wooded[a,a].tofile(f)
    raw=np.stack([ramp(-4,136,h),sat(start*.54+trees*.37),1-start],axis=2)
    Image.fromarray((raw*255).astype('uint8')).resize((540,540)).save('.work/sound-map.png')

def firs():
    # Four orthographic profiles from 5.4 million vertices on the photographed fir.
    root=Path('.work/haven/fir_tree_01')
    scene=json.loads((root/'scene.gltf').read_text())
    mesh=scene['meshes'][scene['nodes'][0]['mesh']]
    def primitive(p):
        a=scene['accessors'][p['attributes']['POSITION']]
        v=scene['bufferViews'][a['bufferView']]
        path=root/scene['buffers'][v['buffer']]['uri']
        return np.memmap(path,mode='r',dtype='<f4',shape=(a['count'],3),
                         offset=v.get('byteOffset',0)+a.get('byteOffset',0))
    xyz=[primitive(p) for p in mesh['primitives']]
    atlas=[]
    for angle in (0.15,1.339,2.31,4.053):
        light=np.zeros((512,192),'float32')
        for part in xyz:
            horizontal=part[:,0]*np.cos(angle)+part[:,2]*np.sin(angle)
            u=np.clip(np.int32(horizontal*26.3+96),0,191)
            v=np.clip(np.int32(505-part[:,1]*26.3),0,511)
            sample=np.bincount(v*192+u,minlength=192*512)
            light+=sample.reshape(512,192)*(1. if len(part)<100000 else .047)
        light=gaussian_filter(light,.635)
        alpha=1.-np.exp(-light*.776)
        yy,xx=np.mgrid[:512,:192]
        def profile(row):
            # Thinner needles at the tip and a denser conical ground skirt.
            sx=(.352+.874*sat(row/303))*(1+.062*np.sin(row*.127))
            return map_coordinates(alpha,[row,96+(xx-96)/sx],order=1,mode='constant')
        can=profile(yy)
        below=profile((yy-154)*1.11)
        alpha=np.maximum(can,below*.941)
        atlas.append(sat(alpha))
    p=Image.fromarray((np.hstack(atlas)*255).astype('uint8'))
    p.resize((512,336),Image.Resampling.LANCZOS).save(out/'treeline.webp',quality=91,method=6)

if __name__=='__main__':
    h=relief()
    print('Peak',h.max(),flush=True)
    shade(h)
    firs()
