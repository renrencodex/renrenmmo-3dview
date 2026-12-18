"""近景音效、短曲和地貌环境声。短音打包成带隔离区的单声道音频图集。"""
import json
import numpy as np
from sources import HERE
from studio import RATE, OUTPUT, WORK, mix, read, pitch, taper, rms, peak, note, band, seconds, time, encode
from score import fanfares
import falls

rng = np.random.default_rng(519)
clips = {}


def tone(length, hz, end, decay=4, texture=0):
    t = time(length)
    phase = 2*np.pi*(hz*t+(end-hz)*t**2/(2*length))
    x = np.sin(phase)+texture*(.55*np.sin(2*phase)+.3*np.sin(3*phase))
    return x*np.exp(-decay*t/length)


def noise(length, lo, hi, decay=4):
    t = time(length)
    return band(rng.normal(size=len(t)),lo,hi)*np.exp(-decay*t/length)


def gust(length, lo, hi):
    t = time(length)
    return noise(length,lo,hi,0) * np.sin(np.pi*t/length)**2


def sample(id, speed=1):
    return pitch(read(id),speed)


def clip(id, length, *layers):
    wave = np.zeros(seconds(length))
    for at, gain, sound in layers:
        mix(wave,at,sound,gain/peak(sound))
    wave = taper(wave,.002,min(.057,length*.28))
    # 为 MP3 编码后的短促金属瞬态预留余量。
    wave = .75*np.tanh(wave*min(.16/rms(wave),1.9/peak(wave)))
    clips.setdefault(id,[]).append(wave)


def blows():
    for i in range(3):
        speed = (1,.93,1.08)[i]
        def hit(name, rate=1):
            return sample('impact'+name+'_00'+str(i),rate*speed)
        for label,lo,hi,d in [('slash',500,5500,.15),('axeSwing',240,3000,.22),
                              ('greatAxeSwing',105,1800,.27),('hammerSwing',200,1600,.19),
                              ('maulSwing',90,1050,.28),('fistSwing',310,2250,.105)]:
            clip(label,d,(0,.77,gust(d,lo,hi)),(.01,.32,tone(d*.82,lo*.83,lo*.32,1)))
        clip('bladeHit',.3,(0,1,hit('Metal_light',.89)),(.009,.83,hit('Punch_medium')), (0,.26,sample('knifeSlice',1.25)))
        clip('axeHit',.3,(0,.91,hit('Wood_heavy',.88)),(.008,.54,hit('Metal_medium',.67)),(0,.62,tone(.12,145,55)))
        clip('greatAxeHit',.41,(0,1,hit('Wood_heavy',.69)),(.018,.51,hit('Plank_medium',.65)),(0,.77,hit('Metal_heavy',.6)),(0,.82,tone(.23,141,53)))
        clip('hammerHit',.26,(0,.92,hit('Metal_medium',.87)),(0,.7,hit('Punch_heavy',.86)),(0,.6,tone(.14,156,72)))
        clip('maulHit',.47,(0,.96,hit('Metal_heavy',.63)),(0,.87,hit('Punch_heavy',.62)),(.035,.63,note('kick',-5,.39)))
        clip('punch',.18,(0,1,hit('Punch_medium')),(0,.82,tone(.1,213,76)))
        clip('hurt',.19,(0,1,hit('Soft_heavy')),(.01,.53,hit('Punch_medium',.92)))
        clip('wound',.35,(0,1,hit('Punch_heavy',.7)),(.02,.58,noise(.32,150,1350)),(.02,.72,tone(.31,140,50,3,1)))
        clip('claw',.24,(0,.58,gust(.09,870,6200)),(.039,1,hit('Punch_medium',.76)))
        clip('gunshot',.39,(0,1,noise(.11,400,10000,7)),(0,.96,noise(.21,100,3700,9)),
             (.003,.86,tone(.15,264,61,8)),(.017,.57,hit('Metal_light',1.25)),(.05,.41,noise(.31,90,1900,5)))
        clip('spellCast',.32,(0,.72,gust(.26,570,6300)),(.006,1,tone(.23,530,1310,2)),(.03,.5,tone(.25,780,1920,2)))
        clip('spellImpact',.3,(0,.75,hit('Glass_light',1.31)),(.002,.86,tone(.23,660,320)),(0,.6,noise(.2,350,1800)))
        for ground, name in [('Grass','grass'),('Dirt','carpet'),('Wet','snow'),('Wood','wood'),('Stone','concrete')]:
            for barefoot in (False,True):
                foot = sample('footstep_'+name+'_00'+str(i),speed*(1.12 if barefoot else 1))
                layers = [(0,1,band(foot,80,2000) if barefoot else foot), (0,.53,tone(.09,144,89))]
                if not barefoot:
                    layers.append((.024,.36,hit('Wood_light',.85)))
                if ground == 'Wet':
                    layers.extend([(.032,.5,tone(.1,533,1160)),(.025,.51,noise(.11,1700,7000))])
                if ground == 'Dirt':
                    layers.append((.01,.42,noise(.1,390,5400)))
                clip(('bare' if barefoot else 'step')+ground,.17,*layers)


def cues():
    def f(key, length, *items):
        clip(key,length,*[(at,gain,sample(name,rate)) for at,gain,name,rate in items])
    f('anvil',.53,(0,.93,'impactMetal_medium_001',.85),(.17,.66,'impactMetal_light_000',1.12))
    f('coin',.32,(0,1,'handleCoins2',1.19),(.05,.3,'metalClick',1.15))
    f('pickup',.25,(0,1,'handleSmallLeather',1.22),(.015,.48,'drop_002',1))
    f('equip',.4,(0,.59,'clothBelt',1.4),(.09,.9,'metalLatch',1.03))
    f('unequip',.36,(0,.9,'metalClick',.82),(.04,.69,'cloth2',1.22))
    f('trade',.55,(0,.78,'handleCoins',1.08),(.1,.48,'confirmation_001',.94))
    f('click',.086,(0,.94,'click_003',1.15),(0,.3,'bookPlace2',1.19))
    f('chestUnlock',.45,(0,.66,'metalClick',.86),(.095,1,'metalLatch',.8))
    f('chestOpen',.69,(0,.55,'creak1',1.2),(.16,.93,'bookOpen',.96),(.28,.43,'handleCoins',1.14))
    f('reloadStart',.29,(0,.94,'metalClick',.91),(.065,.63,'beltHandle1',1.26),(.16,.87,'metalLatch',1.19))
    f('reloadEnd',.29,(0,.59,'clothBelt2',1.15),(.09,.76,'metalClick',1.09),(.15,1,'metalLatch',.89))
    f('jump',.22,(0,.38,'footstep_grass_001',1.12),(.02,.8,'cloth4',1.54))
    f('roll',.43,(0,.93,'cloth1',1),(.12,.87,'cloth3',1.26),(.18,.36,'impactSoft_medium_004',.81))
    f('forgeHold',.37,(0,1,'impactMetal_medium_002',.74),(.05,.6,'impactSoft_medium_003',.89))
    f('forgeDown',.69,(0,1,'impactMetal_heavy_003',.65),(.16,.7,'impactPlank_medium_000',.59),(.24,.29,'error_002',.78))
    clip('land',.26,(0,.8,sample('impactSoft_heavy_000')),(.012,1,tone(.17,156,62)),(.033,.53,sample('cloth4')))
    clip('drink',.5,*[(a,.9,tone(.103,h,h*1.75,2)) for a,h in [(0,366),(.13,427),(.27,319)]],(.02,.37,gust(.35,705,4200)))
    for label,notes in [('forge',[74,81,86]),('rare',[79,86]),('rune',[76,83,88]),('charge',[81,88]),
                        ('respawn',[69,74,77,81]),('shield',[62,69,74]),('guard',[62,62]),('crit',[83,91])]:
        gap = .045 if label in ('charge','crit') else .116
        layers = [(j*gap,.69,note('glock',n,.59)) for j,n in enumerate(notes)]
        if label in ('guard','forge'):
            layers.append((0,.88,note('anvil',-10,.47)))
        clip(label,gap*len(notes)+(.18 if gap<.05 else .52),*layers)
    clip('shieldBreak',.5,(0,1,sample('impactGlass_heavy_003')),(.04,.62,noise(.37,2100,7000)))
    clip('absorb',.23,(0,.8,tone(.2,520,196)),(0,.66,gust(.16,570,2600)))
    clip('fireCast',.39,(0,.75,gust(.35,340,5200)),(0,.46,tone(.31,225,530,1,1)))
    clip('fireHit',.49,(0,1,noise(.45,130,3400)),(.035,.58,tone(.29,155,45)),(.1,.21,noise(.33,2600,8100)))
    clip('iceCast',.44,(0,.56,gust(.39,1800,8500)),(0,.9,note('glock',92,.42)),(.09,.47,note('glock',99,.34)))
    clip('iceHit',.54,(0,.88,sample('impactGlass_heavy_004',1.2)),(.07,.53,sample('impactGlass_medium_002',1.17)),(0,.62,tone(.19,350,161)))
    clip('channel',1.2,(0,.81,gust(1.4,370,1700)),(0,.63,tone(1.2,151,533,.15,1)),(.13,.41,tone(1,311,969,.25)))
    clip('burst',.85,(0,.95,noise(.73,250,7800)),(.013,.8,tone(.5,211,49,3,2)),(.06,.6,note('gong',3,.76)))
    clip('burstHit',.33,(0,.92,noise(.32,180,2000)),(0,.54,tone(.3,372,84,3,1)))
    clip('armorBreak',.51,(0,.87,sample('impactPlate_heavy_002',.81)),(.02,.63,sample('impactGlass_medium_002',.85)))
    clip('charged',.51,(0,.7,gust(.42,127,2000)),(0,.79,tone(.46,85,255,1,1)))
    clip('heavy',.47,(0,.97,note('kick',-1,.44)),(.017,.6,sample('impactMetal_heavy_000',.8)))
    clip('repel',.55,(0,.89,tone(.37,195,43,3,1)),(.01,.66,noise(.48,80,2800)))
    clip('block',.32,(0,.9,sample('impactMetal_heavy_001')),(.012,.58,sample('impactWood_heavy_003',.85)))
    clip('taunt',.94,(0,.87,note('horn',50,.3)),(.23,1,note('horn',57,.69)))
    clip('battleFury',.82,(0,1,note('kick',0,.68)),(.21,.91,note('timp',-2,.58)),(.39,.91,note('kick',2,.43)),(0,.29,gust(.8,380,2500)))


def throat(length, low, high, vibrato):
    t = time(length)
    hz = low+(high-low)*t/length + .085*low*np.sin(vibrato*t)
    phase = np.cumsum(hz*(1+rng.normal(0,.13,len(t))))*2*np.pi/RATE
    voice = sum(np.sin(phase*h)/h**.53 for h in range(1,15))
    return taper(band(voice,110,2800),.063,.16)


def creatures():
    for dead in [False,True]:
        def monster(key, duration, *layers):
            clip(key+('Death' if dead else 'Attack'), duration, *layers)
        d = .75 if dead else .39
        monster('wolf', d, (0,.9,throat(d,365 if dead else 181,155 if dead else 240,36)),(0,.36,noise(d,270,4900)))
        monster('slime', d,*[(d*i/6,.82,tone(.12,188+81*i,466+171*i,2)) for i in range(5)],(0,.4,noise(d,260,1960)))
        monster('mushroom',d,(0,1,noise(d,400,4500)),(.015,.6,sample('impactWood_light_003',.57 if dead else 1.04)))
        monster('bull',d,(0,.97,throat(d,113,62 if dead else 124,16)),(.013,.45,sample('impactPunch_heavy_003',.82)))
        monster('ghost',d,(0,.93,gust(d,500,2670)),(0,.69,tone(d,739,238 if dead else 830,1.1)),(.02,.61,tone(d,773,263 if dead else 860,1.1)))
        monster('skullGhost',d,(0,.6,gust(d,450,2000)),*[(i*.066,.85,sample(f'impactWood_light_00{i}',1.55-.18*i)) for i in range(4 if dead else 2)])
        monster('demon',d,(0,.9,throat(d,107,54 if dead else 176,52)),(.015,.55,noise(d,310,5100)))
        d = 1.64 if dead else .66
        monster('ancientDragon',d,(0,1,throat(d,89,37 if dead else 135,27)),(.036,.7,throat(d,139,72 if dead else 224,24)),(0,.4,gust(d,90,2000)))
    clip('breath',1.12,(0,.97,throat(1.08,63,149,18)),(.02,.76,gust(1.15,150,6400)))
    clip('slam',1.39,*[(i*.41,1,note('timp',-4+2*i,.55)) for i in range(3)],(0,.4,gust(1.35,150,2600)))
    clip('roar',1.6,(0,.97,throat(1.6,60,132,23)),(.06,.58,throat(1.42,127,96,13)),(0,.56,note('gong',-5,1.6)))


def night_air(wind):
    # 独立随机序列，重做夜虫不会改变短音与倒地音。稀疏的两组鸣声错开，留出安静的风声。
    local = np.random.default_rng(3187)
    x = band(wind, 115, 1750)
    x = x * (.13 / rms(x))
    for hz, start, gap, strength in [(3260, .52, 2.26, .082), (4090, 1.41, 3.08, .052)]:
        for call in np.arange(start, 10.4, gap):
            at = call + local.uniform(-.19, .19)
            level = strength * local.uniform(.55, 1.12)
            for _ in range(local.integers(3, 7)):
                t = time(.062)
                f = hz + local.uniform(-34, 34)
                signal = np.sin(2*np.pi*(f*t + 760*t**2)) * np.sin(t*np.pi/.062)**2
                mix(x, at, signal, level)
                at += local.uniform(.072, .097)
    return x


def ambience():
    for name, source, start in [('birds','birds',14),('forest','birds',2),('river','river',8),
                                 ('wind','wind',3),('waste','wind',21),('rift','wind',10),('fire','wind',2),('night','wind',15)]:
        x = read('park_'+source+'.wav')[seconds(start):seconds(start+11)].copy()
        if name in ('forest','birds'):
            x = band(x,240,10500) + noise(11,380,2900,0)*.009
        if name == 'night':
            x = night_air(x)
        if name == 'waste':
            x = band(x,74,1040)+gust(11,400,1500)*.05
        if name == 'rift':
            x = x*.4+throat(11,82,76,3)*.049+tone(11,147,146,.3)*.13
        if name == 'fire':
            x = noise(11,130,1900,0)*.24
            for at in rng.uniform(0,11,93):
                mix(x,at,noise(.061,920,7100,9),rng.uniform(.03,.34))
        if name == 'forest':
            t = time(11)
            for f in (3800,4033,4211):
                x += .012*np.sin(2*np.pi*t*f)*np.maximum(0,np.sin(t*47))**4
        blend = np.linspace(0,np.pi/2,RATE)
        x[:RATE] = x[:RATE]*np.sin(blend)+x[-RATE:]*np.cos(blend)
        encode(OUTPUT/(name+'.mp3'), .74*np.tanh(x[:-RATE]*.18/rms(x)),64,24000)


def atlas(name, entries):
    parts = []
    cues = {}
    offset = 0
    for label, versions in entries.items():
        marks = []
        # 移除金币采样和两侧留白共 400 ms。保留 16 ms，让后续声音整帧前移
        # （24 kHz MP3 每帧 24 ms），保持后面战斗和倒地声的编码帧对齐。
        if label == 'pickup':
            padding = np.zeros(seconds(.016))
            parts.append(padding)
            offset += len(padding)
        for x in versions:
            gap = np.zeros(seconds(.04))
            parts.extend((gap,taper(x,.001,min(.026,len(x)/RATE*.12)),gap))
            marks.append([(offset+len(gap))/RATE,len(x)/RATE])
            offset += len(x)+2*len(gap)
        cues[label] = marks
    encode(OUTPUT/(name+'.mp3'),np.concatenate(parts),80,24000)
    print(name,len(entries),sum(map(len, cues.values())),offset/RATE,'秒')
    return cues


def build():
    blows()
    cues()
    creatures()
    ambience()
    # 保留分层挥击的试听选段和原随机序列，游戏只发布实际使用的采样。
    foley = json.loads((HERE / 'foley.json').read_text())
    # 原有倒地声留作对比，先生成它们以保持预警和环境声的随机序列。
    old = {key: clips.pop(key)[0] for key in falls.LENGTHS if key in clips}
    falls.record(clip, foley['falls']['playerLeadSeconds'])
    def gain(key):
        return foley['falls'].get(key, foley['falls']['monster'])['gain']
    pairs = [wave for key, before in old.items() for wave in (before*.6, clips[key][0]*gain(key))]
    encode(WORK/'fallsCompare.mp3', np.concatenate([np.pad(x, (0, seconds(.38))) for x in pairs]), 128)
    reel = [np.pad(x*gain(key), (0, seconds(.22))) for key in falls.LENGTHS for x in clips[key]]
    encode(WORK/'falls.mp3', np.concatenate(reel), 128)
    alternate = set(foley['layers']) | {'bladeHit', 'axeHit', 'greatAxeHit', 'hammerHit', 'maulHit',
                                        'armorBreak', 'repel'}
    short = atlas('sfx', {k: v for k, v in clips.items()
                          if k not in alternate and not k.endswith(('Swing', 'Attack'))})
    music = atlas('events',{k:[v] for k,v in fanfares()})
    demo = [clips[k][0] for k in ('slash','bladeHit','greatAxeSwing','greatAxeHit','maulHit','block','roll',
                                  'iceCast','iceHit','fireCast','fireHit','channel','burst','wolfAttack',
                                  'slimeAttack','ghostDeath','slam','roar','coin','rare','forge')]
    encode(WORK/'effects.mp3',np.concatenate([np.pad(x,(0,seconds(.38))) for x in demo]),128)
    return {'sfx': short, 'events': music, 'foley': foley}
