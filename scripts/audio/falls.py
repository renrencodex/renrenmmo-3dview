"""《七桥之声》倒地音色。单独的随机序列不改变脚步、龙息、环境声等原有采样。"""

# 顺序同时用于独立试听选段。时长含收尾，单位为秒。
LENGTHS = {
    'wolfDeath': .65, 'slimeDeath': .35, 'mushroomDeath': .40, 'bullDeath': .90,
    'ghostDeath': .65, 'skullGhostDeath': .60, 'demonDeath': .75,
    'otherPlayerDeath': .52, 'ancientDragonDeath': 1.8,
}


def record(clip, lead):
    # verify.py 仅读取时长。制作工具会打开原始采样包，制作时再加载。
    import numpy as np
    from studio import RATE, band, pitch, read, seconds, taper, time

    rng = np.random.default_rng(12847)

    def take(name, speed=1, lo=55, hi=6500):
        return taper(band(pitch(read(name), speed), lo, hi), .001, .035)

    def air(d, lo, hi, attack=.015, fade=3):
        t = time(d)
        return taper(band(rng.normal(size=t.size), lo, hi)*np.exp(-fade*t/d), attack, d*.24)

    def field(name, d, lo, hi):
        start = seconds(rng.uniform(1, 28))
        x = read('park_'+name+'.wav')[start:start+seconds(d)]
        return taper(band(x, lo, hi), .03, d*.55)

    def call(d, contour, formant, rough):
        # 连续气流与不等距声门脉冲共用共振腔，尾音逐渐只剩气息。
        t = time(d)
        u = t/d
        f = np.interp(u, [0, .13, .44, .8, 1], contour)
        drift = np.interp(u, np.linspace(0, 1, 23), rng.normal(0, .035, 23))
        phase = np.cumsum(f*(1 + drift + rough*rng.standard_normal(len(t))))/RATE
        pulses = np.exp(-6*(phase % 1)) - 1/6
        breath = rng.normal(0, .13, len(t))
        x = pulses*(1-u**1.6) + breath*(.25+u)
        x *= 1 + rough*np.sin(np.pi*phase) + .15*np.sin(t*rng.uniform(34, 65))
        body = band(x, 56, formant*.78)
        voice = body + 1.1*band(x, formant*.8, formant*1.18) + .28*band(x, formant*2, formant*2.6)
        return taper(voice*np.exp(-1.65*u), .025, d*.36)

    def thud(d, top, floor):
        t = time(d)
        phase = 2*np.pi*(floor*t+(top-floor)*.032*(1-np.exp(-t/.032)))
        body = np.sin(phase) + .38*np.sin(2*phase)
        return taper(body*np.exp(-5*t/d), .006, .05)

    for i, rate in enumerate((1, .91, 1.065)):
        def hit(what, speed=1, hi=5400, index=i):
            return take(f'impact{what}_{index:03}', speed*rate, 50, hi)

        def add(key, *layers):
            clip(key, LENGTHS[key], *layers)

        # 小型野兽先短促呜咽，后半段是草叶和身体的顿落。
        drop = (.405, .435, .365)[i]
        add('wolfDeath',
            (0, .89, call(.43/rate, np.array([255, 407, 292, 167, 135])*rate, 935*rate, .075)),
            (.023, .27, air(.37, 450, 3100)), (drop-.06, .38, take(f'footstep_grass_00{i}', .82*rate)),
            (drop, .88, hit('Soft_medium', .86)), (drop, .48, thud(.22, 137*rate, 62)))

        # 湿塌、飞溅和气泡破裂采用河水底纹与不规则间距，避免连续提示音。
        bubbles = []
        for at in np.sort(rng.uniform(.046, .24, 7)):
            hz = rng.uniform(255, 990)
            bubbles.append((at, rng.uniform(.1, .29), thud(.048, hz, hz*.42)))
        add('slimeDeath', (0, .82, hit('Soft_medium', 1.16)), (.01, .75, field('river', .32, 300, 7300)),
            (.012, .55, thud(.16, 264*rate, 56)), (.04, .57, air(.23, 710, 4600)), *bubbles)
        add('mushroomDeath', (0, .76, hit('Wood_light', .78, 3200)),
            (.022, .85, hit('Soft_medium', 1.24)), (.063, .49, take(f'footstep_snow_00{i}', 1.13)),
            (.025, .62, air(.37, 460, 5400, .055, 2)), (.115, .31, hit('Wood_light', 1.32, 4100, 4-i)))

        drop = (.49, .54, .465)[i]
        add('bullDeath', (0, .92, call(.66, np.array([99, 125, 98, 64, 54])*rate, 460, .21)),
            (.04, .42, air(.45, 120, 1390)), (drop-.09, .48, take('dropLeather', .89*rate)),
            (drop, .96, hit('Soft_heavy', .76)), (drop, .93, thud(.37, 126*rate, 48)),
            (drop+.069, .35, hit('Wood_heavy', .76, 1450)))

        # 幽魂靠掠过的风和布料收尾。骨片声音由散落的小木片和钝化的陶片组成。
        add('ghostDeath', (0, .84, field('wind', .65, 240, 3800)),
            (.018, .64, take('cloth3', .73*rate, 260, 4200)[::-1]),
            (.016, .76, air(.61, 515*rate, 910*rate, .095, 2.8)),
            (.15, .39, air(.48, 120, 490, .09, 2)))
        bones = []
        for j, at in enumerate((0, .039, .105, .17, .28, .394)):
            speed = rng.uniform(.78, 1.38)
            bones.append((at+rng.uniform(0, .014), .92-.12*j,
                          hit('Wood_light' if j%3 else 'Plate_light', speed, 4200, (i+j)%5)))
        add('skullGhostDeath', (.012, .52, field('wind', .58, 250, 2400)),
            (.025, .62, hit('Wood_medium', .81)), *bones)

        add('demonDeath', (0, .96, call(.62, np.array([117, 167, 124, 65, 51])*rate, 710, .45)),
            (.04, .42, take('creak1', .86*rate, 200, 2300)), (.053, .53, air(.52, 180, 3300)),
            (.27, .55, hit('Wood_heavy', .67)), (.29, .64, thud(.38, 154, 51*rate)),
            (.34, .47, air(.39, 590, 4600, .025, 2)))

        # 软撞击的峰值在起音后约 9ms，衣料先行，扣件和护甲随后才碰到地面。
        add('otherPlayerDeath', (0, .39, take(('cloth4', 'cloth2', 'cloth1')[i], 1.24*rate)),
            (lead-.009, 1, hit('Soft_heavy', .95)), (lead-.006, .73, thud(.3, 146*rate, 58)),
            (lead+.019, .35, hit('Metal_light', .72, 4200)),
            (lead+.086, .3, take('metalLatch', .88*rate, 150, 3800)),
            (lead+.012, .39, take('dropLeather', 1.05*rate)))

        if i < 2:
            drop = .53+i*.075
            add('ancientDragonDeath',
                (0, 1, call(1.14, np.array([90, 130, 87, 49, 36])*rate, 456, .35)),
                (.05, .58, call(.92, np.array([158, 214, 125, 76, 68])*rate, 1010, .27)),
                (.08, .45, field('wind', 1.64, 57, 2100)),
                (drop, 1, hit('Soft_heavy', .56)), (drop, .91, thud(.85, 147, 40)),
                (drop+.055, .72, hit('Wood_heavy', .56)), (drop+.166, .51, hit('Wood_medium', .62)),
                (drop+.07, .76, air(1.1, 46, 240, .065, 2)))
