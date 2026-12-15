"""Collect web runtime licences and the sources of every processed capture."""
from pathlib import Path
from sources import props,skies,surfaces,extra,rooms
from shutil import copyfile
import json
public=Path('public')
licenses=public/'licenses'
licenses.mkdir(exist_ok=True)
text="""THE BELL BELOW
Morrow Quay / Night Exchange

An original ghost story set in the harbour of Low Water. The people,
stations and transmissions of Morrow Quay are fictional.

The Clerk, Creel, Toller and Kit Vale were sculpted, skinned and animated
for this game. The animal at Echo Rock and its skeleton are original.
The Orpheum shows West Shore, an original silent evacuation film.

Voices
  Nell Vale        af_nicole with af_heart
  Edie Vale        af_sarah with af_kore
  West Shore       am_michael
  Landing Three    bf_lily
  Heron Row        bf_emma
  Orchard Lane     bm_daniel
  Cable Row        af_jessica
  Flight 715       bf_isabella

Original dialogue synthesized offline with Kokoro-82M and kokoro-onnx.
https://huggingface.co/hexgrad/Kokoro-82M
https://github.com/thewh1teagle/kokoro-onnx

Harbour sound
  Original fog signals, receiver electronics and synthesizer score.
  The voices of the three creatures, breathing, impacts, humpback
  calls, underwater bubbles and projector transport are synthetic.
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
  Cormorant Garamond, Barlow Condensed, Caveat, Space Mono, Libre
  Baskerville, Lobster, Alfa Slab One and Kalam, via Google Fonts.
  SIL Open Font License.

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
