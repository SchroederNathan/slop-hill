"""Cut the recorded in-engine shots into a short, captioned preview."""
from pathlib import Path
import json
import subprocess
import numpy as np
from PIL import Image, ImageFilter

takes=Path('.work/takes')
out=Path('exports')
out.mkdir(exist_ok=True)
rate=48000
fps=30
span=rate//fps
low=Path('../exact-photo-realism')
bell=Path('.')
file=out/'Morrow-Quay.mp4'
# Every time here is a source frame. Sound leads the cut to the fire
# and continues through the train reel to the end of Nell's sentence.
edits=[
    ('harbour',0,149),('rose',5,135),('wheel',5,115),('coast',0,137),
    ('diner',0,205),('hearth',0,120),('telephone',0,215),('orpheum',0,180),
    ('time',0,123),('clerk',0,168),('creel',0,113),('toller',0,180),
]
title={'harbour':(low,'low-water',421),'telephone':(bell,'the-bell-below',384)}
starts={}
last=0
for name,begin,end in edits:
    starts[name]=last
    last+=end-begin
duration=last/fps
mix=np.zeros((last*span,2),dtype=np.float32)
args=['ffmpeg','-y','-loglevel','warning','-filter_complex_threads','4']
chains=[]
overlays=[]
for index,(name,begin,end) in enumerate(edits):
    video=takes/(name+'.mp4')
    args+=['-threads','2','-i',str(video)]
    cut=f'[{index}:v]trim=start_frame={begin}:end_frame={end},setpts=PTS-STARTPTS,setsar=1,format=yuv420p'
    fade={'harbour':.244,'telephone':.36}
    if name in fade:cut+=',fade=in:st=0:d='+str(fade[name])
    if name in ['hearth','toller']:
        tail=.681 if name=='hearth' else .276
        cut+=f',fade=out:st={(end-begin)/fps-tail}:d={tail}'
    if name in title:
        root,src,width=title[name]
        badge=Image.open(root/'public/type'/(src+'.webp')).convert('RGBA')
        badge=badge.resize((width,round(width*badge.height/badge.width)),Image.Resampling.LANCZOS)
        logo=Image.new('RGBA',(612,480),(0,0,0,0))
        shadow=Image.new('RGBA',logo.size,(0,0,0,0))
        shadow.paste((0,0,0,235),(84,91,84+badge.width,91+badge.height),badge.getchannel('A'))
        for spread in (5,28):
            logo.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(spread)))
        logo.alpha_composite(badge,(84,86))
        label=takes/(name+'-logo.png')
        logo.save(label)
        k=len(edits)+len(overlays)
        overlays.append(str(label))
        cut+=f'[picture{index}];[{k}:v]format=rgba,fade=in:alpha=1:st=.11:d=.41,fade=out:alpha=1:st=2.86:d=.573[logo{index}];[picture{index}][logo{index}]overlay=shortest=1'
    chains.append(cut+f'[v{index}]')
    start=span*starts[name]
    pcm=np.fromfile(takes/(name+'.f32'),dtype='<f4').reshape(-1,2)
    assert len(pcm)>=end*span
    sound=pcm[begin*span:None if name in ['telephone','diner'] else end*span]
    sound=sound[:len(mix)-start]
    time=np.arange(len(sound))/rate
    gain={'diner':1.13,'hearth':.362,'telephone':1.119,'orpheum':.614,
          'coast':.926,'wheel':.764,'clerk':1.06,'toller':1.094}.get(name,1.)
    if name=='telephone':sound=sound[:int(13.141*rate)];time=time[:len(sound)]
    release=.36 if name in ['hearth','toller','telephone','diner'] else .118
    envelope=gain*np.minimum(np.clip(time/.096,0,1),np.clip((len(sound)/rate-time)/release,0,1))
    mix[start:start+len(sound)]+=sound*envelope[:,None]

for logo in overlays:
    args+=['-loop','1','-framerate','30','-i',logo]
def stamp(t):
    ms=round(1000*t)
    return f'00:{ms//60000:02}:{ms//1000%60:02},{ms%1000:03}'

captions=[]
for name,game,track,offset,n in [('diner',low,0,4.,2),('telephone',bell,9,3.8,3)]:
    content=(game/'world/voices.js').read_text().split('export default ')[1].rstrip('\n; ')
    lines=json.loads(content)[track]['captions'][:n]
    for a,b,words in lines:
        t=starts[name]/fps+offset
        captions.append(str(len(captions)+1)+'\n'+stamp(t+a)+' --> '+stamp(t+b)+'\n'+words+'\n')
subs=takes/'preview.srt'
subs.write_text('\n'.join(captions))
mix*=.91/max(.001,np.max(np.abs(mix)))
assert np.isfinite(mix).all()
track=takes/'preview.f32'
mix.tofile(track)
num=len(edits)+len(overlays)
args+=['-f','f32le','-ar',str(rate),'-ac','2','-i',str(track),'-i',str(subs)]
chains.append(''.join(f'[v{i}]' for i in range(len(edits)))+f'concat=n={len(edits)}:v=1:a=0[reel]')
args+=['-filter_complex',';'.join(chains).replace('=.','=0.'),'-map','[reel]','-map',f'{num}:a','-map',f'{num+1}:s',
       '-c:v','libx264','-threads','6','-preset','medium','-crf','17','-pix_fmt','yuv420p','-r',str(fps),
       '-c:a','aac','-b:a','256k','-c:s','mov_text','-metadata:s:s:0','language=eng','-disposition:s:0','0',
       '-metadata','title=Morrow Quay • Low Water & The Bell Below','-movflags','+faststart',str(file)]
print(last,'frames',duration,'seconds',starts,flush=True)
subprocess.run(args,check=True)
probe=subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(file)])
v,a,s=json.loads(probe)['streams']
assert int(v['nb_frames'])==last
assert (v['width'],v['height'])==(1920,1080)
assert a['channels']==2 and s['codec_name']=='mov_text'
assert abs(float(a['duration'])-duration)<.05
print(file,file.stat().st_size,'bytes',v['codec_name'],a['codec_name'],s['codec_name'])
