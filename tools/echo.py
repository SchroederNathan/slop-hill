"""Screen prints, scientific plates and engraved legends for Echo Rock."""
from press import canvas, frame, text, rule
from math import sin, pi
import random

chalk='#efe9cf'
night='#102a37'
kelp='#113e43'
ink='#332d24'
copper='#e09343'
russet='#a2452d'
mist='#799c9b'

def flukes(d,x,y,s,fg):
    pts=[(0,-12),(10,-18),(24,-26),(37,-28),(59,-25),(72,-27),
         (62,-12),(38,-2),(12,6),(8,14),(7,28)]
    loop=pts+[(-u,v) for (u,v) in pts[::-1]]
    d.polygon([(x+u*s,y+v*s) for u,v in loop],fg)
    for j in range(3):
        d.line([(x+i*1.5*s,y+(16+j*8+1.54*sin(i*.38))*s) for i in range(-45,46)],fg,max(1,round(2.76*s)))

def cetacean(d,x,y,length):
    points=[(0,0),(32,-10),(49,-13),(78,-22),(104,-29),(157,-30),(202,-27),(239,-18),(263,-14),
            (278,-23),(274,-9),(310,-1),(345,3),(368,3),(397,-4),(425,1),(398,6),(361,10),(316,12),
            (242,19),(199,27),(128,31),(76,27),(43,19),(18,11)]
    def at(p):return (round(x+p[0]*length/425),round(y+p[1]*length/425))
    def draw(points,colour,width):d.line([at(p) for p in points],colour,width)
    d.polygon([at(p) for p in points],night)
    jaw=[(2,1),(44,4),(86,3),(91,1),(123,-1)]
    draw(jaw,mist,2)
    for i in range(1,9):draw([(17+8*i,6),(58+i*5,17-i),(97+i*6,25-i)],mist,1)
    d.polygon([at(p) for p in [(104,12),(129,17),(154,47),(192,65),(165,63),(145,51),(113,29)]],night)
    draw([(109,13),(118,19),(127,26),(149,54),(181,63)],mist,2)
    a,b=at((129,0))
    d.ellipse((a-2,b-2,a+2,b+2),chalk)

def echo():
    d=canvas('echoGate',548,129,kelp)
    frame(4,3,chalk,7)
    flukes(d,94,58,.968,chalk)
    text('ECHO   ROCK',351,49,313,49,'strong',chalk,18)
    text('FIELD  STATION     /     WEST  SPAN',352,93,312,14,'normal',chalk,18)
    d=canvas('echoSurvey',846,104,night)
    flukes(d,83,47,.823,copper)
    text('NORTH   CHANNEL    CETACEAN    SURVEY',496,53,647,46,'normal',chalk,8)
    for x in [13,833]:
        for y in [12,92]:d.ellipse((x-3,y-3,x+3,y+3),mist)
    d=canvas('echoDocks',342,89,ink)
    frame(5,2,copper,4)
    text('LISTENING   GALLERY',171,45,317,43,'normal',chalk,8)
    d=canvas('echoWhale',688,374,'#dfd5b8')
    frame(7,2,kelp)
    text('Megaptera novaeangliae',246,42,425,43,'serif',kelp)
    text('08     /     17',583,38,120,18,'code',russet)
    rule(24,75,663,75,2,kelp)
    cetacean(d,52,157,572)
    for name,a,b,x,y,w in [('tubercles',93,141,91,101,63),('dorsal fin',425,123,422,97,82),
                             ('peduncle',489,171,509,221,76),('throat grooves',133,182,92,244,116),
                             ('pectoral fin',259,211,358,246,94)]:
        rule(a,b,x,y+(-9 if y>b else 9),1,russet)
        text(name,x,y,w,15,'serif',ink)
    rule(24,271,663,271,1,ink)
    text('HUMPBACK  WHALE',147,311,233,27,'normal',kelp,5)
    text('BALEEN     /     FAMILY  BALAENOPTERIDAE',150,342,237,11,'normal',ink,5)
    text('13.7 m',496,308,71,19,'code',ink)
    for j in range(28):rule(338+j*11,329,338+j*11,338 if j%5 else 344,2,ink)
    rule(338,329,646,329,2,ink)
    d=canvas('echoReel',352,109,'#e6dcb8')
    text('TAPE   08',79,32,109,23,'code',russet)
    text('North Bank   /   April 6',177,73,315,38,'script',night,angle=2)
    for j in range(3):rule(165,18+j*7,318,18+j*7,2,night if j==0 else mist)
    d=canvas('echoLine',496,66,ink)
    text('M  -  4',54,32,74,24,'code',copper)
    text('FIELD    PLAYBACK    UNIT',296,33,351,27,'normal',chalk,18)
    d=canvas('echoTape',400,172,'#dddabc')
    frame(4,2,ink,2)
    text('T R A C E     /     A - 0 8',131,22,217,13,'code',ink)
    text('12.5 cm/s',341,22,86,13,'mono',russet)
    r=random.Random(8092)
    for i in range(37):rule(20+i*10,39,20+i*10,141,1,mist)
    for i in range(10):rule(20,40+i*11,380,40+i*11,1,mist)
    for j in range(362):
        a=(j%72)/72
        b=sin(a*pi)**2
        reach=b*(27+r.random()*13)
        y=round(95-12*sin(j*.06))
        rule(20+j,y-reach,20+j,y+reach,1,ink if j<216 else russet)
    text('C. ROWE     0530  HRS',277,153,201,10,'mono',night,6)
    for i,name in enumerate(['LOW','MID','HIGH']):
        d=canvas('echoKey'+str(i),144,55,night)
        text(name,72,27,89 if i<2 else 106,28,'normal',chalk,14)
    d=canvas('echoBell',197,62,russet)
    text('NO   ENTRY',99,31,163,29,'strong',chalk,6)
    d=canvas('echoDial',162,162)
    d.ellipse((1,1,160,160),'#ede5be',outline=ink,width=6)
    for j in range(25):
        a=pi*(j/24*1.41-.718)
        x,y=sin(a),-sin(a+pi/2)
        k=50 if j%4==0 else 58
        rule(81+k*x,81+k*y,81+68*x,81+68*y,3,ink if j<20 else russet)
    text('VU',81,65,45,21,'strong',ink,7)
    text('dB',81,93,22,14,'normal',ink)
    text('M 4',81,128,33,11,'code',russet)
    # Alternate the cream and green field forms used during the watch.
    for i,(head,foot,n) in enumerate([
       ('IDENTIFICATION','White comma','17-D'),('ECHO ROCK','North bank','6 / IV'),
       ('TAIL CATALOGUE','St. Clair','07-B'),('WATCH LOG','Two voices','08-A')]):
        bg=['#ebdbb5','#bdcbbe','#dccba5','#dfd9bf'][i]
        d=canvas('echoForm'+str(i),134,187,bg)
        rule(9,9,125,9,3,kelp)
        text(head,67,24,113,14,'normal',ink,9)
        rule(9,36,125,36,2,kelp)
        if not i%2:
            flukes(d,67,65,.751,kelp)
            if i==0:
                d.ellipse((89,50,94,56),chalk)
                d.polygon([(89,52),(93,54),(86,60)],chalk)
            else:
                rule(21,50,32,54,2,chalk)
                rule(25,49,36,53,2,chalk)
        else:
            for j in range(5):rule(13,49+10*j,120,49+10*j,1,mist)
            for j in range(11):rule(14+10*j,48,14+10*j,89,1,mist)
            for j in range(5):
                y=[80,56,68,80,56][j]
                a=15+21*j
                d.line([(a+k,y+sin(k*.3+.013*j)*3+r.random()*1.5) for k in range(17)],ink,2)
        text(foot,66,112,119,22,'script',night,angle=3)
        rule(9,133,124,133,1,ink)
        text('C  ROWE',39,146,54,9,'code',kelp)
        text(n,101,145,35,11,'mono',russet)
        text('NORTH CHANNEL  /  SURVEY',67,167,111,9,'normal',ink,7)
        rule(9,178,125,178,2,kelp)
