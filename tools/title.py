"""Letterpress title, distressed with the same oxide and concrete as the harbour."""
from PIL import Image,ImageDraw,ImageFont
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from pathlib import Path
base=Path('.work/type')
font=ImageFont.truetype(base/'BarlowCondensed-Black.ttf',642)
def letters(txt,spacing):
    img=Image.new('L',(2560,896))
    d=ImageDraw.Draw(img)
    x=32
    for t in txt:
        d.text((int(x),0),t,255,font)
        x+=font.getlength(t)+spacing
    return img.crop(img.getbbox())
a=letters('LOW',-9)
b=letters('WATER',-7)
h=522
w=round(h*b.width/b.height)
mask=Image.new('L',(w+32,2*h+61))
mask.paste(a.resize((round(h*a.width/a.height),h),Image.Resampling.LANCZOS),(12,10))
mask.paste(b.resize((w,h),Image.Resampling.LANCZOS),(12,h+31))
W,H=mask.size
def layer(name):
    return np.array(Image.open('public/surface/'+name+'.webp').resize((W,H)).convert('L'),dtype='float32')/255
a=np.array(mask,dtype='float32')/255
rng=np.random.default_rng(7133)
y,x=np.mgrid[:H,:W].astype('float32')
grain=rng.standard_normal(a.shape,dtype=np.float32)
coarse=layer('grime')
rust=layer('iron')
haze=layer('noise')
dirt=np.minimum(coarse*1.3,.386+rust*.851)+.22*(haze-.5)+grain*.049
scale=np.clip((dirt-.182)*2.97,0,1)
worn=map_coordinates(a,[y+7*(haze-.5)+.642*grain,x+4*(rust-.48)+.753*grain],order=1,mode='constant')
alpha=.82*worn+.18*a
alpha*=scale*.87+.13
alpha*=np.clip(.907+.126*coarse+.043*grain,.607,1.)
# A broken tide mark across the lower word.
water=886+7.8*np.sin(x/97)+5.27*np.sin(x/57)+14.*(haze-.5)
alpha*=np.where(y>water,np.clip(.49+rust*.651+.114*grain+.25*(haze-.5),.041,.938),1.)
alpha*=np.clip(np.abs(y-water)*.328,.03,1.)
result=Image.new('RGBA',(W,H),(242,236,212,255))
result.putalpha(Image.fromarray(np.clip(alpha*255,0,255).astype('uint8')))
result.thumbnail((1440,820),Image.Resampling.LANCZOS)
result.putalpha(result.getchannel('A').point(lambda v:min(255,round(v/17)*17)))
result.save('public/type/low-water.webp',method=6,quality=83)
ground=Image.new('RGB',result.size,'#252821')
ground.paste(result,(0,0),result)
ground.thumbnail((625,620))
ground.save('.work/ref/title.jpg',quality=94)
print(result.size)
