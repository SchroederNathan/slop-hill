"""Collect web runtime licences and the sources of every processed capture."""
from pathlib import Path
from sources import props,skies,surfaces,extra,rooms
from shutil import copyfile
import json
public=Path('public')
licenses=public/'licenses'
licenses.mkdir(exist_ok=True)
text="""LOW WATER
Morrow Quay / Harbour Office

An original interactive radio drama. All place names, characters, stations
and transmissions are fictional.

Voices
  Anthea            af_sarah
  Irene             am_michael
  Tram operator     bm_george
  Tess              bf_emma
  Arthur            bm_daniel
  Nell              af_heart
  Mae               bf_isabella

Original dialogue synthesized offline with Kokoro-82M and kokoro-onnx.
https://huggingface.co/hexgrad/Kokoro-82M
https://github.com/thewh1teagle/kokoro-onnx

Harbour sound
  Original fog signals, receiver electronics and synthesizer score.
  The humpback calls, breaths, underwater bubbles and reel transport
  are synthetic. The Echo Rock animal and skeleton models are original.
  The Last Ferry is an original silent short with a synthesized piano waltz.
  Additional field recordings and effects adapted from CC0 contributors
  on OpenGameArt. Tremendous thanks to the original recordists.

"""
for k,v in json.load(open('tools/sounds.json')).items():
    text+='  '+v['by']+'\n  https://opengameart.org/content/'+k+'\n'
text+='\n  Additional original sound credits include Fantozzi and transitking.\n'
text+="""
Surface photography, object scans, skies and interior panoramas
  Poly Haven and its contributors. Original assets released under CC0.
  https://polyhaven.com/license

"""
for asset in skies+list(surfaces.values())+props+extra+list(rooms):
    text+='  https://polyhaven.com/a/'+asset+'\n'
text+="""
Type
  Barlow Condensed, Caveat, Space Mono, Libre Baskerville, Lobster,
  Alfa Slab One and Kalam, via Google Fonts. SIL Open Font License.

"""
for license in sorted(licenses.glob('*.txt')):
    if license.stem in ['three','meshoptimizer','exact3']:continue
    text+='  /licenses/'+license.name+'\n'
text+="""
Runtime
  Expo Exact3                       https://github.com/expo/exact3
  Three.js                          https://threejs.org
  meshoptimizer                     https://github.com/zeux/meshoptimizer

"""
for lib,path in [('exact3','.work/exact3/LICENSE'),('three','node_modules/three/LICENSE'),
                 ('meshoptimizer','node_modules/meshoptimizer/LICENSE.md')]:
    copyfile(path,licenses/(lib+'.txt'))
    text+='  /licenses/'+lib+'.txt\n'
(public/'credits.txt').write_text(text)
print('Collected credits and licences for',len(props)+len(extra)+len(surfaces)+len(rooms)+len(skies),'source assets')
