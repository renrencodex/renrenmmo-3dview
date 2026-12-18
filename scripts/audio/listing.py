"""从试听文件本身提取可公开的音频属性。游戏图集的时间戳不能直接用于拼接后的试听文件。"""
import hashlib

import numpy as np
import soundfile as sf


# 短音只为当前游戏时间表中登记的条目生成目录。停用的分层音效只保留在备选选段中。
USES = {
    '战斗音效': {
        'bowString': '游侠普攻与弓系战技', 'slash': '剑、斧、锤的持械近战', 'punch': '徒手攻击与震退', 'hurt': '本人受到攻击',
        'wound': '本人受到较重伤害', 'gunshot': '手枪与魔铳射击', 'reloadStart': '开始装填弹药',
        'reloadEnd': '弹药装填完成', 'guard': '战士开启坚守', 'crit': '暴击反馈',
        'charged': '蓄力重击起手', 'heavy': '蓄力重击命中', 'block': '格挡来袭伤害',
        'taunt': '战士嘲讽', 'battleFury': '开启战意爆发',
    },
    '移动音效': {'jump': '跳跃起步', 'roll': '闪避翻滚', 'land': '跳跃落地'},
    '法术音效': {
        'spellCast': '法杖发射星辉弹', 'spellImpact': '星辉弹击中目标', 'shield': '开启奥术护盾',
        'shieldBreak': '奥术护盾破裂', 'absorb': '护盾吸收伤害', 'fireCast': '施放灼焰弹',
        'fireHit': '灼焰弹命中', 'iceCast': '施放寒霜弹', 'iceHit': '寒霜弹命中',
        'channel': '奥术爆破蓄力', 'burst': '释放奥术爆破', 'burstHit': '奥术爆破命中',
        'charge': '法师星火充满',
    },
    '物品音效': {
        'chopWood': '伐木落斧', 'splitWood': '劈柴落斧', 'treeFall': '伐木完成后树木倾倒',
        'mineIron': '普通铁矿落镐', 'mineRich': '富铁矿与伴生晶体落镐', 'mineSilver': '精铁矿落镐', 'mineCore': '中央富集矿落镐',
        'coin': '获得金币', 'pickup': '拾取物品', 'equip': '穿戴装备', 'unequip': '卸下装备',
        'chestUnlock': '宝箱开锁', 'chestOpen': '开启宝箱', 'drink': '饮用药水',
        'rare': '获得稀有物品', 'rune': '装备刻印符文', 'forge': '装备强化成功',
        'forgeHold': '强化等级保持', 'forgeDown': '强化等级下降',
    },
    '界面音效': {'trade': '商人交易', 'click': '面板操作', 'respawn': '角色复活', 'anvil': '铁匠铺提示'},
    '怪物音效': {'claw': '怪物近战攻击', 'breath': '巨龙吐息预警', 'slam': '巨龙震地预警', 'roar': '巨龙进入战斗'},
}

SCENES = {'night': '入夜后的村落、河谷、林地', 'birds': '白天的村庄与安全区', 'wind': '白天的河谷与旷野', 'forest': '白天的林地', 'river': '河岸与桥边',
          'fire': '营火附近', 'waste': '荒地与遗迹', 'rift': '裂隙附近'}


def usage(key, name):
    if key == 'otherPlayerDeath':
        return '战斗音效', '其他玩家倒地，衣甲声随动作落地'
    if key.startswith(('step', 'bare')):
        return '移动音效', '跑步脚步 · ' + name
    if key.endswith('Death'):
        return '怪物音效', name.replace(' · 倒下', '被击败')
    for category, entries in USES.items():
        if key in entries:
            return category, entries[key]
    raise ValueError('缺少音效用途 ' + key)


def credits(key, category):
    if category in ('背景音乐', '战斗音乐', '事件音乐'):
        return '七桥之声 · 原创编配', 'VSCO 2 CE'
    if key == 'fire':
        return '程序合成', ''
    if category == '环境音效':
        return '环境录音剪辑与混音', 'Thimras · Park Ambiences'
    if key in ('mineIron', 'mineRich', 'mineSilver', 'mineCore',):
        return '人人大陆 · 原创合成', ''
    if key in ('chopWood', 'splitWood', 'treeFall',):
        return '人人大陆 · 原创合成', ''
    if key == 'bowString':
        return '人人大陆 · 原创合成', ''
    if key in ('slash', 'punch', 'claw', 'hurt'):
        return '原版近战合成 · synth.ts', ''
    if key == 'coin':
        return '原版金币合成 · synth.ts', ''
    if key in ('falls', 'fallsCompare', 'slimeDeath', 'ghostDeath', 'skullGhostDeath', 'ancientDragonDeath'):
        return '采样与合成混音', 'Kenney、Thimras · Park Ambiences'
    if key.endswith('Death'):
        return '采样与合成混音', 'Kenney'
    if key in ('spellCast', 'drink', 'absorb', 'fireCast', 'fireHit', 'channel', 'burstHit', 'charged', 'breath'):
        return '程序合成', ''
    if key in ('forge', 'rare', 'rune', 'charge', 'respawn', 'shield', 'guard', 'crit', 'iceCast',
               'burst', 'taunt', 'battleFury', 'slam', 'roar'):
        return '乐器采样与合成', 'VSCO 2 CE'
    if key == 'effects':
        return '采样与合成混音', 'Kenney、VSCO 2 CE、Thimras · Park Ambiences'
    if key == 'heavy':
        return '采样与合成混音', 'Kenney、VSCO 2 CE'
    if key.startswith(('step', 'bare')) or key in ('run', 'wound', 'gunshot', 'spellImpact', 'land', 'shieldBreak', 'iceHit'):
        return '采样与合成混音', 'Kenney'
    return '采样剪辑与混音', 'Kenney'


def describe(file, title, category, scene, game_ref, variants):
    samples, rate = sf.read(file, dtype='float32', always_2d=True)
    # 最后一段之后的离线留白不计入在线试听时长。
    frames = variants[-1]['start'] + variants[-1]['frames'] if variants else len(samples)
    if not 0 < frames <= len(samples):
        raise ValueError('试听片段长度异常 ' + file.name)
    # 使用各声道的绝对峰值，避免左右声道反相抵消。
    values = np.max(np.abs(samples[:frames]), axis=1)
    peaks = np.maximum.reduceat(values, np.arange(240) * frames // 240)
    source, credit = credits(file.stem, category)
    return {
        'id': file.stem, 'file': file.name, 'title': title, 'category': category, 'scene': scene,
        'gameRef': game_ref, 'source': source, 'credit': credit, 'sampleLicense': 'CC0' if credit else '', 'bytes': file.stat().st_size,
        'sha256': hashlib.sha256(file.read_bytes()).hexdigest(),
        'sampleRate': rate, 'channels': samples.shape[1], 'frames': frames, 'variants': variants,
        'peaks': np.rint(peaks / max(float(peaks.max()), 1e-6) * 255).astype(int).tolist(),
    }
