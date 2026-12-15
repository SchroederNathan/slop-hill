"""Build botanical cutouts from photographed leaves with branches, stems and variation."""
from sources import Path,json
from PIL import Image
from meadow import meadow
from ivy import build as climber
from canopy import foliage

work=Path('.work/salvage')
out=Path('public/salvage')
base=len(json.load(open(work/'layers.json')))
for k in range(4):
    foliage(base+k)
for style in range(3):
    index=base+4+style
    im,n=meadow(style)
    im.save(out/(str(index)+'.webp'),quality=91,method=5)
    n.save(out/(str(index)+'-n.webp'),quality=91,method=5)
climber()
sheet=Image.new('RGB',(4*256,2*256),(78,75,69))
for i in range(base,base+7):
    image=Image.open(out/(str(i)+'.webp')).resize((256,256))
    sheet.paste(image,((i-base)%4*256,(i-base)//4*256),image)
Path('.work/ref').mkdir(exist_ok=True)
sheet.save('.work/ref/leaf-atlas.jpg',quality=90)
