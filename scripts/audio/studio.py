"""固定采样率、乐器音高、空间响应及导出参数。所有合成都在离线制作时完成。"""
from functools import lru_cache
from io import BytesIO
import math
import re
import subprocess
from zipfile import ZipFile

import imageio_ffmpeg
import numpy as np
from scipy import signal
import soundfile as sf

from sources import RAW, WORK, OUTPUT, SOURCES

RATE = 32000
FF = imageio_ffmpeg.get_ffmpeg_exe()
KIT = {'kick': 'BDrum', 'skin': 'Conga', 'bell': 'BellTree', 'anvil': 'Anvil',
       'timp': 'Timpani', 'gong': 'gongHit', 'cym': 'cymbal', 'swell': 'susCymb'}
BANK = {}
for filename in SOURCES:
    family = filename.split('-')[0]
    if family not in ('harp', 'violin', 'spic', 'pizz', 'horn', 'cello', 'flute', 'bass', 'glock'):
        continue
    name, octave = re.search(r'_([A-G]#?)([0-9])[_\.]', filename).groups()
    # VSCO 的竖琴以 C4 为中央 C，其他分组以 C3 为中央 C。
    midi = 12 * (int(octave) + (1 if family == 'harp' else 2)) + 'C D EF G A B'.index(name[0]) + int('#' in name)
    BANK.setdefault(family, {})[midi] = filename


def seconds(s):
    return round(s * RATE)


def time(s):
    return np.arange(seconds(s)) / RATE


def peak(x):
    return max(1e-7, np.max(np.abs(x)))


def rms(x):
    return max(1e-7, np.mean(x*x)**.5)


def taper(x, attack=.004, end=.03):
    x = x.copy()
    for tail, length in [(False, attack), (True, end)]:
        n = min(len(x), seconds(length))
        if n:
            view = x[::-1] if tail else x
            curve = np.sin(np.linspace(0, math.pi/2, n))**2
            view[:n] *= curve if x.ndim == 1 else curve[:, None]
    return x


def band(x, low=42, high=12500):
    return signal.sosfilt(signal.butter(2, [low, high], btype='bandpass', fs=RATE, output='sos'), x)


def pitch(x, speed):
    return np.interp(np.arange(0, len(x), speed), np.arange(len(x)), x)


@lru_cache(maxsize=1)
def effect_archives():
    # 试听包导出只用混音和编码函数。首次读取音效采样时才扫描原始压缩包。
    archives = {}
    for archive in SOURCES:
        if not archive.endswith('.zip'):
            continue
        with ZipFile(RAW / archive) as z:
            for name in z.namelist():
                if name.endswith('.ogg'):
                    archives[name.split('/')[-1][:-4]] = archive
    return archives


@lru_cache(None)
def read(name):
    if name.startswith('park_'):
        # 取稳定的一个片段，丢弃截断的末帧。
        data, sr = sf.read(RAW/name, frames=48000*38, always_2d=True)
    elif name.endswith('.wav'):
        data, sr = sf.read(RAW/name, always_2d=True)
    else:
        with ZipFile(RAW / effect_archives()[name]) as z:
            data, sr = sf.read(BytesIO(z.read(next(k for k in z.namelist() if k.endswith('/'+name+'.ogg')))), always_2d=True)
    x = signal.resample_poly(data.mean(axis=1), RATE, sr)
    x = band(x)
    if not name.startswith('park_'):
        x = x[max(0, np.argmax(abs(x) > peak(x)*.029)-seconds(.009)):]
    return x / peak(x)


@lru_cache(maxsize=220)
def instrument(family, key):
    if family in KIT:
        return pitch(read(next(k for k in SOURCES if k.startswith(KIT[family]))), 2**(key/12))
    if family == 'guitar':
        # 拨弦音头、木质共鸣与逐渐消失的高次谐波。
        t = time(3)
        f = 2*np.pi*440*2**((key-69)/12)
        x = sum(np.sin(t*f*i*(1+.00004*i*i)) * np.sin(.19*np.pi*i)
                * np.exp(-t*(1.3+.42*i)) / i**.93 for i in range(1, 14))
        return taper(band(x, 75, 6400), .002)
    if family == 'voices':
        t = time(4)
        f = 440*2**((key-69)/12)
        x = np.zeros(len(t))
        # 无词合唱的元音共振峰，微小音高差模拟声部。
        for shift in [-.004, .001, .005]:
            phase = 2*np.pi*f*t*(1+shift) + .23*np.sin(2*np.pi*(4.9+shift*60)*t)
            for h in range(1, min(32, int(4600/f))):
                envelope = sum(g*np.exp(-((h*f-c)/w)**2) for c,w,g in [(470,160,1),(920,190,.6),(2700,230,.28)])
                x += np.sin(h*phase) * (envelope+.14)/h**.8
        return x/peak(x)
    root = min(BANK[family], key=lambda n: abs(n-key))
    x = pitch(read(BANK[family][root]), 2**((key-root+(.08 if family=='harp' else 0))/12))
    return x / max(peak(x)*.55, rms(x[:seconds(.7)])*4)


def note(family, key, duration):
    x = instrument(family, key)[:seconds(duration)]
    if family in ('horn','violin','cello','bass','flute','voices'):
        return taper(x, min(.09, duration*.22), min(.25,duration*.33))
    return taper(x, .001, min(.11,duration*.35))


def mix(buf, at, wave, gain, pan=0):
    i = max(0, seconds(at))
    n = min(len(buf)-i,len(wave))
    if n <= 0:
        return
    if buf.ndim == 1:
        buf[i:i+n] += wave[:n]*gain
    else:
        for channel, side in [(0,-1),(1,1)]:
            buf[i:i+n,channel] += wave[:n]*(gain * math.sqrt(1+side*pan))


def master(track, level=.104, room=.26, loop=False):
    # 以小教堂的早期反射与漫反射尾音连接各声部，循环时将尾音卷回开头。
    out = track.copy()
    rng = np.random.default_rng(1409)
    t = time(2.25)
    dry = track.mean(axis=1)
    for channel in range(2):
        ir = band(rng.normal(size=len(t)), 140, 5600) * np.exp(-t*3.25)
        ir[:seconds(.038)] = 0
        ir /= np.linalg.norm(ir)
        for i, g in [(.027,.41),(.056,.31),(.089,.27),(.13,.19)]:
            ir[seconds(i+channel*.009)] += g
        wet = signal.fftconvolve(dry, ir)
        if loop:
            wet[:len(wet)-len(out)] += wet[len(out):]
        out[:,channel] = band(out[:,channel]+wet[:len(out)]*room, 43, 14300)
    return .86*np.tanh(out*(level/rms(out)/.86))


def encode(path, wave, bitrate, sr=RATE):
    subprocess.run([FF,'-v','error','-y','-f','f32le','-ar',str(RATE),'-ac',str(1 if wave.ndim==1 else 2),
                    '-i','pipe:0','-map_metadata','-1','-ar',str(sr),'-c:a','libmp3lame','-b:a',str(bitrate)+'k',str(path)],
                   input=wave.astype('<f4').tobytes(), check=True)


def song(name, track):
    encode(WORK / (name+'.mp3'), track, 160)
    # 每四小节十秒，多留 60ms 给 Web Audio 无缝交叠。尾段衔接第一段。
    padded = np.concatenate((track,track[:seconds(.06)]))
    for bar, start in enumerate(range(0,len(track),seconds(10))):
        encode(OUTPUT / f'{name}-{bar}.mp3', padded[start:start+seconds(10.06)], 128)
