"""从已制作的音频导出可独立试听的本地选曲页和游戏音效分轨。"""
import json
import shutil
from zipfile import ZipFile
import numpy as np
import soundfile as sf

from sources import HERE, OUTPUT, WORK
from verify import check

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
SCENE = {'birds': '村落鸟鸣', 'wind': '河谷清风', 'forest': '林梢虫鸣', 'river': '桥下流水',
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


def export():
    from studio import encode, taper
    target = WORK / 'listen'
    target.mkdir(exist_ok=True)
    library = {}
    files = []

    def add(group, path, name, info):
        file = target / path.name
        if file != path:
            shutil.copyfile(path, file)
        library.setdefault(group, []).append([file.name, name, info, round(sf.info(file).duration, 2)])
        files.append(file)

    reel = []
    for key, (name, description, offset) in ALBUM.items():
        path = WORK / (key+'.mp3')
        add('原声配乐', path, name, description)
        wave, rate = sf.read(path, start=offset*32000, frames=15*32000)
        reel.append(taper(wave, .34, .9))
    encode(WORK / 'highlights.mp3', np.vstack(reel), 160)
    for key, name in [('pursuit','交锋'), ('fury','狂暴')]:
        add('战鼓与短曲', WORK / (key+'.mp3'), name, '战斗节奏层 · 游戏中与当前配乐叠加')
    for key, name in SCENE.items():
        add('自然环境', OUTPUT / (key+'.mp3'), name, '场景环境循环')
    add('动作音效', WORK / 'effects.mp3', '音效选段', '近战、法术、怪物与工坊，共 21 段。')
    for bank, group, labels in [('events', '战鼓与短曲', SHORT), ('sfx', '动作音效', SOUNDS)]:
        cues = json.loads((OUTPUT / 'cues.json').read_text())[bank]
        wave, rate = sf.read(OUTPUT / (bank+'.mp3'))
        for key, marks in cues.items():
            clips = [wave[round(a*rate):round((a+b)*rate)] for a,b in marks]
            path = target / (key+'.wav')
            sf.write(path, np.concatenate([np.pad(x, (0, round(rate*.16))) for x in clips]), rate)
            add(group, path, labels[key], '事件短曲' if bank == 'events' else f'{len(clips)} 个版本 · {key}')

    page = target / 'index.html'
    template = (HERE / 'listen.html').read_text()
    page.write_text(template.replace('/*TRACKS*/{}', json.dumps(library, ensure_ascii=False)))
    archive = WORK / 'seven-bridges.zip'
    with ZipFile(archive, 'w') as out:
        for file in [page, *files]:
            out.write(file, '七桥之声/' + file.name)
    print(page, len(files), '条试听音轨')
    print(archive)


if __name__ == '__main__':
    check()
    export()
