"""Local brands and supply labels that appear on the waterfront."""
from press import canvas,rule,frame,text,mark,white

# A paper label covers just over half a bottle's circumference. The edges
# and supplier's marks turn into view as the bottle rotates on a shelf.
def labels():
    blocks={}
    for i,(title,product,font,bg,fg,accent) in enumerate([
      ('Solace','TOMATO SAUCE','cafe','#d3b77e','#752019','#93140d'),
      ('Orchard','APPLE CIDER','slab','#f1db9a','#37432a','#9c3820'),
      ('GLASSY','GINGER  ALE','tilt','#18473c','#eddbb3','#eaae4e'),
      ('IRIS','TONIC WATER','serif','#f6e6c8','#334c53','#ad6832'),
      ('Wren','BROWN  ALE','cafe','#752916','#e6d39c','#d4a955'),
      ('QUARRY','SPARKLING','normal','#b1d0bf','#182628','#315565'),
      ('ST. IRENE','DISPENSARY','normal','#dfd5b9','#231f18','#9e392c'),
      ('WEXLER','DARKROOM','strong','#e1be81','#2a211e','#8f2111'),
    ]):
        key='wrap'+str(i)
        d=canvas(key,236,90,bg)
        blocks[key]=(16+i%4*252,817+i//4*103)
        frame(3,2,accent,5)
        if i<6:
            frame(7,1,accent,3)
            for x in [32,204]:
                mark(x,38,13,accent,bg)
                rule(x-12,61,x+12,61,2,accent)
                rule(x-7,65,x+7,65,1,accent)
            text(title,118,37,126,36,font,fg,0,3 if i%2==0 else 0)
            text(product,118,69,121,12,'normal',fg,17)
        else:
            d.rectangle((6,6,229,29),accent)
            text(product,119,18,118,13,'normal',white,21)
            text(title,118,48,162,28,font,fg,16)
            text('MORROW   QUAY',118,74,115,10,'code',fg)
    return blocks

