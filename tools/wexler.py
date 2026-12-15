"""Photographs, instruments and type for the shop and parish survey markers."""
from math import cos,sin,pi
from PIL import Image,ImageOps
from press import text,rule,canvas,frame,prints,paper,white,rust,gold,coal,sea

amber='#d4a65b'
black='#18191c'
cream='#f6ebd3'
wine='#921a19'
blue='#183839'

def iris(d,x,y,r,c,b):
    d.ellipse((x-r,y-r,x+r,y+r),fill=c)
    for j in range(8):
        def p(k,s):
            t=k*pi/4
            return (x+s*r*cos(t),y+s*r*sin(t))
        d.line([p(j,1),p(j+1.874,.468)],fill=b,width=max(2,int(r*.042)))
    d.regular_polygon((x,y,.471*r),8,fill=b)

def studio():
    titles=['Exchange Square','Quay Street','Mercy Pier','No. 4',
            'North wall','St. Clair','Morrow Quay','Flight 715']
    for k,s in zip(['39','40','41','42','gulls','steeple','bow','plane'],titles):
        image=Image.open('public/studio/print-'+k+'.webp').convert('RGB')
        w=496 if k=='42' else 306 if k.isnumeric() else 258
        h=round(w*9/16)
        d=canvas('proof'+k,w+18,h+39,cream)
        prints['proof'+k].paste(image.resize((w,h),Image.Resampling.LANCZOS),(9,9))
        text(s,w*.5+9,h+23,len(s)*9,18,'script',coal,angle=-1)
    for i,(label,power) in enumerate([('EXCHANGE   SQ.','1'),('GULL   LINE','2'),('GLASSY   PT.','1.35')]):
        d=canvas('eye'+str(i),273,153,black)
        frame(4,3,amber,12)
        iris(d,56,69,35,amber,black)
        text('WEXLER',57,121,74,13,'serif',amber)
        text('Nº   0'+str(i+1),173,34,124,23,'serif',amber,4)
        text(label,177,76,132,22,'normal',cream,7)
        rule(108,99,244,99,2,amber)
        text(power+' ×',176,121,60,19,'mono',amber)
    d=canvas('darkroom',468,146,wine)
    frame(6,3,cream)
    text('DARKROOM',232,58,408,66,'strong',cream,16)
    text('K E E P    D O O R    C L O S E D',234,114,307,18,'normal',cream)
    d=canvas('wexler',691,184,blue)
    frame(7,3,amber,8)
    iris(d,92,91,57,amber,blue)
    text('Wexler',392,71,368,92,'cafe',cream)
    text('P O R T R A I T S     •     F I L M     •     P R I N T S',404,142,413,24,'normal',amber)
    d=canvas('hour',351,441,amber)
    frame(9,6,blue)
    text('ONE HOUR',173,65,301,64,'strong',blue)
    d.rectangle((10,113,341,183),fill=blue)
    text('DEVELOPING',177,149,286,46,'normal',white,9)
    iris(d,174,280,76,wine,amber)
    text('Leave your film here',171,389,286,43,'script',blue,angle=4)
    d=canvas('lenses',337,452,blue)
    frame(8,3,paper,22)
    text('A portrait',158,83,250,63,'serif',white,angle=5)
    text('to send',192,169,216,63,'serif',white,angle=5)
    text('home',177,259,248,92,'cafe',amber,angle=6)
    rule(21,331,315,331,3,amber)
    text('S I X    P R I N T S',172,363,217,22,'normal',paper)
    text('$ 1 . 5 0',169,407,133,32,'serif',paper)
    d=canvas('filmcarton',176,119,'#eba939')
    d.rectangle((0,11,175,42),fill=wine)
    text('F  I  N  C  H',70,26,109,22,'strong',white)
    text('135',51,73,78,42,'strong',blue)
    text('P A N',131,65,62,21,'tilt',wine)
    text('36 EXP.',131,91,59,14,'normal',blue)
    d=canvas('glassine',192,139,cream)
    frame(3,2,blue,2)
    text('WEXLER   PHOTO',94,21,162,22,'normal',wine)
    for i in range(4):rule(13,58+i*18,176,58+i*18,1,blue)
    text('Please keep these.',92,74,142,25,'script',blue,angle=6)
    text('R.W.',141,105,42,14,'script',blue,angle=-2)
    for i,s in enumerate(['DEVELOPER','STOP  BATH','FIXER','WASH']):
        d=canvas('chem'+str(i),196,91,[wine,blue,coal,sea][i])
        frame(2,2,cream,3)
        text(str(i+1),31,46,26,56,'strong',white)
        text(s,116,45,118,26,'normal',cream,4)
    d=canvas('stoptime',256,256,black)
    for i in range(60):
        a=(i-15)*pi/30
        x,y=cos(a),sin(a)
        r=102 if i%5==0 else 113
        rule(128+121*x,128+121*y,128+r*x,128+r*y,3 if r==102 else 2,cream)
        if i%5==0:text(str(i or 60),128+86*x,128+86*y,18 if i==5 else 31,21,'code',cream)
    text('FINCH',128,164,74,15,'normal',amber,21)
