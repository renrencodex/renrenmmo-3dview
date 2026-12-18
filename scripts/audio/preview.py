"""从已制作的音频导出可独立试听的本地选曲页和游戏音效分轨。"""
import argparse
import json
import shutil
import subprocess
from pathlib import Path
from zipfile import ZipFile
import numpy as np
import soundfile as sf

from sources import HERE, OUTPUT, WORK
from verify import check
from listing import describe, usage, SCENES

ALBUM = {
    'title': ('裂隙余烬', '序章 · 竖琴唤起旧日誓言，圆号和弦乐接过旋律。', 60),
    'stonewatch': ('炉火与石墙', '石溪村 · 木吉他和短拨弦间，传来守望者的长笛。', 0),
    'tidebound': ('晨渡微光', '晨渡村 · 清晨的水面上，竖琴与长笛交替。', 20),
    'valley': ('七桥远行', '河谷 · 越过林间小路，大提琴和小提琴一路相伴。', 50),
    'ruins': ('失落的哨站', '遗迹 · 低音弦乐与远钟，回响在空无一人的哨站。', 60),
    'dragon': ('最后的守望者', '南境桥 · 铜管、战鼓和合唱，重现两村曾经的誓言。', 110),
}
SHORT = {'levelUp': '升级', 'chapter': '新章节', 'legendary': '传奇入手', 'discover': '初见地标',
         'fallen': '倒下', 'victory': '巨龙战胜利'}
SCENE = {'birds': '村落鸟鸣', 'night': '夜风与虫鸣', 'wind': '河谷清风', 'forest': '林梢虫鸣', 'river': '桥下流水',
         'fire': '营火', 'waste': '荒地风声', 'rift': '裂隙低鸣'}
SOUNDS = dict(zip(
    ('slash axeSwing greatAxeSwing hammerSwing maulSwing fistSwing bladeHit axeHit greatAxeHit '
     'hammerHit maulHit punch hurt wound claw gunshot spellCast spellImpact anvil coin pickup equip '
     'unequip trade click chestUnlock chestOpen reloadStart reloadEnd jump roll forgeHold forgeDown land '
     'drink forge rare rune charge respawn shield guard crit shieldBreak absorb fireCast fireHit iceCast '
     'iceHit channel burst burstHit armorBreak charged heavy repel block taunt battleFury breath slam roar').split(),
    ('挥剑 挥斧 双手斧挥击 挥锤 双手锤挥击 挥拳 剑击 斧击 双手斧命中 锤击 双手锤命中 拳击 轻伤 重伤 利爪 '
     '魔铳 星辉弹 星辉弹命中 铁砧 金币 拾取 穿戴 卸下 交易 面板 开锁 开箱 换弹开始 换弹完成 起跳 翻滚 强化保持 '
     '强化降级 落地 饮用 强化成功 稀有物品 符文 星火充满 复活 奥术护盾 坚守 暴击 破盾 吸收 火焰起手 火焰命中 '
     '寒霜起手 寒霜命中 咏唱 爆破 爆破命中 破甲 蓄力 重击 震退 格挡 嘲讽 战意 龙息预警 震地预警 龙吼').split(),
    strict=True))
for ground, title in zip('Grass Dirt Wet Wood Stone'.split(), '草地 泥路 水岸 木桥 石板'.split(), strict=True):
    SOUNDS.update({'step'+ground: '靴底 · '+title, 'bare'+ground: '赤足 · '+title})
for actor, title in zip('wolf slime mushroom bull ghost skullGhost demon ancientDragon'.split(),
                        '灰脊狼 沼泽软泥 孢子菇怪 荒原蛮牛 游荡幽魂 骷髅幽魂 裂隙恶魔 远古巨龙'.split(), strict=True):
    SOUNDS.update({actor+'Attack': title+' · 出手', actor+'Death': title+' · 倒下'})
SOUNDS['otherPlayerDeath'] = '其他玩家 · 倒地'


def original_sounds(game):
    # 直接调用游戏的合成器，避免在 Python 中再维护滤波器、随机序列和包络。
    packages = game.resolve() / 'packages'
    if (packages / 'client/src/assets/audio/cues.json').read_bytes() != (OUTPUT / 'cues.json').read_bytes():
        raise ValueError('请先在游戏目录运行 node tools/models/build-audio.mjs 同步配方')
    script = """
        import { renderSound } from '../client/src/synth.ts';
        import cues from '../client/src/assets/audio/cues.json' with { type: 'json' };
        const tracks = Object.keys(cues.foley.layers).map(id => [id, Array.from(renderSound(id, 48000))]);
        process.stdout.write(JSON.stringify(Object.fromEntries(tracks)));
    """
    return json.loads(subprocess.check_output(
        ['node', '--import', 'tsx', '--input-type=module', '-e', script], cwd=packages / 'server'))


def export(game=None):
    from studio import encode, taper
    target = WORK / 'listen'
    target.mkdir(exist_ok=True)
    library = {}
    files = []
    tracks = []
    timeline = json.loads((OUTPUT / 'cues.json').read_text())

    def add(group, path, name, info, category, scene, game_ref, variants=None):
        file = target / path.name
        if file != path:
            shutil.copyfile(path, file)
        library.setdefault(group, []).append([file.name, name, info, round(sf.info(file).duration, 2)])
        files.append(file)
        tracks.append(describe(file, name, category, scene, game_ref, variants or []))

    reel = []
    for key, (name, description, offset) in ALBUM.items():
        path = WORK / (key+'.mp3')
        last = timeline['songs'][key] - 1
        add('原声配乐', path, name, description, '背景音乐', description,
            f'{key}-0.mp3 … {key}-{last}.mp3')
        wave, rate = sf.read(path, start=offset*32000, frames=15*32000)
        reel.append(taper(wave, .34, .9))
    encode(WORK / 'highlights.mp3', np.vstack(reel), 160)
    for key, name, scene in [('pursuit','交锋','持续交战时叠加的战鼓'), ('fury','狂暴','巨龙狂暴时叠加的战鼓')]:
        add('战鼓与短曲', WORK / (key+'.mp3'), name, '战斗节奏层 · 游戏中与当前配乐叠加',
            '战斗音乐', scene, key+'-0.mp3')
    for key, name in SCENE.items():
        add('自然环境', OUTPUT / (key+'.mp3'), name, '场景环境循环', '环境音效', SCENES[key], key+'.mp3')
    mix = timeline['foley']['mix']
    if game:
        sounds = original_sounds(game)
        for key, name in [('slash', '持械挥击'), ('punch', '徒手与震退'), ('claw', '怪物攻击'),
                          ('hurt', '本人受击'), ('coin', '金币入袋'), ('bowString', '弓弦回响'),
                          ('mineIron', '铁矿凿击'), ('mineRich', '富矿碎响'), ('mineSilver', '精铁鸣响'), ('mineCore', '矿心回响'),
                          ('chopWood', '斧劈树干'), ('splitWood', '木墩劈柴'), ('treeFall', '树冠倒伏')]:
            path = target / (key+'.wav')
            sf.write(path, np.asarray(sounds[key])*mix[key]['gain'], 48000)
            add('动作音效', path, name, '原版合成 · '+key, *usage(key, name), 'synth.ts · '+key)
    demo = '含分层挥击、怪物出手和采样版金币声，供对比试听。'
    add('动作音效', WORK / 'effects.mp3', '备选音效选段', demo, '综合试听', demo, '仅供试听')
    for key, title, scene in [
        ('falls', '倒地声 · 全部 26 段', '狼、软泥、菇怪、蛮牛、幽魂、骷髅幽魂、恶魔、其他玩家、巨龙，按游戏基础音量播放。'),
        ('fallsCompare', '怪物倒地 · 新旧对比', '七类普通怪和巨龙，逐类先播放旧版，再播放新版。'),
    ]:
        add('动作音效', WORK / (key+'.mp3'), title, scene, '综合试听', scene, '仅供试听')
    for bank, group, labels in [('events', '战鼓与短曲', SHORT), ('sfx', '动作音效', SOUNDS)]:
        cues = timeline[bank]
        wave, rate = sf.read(OUTPUT / (bank+'.mp3'))
        if bank == 'sfx':
            steps = []
            for key in ('bareGrass', 'stepGrass', 'stepWood', 'stepStone'):
                for offset, duration in cues[key]:
                    step = wave[round(offset*rate):round((offset+duration)*rate)]
                    steps.append(np.pad(step, (0, round(.4*rate)-len(step))))
            path = target / 'run.wav'
            sf.write(path, np.concatenate(steps)*mix['step']['gain'], rate)
            scene = '赤足草地、靴底草地、木桥和石板，各三步。'
            add(group, path, '连续跑步', scene, '综合试听', scene, '仅供试听')
        for key, marks in cues.items():
            clips = [wave[round(a*rate):round((a+b)*rate)] for a,b in marks]
            path = target / (key+'.wav')
            gap = round(rate*.16)
            variants = []
            start = 0
            for clip in clips:
                variants.append({'start': start, 'frames': len(clip)})
                start += len(clip) + gap
            sf.write(path, np.concatenate([np.pad(x, (0, gap)) for x in clips]), rate)
            event = bank == 'events'
            category, scene = ('事件音乐', labels[key]+'提示') if event else usage(key, labels[key])
            add(group, path, labels[key], '事件短曲' if event else f'{len(clips)} 个版本 · {key}',
                category, scene, bank+'.mp3 · '+key, variants)

    page = target / 'index.html'
    template = (HERE / 'listen.html').read_text()
    page.write_text(template.replace('/*TRACKS*/{}', json.dumps(library, ensure_ascii=False)))
    # 在线页只读本次导出的条目，目录中可能还留有旧版试听文件。
    manifest = target / 'catalog.json'
    temp = manifest.with_suffix('.tmp')
    temp.write_text(json.dumps({'version': 1, 'tracks': tracks}, ensure_ascii=False), encoding='utf-8')
    temp.replace(manifest)
    archive = WORK / 'seven-bridges.zip'
    with ZipFile(archive, 'w') as out:
        for file in [page, *files]:
            out.write(file, '七桥之声/' + file.name)
    print(page, len(files), '条试听音轨')
    print(archive)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--game', type=Path, help='已同步并安装依赖的游戏仓库，供原版合成声试听')
    args = parser.parse_args()
    check()
    export(args.game)
    if args.game:
        # 仅完整试听包进入图鉴，离线页面和未列出的旧音效留在工作区。
        subprocess.run(['node', HERE.parent / 'extend.mjs', 'prepare', '--audio'], check=True, cwd=HERE.parents[1])
