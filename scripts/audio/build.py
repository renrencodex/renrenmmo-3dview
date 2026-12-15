"""构建声音成品。开发时可以单独重建配乐或音效。"""
import argparse
import json
from sources import OUTPUT, SOURCES, verify

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--effects', action='store_true', help='只导出短音、环境声与事件短曲')
    mode.add_argument('--music', action='store_true', help='只导出长曲和战斗节奏')
    mode.add_argument('--foley', action='store_true', help='仅同步本地合成配方，保留现有音轨和图集')
    args = parser.parse_args()
    if args.foley:
        from sources import HERE
        timeline = OUTPUT / 'cues.json'
        cues = json.loads(timeline.read_text())
        cues['foley'] = json.loads((HERE / 'foley.json').read_text())
        if set(cues['foley']['layers']).intersection(cues['sfx']):
            raise ValueError('合成声和采样声重复')
        timeline.write_text(json.dumps(cues, ensure_ascii=False, indent=2)+'\n')
        raise SystemExit
    for item in SOURCES.items():
        verify(item)
    OUTPUT.mkdir(exist_ok=True)
    from score import SCORES, score, percussion
    if not args.effects:
        for name in SCORES:
            print('录制', name, flush=True)
            score(name)
        for name in ('pursuit', 'fury'):
            percussion(name)
    timeline = OUTPUT / 'cues.json'
    if args.music:
        cues = json.loads(timeline.read_text()) if timeline.exists() else {}
    else:
        from effects import build
        cues = build()
    cues['songs'] = {name: len(score.splitlines()) for name, score in SCORES.items()}
    timeline.write_text(json.dumps(cues, ensure_ascii=False, indent=2)+'\n')
