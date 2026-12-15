"""Old trade names and salvage notices for the outlying streets."""
from pathlib import Path
from PIL import Image, ImageDraw
from scipy.ndimage import zoom
import math, json
import numpy as np
from press import text,rule,canvas,frame,mark,layout,prints,paper,white,rust,gold,coal,sea,gutter

blue='#18364c'
moss='#203a23'
cocoa='#582a1d'
ocean='#186260'
ivory='#e0d7b1'
soot='#191921'
cherry='#8c2424'
sun='#f2bb53'
steel='#93acb3'
# In order along the block fronts in world/avenues.js. The last line on
# each plate is a small side legend, painted at a different date.
names=[
 ('NORTH  PIER  SUPPLY','strong',paper,blue,'CHARTS','RIGGING'),
 ('The Sounding House','serif',ivory,moss,'PRIVATE','ROOMS'),
 ('WELLS  &  FERRIER','normal',white,coal,'LINEN','SAILCLOTH'),
 ('Bait and Tackle','cafe',coal,sun,'LIVE BAIT','SKIFFS'),
 ('MASTERS   OPTICAL','normal',blue,ivory,'LENSES','REPAIRS'),
 ('Fell Bros. Hardware','slab',ivory,cherry,'KEYS','PAINT'),
 ('HARBOUR   PRESS','strong',white,blue,'EVENING','EDITION'),
 ('Nell’s  Tearoom','cafe',paper,sea,'HOT PIES','LUNCHEON'),
 ('TIDELINE    TAILORS','serif',gold,soot,'SUITS','CLEANING'),
 ('DUNNING   &   SON','slab',paper,cocoa,'CABINETS','JOINERY'),
 ('The  Lantern','cafe',sun,moss,'MALT','&  ALES'),
 ('OAK   HILL   BOOKS','serif',paper,cherry,'NEW','& USED'),
 ('Midway  Hotel','cafe',gold,blue,'VACANCY','BATHS'),
 ('ORCHARD  MARKET','slab',paper,moss,'FRUIT','CIDER'),
 ('LARK  &  BELL','serif',soot,ivory,'PIANOS','MUSIC'),
 ('UNION  TRANSFER','tilt',white,rust,'EXPRESS','DELIVERY'),
 ('Willow  Vale','cafe',paper,sea,'CUT FLOWERS','SEEDS'),
 ('ALBERT   ARCADE','strong',sun,cherry,'POOL','BILLIARDS'),
 ('WEXLER   PHOTO','normal',ivory,coal,'FILM','ONE HOUR'),
 ('Harper’s  Stores','slab',white,rust,'DRY GOODS','CASH ONLY'),
 ('SOUTH    EXCHANGE','normal',blue,ivory,'POSTAL','SAVINGS'),
 ('Old  Hill  Dairy','cafe',paper,blue,'BUTTER','CREAM'),
 ('HIGHLAND   ROOMS','serif',white,cocoa,'MONTHLY','WEEKLY'),
 ('RAY   MOTOR   CO.','tilt',cherry,paper,'PARTS','SERVICE')]
for i,(label,f,fg,bg,left,right) in enumerate(names):
    w,h=690,76
    d=canvas('trade'+str(i),w,h,bg)
    if f in ('serif','slab'):
        frame(3,2,fg,6)
        if f=='serif':frame(7,1,fg,5)
    elif f=='cafe':
        for y in [5,70]:rule(0,y,690,y,2,fg)
    elif f=='tilt':
        for j in range(4):rule(16+j*5,15,98+j*5,15,2,fg)
    else:
        for y in [6,67]:
            for x in [16,580]:rule(x,y,x+90,y,3,fg)
    width=min(437,len(label)*(29 if f!='cafe' else 27))
    text(label,345,38,width,49 if f=='cafe' else 38,f,fg,0 if f=='cafe' else (22 if f=='normal' else 5))
    for x,legend in [(64,left),(626,right)]:
        text(legend,x,38,min(87,13*len(legend)),14,'normal',fg,12)
    for x in [11,678]:
        for y in [11,64]:
            d.ellipse((x-1,y-1,x+1,y+1),fill=fg)
            d.point((x,y),fill=bg)

for i,cap,bg,fg in [(3,'BAIT',blue,sun),(6,'PRESS',ivory,soot),(7,'TEAS',sea,paper),
                    (10,'ALES',moss,gold),(12,'HOTEL',blue,white),(13,'FRUIT',cherry,ivory),
                    (17,'POOL',cherry,paper),(18,'PHOTO',ivory,soot),(19,'STORE',blue,ivory),(23,'AUTO',rust,white)]:
    d=canvas('blade'+str(i),114,485,bg)
    frame(5,4,fg,12)
    if i==18:
        for r,c in [(34,soot),(27,steel),(17,soot)]:d.ellipse((57-r,57-r,57+r,57+r),c)
        d.ellipse((43,47,52,56),white)
    elif i==17:
        d.ellipse((22,22,92,92),soot)
        d.ellipse((34,31,80,77),fg)
        text('8',57,55,23,34,'strong',soot)
    elif i==13:
        for x in [45,69]:d.ellipse((x-23,38,x+23,85),fg)
        rule(57,49,51,22,6,coal)
        d.ellipse((58,24,83,34),moss)
    elif i==3:
        d.ellipse((40,43,96,75),fg)
        d.polygon([(20,38),(20,80),(57,60)],fg)
        d.ellipse((76,52,81,57),bg)
    else:
        mark(57,55,32,fg,bg)
    for j,c in enumerate(cap):
        dy=357/len(cap)
        text(c,57,101+dy*(j+.5),58,dy*.796,'strong',fg)

for i,(title,copy,note,fg) in enumerate([
    ('CLOSED',('We left a key','with the baker'),'INDEFINITE',rust),
    ('EVACUATE',('Follow the white','lamps to the pier'),'HARBOUR OFFICE',sea),
    ('PICK UP',('PARCELS HELD','AT MERCY PIER'),'MAIL SERVICE',blue),
    ('NO CREDIT',('WE CAN ONLY','TRADE FOR FOOD'),'CASH BOX EMPTY',cherry),
    ('EMPTY',('No one left','on this floor'),'21  /  IX',blue),
    ('MISSING',('Small black dog','Answers to Nell'),'SEE THE CLERK',coal),
    ('FREE',('Take what you','can carry'),'LEAVE SOME',moss),
    ('WATER',('DON’T DRINK','FROM THE TAPS'),'BOIL FIRST',rust),
]):
    d=canvas('bill'+str(i),171,226,'#eee4bd')
    d.rectangle((0,0,172,52),fg)
    text(title,85,26,149,31,'normal',white,13)
    if i%2:
        mark(85,90,25,fg,paper)
    else:
        rule(27,81,144,81,2,fg)
        rule(54,88,118,88,1,fg)
    for j,v in enumerate(copy):text(v,85,133+24*j,139,19,'marker' if i%2==0 else 'normal',coal)
    rule(11,179,159,179,2,fg)
    text(note,85,201,134,14,'strong',fg,7)

for i,(label,name,amount,bg,fg) in enumerate([
    ('BURNSIDE','FARM   CIDER','50¢',ivory,rust),('THE   QUAY','AFTERNOON  PRESS','5¢',blue,paper),
    ('SMOKEY   BAY','KIPPERS','75¢',moss,ivory),('LAKESIDE','ICES','25¢',paper,sea),
    ('SUNRISE','COFFEE','15¢',cherry,paper),('ALBERT','BILLIARDS','10¢',soot,sun)]):
    d=canvas('special'+str(i),263,165,bg)
    frame(4,3,fg)
    text(label,131,31,207,23,'normal',fg,22)
    text(name,131,77,216,42,'strong',fg)
    text(amount,133,131,75,32,'slab',fg)
    for x in [24,174]:
        rule(x,126,x+64,126,3,fg)
        rule(x,134,x+64,134,2,fg)

for i,(title,sub,fg) in enumerate([
   ('BREAKWATER','LAUNDRY  &  DYE  WORKS',ivory),('CROWN POINT','WAREHOUSING',paper),
   ('DRINK','ORCHARD   CIDER',gold),('NIGHT MAIL','STEAM  PACKET  CO.',paper)]):
    d=canvas('ghost'+str(i),504,172,None)
    text(title,252,52,476,79,'strong',fg,5)
    for y in [104,161]:rule(18,y,486,y,4,fg)
    text(sub,252,132,451,33,'normal',fg,19)

def pack():
    # Place the largest first, then use the gaps for cards and torn notices.
    S=1024
    batches=[]
    from wexler import studio
    public=set(prints)
    studio()
    from tickets import tickets
    tickets()
    cards=set(prints)-public
    base=0
    order=sorted(prints.items(),key=lambda pair: (pair[0] in cards,-max(pair[1].size)))
    for k,im in order:
        if k in cards and not base:base=len(batches)
        for page in batches[base:]:
            try:
                layout({**page,k:im},S)
            except RuntimeError:
                continue
            page[k]=im
            break
        else:
            batches.append({k:im})
    before=set(prints)
    from echo import echo
    echo()
    plates={k:v for k,v in prints.items() if k not in before}
    layout(plates,S)
    batches.append(plates)
    cards.update(plates)
    rng=np.random.default_rng(658)
    pages=[]
    pos={}
    for page,group in enumerate(batches):
        image=Image.new('RGBA',(S,S))
        for k,(x,y) in layout(group,S).items():
            ar=np.array(prints[k])
            h,w,_=ar.shape
            def noise(f,order):
                a,b=max(2,h//f),max(2,w//f)
                return zoom(rng.normal(size=(a,b)),(h/a,w/b),order=order)
            stain=noise(17,1)
            chips=noise(3,1)
            weather=.939+.098*stain+.038*chips+rng.normal(size=(h,w))*.027
            rust=chips*.539+stain*.241+.219*noise(1,0)
            worn=rust>(.48 if k.startswith('ghost') else .98)
            ar[:,:,:3]=np.clip(ar[:,:,:3]*weather[:,:,None],0,255)
            if k in cards:
                ar[...,:3]=np.clip(np.asarray(prints[k])[...,:3]*(.971+.029*stain[:,:,None]),0,255)
            else:
                ar[worn,3]=0
            image.paste(Image.fromarray(np.pad(ar,((2,2),(2,2),(0,0)),mode='edge')),(x+gutter-2,y+gutter-2))
            pos[k]=[(x+gutter+.5)/S,(y+gutter+.5)/S,(w-1)/S,(h-1)/S,page]
        name='bills-'+str(page)
        pages.append(name)
        image.save('public/surface/'+name+'.webp',quality=90,method=6)
        image.convert('RGB').save('.work/ref/'+name+'.jpg',quality=94)
    print(len(batches),'inserts,',len(pos),'items')
    Path('world/bills.js').write_text('// Generated by tools/bills.py\nexport const pages='+json.dumps(pages)+'\nexport const bills='+json.dumps(pos,indent=1)+'\n')
if __name__=='__main__':
    pack()
