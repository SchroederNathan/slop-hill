"""Frame geometry and separate destinations for the two trailer compositions."""
import os
from pathlib import Path

square = os.getenv('SQUARE') == '1'
master_width = 2160 if square else 3840
width = int(os.getenv('W',master_width))
height = width if square else width*9//20
fps = 30
full = width == master_width
web_width = min(width,1080 if square else 1920)
web_height = web_width if square else web_width*9//20

prefix = 'slop-hill-square' if square else 'slop-hill'
plates = Path(f'.work/{prefix}-{fps}-{width}')
mix = Path(f'.work/slop-hill-{fps}-mix')
out = Path('exports') if full else plates
if square and full:
    out = out/'SLOP-HILL-1x1'
movie = out/(f'SLOP-HILL-1x1-{width}.mp4' if square else 'SLOP-HILL.mp4')
share = out/(f'SLOP-HILL-1x1-{web_width}.mp4' if square and full else 'trailer.mp4')
