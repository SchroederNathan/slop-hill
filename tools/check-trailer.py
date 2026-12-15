"""Decode every frame and AAC sample in both editions of the trailer."""
import json
import os
import re
from pathlib import Path
import subprocess as sp
import numpy as np

width = int(os.getenv('W','3840'))
directory = Path('exports' if width == 3840 else '.work/trailer-'+str(width))
cuts = json.loads(Path('tools/trailer-cut.json').read_text())
assert cuts[-1]['end']==720


def decode(path, size, master):
    def probe(*fields):
        info = sp.check_output(['ffprobe','-v','error','-of','json',*fields,str(path)])
        return json.loads(info)

    with path.open('rb') as f:
        head = f.read(128*1024)
        assert b'moov' in head and head.index(b'moov')<head.index(b'mdat')
    streams = probe('-show_streams')['streams']
    assert [s['codec_type'] for s in streams] == ['video','audio']+(['subtitle'] if master else [])
    v,a = streams[:2]
    assert v['width']==size and v['height']==size*9//20
    assert v['pix_fmt']=='yuv420p' and v['color_range']=='tv'
    assert all(v[k]=='bt709' for k in ['color_space','color_transfer','color_primaries'])
    assert int(v['nb_frames'])==720 and v['avg_frame_rate']=='24/1'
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
    assert np.max(np.abs(stamps-np.arange(720)/24))<1e-5
    assert keys[0]==0 and np.max(np.diff(keys+[30]))<=2.00001

    # Independent decode checks for both cuts to black and the return to
    # picture. Downsample here to compare composition across resolutions.
    args = ['ffmpeg','-hide_banner','-nostdin','-xerror','-threads','4','-i',str(path)]
    raw = sp.check_output(args+['-v','error','-an','-vf','scale=400:180:flags=area',
                                '-pix_fmt','rgb24','-f','rawvideo','pipe:1'])
    frame = np.frombuffer(raw,np.uint8).reshape(720,180,400,3)
    luma = frame.mean(axis=(1,2,3))
    start = 0
    for cut in cuts:
        n = cut['end']
        name = cut['scene']
        if name=='black':
            assert max(luma[start:n]) < 6, (name, start, luma[start:n])
        else:
            assert min(luma[max(start,3):min(n,709)])>6, (name,'missing picture')
            assert max(luma[start:n])>14, (name,'dark picture')
            travel = np.abs(frame[start+3].astype(float)-frame[n-5]).mean()
            assert travel>1.35, (name,'frozen shot')
        start=n

    sound = sp.run(args+['-vn','-af','ebur128=peak=true','-f','f32le','pipe:1'],
                   capture_output=True, check=True)
    stats = sound.stderr.decode().rsplit('Summary:',1)[-1]
    loud = float(stats.split('I:')[1].split()[0])
    peak = float(stats.split('Peak:')[1].split()[0])
    assert -16.5<=loud<=-14.5 and peak<-.85, (loud,peak)
    samples = np.frombuffer(sound.stdout,'<f4').reshape(-1,2)
    assert abs(len(samples)-30*48000)<1024 and np.isfinite(samples).all()
    for start,stop in [(10.59,10.73),(23.81,23.9)]:
        assert np.max(np.abs(samples[round(48000*start):round(48000*stop)]))<.003
    assert np.std(samples[:,0]-samples[:,1])>.018
    print(f'{path}  {len(frame)} frames   {loud} LUFS   {peak} dBTP   {path.stat().st_size/1e6:.2f} MB',flush=True)
    return frame


original=decode(directory/'The-Bell-Below.mp4',width,True)
online=decode(directory/'trailer.mp4',min(1920,width),False)
error = np.array([np.abs(a.astype('int16')-b).mean() for a,b in zip(original,online)])
print('Average and worst frame error (8-bit levels)', error.mean().round(2),error.max().round(2))
assert error.mean()<3 and error.max()<5
srt=(directory/'The-Bell-Below.srt').read_text()
vtt=(directory/'trailer.vtt').read_text()
assert srt.count('-->')==12 and vtt.startswith('WEBVTT')
assert re.sub(r'(\d\d),(\d\d\d)',r'\1.\2',srt)==vtt.split('\n\n',1)[1]
