"""《裂隙余烬》原创总谱。96 BPM、4/4，同拍的战鼓可在任意小节加入。"""
import numpy as np
from studio import RATE, mix, seconds, master, note, song, time

BEAT = .625
# 和声：低音、上三声部。两岸共用 D-F-A-G-E 主题，南三桥在最后一次再现时将降三度升高。
CHORDS = {
    'd': (38,57,62,65), 'b': (34,58,62,65), 'f': (41,57,60,65), 'c': (36,55,60,64),
    'g': (43,58,62,67), 'a': (33,57,60,64), 'A': (33,57,61,64), 'D': (38,57,62,66),
    's': (38,57,62,67), 'x': (39,58,63,67), 'e': (40,55,59,64),
}
# 八分音符。- 延音，. 休止。用长音、弱起及不规则停顿为独奏留下换气空间。
NOTES = dict(zip('LUVW12345678abcdefH', [53,55,57,60,62,64,65,67,69,70,72,74,76,77,79,81,82,84,66]))
PHRASES = {
    'home': ('dbfc', '1--35--- 4-3-2--1 W-1-3-57 4---2-..'),
    'reply': ('gbAd', '4-65-4-3 1---.3-1 2--VW-2- 1-----..'),
    'dawn': ('fbfc', '.3-5.7-5 6--53--1 5--7-8-5 4-----2-'),
    'ford': ('bgcd', '3---1-35 6--54-31 2---4-72 1----...'),
    'hill': ('dfcg', '5-8--75- 3---.3-5 7-4--2W- 1-4--61-'),
    'away': ('bcad', '6-53-13- 4--7-42- 5--3-2-W 1-------'),
    'pine': ('gfcb', '..14-654 3--W13-5 2---.24- 1---....'),
    'birds': ('fcgd', '5-3W-135 7--4.2-4 6-54-1-4 5----...'),
    'ash': ('dxbd', 'V-----.. .U--W--- 1---W--- V---....'),
    'rift': ('sxgA', '1----4-- ..63-4-- 4-----1- 2---V-..'),
    'oath': ('dbgc', '1--15-58 6--53--- 4-61-46- 7--4-2--'),
    'answer': ('bgAd', '8--7653- 4-61-4-- 5---2--V 1-------'),
    'rise': ('bcgD', '3-568--- 7---.4-2 4--561-4 H---5-8-'),
    'rest': ('dbca', '........ ........ ........ ........'),
}
# (乐句、主奏、力度、编配)。稀疏引子、主题、对答、间奏、高潮和回落。
SCORES = {
    'title': '''home harp 2 air
reply cello 2 air
home horn 3 choir
reply violin 3 choir
dawn flute 2 water
ford violin 3 water
oath horn 4 march
answer violin 4 march
home horn 4 choir
rise violin 4 choir
ford flute 2 air
reply harp 1 air''',
    'stonewatch': '''home flute 2 hearth
reply guitar 2 hearth
dawn cello 3 dance
ford flute 3 dance
rest guitar 1 hearth
home cello 2 hearth
reply flute 2 hearth
birds violin 3 dance
away flute 3 dance
reply guitar 1 air''',
    'tidebound': '''dawn harp 2 water
ford flute 2 water
home violin 3 tide
reply flute 2 tide
pine harp 1 air
dawn flute 3 tide
ford violin 3 tide
home flute 2 water
reply harp 2 water
rest harp 1 air''',
    'valley': '''hill guitar 2 air
away flute 2 air
pine cello 2 water
birds flute 3 water
rest harp 1 air
hill violin 3 dance
away cello 3 dance
home flute 2 hearth
reply harp 2 hearth
rest guitar 1 air
pine horn 2 air
birds violin 3 tide
hill flute 3 tide
away violin 2 water
ford harp 1 air''',
    'ruins': '''ash cello 1 mist
rift horn 2 mist
ash harp 1 air
rift flute 2 mist
home cello 2 mist
reply harp 1 mist
ash horn 2 dark
rift violin 3 dark
oath cello 3 dark
answer horn 2 dark
ash harp 1 mist
rest harp 1 mist''',
    'dragon': '''oath horn 4 march
answer violin 4 march
ash cello 3 dark
rift horn 4 dark
hill violin 4 march
away horn 4 march
home cello 2 choir
reply violin 3 choir
oath horn 4 siege
answer violin 4 siege
rift voices 3 dark
home horn 4 siege
rise violin 5 siege
ford voices 3 choir
reply cello 2 choir''',
}


class Orchestra:
    def __init__(self, bars):
        self.out = np.zeros((seconds(bars*4*BEAT)+RATE*4,2))
        self.random = np.random.default_rng(712)
        self.bar = 0

    def play(self, family, n, beat, length, strength, pan=0):
        onset = (self.bar*4+beat)*BEAT
        if family not in ('kick','skin','timp'):
            onset += self.random.uniform(-.012,.018)
        mix(self.out, onset, note(family, n, length*BEAT), strength*self.random.uniform(.95,1.05), pan)

    def melody(self, phrase, lead, style, power):
        i = 0
        while i < 8:
            k = phrase[i]
            j = i+1
            while j < 8 and phrase[j] == '-':
                j += 1
            if k != '.':
                n = NOTES[k]
                duration = (j-i)*.5
                transpose = {'horn':-12,'cello':-12,'voices':-12,'flute':12}.get(lead,0)
                if lead == 'flute' and style in ('water','air','mist','hearth'):
                    transpose = 0
                self.play(lead, n+transpose, i*.5, duration+(.8 if lead in ('guitar','harp') else .09),
                          power*(.86 if i%2 else 1), -.13)
                if style == 'siege' or (style == 'choir' and duration >= 1.5):
                    self.play('violin' if lead != 'violin' else 'horn', n if lead != 'violin' else n-12,
                              i*.5+.035, duration, .46*power, .33)
            i = j

    def arrange(self, chord, style, level):
        b = self.bar % 4
        root, lo, mid, hi = CHORDS[chord]
        voicing = [root+12,lo,mid,hi,lo+12,mid+12,hi+12]
        p = self.play
        strength = .6+level*.15
        dark = style in ('mist','dark')
        heavy = style in ('march','siege')
        soft = style in ('air','mist')
        p('bass' if dark or heavy else 'cello', root+(0 if dark or heavy else 12), 0, 4.25, .47*strength,.08)
        for i,n in enumerate([lo,mid,hi]):
            if i == 2 and soft:
                continue
            family = 'voices' if style in ('choir','dark','siege') and i != 1 else 'violin'
            p(family,n, .09*i,4.12-i*.07, (.15 if soft else .245)*strength, [-.5,.42,.18][i])
        if style in ('hearth','dance'):
            # 木吉他的两次轻扫与短拨弦相互应答。
            for at in (0,2.5):
                for i,n in enumerate([root+12,lo,mid,hi]):
                    p('guitar', n, at+.036*i, 2.2, .36 if i<3 else .26, .38)
            p('pizz',lo,1,1,.37,-.46)
            p('pizz',mid,3.25,1,.25,-.46)
        if style in ('water','air','tide','choir','dance'):
            figures = [[0,1,2,3,4,2,3,1],[0,2,3,1,4,5,3,2],[1,3,2,4,5,2,4,3],[0,1,3,2,4,3,2,1]]
            for i,j in enumerate(figures[b]):
                if soft and (i%2 or (b == 3 and i > 3)):
                    continue
                p('harp', voicing[j], i/2,2.35,(.44 if i%4==0 else .26)*strength, .45-i*.08)
            if style == 'tide' and b%2 == 0:
                p('glock',hi+12,3,2,.105,.52)
        if dark:
            p('voices',45 if b%2 else 50,0,4,.23,-.26)
            if b in (0,3):
                p('gong',-5,.1,6,.22,.36)
            if b == 2:
                p('glock',mid+12,1.5,3,.12,-.56)
        if heavy or style=='dark':
            for i in range(8):
                if i in (3,6) and style!='siege' or dark and i%2:
                    continue
                p('spic', [lo,mid,hi,mid][i%4],i*.5,.68,.53 if i%4==0 else .32, .32)
            for at in ([0,1.5,2,3.5] if heavy else [0,2.5]):
                p('kick',-2,at,1.2,.88 if not at else .45)
            if b == 0:
                p('cym',-4,0,4,.26,-.2)
            if b==3:
                p('swell',0,1.5,2.5,.25)
        if style in ('dance','siege','march'):
            for at in (1,2.75,3):
                p('skin',-3,at,.65,.20 if style=='dance' else .41, -.35)
        if style == 'siege':
            for at in (0,2.5,3.5):
                p('timp',-4,at,1.2,.52,-.12)

    def finish(self, room=.32, level=.105):
        # 最后一小节的释放段滚回第一小节，避免尾音在循环点被截断。
        self.out[:4*RATE] += self.out[-4*RATE:]
        return master(self.out[:-4*RATE], level, room, loop=True)


def score(name):
    sections = SCORES[name].splitlines()
    orch = Orchestra(4*len(sections))
    for section in sections:
        phrase, lead, level, style = section.split()
        chords, notes = PHRASES[phrase]
        for chord, bar in zip(chords, notes.split(), strict=True):
            assert len(bar) == 8, (phrase,bar)
            orch.arrange(chord,style,int(level))
            orch.melody(bar,lead,style,.51+.135*int(level))
            orch.bar += 1
    song(name, orch.finish(.52 if name=='ruins' else .34, .092 if name=='ruins' else .107))


def percussion(name):
    orch = Orchestra(4)
    for i in range(4):
        p = orch.play
        for j in range(8):
            p('spic',57 if j%3 else 50, j*.5,.55,.32 if j%2 else .5, -.27)
        for at in [0,1.5,2.5] if i%2==0 else [0,2,3.5]:
            p('kick',-2,at,1,.91)
        for j in range(4):
            p('skin',-4,j+.5,.55,.37,.32)
            if name == 'fury':
                p('timp',-3,j,1,.64)
                p('skin',2,j+.75,.38,.29,-.3)
        if i==3:
            p('cym',-3,3,2,.19)
        orch.bar += 1
    song(name, orch.finish(.23,.09))


# 事件短曲在主角声音库内独立于长曲播放。
def fanfares():
    for name, duration, lead, notes in [
        ('levelUp',3,'horn',[50,57,62,65,69]),
        ('chapter',5,'flute',[62,65,69,67,64,62]),
        ('legendary',4,'violin',[62,69,74,77,81]),
        ('discover',2,'harp',[62,69,76]),
        ('fallen',4,'cello',[57,53,52,50]),
        ('victory',8,'horn',[50,53,57,55,52,50,57,62,66,69,74]),
    ]:
        track = np.zeros((seconds(duration),2))
        for i,n in enumerate(notes):
            step = duration/(len(notes)+2)
            at = i*step
            mix(track,at,note(lead,n,step*(2.35 if i==len(notes)-1 else 1.08)),.71,-.13)
            mix(track,at,note('harp',n+12 if n<69 else n,1.55),.58,.2)
            if i%3==0 and name not in ('fallen','discover'):
                mix(track,at,note('glock',n+24 if n<60 else n+12,1.8),.27)
        if name in ('legendary','victory'):
            mix(track,.03,note('bell',-1,2),.23)
            mix(track,0,note('kick',0,1),.47)
        yield name, master(track,.108,.38).mean(axis=1)
