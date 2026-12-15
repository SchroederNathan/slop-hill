"""Handwritten parish register in strips for the inner folds of the boats."""
from press import Image, canvas, text, rule, prints
import random

names = ['June Lai', 'Agnes Sharp', 'Nico Ward', 'Lenora Bell', 'Ruth Wexler',
         'Marta Soler', 'Mae Dobson', 'Jo Kerr', 'Amos Shaw', 'Faye Hall']
first = 'Alma Bette Cecil Dan Etta Finn Gem Helen Ida Jean Ken Luc Mae Noah Nell Oscar Paul Ruth Saul Tom Will Zoë'.split()
last = 'Alvi Bell Crane Dias Ellis Fang Grey Hall Janes Kerr Leung Morin Orr Petty Quinn Roy Singh Tan Vale Webb Wu'.split()
pool = [f+' '+l for f in first for l in last if f+' '+l not in names]
r = random.Random(287426)
r.shuffle(pool)
names += pool[:400-len(names)]
assert len(set(names)) == 400
r.shuffle(names)
canvas('inner',2560,1280,'#fbf0dd')
for i,name in enumerate(names):
    x = i%20*128
    y = i//20*64
    rule(x+7,y+51,x+121,y+51,1,'#939a99')
    text(name,x+64,y+31,min(111,len(name)*r.uniform(9.2,11.84)),r.randint(26,35),
         'script' if r.random()<.793 else 'marker',r.choice(['#313045','#393643','#272628','#343857']),angle=r.randint(-5,5))
prints['inner'].convert('RGB').save('public/surface/folds.webp',quality=87,method=6)
