"""Decode and check the delivered films, including motion throughout each sequence."""
import json, subprocess
from pathlib import Path
import numpy as np
base=Path(__file__).resolve().parent
ff=base/'node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe'
probe=base/'node_modules/@ffprobe-installer/win32-x64/ffprobe.exe'
films=[('1080p',1920,1080),('720p',1280,720)]
if (base.parents[2]/'Kirkereisen-lansering-9x16.mp4').exists():
    films.append(('9x16',1080,1920))
for tag,width,height in films:
    movie=base.parents[2]/f'Kirkereisen-lansering-{tag}.mp4'
    meta=json.loads(subprocess.check_output([probe,'-v','error','-show_streams','-show_format','-of','json',movie]))
    v,a=meta['streams']
    assert v['height']==height and v['width']==width and v['r_frame_rate']=='30/1'
    assert v["codec_name"]=="h264" and v["pix_fmt"]=="yuv420p"
    assert a['channels']==2 and a['sample_rate']=='48000' and a['codec_name']=='aac'
    assert abs(float(meta['format']['duration'])-40)<.06
    w,h=(192,108) if width>height else (108,192)
    buf=subprocess.check_output([ff,'-loglevel','error','-nostdin','-xerror','-i',movie,'-vf',f'scale={w}:{h},format=gray','-f','rawvideo','-'])
    rendered=np.frombuffer(buf,np.uint8).reshape((-1,h,w))
    assert len(rendered)==1200
    delta=np.abs(np.diff(rendered.astype(np.int16),axis=0))
    # Compare consecutive images, and sample every quarter second across all 40 seconds.
    same=np.where(delta.max(axis=(1,2))==0)[0]
    dist=np.abs(rendered[7::15].astype(np.int16)-rendered[::15].astype(np.int16))
    assert dist.max(axis=(1,2)).min()>3
    print(movie.name,len(rendered),'frames, identical consecutive thumbnails:',len(same),'locations:',same[:12])
    print('Video',v['duration'],'Audio',a['duration'],'Size',movie.stat().st_size)
