"""Bake a mono game bank from the field recordings and Sound effects in kilder/."""
from pathlib import Path
import base64, json, subprocess, tempfile
import numpy as np
from scipy.signal import butter, sosfilt, resample_poly
from imageio_ffmpeg import get_ffmpeg_exe

root = Path(__file__).resolve().parent
ff = get_ffmpeg_exe()
fs = 24000
def read(number, at, length, low=74, high=10100):
    args = [ff, '-v', 'error', '-ss', str(at), '-i', str(root/'kilder'/f'{number}.mp3'),
            '-t', str(length), '-ac', '1', '-ar', str(fs), '-f', 'f32le', '-']
    x = np.frombuffer(subprocess.check_output(args), dtype='<f4')
    return sosfilt(butter(2, [low, high], 'bandpass', fs=fs, output='sos'), x)

def scale(x, target=.1):
    return x * target / np.sqrt(np.mean(x*x))
def fade(x, a, b):
    x = x.copy()
    for y, seconds in [(x,a),(x[::-1],b)]:
        n = min(len(y), round(seconds*fs))
        y[:n] *= np.sin(np.linspace(0,np.pi/2,n))**2
    return x
def loop(x, seconds):
    # Join the overlap inside the recording. The actual loop point sits
    # between adjacent samples of the original waveform.
    n = round(seconds*fs)
    t = np.linspace(0, np.pi/2,n)
    join = x[-n:]*np.cos(t) + x[:n]*np.sin(t)
    return np.r_[x[n:-n],join]

tracks = {}
def add(name, x, overlap=0, attack=.004, release=.054):
    x = loop(x, overlap) if overlap else fade(x, attack, release)
    tracks[name] = (.88*np.tanh(scale(x,.121)/.88), bool(overlap))

add('grove',read(488328, 7, 39, 160, 9950), 2.2)
add('brook',scale(read(584269, 7, 17, 150, 8100)) +
    .49*scale(read(349074, 4, 17, 140, 7400)), 1.15)
add('waves',read(352356, 2.5, 25, 79, 7400), 1.9)
add('engine',read(35499, 10, 7, 42, 1800), .8)
# A lower interval under the short blast adds body on small speakers.
horn = read(398415,.13,1.51,77,3100)
add('horn',resample_poly(horn,3,2)[:39400]+.34*resample_poly(horn,2,1)[:39400],
    attack=.065,release=.39)
for i,at in enumerate([1.115,8.92,27.90]):
    add(f'bleat{i}',read(414342,at,1.06,142,8150),release=.16)
for i,at in enumerate([.082,.797,1.49,2.177]):
    x = read(521588,at,.34,74,6100)
    add(f'gravel{i}',x,attack=.002)
    leaves=read(505833,[3.84,4.4,4.91,5.48][i],.34,210,7000)
    add(f'grass{i}',scale(fade(leaves,.045,.09))+.59*scale(read(521588,at,.34,56,760)))
add('wood',read(707023,0,.23,67,4700),attack=.001,release=.038)
add('split',read(386223,0,.32,90,8000),attack=.0004)
add('cast',read(321490,.127,.63,130,8900),release=.11)
add('splash',read(507092,.42,1.91,100,9800),attack=.054,release=.36)
add('mower',read(431477,5,8,48,6900),.78)
add('bark',read(277058,0,.389,100,9100),attack=.002,release=.038)
add('parcel',read('parcel',0,1.12),attack=.001)
# Leave the shrill flock at the end out of the two isolated gull calls.
add('gull0',read('gulls',.19,1.07,470,7100),attack=.12,release=.22)
add('gull1',read('gulls',3.32,1.25,470,7100),attack=.12,release=.21)
add('sail',read('sail',.08,1.18,130,8300),attack=.04,release=.13)
add('bow',read('bow',3.89,.98,180,9400),attack=.1,release=.14)
# Pad both sides. The loop stays continuous with or without an MP3 decoder
# compensating its initial delay. Never play into the next clip.
clips, parts, total = {}, [], 0
pad = round(fs*.12)
for name,(x,cyclic) in tracks.items():
    clips[name] = [total+pad,len(x)]
    padded = np.pad(x,pad,mode='wrap' if cyclic else 'constant')
    parts.append(fade(padded,.043,.043))
    total += len(padded)
with tempfile.TemporaryDirectory() as folder:
    dest = Path(folder)/'bank.mp3'
    subprocess.run([ff,'-v','error','-f','f32le','-ar',str(fs),'-ac','1','-i','-',
                    '-c:a','libmp3lame','-b:a','64k','-write_xing','1',str(dest)],
                   input=np.concatenate(parts).astype('<f4').tobytes(),check=True)
    bank = dict(rate=fs, frames=total, clips=clips, mp3=base64.b64encode(dest.read_bytes()).decode())
    print(len(clips), 'clips,',round(total/fs,1),'s,',dest.stat().st_size,'bytes')
    (root.parent/'src'/'lyd.json').write_text(json.dumps(bank,separators=(',',':'))+'\n',encoding='utf8')
