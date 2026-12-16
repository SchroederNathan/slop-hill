"""Decode every frame and AAC sample in both editions of the trailer."""
import hashlib
import json
import re
from pathlib import Path
import subprocess as sp
import numpy as np

from trailer_format import (square, width, height, fps, out, movie, share,
                            web_width, web_height)

cuts = json.loads(Path('tools/trailer-cut.json').read_text())
count = 900
assert cuts[-1]['end']==count and len(cuts)==14
starts = [0] + [c['end'] for c in cuts[:-1]]
silences = []
for start,cut in zip(starts,cuts):
    if 'quiet' in cut:
        silences.append(((cut['end']-cut['quiet'])/fps,cut['end']/fps))
    if 'lead' in cut:
        silences.append((start/fps,(start+cut['lead'])/fps))
assert len(silences)==3
times = {cut['scene']:start/fps for start,cut in zip(starts,cuts)}
# Count the staged cast at every exposure, including the complete first
# 20 seconds. No extra figure may appear in the background of a new take.
figures = json.loads(sp.check_output(['node','--input-type=module','-e', '''
import {shots} from './tools/trailer-scenes.mjs'
import {readFileSync} from 'node:fs'
const cast=[]
let at=0
for(const {scene,end} of JSON.parse(readFileSync('tools/trailer-cut.json'))){
  const n=end-at
  for(let i=0;i<n;i++){
    const actors=shots[scene].actors?.((i+.5)/30,(i+.5)/n)??[]
    for(const a of actors)cast.push([at+i,a.kind])
  }
  at=end
}
console.log(JSON.stringify(cast))
''']))
assert figures==[[i,'Toller'] for i in range(601,617)]+[[i,'Clerk'] for i in range(782,797)]


def decode(path, w, h, master):
    def probe(*fields):
        info = sp.check_output(['ffprobe','-v','error','-of','json',*fields,str(path)])
        return json.loads(info)

    with path.open('rb') as f:
        head = f.read(128*1024)
        assert b'moov' in head and head.index(b'moov')<head.index(b'mdat')
    info = probe('-show_streams','-show_format')
    assert info['format']['tags']['title']=='SLOP HILL'
    assert float(info['format']['duration'])==30
    streams = info['streams']
    assert [s['codec_type'] for s in streams] == ['video','audio']+(['subtitle'] if master else [])
    v,a = streams[:2]
    assert (v['width'],v['height'])==(w,h)
    if square:
        assert w==h and v['sample_aspect_ratio']==v['display_aspect_ratio']=='1:1'
    assert v['pix_fmt']=='yuv420p' and v['color_range']=='tv'
    assert all(v[k]=='bt709' for k in ['color_space','color_transfer','color_primaries'])
    assert int(v['nb_frames'])==count and v['avg_frame_rate']==v['r_frame_rate']=='30/1'
    assert v['codec_name']=='h264' and a['codec_name']=='aac'
    assert float(v['duration'])==30 and abs(float(a['duration'])-30)<.002
    assert a['channels']==2 and a['sample_rate']=='48000'
    if master:
        sub = streams[2]
        assert sub['codec_name']=='mov_text' and sub['tags']['language']=='eng'
        assert sub['disposition']['forced']==sub['disposition']['default']==0
    else:
        assert path.stat().st_size<=25*1024*1024
    # A seek never needs more than two seconds of picture before the target.
    frames=probe('-select_streams','v:0','-show_packets','-show_entries','packet=flags,pts_time')['packets']
    stamps = np.sort([float(f['pts_time']) for f in frames])
    keys = [float(f['pts_time']) for f in frames if 'K' in f['flags']]
    assert np.max(np.abs(stamps-np.arange(count)/fps))<1e-5
    assert keys[0]==0 and np.max(np.diff(keys+[30]))<=2.00001

    if square:
        assert all(min(abs(t-start/fps) for t in keys)<1e-5 for start in starts)

    # Check the decoded, compressed pictures too. Even the quiet intervals
    # have moving water or shadows underneath them.
    args = ['ffmpeg','-hide_banner','-nostdin','-xerror','-threads','4','-i',str(path)]
    cols,rows = (272,272) if square else (400,180)
    raw = sp.check_output(args+['-v','error','-an','-vf',f'scale={cols}:{rows}:flags=area',
                                '-pix_fmt','rgb24','-f','rawvideo','pipe:1'])
    frame = np.frombuffer(raw,np.uint8).reshape(count,rows,cols,3)
    luma = frame.mean(axis=(1,2,3))
    assert luma[0]<1 and luma[-1]<5, (path,'lifted blacks',luma[0],luma[-1])
    fingerprints = {hashlib.sha256(image).digest() for image in frame}
    assert len(fingerprints)==count, (path,'repeated picture',len(fingerprints))
    for start,cut in zip(starts,cuts):
        n, name = cut['end'], cut['scene']
        assert min(luma[max(start,4):min(n,count-16)])>3, (name,'missing picture')
        assert max(luma[start:n])>14, (name,'dark picture')
        travel = np.abs(frame[start+2].astype(float)-frame[n-4]).mean()
        assert travel>1.35, (name,'frozen shot')
    for a,b in silences[:2]:
        stop = round(a*fps)
        # The power goes out as the sound cuts.
        assert luma[stop+4]<.7*luma[stop-4], (a,b,'lights did not fail')
    for scene,delay in [('square',.43),('caller',.305)]:
        at=round(fps*(times[scene]+delay))
        assert luma[at+3]>luma[at-3]+1, (scene,'missed first lamp pulse')
        assert luma[at+22]>luma[at+16]+1, (scene,'missed second lamp pulse')

    sound = sp.run(args+['-vn','-af','ebur128=peak=true','-f','f32le','pipe:1'],
                   capture_output=True, check=True)
    stats = sound.stderr.decode().rsplit('Summary:',1)[-1]
    loud = float(stats.split('I:')[1].split()[0])
    peak = float(stats.split('Peak:')[1].split()[0])
    assert -16.5<=loud<=-14.5 and peak<-.85, (loud,peak)
    samples = np.frombuffer(sound.stdout,'<f4').reshape(-1,2)
    assert abs(len(samples)-30*48000)<1024 and np.isfinite(samples).all()
    def window(start, stop):
        return samples[round(48000*start):round(48000*stop)]

    def rms(start, stop):
        return np.sqrt(np.mean(window(start, stop)**2))

    # Leave two AAC packets either side of each cut for filter ringing.
    for start,stop in silences:
        assert stop-start>.18
        assert np.max(np.abs(window(start+.044,stop-.044)))<.003
        assert rms(start-.17,start)>.01 and rms(stop,stop+.39)>.01
    # The distant knock and the one in the theatre come from opposite
    # sides. Also check dynamics when the phone is heard on a mono speaker.
    for at,side in [(4.287,1),(7.35,0)]:
        w=window(at,at+.046)
        power=np.mean(w*w,axis=0)
        assert power[side]>1.35*power[1-side], (at,power)
    def mono(start, stop):
        return np.std(window(start,stop).mean(axis=1))
    assert mono(26.09,26.44)>3*mono(25.72,26.062)
    assert mono(23.937,24.228)>2*mono(23.64,23.87)
    assert mono(.47,.79)>1.55*mono(.09,.38)
    assert np.std(samples[:,0]-samples[:,1])>.018
    print(f'{path}  {len(frame)} frames   {loud} LUFS   {peak} dBTP   {path.stat().st_size/1e6:.2f} MB',flush=True)
    return frame


original=decode(movie,width,height,True)
online=decode(share,web_width,web_height,False)
error = np.array([np.abs(a.astype('int16')-b).mean() for a,b in zip(original,online)])
print('Average and worst frame error (8-bit levels)', error.mean().round(2),error.max().round(2))
assert error.mean()<3 and error.max()<5
srt=movie.with_suffix('.srt').read_text()
vtt=(out/'trailer.vtt').read_text()
assert srt.count('-->')==16 and vtt.startswith('WEBVTT')
embedded=sp.check_output(['ffmpeg','-loglevel','error','-i',str(movie),
                          '-map','0:s:0','-f','srt','-']).decode()
assert embedded.strip()==srt.strip()
assert re.sub(r'(\d\d),(\d\d\d)',r'\1.\2',srt)==vtt.split('\n\n',1)[1]

# Every caption describes sound. None of the old dialogue survives, and
# captions clear at each of the three sound cuts.
end=0
for i,block in enumerate(vtt.strip().split('\n\n')[1:],1):
    number, timing, text=block.splitlines()
    assert int(number)==i and re.fullmatch(r'\[[^\[\]]+\]',text), block
    a,b=(float(t.removeprefix('00:00:')) for t in timing.split(' --> '))
    assert end<=a<b<=30 and b-a>=.6
    assert all(a>=hi-.001 or b<=lo+.001 for lo,hi in silences), timing
    end=b
