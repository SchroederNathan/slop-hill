"""Pack original enamel signs, paint masks and street print into an atlas."""
from pathlib import Path
import random, math, json
import numpy as np
from PIL import Image, ImageFont, ImageDraw, ImageFilter
from scipy.ndimage import zoom
rng=random.Random(363)
prng=np.random.default_rng(174)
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
def columns(x,y,w,h,n,height=2,c=coal):
    for i in range(n):
        dy=0
        while dy<h-height:
            left=x+i*w/n;right=left+w/n-5
            pos=left
            while pos<right-6:
                r=min(right,pos+rng.randint(3,22))
                rule(pos,y+dy,r,y+dy,height,c)
                pos=r+rng.randint(2,4)
            dy+=height+3
shops=[
 ('pharmacy','QUAY PHARMACY','normal','PRESCRIPTIONS  •  SUNDRIES','OPEN 24H'),
 ('grand','GRAND CENTRAL','serif','SINCE 1926','FURNITURE'),
 ('diner','Last Stop Diner','cafe','HOT MEALS','FRESH PIE'),
 ('hotel','MORROW   HOTEL','serif','ROOMS','VACANCY'),
 ('laundry','SUDS & SONS','tilt','DRY CLEANING','COIN WASH'),
 ('radio','COAST  RADIO','strong','MARINE  •  VHF','SALES & SERVICE'),
 ('grocer','EAST END MARKET','slab','FRESH PRODUCE','NO.  219'),
 ('bakery','Cortland  Bread','cafe','PASTRY','FAMILY BAKERY'),
 ('quay','FERRY   OFFICE','normal','NORTH PIER','TICKETS'),
 ('foundry','GULL   IRON   WORKS','strong','EST.  1908','DRY DOCK   4'),
 ('hospital','ST.  IRENE   CLINIC','normal','FIRST AID','WALK IN'),
 ('bank','FEDERAL   TRUST','serif','SAVINGS','&  LOAN'),
 ('cinema','THE    O R P H E U M','slab','PICTURES','7  DAYS'),
 ('club','The  Drift','cafe','LIVE MUSIC','NIGHTLY'),
 ('store','BELL   OUTFITTERS','tilt','WORKWEAR','FIELD GOODS'),
 ('harbor','HARBOR   FREIGHT','strong','DISPATCH','RECEIVING')]
for name,label,font,left,right in shops:
    canvas(name,1280,108)
    col=coal if name in ['radio','cinema','grand','quay','harbor'] else white
    col=gold if name in ['diner','hotel','club'] else col
    text(label,W/2,54,min(792,64*len(label)),84 if font=='cafe' else 66,font,col,0 if font=='cafe' else 11)
    for x,cap in [(119,left),(1161,right)]:
        text(cap,x,54,min(183,len(cap)*16),18,'normal',col,12)
        for y in [28,80]:rule(x-88,y,x+88,y,2,col)
for k in range(6):
    canvas('address'+str(k),195,64,coal)
    frame(3,2,paper,4)
    text(str(126+k*13),98,32,88,36,'code',paper,23)
for i in range(11):
    canvas('depth'+str(i),95,80)
    text(str((i+1)*2),48,40,50 if i<4 else 85,75,'strong')
canvas('ship',1270,281)
text('HESPER',635,140,1188,223,'normal',white,58)
canvas('logistics',768,220)
text('NORDLINE',420,107,615,123,'tilt',white,11)
for i in range(4):rule(8,68+i*23,127-i*12,68+i*23,12,white)
canvas('stripe',126,201,'#372e27')
for i in range(-3,6):
    q=i*85
    d.polygon([(0,q),(126,q-111),(126,q-67),(0,q+44)],'#e2a433')
canvas('elevated',1220,162,'#183c41')
frame(4,3)
mark(81,86,50,paper,'#183c41')
text('MORROW QUAY',537,83,702,87,'normal',paper,25)
rule(939,24,939,138,3)
text('WESTBOUND',1072,50,173,23,'code')
text('TRACK   2',1072,108,178,41,'strong',gold,15)
# Weathered city wayfinding, a family of tide warnings and old broadcasts.
for name,label in [('quaySt','Quay Street'),('gullAve','Gull Avenue'),('jetty','Jetty Road'),('chapel','Chapel St')]:
    canvas(name,520,127,'#125856')
    frame(6,3)
    text(label,260,65,394,67,'normal',white,7)
canvas('stop',310,310)
for r,c in [(153,white),(146,rust)]:
    d.polygon([(155+r*math.cos((i+.5)*math.pi/4),155+r*math.sin((i+.5)*math.pi/4)) for i in range(8)],c)
text('STOP',155,154,217,101,'normal')
canvas('triage',552,336,paper)
frame(8,7,rust)
d.rectangle((23,23,529,99),rust)
text('CIVIL   DEFENCE',276,59,389,44,'code',white,12)
text('FLOOD   ZONE',276,166,454,82,'strong',coal)
text('EVACUATE  TO  HIGH  GROUND',276,266,460,39,'normal',rust)
canvas('evac',650,274,'#b64c26')
frame()
text('EVACUATION',234,86,387,85,'strong')
text('FOLLOW  THE  RAILS',233,194,389,53,'normal')
d.polygon([(477,113),(547,113),(547,65),(623,137),(547,208),(547,161),(477,161)],white)
canvas('caution',572,178,gold)
frame(6,6,coal)
text('QUARANTINE',286,64,489,70,'strong',coal,18)
text('PORT    AUTHORITY    •    KEEP   OUT',286,133,479,25,'code',coal)
canvas('hot',411,140,rust)
frame()
text('KEEP  CLEAR',205,70,339,73,'strong')
canvas('poster',407,596,'#e4b964')
d.rectangle((12,12,395,584),sea)
mark(196,153,99,paper,sea)
text('MORROW',204,328,321,86,'strong',paper)
text('Q U A Y',204,440,317,82,'normal',gold)
text('THE  SEA  IS  CALLING',201,541,302,23,'code',paper)
canvas('safety',395,581,paper)
frame(11,6,coal)
text('SEVERE',198,73,312,71,'strong',rust)
text('WEATHER',198,151,311,65,'strong',rust)
rule(34,210,361,210,5,coal)
text('TUNE TO  87.6',198,264,314,51,'code',coal)
columns(36,314,330,164,2,3)
text('MARINE   BULLETIN     /    09',192,524,314,27,'mono',rust)
canvas('lost',386,517,'#f0e9d7')
text('HAVE YOU SEEN',193,49,339,52,'strong',coal)
text('THIS BOAT?',193,116,329,58,'normal',coal)
d.rectangle((28,166,360,347),'#979787')
d.polygon([(72,298),(204,296),(335,269),(288,320),(104,320)],coal)
rule(195,192,195,302,6,coal)
d.polygon([(201,194),(309,272),(202,287)],paper)
d.polygon([(188,205),(113,285),(186,287)],paper)
text('S/V    ANTHEA',193,393,284,41,'code',coal)
columns(29,435,337,53,1,2)
for i,head in enumerate(['KING TIDE AT DAWN','BRIDGES CLOSED','FERRY STILL MISSING']):
    canvas('press'+str(i),300,445,['#c5bda3','#d8d0bb','#aca79a'][i])
    text('The Quay Post',150,32,265,37,'serif',coal)
    rule(12,59,288,59,3,coal)
    text(head,150,98,272,46,'strong',coal)
    d.rectangle((14,136,182,260),'#76736b')
    for j in range(13):
        a=rng.randint(17,161)
        d.rectangle((a,rng.randint(163,222),a+12,246),'#474846')
    columns(190,137,100,129,1)
    columns(12,271,274,162,3)
for i in range(4):
    canvas('note'+str(i),356,504,['#ede6cf','#d4d8cd','#ead3a3','#d0caaf'][i])
    text(['QUAY  PORT  OFFICE','FREIGHT    MANIFEST','RECEIVED   12.06','TIDE TABLE    /   JUL'][i],178,45,299,31,'code',coal)
    for y in range(89,469,21):
        rule(25,y,330,y,1,'#8d9e9e')
        if rng.random()<.83:
            pts=[(x,y-rng.randint(1,11)) for x in range(30,rng.randrange(56,287),3)]
            d.line(pts,coal,2)
    text(['J. Noel','Unloaded','thank you','Hesper'][i],189,424,197,63,'script','#273846',angle=12)
# Hand painted marks.
for name,txt,col in [
 ('back','GO BACK',paper),('quiet','KEEP QUIET',rust),('flood','HIGH WATER   07/12',paper),
 ('safe','STILL HERE',paper),('bridge','TO THE SHIP',gold),('signal','87.6  FM',gold),
 ('gone','the tide took her',paper),('listen','LISTEN',coal),('alive','WE WERE HERE',rust),
 ('count','3  DAYS LEFT',paper),('notide','NO MORE TIDES',coal)]:
    canvas(name,691,207)
    text(txt,345,100,633,147,'marker' if name!='gone' else 'script',col,2,3)
    for j in range(8):
        x=rng.randint(65,570)
        for y in range(139,65,-1):
            if im.getpixel((x,y))[3]>200:
                rule(x,y,x+2,y+rng.randint(22,81),rng.randint(1,4),col)
                break
for name,col in [('arrow',gold),('whitearrow',paper)]:
    canvas(name,387,181)
    for j in range(5):
        d.line([(24,98+rng.randrange(-5,6)),(123,86),(357,103),(251+rng.randrange(3,27),21)],col,11)
        rule(352,106,243,154+rng.randint(-3,12),9,col)
canvas('rx',289,289,'#163c38')
frame()
d.rectangle((106,44,183,243),white)
d.rectangle((47,104,242,180),white)
canvas('rail',299,307,sea)
text('M',150,132,199,156,'strong')
text('GULL  LINE',149,257,194,32,'code',gold)
for name,txt in [('rooms','HOTEL'),('eat','DINER'),('film','ORPHEUM'),('freq','RADIO')]:
    canvas(name,150,704,'#681e15' if name!='freq' else sea)
    frame(5,4,gold)
    for j,ch in enumerate(txt):
        text(ch,75,32+640*(j+.5)/len(txt),36 if ch=='I' else 79,514/len(txt),'strong',white)
canvas('menu',998,532,'#232723')
frame(10,5,'#947452',5)
text('Last Stop',498,78,376,86,'cafe',paper)
text('ALL  DAY    •    EVERY  DAY',494,154,434,24,'mono',gold,7)
for j,name in enumerate(['Buttermilk pancakes','Eggs and toast','Grilled cheese','Cherry pie','Endless coffee','Bowl of chowder','Home fries','Steak and eggs']):
    x=68+(j//4)*452;y=228+(j%4)*72
    text(name,x+141,y,282,39,'script',paper,2)
    text(['4.95','3.25','3.95','2.50','1.10','4.15','2.75','7.25'][j],x+362,y,73,24,'code')
    rule(x,y+33,x+396,y+33,1,'#655e49')
canvas('cafe',806,526,'#952c22')
frame(14,6,paper)
text('Coffee',403,182,607,226,'cafe',paper,angle=5)
text('SERVED  HOT',403,367,582,62,'strong',gold,21)
text('Refills on us',403,450,316,42,'script',paper)
canvas('casualty',804,234,'#285b5c')
frame()
text('TRIAGE',403,86,552,105,'strong',white,21)
text('ST. IRENE  /  EMERGENCY',402,179,474,29,'code')
canvas('notice',512,636,paper)
d.rectangle((14,14,498,103),rust)
text('EVACUATION',256,58,409,50,'strong')
text('RESIDENTS OF MORROW QUAY',256,135,468,22,'code',coal)
columns(32,176,452,162,2,2)
text('PLEASE DO NOT RETURN',256,385,462,48,'strong',rust)
columns(32,439,452,113,3,2)
text('05 DEC   /   MARITIME AUTHORITY',256,589,399,17,'mono',coal)
canvas('show',428,653,'#271c1d')
frame(10,4,gold)
d.ellipse((66,140,361,435),'#c83e22')
d.polygon([(37,440),(186,202),(226,346),(258,292),(389,441)],'#332322')
text('THE LAST',216,489,321,39,'serif',paper,14)
text('FERRY',216,556,335,71,'slab',gold,24)
text('AT THE ORPHEUM',213,75,337,23,'code')
text('A CORTLAND PICTURE',215,617,279,15,'mono',paper,11)
canvas('horns',482,207,'#57322c')
frame(5,4,paper)
text('FOG SIGNAL',241,71,397,72,'strong',paper,11)
text('PULL   TWICE',242,153,295,35,'code',gold)
canvas('fuse',391,174,'#b1904b')
text('DANGER',196,49,347,70,'strong',coal)
text('HIGH VOLTAGE',196,125,317,41,'code',coal)
for i,name in enumerate(['EAST  WHARF','JUNCTION   7','ST  IRENE','GLASSY  POINT','FERRY   BASIN']):
    canvas('district'+str(i),833,198,'#1e544e')
    frame(8,5)
    text(name,417,99,716,93,'normal',white,12)

for i,(name,main,sub,colour) in enumerate([
    ('dressing','MORROW','STERILE GAUZE',sea),('soap','Foam','BATH SOAP','#528986'),
    ('mint','SALT AIR','MINT DROPS','#484329'),('tonic','VALE','FEVER TONIC','#a14428'),
    ('flour','GULL MILLS','BREAD FLOUR','#823329'),('oats','BAY OATS','ROLLED','#90652d')]):
    canvas(name,134,186,'#d9d8bd')
    frame(4,2,colour,3)
    d.rectangle((10,12,124,63),colour)
    text(main,67,37,93,27,'strong',paper)
    text(sub,67,82,106,15,'normal',colour)
    mark(67,119,19,colour,paper)
    for j in range(4):rule(19,j*5+148,101-j*9,148+j*5,2,colour)
for i,(name,main,col) in enumerate([
    ('prescription','PRESCRIPTIONS','#295850'),('vitamin','VITAMINS','#295850'),
    ('onair','ON AIR','#7a2b1d'),('service','SERVICE','#1f3633'),('cash','TICKETS','#65221d'),
    ('pilot','PILOT CHANNEL','#323b39'),('sector','DRY DOCK  4','#4c4540'),('fresh','FRESH DAILY','#923626')]):
    canvas(name,385,91,col)
    frame(5,2,paper,4)
    text(main,192,46,min(341,36*len(main)),46,'normal',white,9)
for i,(f,n) in enumerate([('94.2','IRENE'),('102.8','TRAM'),('106.4','HESPER')]):
    canvas('tune'+str(i+1),272,114,'#e9dbac')
    text(n,133,28,145,22,'code',coal,5)
    text(f+' FM',133,74,213,49,'marker','#4b3326',angle=-2)

# Navigation chart seen in the radio repair shop and aboard Hesper.
canvas('soundings',1032,687,'#b4cec0')
seaInk='#3b5f58'
def coast(points):
    d.polygon(points,'#dcd2aa',outline=seaInk,width=3)
    for step in range(1,4):
        d.line([(x,y-step*(8+3*math.sin(x*.043))) for x,y in points[1:-1]],fill='#6b9a89',width=1)
coast([(14,683),(14,392),(93,401),(156,376),(224,395),(239,465),(347,464),(369,478),(575,478),(753,478),
    (779,423),(811,422),(855,352),(918,317),(1015,310),(1015,682)])
coast([(44,12),(162,12),(282,59),(320,109),(302,198),(256,230),(138,241),(42,164),(14,77),(14,13)])
coast([(551,87),(623,67),(706,41),(741,96),(726,151),(658,194),(597,158),(550,141)])
for x,y,u,v in [(381,269,124,106),(488,197,202,123),(468,311,153,141),(840,215,117,89)]:
    for j in range(3):
        d.ellipse((x-u-j*5,y-v-j*5,x+u+j*5,y+v+j*5),outline='#699789')
for j in range(193):
    x=rng.randint(59,972);y=rng.randint(49,424)
    text(str(rng.randint(2,38)),x,y,12,9,'normal','#48655d')
for j in range(1,22):rule(52*j,12,52*j,673,1,'#769583')
for j in range(1,15):rule(12,52*j,1017,52*j,1,'#769583')
for x in range(362,749,24):
    rule(x,483,x,550,3,'#9b7956')
for y in range(488,566,15):
    rule(354,y,741,y,3,'#9b7956')
for x,h,w in [(362,37,13),(375,19,38),(493,49,19),(629,39,21),(701,62,13)]:
    d.rectangle((x,483-h,x+w,483),fill='#95785d')
for j in [-1,1]:
    rule(549+j*42,338,549+j*134,323,11,seaInk)
    rule(549+j*133,322,549+j*213,268,11,seaInk)
    rule(546+j*42,338,549+j*133,323,5,paper)
for x,y in [(467,300),(618,337),(681,157),(489,446),(256,215)]:
    for k in [8,14,19]:
        d.ellipse((x-k,y-k,x+k,y+k),outline=rust,width=2)
    d.ellipse((x-4,y-4,x+4,y+4),fill=rust)
d.line([(429,37),(493,244),(544,325),(531,445)],fill=rust,width=3)
for x,y,name,span in [(160,159,'NORTH SPIT',111),(648,111,'GLASSY POINT',143),(559,397,'INLET',69),(287,348,'OUTER  BAR',129),(872,444,'EAST WHARF',137)]:
    text(name,x,y,span,13,'code',coal,7)
text('MORROW QUAY',556,599,415,35,'serif',seaInk,21)
text('SOUNDINGS  IN  FATHOMS   •   REVISED  04  /  69',556,639,421,13,'code',rust,4)
for n in [31,44,65]:d.ellipse((161-n,556-n,161+n,556+n),outline=seaInk,width=2)
for j in range(36):
    a=j*math.pi/18
    u,v=math.cos(a),math.sin(a)
    d.line([(161+u*63,556+v*63),(161+u*(39 if j%3==0 else 56),556+v*(39 if j%3==0 else 56))],width=2,fill=seaInk)
d.polygon([(161,481),(173,556),(161,633),(149,556)],fill=seaInk)
text('N',161,465,14,15,'code',coal)
frame(12,3,seaInk)
for name,msg,fill in [('beacon','GLASSY POINT','#265056'),('mast','SECTOR LIGHT','#3f443d'),('launch','ANTHEA','#1a4a4f'),
    ('dock','LANDING   3','#734232'),('ward','HOSPITAL  →','#1d564c'),('tram','←  GULL  LINE','#284742'),
    ('shipway','TO  PILOT HOUSE','#893623'),('mill','GULL  FOUNDRY','#4e342a'),('bread','CORTLAND','#712818'),
    ('west','WEST YARD','#604537'),('pump','PUMP  HOUSE','#2f4847'),('outer','OUTER  BAR','#234741'),
    ('keeper','GLASSY   POINT','#224441'),('railside','TRACK   2','#585043'),('pier','FERRY  BASIN','#274740')]:
    canvas(name,395,98,fill)
    frame(4,2,paper,5)
    text(msg,198,49,min(349,len(msg)*31),48,'normal',white,9)

# Hoists, grain elevators, the old midway and the last pass out of town.
for key,msg,bg in [
 ('strand','MERCY  PIER','#773325'),('millgate','EAST   MILL','#39494a'),
 ('lift','LIFT   06','#814126'),('yard','SHIP  YARD','#185652'),
 ('clock','HIGH    STREET','#275552'),('parish','ST.   CLAIR','#313533'),
 ('garden','WINDROW  PARK','#274d32'),('shore','WEST   SHORE','#475055'),
 ('cottage','LOST   PROPERTY','#8b4431'),('pay','TICKETS','#8c341b'),
 ('hill','HIGH  PASS','#30584a'),('south','SOUTH  EXIT','#214949')]:
    canvas(key,356,84,bg)
    frame(4,2,paper,3)
    text(msg,178,42,min(309,len(msg)*29),43,'strong',paper,14)
for key,msg in [('port','MORROW   DOCKS'),('grain','NORTH   GRAIN'),('loading','COLD   STORAGE'),
                ('can','MARINE    No. 2'),('rations','SUPPLY   DEPOT')]:
    canvas(key,558,94)
    text(msg,279,46,544,76,'strong',white,23)
canvas('rosette',218,218)
mark(109,108,102,white,sea)
canvas('tideup',236,248,sea)
frame(4,4)
d.polygon([(34,92),(117,21),(202,92),(152,92),(152,159),(84,159),(84,92)],white)
text('HIGH   GROUND',118,205,197,33,'strong',white,12)
canvas('quaypass',344,184,'#286451')
frame(4,2)
text('PASS   CLOSED',173,61,297,58,'strong',paper,9)
rule(22,103,321,103,2)
text('RETURN   TO   TOWN',172,138,267,28,'normal',gold,13)
canvas('listening',378,222,paper)
frame(6,3,coal,3)
text('LOST AT SEA',186,43,322,48,'strong',coal,6)
rule(21,86,350,86,2,coal)
columns(23,99,337,86,4,2)
text('ASK AT THE PIER OFFICE',183,197,254,12,'code',rust)


# Tare markings, dispatch codes and two further shipping lines.
for i,(id,kg) in enumerate([('MQU 370641 2','2460'),('NGL 211358 9','2214'),('CTE 142092 4','2350'),('BYT 631267 0','2120')]):
    canvas('serial'+str(i),195,112)
    text(id,96,16,183,22,'code',paper,1)
    rule(5,36,190,36,2)
    for j,(key,value) in enumerate([('MAX','30480'),('TARE',kg),('CU.M.','33.2')]):
        text(key,37,53+j*21,56,14,'code',paper)
        text(value,145,53+j*21,87,14,'code',paper)
canvas('saltworks',424,89)
text('BRINE',211,45,406,80,'slab',white,35)
canvas('bayfleet',445,92)
mark(46,46,43,paper,sea)
text('BAYTRANS',268,45,331,61,'strong',paper,18)
canvas('cautionbox',132,92,'#e7b041')
frame(3,3,coal,1)
text('CAUTION',66,24,117,26,'strong',coal,2)
text('HIGH CUBE',66,62,116,22,'strong',coal,9)

# The winter garden and the lighthouse museum shared a collection before the flood.
canvas('winter',694,85,'#21544a')
frame(4,2,paper,1)
text('W I N T E R    G A R D E N',347,42,635,46,'serif',paper,3)
canvas('whalebone',366,238,'#133934')
frame(6,2,gold)
text('S U N D A Y',183,43,268,37,'serif',gold,8)
text('THE   MORROW   FIN   WHALE',183,92,308,18,'normal',paper,16)
rule(31,121,335,121,2,gold)
columns(31,139,309,57,2,2,paper)
text('CITY  MARINE  COLLECTION    /    1929',183,213,273,9,'code',gold,9)
for i,name in enumerate(['BEANS','CRESS','BARLEY','FENNEL']):
    canvas('seed'+str(i),134,73,'#d1bb87')
    text(name,67,34,111,44,'marker',coal,i*3,angle=i-2)
canvas('parishclock',346,346,'#e8dab1')
for q in range(3):
    z=3+q*9
    d.ellipse((z,z,345-z,345-z),outline=coal,width=[7,2,2][q])
for i,n in enumerate(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']):
    a=math.pi*i/6.
    x=173+math.sin(a)*115
    y=173-math.cos(a)*115
    text(n,x,y,len(n)*14+7,33,'serif',coal,5,angle=-30*i)
for i in range(60):
    a=math.pi*i/30.
    x,y=math.sin(a),math.cos(a)
    t=137 if i%5==0 else 143
    rule(173+x*t,173-y*t,173+x*150,173-y*150,4 if i%5==0 else 2,coal)
for a,l in [(2.083,88),(.508,124)]:
    rule(173,173,173+l*math.sin(a),173-l*math.cos(a),11,coal)
d.ellipse((163,163,183,183),fill=coal)

# The beam scales were moved from Herring Row to West Shore when the last
# freight trains came in. Both still have the same green enamel nameplate.
canvas('spring',286,286)
d.ellipse((2,2,284,284),'#f9e9bf',outline=coal,width=5)
for i in range(80):
    a=math.pi*i/40
    u=math.sin(a)
    v=-math.cos(a)
    r=107 if i%4==0 else 118
    rule(143+u*r,143+v*r,143+u*133,143+v*133,4 if i%4==0 else 2,coal)
    if i%4==0:
        text(str(i//4),143+u*92,143+v*92,10 if i<40 else 21,16,'normal',coal)
text('HOLLIS',143,104,72,18,'serif',sea)
text('KILOGRAMS',143,184,72,10,'normal',coal,13)
text('No. 412',143,199,40,8,'code',rust)
for i,number in enumerate(['349','514','264','438','115','519']):
    canvas('ticket'+str(i),169,88,'#dfbd86' if i%2==0 else paper)
    frame(5,2,'#92362d',4)
    text('WEST  SHORE',65,22,104,17,'normal',coal,12)
    rule(13,36,117,36,2,rust)
    text('00'+number,65,57,98,28,'code',rust)
    text(number,148,44,55,16,'code',coal,6,90)
    for y in range(1,88,5):rule(124,y,124,y+2,2,coal)
canvas('claim',442,87,'#1b4e4a')
frame(4,3,paper)
text('BAGGAGE   CLAIM',221,43,392,45,'normal',paper,24)
canvas('herring',608,118,'#174457')
frame(5,3)
text('HERRING   ROW',353,58,456,63,'slab',paper,13)
d.polygon([(20,33),(61,58),(20,87)],paper)
d.ellipse((38,37,110,81),paper)
d.ellipse((85,48,96,59),coal)
for i,name in enumerate(['C O D','OYSTERS','HAKE','MUSSELS']):
    canvas('catch'+str(i),158,116,'#222c2b')
    frame(3,2,paper,1)
    text(name,79,32,118,27,'marker',paper,3,2)
    text(['2.45','4.00','1.95','3.50'][i],66,78,92,34,'marker','#f1ca7e',2,5)
    text('/ DZ' if i==1 else '/ LB',131,83,32,14,'marker',paper,1)

# The harbour district issues its own stamped plates. Keep the letters
# legible when oblique and offset the raised enamel from its dark edge.
for i,code in enumerate(['MH 743','UV 056','MX 493','AN 180','GH 834','RN 271',
                         'HP 010','UW 875','MB 964','EP 671','RN 636','ST 507']):
    dark=i%3==0
    mid,edge,panel=('#ddd6ac','#0b1219','#153741') if dark else ('#153433','#8d816d','#e5dcbc')
    canvas('plate'+str(i),211,86,panel)
    frame(2,2,mid,6)
    text('MORROW  QUAY',105,14,86,9,'normal',mid,10)
    text(code,106,50,180,46,'normal',edge,13)
    text(code,105,49,180,46,'normal',mid,13)
    d.rectangle((174,8,199,20),gold if not dark else rust)
    text('84',186,14,13,8,'code',coal if not dark else paper)

# East Reach. Harbour Air Post had its own cancellation mark. The same gull
# and wave are stamped on the envelopes in the forward locker.
def crest(x,y,r,ink,bg):
    d.ellipse((x-r,y-r,x+r,y+r),ink)
    d.ellipse((x-r+5,y-r+5,x+r-5,y+r-5),bg)
    d.ellipse((x-r+9,y-r+9,x+r-9,y+r-9),outline=ink,width=2)
    d.polygon([(x-r*.76,y-r*.31),(x-r*.21,y-r*.27),(x,y-.03*r),
        (x+r*.17,y-r*.26),(x+r*.76,y-r*.33),(x+r*.28,y-r*.13),
        (x,y+r*.136),(x-r*.27,y-r*.13)],ink)
    for j in range(2):
        height=y+r*(.34+j*.183)
        d.line([(x+r*(i/24-1)*.519,height+r*.054*math.sin(i*math.pi/12)) for i in range(49)],ink,max(2,int(r*.071)))

canvas('flyingPost',430,121)
for q in [-1,1]:
    for j in range(4):
        y=22+19*j
        d.polygon([(215+q*44,y),(215+q*(212-21*j),y),(215+q*(195-21*j),y+13),(215+q*44,y+13)],paper)
crest(215,60,58,sea,paper)
canvas('floatID',396,93)
text('M Q – 7 1 5',198,46,379,81,'strong','#252923',6)
canvas('airMail',376,113,'#153f42')
frame(5,3,paper,6)
text('AIR  POST',186,50,320,52,'strong',paper,25)
text('MORROW   QUAY   •   AIR   MAIL',188,90,306,16,'normal',gold,16)
canvas('express',231,111,'#ddbf8c')
frame(3,4,rust,3)
text('EXPRESS',115,42,201,48,'strong',rust,11)
text('N O .    7 1 5',115,83,154,22,'mono',coal)
canvas('manifest',218,293,'#e4d9b9')
text('FLIGHT    RECORD',109,31,182,23,'strong',coal,9)
text('COAST   SERVICE     /    M Q  7 1 5',109,56,179,10,'mono',sea)
for i in range(11):
    y=74+i*18
    rule(11,y,209,y,2,'#998c77')
    if i<9:
        text(['TV','RH','RH','RH','KS','KS','KS','KS','EJ'][i],27,y+10,19,11,'marker',sea)
        text(['GULL','BEACON','STAFF','4 BOXES','FRESH','2 BAGS','MAIL','PILOT','DELAYED'][i],86,y+10,52,11,'marker',rust if i==8 else sea)
        text('1'+str(24+i*3)+'5',152,y+10,34,11,'marker',sea)
for x in [11,44,122,179,209]: rule(x,74,x,254,1,'#948c72')
crest(177,233,25,rust,'#e4d9b9')
text('M. Dobson',67,271,92,16,'script',coal,2,6)
for j,name in enumerate(['ALTITUDE','AIR SPEED','SPEED','OIL']):
    canvas('cockpit'+str(j),128,128,'#151914')
    for i in range(50):
        t=i*2*math.pi/50
        x,y=math.sin(t),-math.cos(t)
        r=49 if i%5==0 else 54
        rule(64+x*59,64+y*59,64+x*r,64+y*r,2 if i%5 else 3,
           '#cf7335' if j==1 and 28<=i<39 or j>=2 and i>40 else paper)
        if i%5==0:
            text(str(i//5 if j==0 else i*4 if j==1 else i*2),64+x*41,64+y*41,8 if not j or i==0 else 16,12,'normal',paper)
    text(name,64,49,39,8,'normal',paper)
    text(['FT','KTS','MPH','PSI'][j],64,83,16,7,'normal',paper)


for i,(number,street) in enumerate([('18','HERON ROW'),('7','ORCHARD LANE'),('61','CABLE ROW')]):
    canvas('home'+str(i),181,116,['#123335','#2c443a','#712b22'][i])
    frame(4,3,paper,16)
    text(number,90,44,62*len(number),57,'serif',paper)
    text(street,90,92,146,14,'normal',paper,14)
    for x in [13,168]:d.ellipse((x-3,52,x+3,58),'#bb9955')
    canvas('letter'+str(i),163,90,['#e6d5ac','#d3d8cd','#efdeb8'][i])
    for x in range(0,170,9):
        for y in [0,87]:rule(x,y,x+6,y,5,sea if x%2 else rust)
    d.rectangle((132,8,155,34),['#275661','#84372a','#265347'][i])
    mark(143,19,7,paper,['#275661','#84372a','#265347'][i])
    d.ellipse((113,14,142,42),outline='#77705a',width=2)
    for j in [0,3,6]:rule(99,24+j,153,24+j,1,'#604c44')
    text(['Tess Dobson','Mr. Arthur Rook','Nell Fisher'][i],71,43,97,16,'marker',coal,1,3)
    text(number+' '+street.title(),79,65,112,14,'script',sea,3,4)
canvas('exchange',268,78,'#e4dab6')
frame(2,2,coal,1)
text('TELEPHONE',134,38,239,44,'normal',coal,12)
canvas('switchboard',172,172)
d.ellipse((0,0,171,171),'#191713',outline='#d4b064',width=4)
for i in range(10):
    a=.39+math.pi*i/6
    x,y=86+62*math.cos(a),86-62*math.sin(a)
    d.ellipse((x-13,y-13,x+13,y+13),paper,outline='#887c56',width=2)
    text(str((i+1)%10),x,y,10,14,'strong',coal)
d.ellipse((49,49,123,123),'#c0a477')
d.ellipse((52,52,120,120),paper,outline=coal,width=2)
text('MORROW',86,72,49,10,'strong',coal,6)
text('EX  715',86,89,53,13,'mono',rust)
text('10 CENTS',86,104,41,7,'normal',coal,15)
# Electric destination scroll and the enamel wings on the transit company’s old buses.
canvas('lineNine',472,90,'#17211d')
text('9',55,46,54,73,'normal',white)
rule(109,6,109,83,3,'#ccc2a1')
text('MERCY   PIER',291,44,305,55,'normal',white,10)
canvas('terminus',150,126,'#1e2522')
text('9',75,61,82,104,'normal',white)
canvas('quayTransit',511,119)
text('MORROW',147,58,235,53,'tilt',paper,5)
text('TRANSIT',411,58,176,53,'tilt',paper,5)
for side in range(3):
    rule(1,8+side*7,492+side*8,8+side*7,3,paper)
    rule(18-side*8,95+side*7,508,95+side*7,3,paper)
mark(295,57,25,paper,sea)
canvas('busFares',239,251,'#e5dac2')
frame(5,4,sea)
text('NOTICE',119,39,191,35,'strong',rust,9)
text('TRAVEL  IS  FREE',119,87,198,31,'strong',coal,6)
text('for all passengers',119,119,192,20,'serif',coal)
text('departing this district',119,146,199,20,'serif',coal)
rule(29,168,210,168,2,sea)
text('ONE  BAG  ONLY',119,202,188,30,'normal',sea,14)
canvas('busStop',248,59,'#751e10')
text('STOP REQUESTED',124,30,222,31,'strong',paper,5)
canvas('runCard',245,341,'#e6dabe')
text('MORROW  TRANSIT',122,32,201,27,'strong',sea,4)
text('CAR  964       RUN  09',122,61,173,16,'mono',rust,9)
for i,name in enumerate(['SOUTH  EXIT','ST. CLAIR','MARKET','EAST  RD','QUAY','DOCKS','MERCY  PIER']):
    y=85+i*23
    rule(12,y,232,y,1,'#776952')
    text(name,66,y+12,88,13,'mono',coal,5)
    text('%d'%(8+i*3),151,y+11,21,14,'marker',sea,4,4)
    text('VU' if i<5 else '—',201,y+11,22,13,'marker',sea,4,-5)
for x in [12,122,179,232]:rule(x,85,x,246,2,'#807659')
rule(12,246,232,246,2,'#807659')
text('By boat',146,268,113,29,'marker',rust,3,6)
text('L. Bell',73,304,109,32,'script',sea,6,8)
canvas('keyhole',122,59,'#172725')
text('LETTERS',61,30,115,29,'normal',paper,14)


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

# Atlas. Copy two rows of edge texels into the gutter for mipmapped signs.
S=4096
out=Image.new('RGBA',(S,S))
# The long fascia plates still carry 63 to 80 texels per metre at this
# size. Give the saved space to documents that can be examined closely.
for key,*_ in shops:
    prints[key]=prints[key].resize((1008,85),Image.Resampling.LANCZOS)
for key in ['back','quiet','flood','safe','bridge','signal','gone','listen','alive','count','notide']:
    prints[key]=prints[key].resize((588,176),Image.Resampling.LANCZOS)
for i in range(5):
    k='district'+str(i)
    prints[k]=prints[k].resize((603,143),Image.Resampling.LANCZOS)
coordinates=layout(prints,S)
items={}
for key,data in sorted(prints.items(),key=lambda pair:-pair[1].height):
    w,h=data.size
    x,y=coordinates[key]
    ar=np.array(data)
    grain=prng.normal(size=(h,w))
    dirt=zoom(prng.normal(size=(max(2,h//14),max(2,w//14))),[h/max(2,h//14),w/max(2,w//14)],order=1)
    ar[:,:,:3]=np.clip(ar[:,:,:3]*(.947+grain[:,:,None]*.018+dirt[:,:,None]*.048),0,255).astype('uint8')
    if key.startswith(('press','note')): ar[:,:,:3]=np.maximum(16,ar[:,:,:3])
    elif not key.startswith('address'):
        ar[:,:,3]=np.where(grain+dirt*1.38>3.88,0,ar[:,:,3])
    ar=np.pad(ar,((2,2),(2,2),(0,0)),mode='edge')
    out.paste(Image.fromarray(ar),(x+gutter-2,y+gutter-2))
    items[key]=[(x+gutter+.5)/S,(y+gutter+.5)/S,(w-1)/S,(h-1)/S]
print(len(items),'prints, coverage',round(sum((im.width+2*gutter)*(im.height+2*gutter) for im in prints.values())/S**2,3))
out.save('public/surface/lettering.webp',quality=86,method=5)
sheet=Image.new('RGB',(S,S),(82,79,75))
sheet.paste(out,(0,0),out)
sheet.resize((1300,1300),Image.Resampling.LANCZOS).save('.work/ref/print.jpg',quality=95)
Path('world/print.js').write_text('// Generated by tools/print.py\nexport default '+json.dumps(items,indent=1)+'\n')
