"""Print an archival contact sheet of the 21 ray-traced train negatives."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFont, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter

source = Path('.work/train')
out = Path('public/studio/west-shore.webp')
width, height = 1152, 512
atlas = Image.new('L', (3*width, 7*height))
rng = np.random.default_rng(417)
nums = ImageFont.truetype(source/'type.ttf', 15)
title = ImageFont.truetype(source/'type.ttf', 13)
last = None
for n in range(21):
    im = Image.open(source/f'frame{n+1:02}.png')
    assert im.width >= width and im.height >= height
    im = im.convert('L').resize((width, height), Image.Resampling.LANCZOS)
    # Develop the high values onto a soft shoulder, leaving a little
    # reflected halation in the rubber bead and round each window edge.
    v = np.asarray(im, dtype='f4')/255.
    if last is not None:
        assert np.abs(v-last).mean() > .043
    last = v
    blur = gaussian_filter(np.maximum(v-.586, 0.), 6)
    y, x = np.mgrid[:height, :width]
    fog = .056*np.exp(-x/52)+.026*np.sin(n*1.34+y*.032)**2
    burn = rng.uniform(.03, .123)*np.exp(-(width-x)/30)
    resp = .057+.828*v**.882+.223*blur+burn+fog
    fine = gaussian_filter(rng.standard_normal(v.shape), .533)*.038
    print_ = Image.fromarray(np.uint8(np.clip(resp+fine, 0., 1.)*255))
    mask = Image.new('L', print_.size)
    d = ImageDraw.Draw(mask)
    d.rounded_rectangle((5, 4, width-6, height-5), 14, 255)
    paper = Image.new('L', print_.size, 4)
    paper.paste(print_, mask=mask.filter(ImageFilter.GaussianBlur(1.25)))
    d = ImageDraw.Draw(paper)
    # A projectionist's splices and an edge stamp, outside the picture.
    d.rectangle((17, height-34, 186, height-7), 32)
    d.text((25, height-17), 'MQ   /   W. SHORE', font=title, fill=218, anchor='lm')
    d.text((178, height-17), f'{n+1:02}', font=nums, fill=225, anchor='rm')
    if n in (0, 20):
        offset = 9 if not n else height-9
        d.line((4, offset-6, width, offset+4), fill=209, width=3)
    for i in range(21):
        a, b = rng.integers(width), rng.integers(height)
        s = int(rng.integers(1, 4))
        d.ellipse([a-s, b-s, a, b], int(rng.choice([8, 227])))
    atlas.paste(paper, ((n%3)*width, (n//3)*height))
atlas.save(out, quality=82, method=6)
sample = Image.open(out).convert('L')
assert np.abs(np.asarray(sample, dtype='f4')-np.asarray(atlas)).mean() < 4.75
atlas.resize((1320, round(7*440/2.25)), Image.Resampling.LANCZOS).save(source/'contact.jpg', quality=94)
print('West Shore', atlas.size, out.stat().st_size, 'bytes')
