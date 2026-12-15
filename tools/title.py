"""The parish printer's impression, salt bitten and running at the foot."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates, maximum_filter1d

width, height = 1890, 1430
face = ImageFont.truetype(Path('.work/type')/'CormorantGaramond[wght].ttf', 617)
mask = Image.new('L', (width, height))


def set_line(copy, weight, spacing, y, w, h):
    face.set_variation_by_axes([weight])
    layer = Image.new('L', (3900, 1024))
    draw = ImageDraw.Draw(layer)
    x = 50
    for letter in copy:
        draw.text((int(x), 90), letter, 255, face)
        x += face.getlength(letter)+spacing
    letters = layer.crop(layer.getbbox())
    mask.paste(letters.resize((w, h), Image.Resampling.LANCZOS), ((width-w)//2, y))


set_line('SLOP', 670, 36, 39, 1788, 599)
set_line('HILL', 637, 62, 771, 1792, 569)
# A length of twisted line dips between the terminals of the exchange.
d = ImageDraw.Draw(mask)
for side in [-1, 1]:
    def xy(x, y):
        return width//2 + side*x, y

    for wire in (-1, 1):
        curve = [xy(x, int(711-36*(x/897)**2+wire*(7+.011*x))) for x in range(42, 901, 6)]
        d.line(curve, 214 if wire == 1 else 166, width=5 if wire == 1 else 3)
    d.polygon([xy(18, 710), xy(45, 692), xy(65, 711), xy(45, 730)], 236)
    d.line([xy(98, 695), xy(99, 723)], 194, width=6)
    d.line([xy(109, 694), xy(110, 722)], 194, width=5)


def oxide(name):
    sheet = Image.open('public/surface/'+name+'.webp').convert('L')
    return np.array(sheet.resize(mask.size), dtype=np.float32)/255


r = np.random.default_rng(41777)
y, x = np.mgrid[:height, :width].astype(np.float32)
letter = np.array(mask, dtype=np.float32)/255
paper = oxide('grime')
iron = oxide('iron')
fibre = oxide('noise')
fine = r.standard_normal(x.shape, dtype=np.float32)
warp = gaussian_filter(fine, 2)*6
a = map_coordinates(letter, [y+2.1*warp+1.71*fine, x+1.46*fine+5.03*(iron-.5)+1.9*warp], order=1)
a = .92*a+.08*letter
worn = .59*iron+.41*paper+.19*(fibre-.5)+.091*fine
a *= np.clip(3.84*(worn-.097)+.139, .047, 1)
# The damp register was stood on end, giving ink a vertical capillary trail.
wet = gaussian_filter(r.random(width), 2.04)
wet = np.clip((wet-.48)*5, 0, 1)
height_at = y-.6-np.square(wet)[None, :]*r.uniform(17, 74, size=(1, width))
ink = map_coordinates(letter, [height_at, x+.64*fine], order=1)
ink = maximum_filter1d(ink, 25, axis=0)
blots = ink*np.clip(wet[None, :]**2*1.76, 0, 1)*np.clip(.05+iron+.131*fine, 0, 1)
a = np.maximum(a, .71*blots*np.clip((y-871)/397, 0, 1))
a *= np.clip(.97+.116*fine-.227*(fibre-.5), .24, 1.)
bloom = np.clip((y-901)*.0023, 0, 1)*(.37+.52*paper)
tint = np.array([238, 231, 206])[None, None, :]-bloom[:, :, None]*np.array([21, 46, 66])
tint += (16*(iron-.42)+6*fine)[:, :, None]
rgba = np.concatenate([tint, np.round(a[:, :, None]*15)*17], axis=2)
title = Image.fromarray(np.clip(rgba, 0, 255).astype('uint8'))
title.thumbnail((1450, 1100), Image.Resampling.LANCZOS)
title.putalpha(title.getchannel('A').point(lambda n: min(255, round(n/17)*17)))
title.save('public/type/slop-hill.webp', method=6, quality=93)
sample = Image.new('RGB', title.size, '#111413')
sample.paste(title, (0, 0), title)
sample.thumbnail((588, 512))
Path('.work/ref').mkdir(exist_ok=True, parents=True)
sample.save('.work/ref/title.jpg', quality=96)
print(title.size)
