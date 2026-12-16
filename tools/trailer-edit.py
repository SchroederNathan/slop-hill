"""Cut the RGB plates, timed score and soft captions into two H.264 editions."""
import hashlib
import json
from pathlib import Path
from shutil import copyfile
import subprocess as sp
import sys
import numpy as np
from PIL import Image, ImageChops, ImageFilter

from trailer_format import (square, width, height, fps, plates, mix, out, movie,
                            share, full, web_width, web_height)

out.mkdir(parents=True,exist_ok=True)
cuts = json.loads(Path('tools/trailer-cut.json').read_text())
assert cuts[-1]['end'] == 30*fps
framing = json.loads(Path('tools/trailer-square.json').read_text()) if square else {}
# Start each new square shot with a clean seek point, even after a blackout.
seek = ['-force_key_frames',','.join(f"{c['end']/fps:.8f}" for c in cuts[:-1])] if square else []
sar = ',setsar=1' if square else ''
ffmpeg = ['ffmpeg','-nostdin','-y','-loglevel','error']
print_grade = "curves=r='0/0.005 0.045/0.033 0.117/0.085 0.267/0.222 0.525/0.528 0.777/0.83 1/0.998':g='0/0.009 0.045/0.046 0.117/0.114 0.267/0.261 0.525/0.552 0.777/0.819 1/0.992':b='0/0.014 0.045/0.048 0.117/0.12 0.267/0.273 0.525/0.533 0.777/0.78 1/0.96'"
# Separate exposure curves for backlit fog. Preserve the lower end of
# the range in the interiors and close portraits. Name the takes so that
# changing a cut length never moves a grade onto the following shot.
def contrast(names, knots):
    ranges = []
    at = 0
    for cut in cuts:
        if cut['scene'] in names:
            ranges.append(f"between(n,{at},{cut['end']-1})")
        at = cut['end']
    assert len(ranges) == len(names)
    return "curves=all='"+knots+"':enable='"+"+".join(ranges)+"'"


grade = ','.join([
    contrast({'square','garden','ship','vigil','caller'},
             '0/0 .064/.045 .172/.113 .271/.215 .381/.37 .53/.567 .742/.758 1/1'),
    contrast({'wheel'},
             '0/0 .07/.029 .154/.067 .234/.131 .367/.335 .48/.505 .71/.738 1/1'),
    contrast({'yard','span'},
             '0/0 .07/.058 .186/.146 .344/.355 .578/.61 .75/.777 1/1'),
    print_grade,
])
tag = ',setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709'
space = ['-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv']
info = ['-metadata','title=SLOP HILL','-metadata','comment=In-engine trailer • Morrow Quay',
        '-metadata:s:a:0','language=eng','-movflags','+faststart']
size = f'{width}x{height}'
frame_length = 3*width*height


def smooth(a,b,t):
    u = np.clip((t-a)/(b-a),0,1)
    return u*u*(3-2*u)


class Title:
    """Reveal the distressed title through low, drifting sea mist."""
    def __init__(self):
        self.word = Image.open('public/type/slop-hill.webp').convert('RGBA')
        rng = np.random.default_rng(417)
        mist = np.zeros((height//2,width//2),dtype='float32')
        for step in (4,8,16,32,64):
            field = rng.normal(size=(step,step)).astype('float32')
            mist += np.array(Image.fromarray(field).resize((width//2,height//2), Image.Resampling.BICUBIC))/step**.51
        self.mist = mist
        y,x = np.mgrid[-1:1:complex(height//2),-1:1:complex(width//2)]
        vignette = 1-.26*x**2-.217*y**2
        self.shade = Image.fromarray(np.uint8(255*vignette)).resize((width,height)).convert('RGB')
        self.tint = [round(np.clip((v-5)*k,0,255)) for k in (.296,.379,.397) for v in range(256)]

    def plate(self, frame, n, count):
        # Hold on the moving sea in silence before the first bell strike.
        lead = cuts[-1]['lead']
        t = (n+.5-lead)/fps
        u = (n+.5)/count
        image = ImageChops.multiply(frame.point(self.tint),self.shade)
        # On a square screen the two lines occupy half the frame height.
        # Leave the edges clear even at the end of the push in.
        push = 1-np.exp(-max(0,t)*5)
        w = round(width*(.638+.028*u+.005*push if square else .357+.019*u+.003*push))
        h = round(w*self.word.height/self.word.width)
        mark = self.word.resize((w,h),Image.Resampling.LANCZOS)
        x,y = (width-w)//2, int(height*.506-h*.5)
        stencil = mark.getchannel('A')
        mask = np.roll(self.mist,round(.009*t*width),axis=1)
        opacity = smooth(-.089,.36,t+.139*mask)*(.917+.066*np.clip(mask,-1,1))
        visibility = Image.fromarray(np.uint8(opacity*255)).resize(image.size, Image.Resampling.BICUBIC)
        stencil = ImageChops.multiply(stencil,visibility.crop((x,y,x+w,y+h)))
        # Light scatters from the bright edge of the type back into the fog.
        layer = Image.new('L',image.size)
        layer.paste(stencil,(x,y))
        haze = layer.resize((width//4,height//4)).filter(ImageFilter.GaussianBlur(width*.0028))
        image.paste((183,179,148),mask=haze.point(lambda v:v*(.06+.15*np.exp(-6*max(0,t)))).resize(image.size))
        image.paste(mark.convert('RGB'),(x,y),stencil)
        # Keep detail in the water until the final frame.
        fader = (.43+.57*smooth(-.33,.16,t))*smooth(count+.9,count-18,n)
        return image.point(lambda v: v*float(fader))


def source(name):
    return ffmpeg+['-threads','3','-i',str(plates/(name+'.mkv')),'-an','-pix_fmt','rgb24']


def title_card(pipe, count):
    title = Title()
    with sp.Popen(source('coast')+['-f','rawvideo','pipe:1'],stdout=sp.PIPE) as sea:
        for n in range(count):
            raw = sea.stdout.read(frame_length)
            assert len(raw)==frame_length
            frame = Image.frombytes('RGB',(width,height),raw)
            image = title.plate(frame,n,count)
            if n==20:
                image.save(plates/'title.png')
            pipe.write(image.tobytes())
        assert not sea.stdout.read(1) and sea.wait()==0


def check(path, w, h):
    probe = json.loads(sp.check_output(['ffprobe','-loglevel','error','-show_streams','-show_format',
                                       '-of','json',str(path)]))
    v,a = probe['streams'][:2]
    assert v['codec_name']=='h264' and v['pix_fmt']=='yuv420p' and v['color_space']=='bt709'
    assert (v['width'],v['height'],v['avg_frame_rate'])==(w,h,f'{fps}/1')
    assert int(v['nb_frames'])==30*fps and float(v['duration'])==30
    assert a['codec_name']=='aac' and a['channels']==2 and a['sample_rate']=='48000'
    assert abs(float(a['duration'])-30)<.002 and float(probe['format']['duration'])==30
    print(path, w, h, v['nb_frames'], 'frames,',round(path.stat().st_size/1e6,2),'MB',flush=True)


def optional_captions(path):
    # The MP4 muxer can turn the first subtitle track back on after
    # -disposition:s:0 0. Clear only its track_enabled bit in tkhd.
    with path.open('r+b') as file:
        def box(kind, start, end):
            while start+8<=end:
                file.seek(start)
                length = int.from_bytes(file.read(4),'big')
                assert 8<=length<=end-start
                if file.read(4)==kind:
                    yield start+8,start+length
                start += length

        moov, = box(b'moov',0,path.stat().st_size)
        selected = []
        for track in box(b'trak',*moov):
            media, = box(b'mdia',*track)
            handler, = box(b'hdlr',*media)
            file.seek(handler[0]+8)
            if file.read(4) in (b'sbtl', b'subt', b'text'):
                header, = box(b'tkhd',*track)
                selected.append(header[0]+3)
        flag, = selected
        file.seek(flag)
        status = file.read(1)[0]
        file.seek(flag)
        file.write(bytes([status & ~1]))


def verify_capture():
    # A lossless plate is only reusable with its matching lens, preset and
    # frame count. A previous take cannot silently enter the Native master.
    hashes = set()
    sources = set()
    start = 0
    for cut in cuts:
        scene = cut['scene']
        log = json.loads((plates/(scene+'.json')).read_text())
        recipe, gpu = log['recipe'], log['settings']
        n = cut['end']-start
        assert (recipe['cut'],recipe['frames'],recipe['fps']) == (cut,n,fps)
        assert recipe.get('framing') == framing.get(scene), scene
        assert (recipe['width'],recipe['height']) == (width,height)
        assert len(log['images']) == n
        hashes.update(log['images'])
        sources.add(recipe['source'])
        assert (gpu['width'],gpu['height'],gpu['scale']) == (width,height,1)
        assert gpu['fp'] and gpu['textures']=='full' and gpu['aa'] and gpu['bloom']>0
        assert gpu['shadows']==gpu['detail']==gpu['reflection']==3
        assert gpu['rays']==gpu['water']==gpu['bounce']==1 and gpu['ao']==4
        assert recipe['native']['quality']=='native' and recipe['native']['targetFps']=='off'
        if full:
            assert recipe['samples']==48 and recipe['exact']==Path('exact.rev').read_text().strip()
        with (plates/(scene+'.mkv')).open('rb') as f:
            assert hashlib.file_digest(f,'sha256').hexdigest()==log['sha256'], scene
        start=cut['end']
    assert len(hashes)==30*fps and len(sources)==1
    print('Verified',len(hashes),'different exposures from one camera build',flush=True)


def edit():
    verify_capture()
    # Decode only one plate at a time. Passing raw RGB frames discards the
    # millisecond container timestamps, keeping all cuts at exact frame offsets.
    temp = movie.with_suffix('.partial.mp4')
    # Convert full-range RGB to video range once. Putting fade before
    # scale implicitly negotiates limited YUV and lifts black twice.
    convert = 'scale=in_range=full:out_range=tv:out_color_matrix=bt709:flags=lanczos+accurate_rnd'
    args = ffmpeg+['-f','rawvideo','-framerate',str(fps),'-pix_fmt','rgb24','-video_size',size,'-i','pipe:0',
                   '-i',str(mix/'master.wav'),'-i',str(mix/'trailer.srt'),
                   '-map','0:v:0','-map','1:a:0','-map','2:s:0','-filter_threads','4',
                   '-vf','format=gbrp16le,'+grade+','+convert+',format=yuv420p'+sar+tag+',fade=in:s=0:n=7',
                   *seek,'-c:v','libx264','-preset','slow' if full else 'fast','-crf','14.5','-x264-params','aq-mode=3:aq-strength=0.85',
                   '-threads','7','-g',str(2*fps),'-profile:v','high',*space,
                   '-c:a','aac','-ar','48000','-b:a','320k','-c:s','mov_text',
                   '-metadata:s:s:0','language=eng','-disposition:s:0','0',*info,str(temp)]
    with sp.Popen(args,stdin=sp.PIPE,bufsize=0) as enc:
        at = 0
        for segment in cuts:
            name,end = segment['scene'],segment['end']
            print(f'{at:3d}  {name:10s} {(end-at)/fps:.3f} s',flush=True)
            if name=='coast':
                title_card(enc.stdin,end-at)
            else:
                sp.run(source(name)+['-f','rawvideo','pipe:1'],stdout=enc.stdin,check=True)
            at = end
        enc.stdin.close()
        assert enc.wait()==0
    optional_captions(temp)
    check(temp,width,height)
    temp.replace(movie)
    copyfile(mix/'trailer.srt',movie.with_suffix('.srt'))


def web():
    # A fast-start encode with two-second seek points and external WebVTT.
    w,h = web_width,web_height
    temp = share.with_suffix('.partial.mp4')
    for bitrate in ([5850,5400,4720] if square else [5400,4720,4120]):
        args = ffmpeg+['-threads','4','-i',str(movie),'-i',str(mix/'master.wav'),'-map','0:v:0','-map','1:a:0',
                       '-vf',f'scale={w}:{h}:flags=lanczos+accurate_rnd'+sar+tag,'-pix_fmt','yuv420p',
                       *seek,'-c:v','libx264','-threads','7','-g',str(2*fps),'-profile:v','high',
                       '-preset','slow','-crf','16','-x264-params','aq-mode=3:aq-strength=0.86','-maxrate',f'{bitrate}k','-bufsize',f'{bitrate*2}k',
                       *space,'-c:a','aac','-ar','48000','-b:a','224k',*info,str(temp)]
        sp.run(args, check=True)
        check(temp,w,h)
        if temp.stat().st_size < 24*1024*1024:
            break
    assert temp.stat().st_size < 24*1024*1024
    temp.replace(share)
    copyfile(mix/'trailer.vtt',out/'trailer.vtt')


def square_cover(still):
    # Centre the type over the wet street. Keep the phone and the dial's
    # reflection at the very bottom clear, even in a small thumbnail.
    word = Image.open('public/type/slop-hill.webp').convert('RGBA')
    w = round(.416*width)
    h = round(w*word.height/word.width)
    position = ((width-w)//2, round(.587*height))
    mark = word.resize((w,h),Image.Resampling.LANCZOS)
    mask = Image.new('L',still.size)
    mask.paste(mark.getchannel('A'),position)
    soft = mask.resize((width//4,height//4),Image.Resampling.LANCZOS)
    cover = still.copy()
    for radius,colour,strength in [(.009,(3,7,8),1.9),(.002,(208,186,142),.082)]:
        light = soft.filter(ImageFilter.GaussianBlur(width*radius))
        light = light.resize(still.size,Image.Resampling.BICUBIC)
        cover.paste(colour,mask=light.point(lambda v: min(172,v*strength)))
    cover.paste(mark,position,mark)
    return cover.resize((web_width,web_height),Image.Resampling.LANCZOS)


def assets():
    # The lit call box on the second pulse leaves room for the title.
    assert cuts[0]['scene']=='square'
    if square and (plates/'square.mkv').is_file():
        # Take RGB straight from the camera before H.264 chroma subsampling.
        # Frame 37 and frame 0 have the same grade within this opening take.
        still_source = source('square')+['-vf',"select='eq(n,37)',format=gbrp16le,"+grade]
    else:
        still_source = ffmpeg+['-ss',str(37/fps),'-i',str(movie),'-pix_fmt','rgb24']
    data = sp.check_output(still_source+['-frames:v','1','-f','rawvideo','pipe:1'])
    still = Image.frombytes('RGB',(width,height),data)
    if square:
        square_cover(still).save(out/'SLOP-HILL-1x1-cover.png',optimize=True)
        return
    poster = out/'poster.webp'
    still.thumbnail((2880,1296),Image.Resampling.LANCZOS)
    still.save(poster,quality=91,method=6)
    if 'site' in sys.argv:
        assert width==3840, 'Publish only from the full-width master'
        check(movie,width,height)
        check(out/'trailer.mp4',1920,864)
        dest = Path('public')
        (dest/'trailer').mkdir(exist_ok=True)
        copyfile(poster,dest/'trailer/poster.webp')
        for name in ['trailer.mp4','trailer.vtt']:
            copyfile(out/name,dest/name)
        hashes={}
        for name,file in [('hd',out/'trailer.mp4'),('native',movie)]:
            with file.open('rb') as f:
                hashes[name]=hashlib.file_digest(f,'sha256').hexdigest()
        Path('tools/trailer-hashes.json').write_text(json.dumps(hashes,indent=2)+'\n')


if __name__=='__main__':
    if square and 'site' in sys.argv:
        sys.exit('The square trailer is exported separately. Omit site for SQUARE=1.')
    if not set(sys.argv[1:]).intersection({'web','assets'}):
        edit()
    if not set(sys.argv[1:]).intersection({'master','assets'}):
        web()
    if 'master' not in sys.argv:
        assets()
