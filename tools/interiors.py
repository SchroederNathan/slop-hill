"""Match exposure and encode paired interior HDR panoramas for sealed rooms."""
import numpy as np
from PIL import Image
from sources import rooms,cache,get
from materials import img,output,rgbe

def encode(key):
    get(key)
    env=rgbe(cache/key/'inside.hdr')
    assert env.shape==(1024,2048,3)
    env=np.roll(env,round((.5-rooms[key])*2048),axis=1)
    # Equalise the dull walls without turning daylit openings into fireflies.
    central=env[352:690,521:1527]
    balance=np.median(central,axis=(0,1)).clip(1e-6)
    env/=balance.mean()**.4*balance**.6
    env=env.reshape(512,2,1024,2,3).mean((1,3))
    soft=env/(1.+env*.047)
    assert np.isfinite(soft).all()
    return img(np.sqrt(soft*.047)*255)

def pack():
    names=list(rooms)
    assert len(names)==12
    for k in range(0,len(names),2):
        page=Image.new('RGB',(1024,1024))
        for i in range(2):
            page.paste(encode(names[k+i]),(0,i*512))
        path=output/f'interior-{k//2}.webp'
        page.save(path,quality=91,method=6)
        assert Image.open(path).size==page.size
        print(path,path.stat().st_size)

if __name__=='__main__':
    pack()
