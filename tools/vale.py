"""Edie's entry on the inside of the last paper boat."""
from press import canvas, rule, text, prints
from PIL import Image, ImageFilter
import numpy as np

canvas('vale', 1024, 576, '#fffbec')
for y in [263, 479]:
    rule(94, y, 928, y, 5, '#94979c')
    rule(105, y+6, 904, y+6, 2, '#beb4a7')
text('Kit Vale', 478, 160, 578, 171, 'script', '#222335', angle=3)
text('Nell Vale', 544, 374, 652, 186, 'script', '#1c203b', angle=2)
page = prints['vale'].convert('RGB')
ink = np.array(page, dtype=float)
bleed = np.array(page.filter(ImageFilter.GaussianBlur(8.2)), dtype=float)
r = np.random.default_rng(417)
dust = r.standard_normal((576, 1024, 1))
result = np.clip(ink * .89 + bleed * .11 + (4 + .14*(245-ink))*dust, 0, 255)
Image.fromarray(result.astype(np.uint8)).save('public/surface/vale.webp', quality=92, method=6)
