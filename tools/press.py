"""Common type, title layout and atlas packing for the district printers."""
from PIL import Image, ImageDraw, ImageFont
import math
fonts=dict(strong='BarlowCondensed-Black',normal='BarlowCondensed-SemiBold',tilt='BarlowCondensed-ExtraBoldItalic',
           serif='LibreBaskerville[wght]',slab='AlfaSlabOne-Regular',cafe='Lobster-Regular',marker='Kalam-Bold',
           script='Caveat[wght]',mono='SpaceMono-Regular',code='SpaceMono-Bold')
faces={k:ImageFont.truetype('.work/type/'+f+'.ttf',186) for k,f in fonts.items()}
paper='#ece3c8';white='#faf4df';rust='#a33224';gold='#ffc454';coal='#242728';sea='#075962'
prints={}
def canvas(name,w,h,bg=None):
    global im,d,W,H
    W,H=w,h
    im=Image.new('RGBA',(w,h),bg)
    d=ImageDraw.Draw(im)
    prints[name]=im
    return d
def text(s,x,y,w,h,font='strong',fill=white,spacing=0,angle=0):
    f=faces[font]
    if spacing:
        l=Image.new('L',(int(f.getlength(s)+(len(s)+2)*spacing+130),368))
        dc=ImageDraw.Draw(l)
        a=50
        for c in s:
            dc.text((a,28),c,255,font=f)
            a+=spacing+f.getlength(c)
        l=l.crop(l.getbbox())
    else:
        x0,y0,x1,y1=f.getbbox(s)
        l=Image.new('L',(x1-x0,y1-y0))
        ImageDraw.Draw(l).text((-x0,-y0),s,255,font=f)
        l=l.crop(l.getbbox())
    l=l.resize((int(w),int(h)),Image.Resampling.LANCZOS)
    if angle:l=l.rotate(angle,Image.Resampling.BICUBIC,expand=True)
    im.paste(Image.new('RGBA',l.size,fill),(round(x-l.width*.5),round(y-l.height*.5)),l)
def rule(x,y,x2,y2,t,c=paper):d.line((x,y,x2,y2),fill=c,width=t)
def frame(inset=6,t=4,c=white,r=9):d.rounded_rectangle((inset,inset,W-inset-1,H-inset-1),r,outline=c,width=t)
def mark(x,y,r,fg=paper,bg=sea):
    d.ellipse((x-r,y-r,x+r,y+r),fg)
    d.rectangle((x-r,y,x+r,y+r),bg)
    for j in range(3):
        h=y+r*.3*j
        d.line([(x+r*(i/24-1),h+r*.088*math.sin(i*math.pi/12)) for i in range(49)],fg,max(2,int(r*.16)))
# Two replicated edge texels and seven clear pixels on each side.
gutter=9
# A MaxRects pass keeps the chart and the small frequency cards together.
def layout(prints,size):
    space=[(0,0,size,size)]
    out={}
    order=sorted(prints.items(),key=lambda pair:-max(pair[1].size))
    for key,data in order:
        w,h=data.width+2*gutter,data.height+2*gutter
        valid=[(min(c-w,d-h),max(c-w,d-h),b,a) for a,b,c,d in space if w<=c and h<=d]
        if not valid:raise RuntimeError(key+' exceeds atlas')
        _,_,y,x=min(valid)
        out[key]=(x,y)
        candidates=[]
        for a,b,c,d in space:
            if a+c<=x or x+w<=a or b+d<=y or y+h<=b:
                candidates.append((a,b,c,d))
                continue
            if a<x:candidates.append((a,b,x-a,d))
            if x+w<a+c:candidates.append((x+w,b,a+c-x-w,d))
            if b<y:candidates.append((a,b,c,y-b))
            if y+h<b+d:candidates.append((a,y+h,c,b+d-y-h))
        def inside(p,q):
            a,b,c,d=p
            e,f,g,h=q
            return a>=e and b>=f and a+c<=e+g and b+d<=f+h
        space=[p for p in candidates if not any(p!=q and inside(p,q) for q in candidates)]
    return out

