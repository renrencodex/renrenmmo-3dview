"""校验七桥之声的分段、循环、音量与短音时间表。只读检查，不依赖原始采样。"""
import json
import numpy as np
import soundfile as sf
from falls import LENGTHS
from sources import HERE, OUTPUT, WORK

TRACKS = {'title': 12, 'stonewatch': 10, 'tidebound': 10, 'valley': 15, 'ruins': 12, 'dragon': 15,
          'pursuit': 1, 'fury': 1}
SCENES = ['birds', 'wind', 'forest', 'river', 'waste', 'fire', 'rift', 'night']


def check():
    peaks, correlations = [], []
    expected = {'cues.json'}

    def read(name, stereo=False, seconds=None, release=True):
        if release:
            expected.add(name+'.mp3')
        wave, rate = sf.read((OUTPUT if release else WORK) / (name+'.mp3'), always_2d=True, dtype='float32')
        if wave.shape[1] != (2 if stereo else 1) or rate != (32000 if stereo or not release else 24000):
            raise ValueError('采样格式错误 ' + name)
        if seconds and len(wave) != round(seconds*rate):
            raise ValueError('时长错误 ' + name)
        peak = float(np.max(abs(wave)))
        if not .005 < peak < .99:
            raise ValueError(f'静音、非数值或峰值超限 {name} {peak}')
        peaks.append(peak)
        return wave

    for name, count in TRACKS.items():
        read(name, True, count*10, release=False)
        edges = []
        for i in range(count):
            wave = read(f'{name}-{i}', True, 10.06)
            # 去掉编码器起止两端各 10ms，核对两个独立 MP3 内相同的 40ms 内容。
            edges.append((wave[320:1600].flatten(), wave[320320:321600].flatten()))
        for i, (_, tail) in enumerate(edges):
            score = np.corrcoef(tail, edges[(i+1) % count][0])[0, 1]
            if not score > .98:
                raise ValueError(f'衔接失败 {name}-{i} {score}')
            correlations.append(score)
    for name in SCENES:
        read(name, False, 10)
    read('effects', release=False)
    cues = json.loads((OUTPUT / 'cues.json').read_text())
    foley = json.loads((HERE / 'foley.json').read_text())
    if cues.get('foley') != foley:
        raise ValueError('原版合成声、跑步或倒地参数已变更，请重新制作音效')
    local = set(foley['layers'])
    if local != {'punch', 'slash', 'claw', 'hurt', 'coin', 'mineIron', 'mineRich', 'mineSilver', 'mineCore', 'chopWood', 'splitWood', 'treeFall', 'bowString'} or local.intersection(cues['sfx']):
        raise ValueError('原版近战声与金币声必须由游戏合成，不能被同名采样覆盖')
    if set(foley['mix']) != local | {'step'} or not all(
            0 < v['gain'] <= 1 and 0 <= v['jitter'] < 1 for v in foley['mix'].values()):
        raise ValueError('原版合成声或脚步混音无效')
    for ground in ('Grass', 'Dirt', 'Wet', 'Stone', 'Wood'):
        for shoe in ('step', 'bare'):
            if len(cues['sfx'][shoe + ground]) != 3:
                raise ValueError('缺少脚步变体 ' + shoe + ground)
    if {**cues['songs'], 'pursuit': 1, 'fury': 1} != TRACKS:
        raise ValueError('总谱与预期时长不一致')
    if {k for k in cues['sfx'] if k.endswith('Death')} != set(LENGTHS):
        raise ValueError('倒地音色缺失或混入本人倒地旋律')
    read('falls', release=False)
    read('fallsCompare', release=False)
    for bank in ('sfx', 'events'):
        wave = read(bank)
        end = 0
        for label, clips in cues[bank].items():
            if not clips:
                raise ValueError('音色为空 ' + label)
            if label in LENGTHS and len(clips) != (2 if label == 'ancientDragonDeath' else 3):
                raise ValueError('倒地音色版本数量不符 ' + label)
            variants = []
            for offset, duration in clips:
                start, stop = round(offset*24000), round((offset+duration)*24000)
                if start-end < 900 or stop <= start or stop > len(wave)-900:
                    raise ValueError('短音保护区或长度错误 ' + label)
                if not np.std(wave[start:stop]) > .003:
                    raise ValueError('短音为空 ' + label)
                if label in LENGTHS:
                    x = wave[start:stop, 0]
                    if duration != LENGTHS[label] or not .065 < np.std(x) < .16:
                        raise ValueError('倒地长度或响度异常 ' + label)
                    if any(abs(np.corrcoef(x, prev)[0, 1]) > .96 for prev in variants):
                        raise ValueError('倒地变体重复 ' + label)
                    variants.append(x)
                    if label == 'otherPlayerDeath':
                        lead = foley['falls']['playerLeadSeconds']
                        if abs(np.argmax(abs(x))/24000 - lead) > .018:
                            raise ValueError('人物落地峰值未对齐动作')
                end = stop
    actual = {p.name for p in OUTPUT.iterdir() if p.is_file()}
    if expected != actual:
        raise ValueError('发布文件不符 ' + str(sorted(expected ^ actual)))
    size = sum((OUTPUT / name).stat().st_size for name in actual)
    initial = sum((OUTPUT / name).stat().st_size for name in ('title-0.mp3', 'events.mp3', 'sfx.mp3'))
    if size > 20_000_000 or initial > 2_000_000:
        raise ValueError('发布包或首批下载超出预算')
    print(f'发布文件 {len(actual)} 份，{size:,} 字节，登录首批 {initial:,} 字节')
    print(f'交叠区 {len(correlations)} 处，最低相关系数 {min(correlations):.4f}，最高采样峰值 {max(peaks):.4f}')
    for bank in ('sfx', 'events'):
        entries = cues[bank]
        print(bank, len(entries), '种，共', sum(map(len, entries.values())), '段')


if __name__ == '__main__':
    check()
