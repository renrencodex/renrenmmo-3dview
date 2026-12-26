"""逐格比较 Markdown 和 Excel，传入游戏仓库时再核对当前导出的装备与两侧的反查。"""
import json
import re
import sys
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile

root = Path(__file__).resolve().parents[1]
document = (root / '游戏素材对照表.md').read_text(encoding='utf-8')
sections = {s.splitlines()[0]: s for s in document.split('## ')[1:]}


def plain(cell):
    return re.sub(r'\[(.+?)\]\(.*?\)', r'\1', cell.replace('`', '')).strip()


def table(name):
    rows = [[plain(x) for x in line.split('|')[1:-1]] for line in sections[name].splitlines() if line.startswith('|')]
    return [rows[0], *rows[2:]]


def check(ok, message):
    if not ok:
        raise ValueError(message)


def workbook():
    with ZipFile(root / '游戏素材对照表.xlsx') as book:
        def xml(name):
            return ET.fromstring(book.read('xl/' + name + '.xml'))

        strings = [''.join(s.itertext()) for s in xml('sharedStrings')]
        names = [s.get('name') for s in xml('workbook').find('{*}sheets')]
        catalog = table('目录')[1:]
        check(names == ['查阅指南', *[r[1] for r in catalog]], '目录与工作表不符')
        sizes = {r[1]: int(r[2]) + 3 for r in catalog}
        sizes[names[0]] = 1
        for i, name in enumerate(names, 1):
            sheet = xml('worksheets/sheet' + str(i))
            rows = list(sheet.find('{*}sheetData'))

            def values(row):
                return [strings[int(c.findtext('{*}v'))] if c.get('t') == 's' else c.findtext('{*}v') for c in row]

            if i == 1:
                for index, entry in enumerate(catalog, 4):
                    check(values(rows[index])[:4] == entry, '目录数据不符 ' + entry[1])
            else:
                data = table(name)
                check(len(rows) == len(data)+2 == sizes[name], '行数不符 ' + name)
                check(sheet.find('{*}autoFilter').get('ref') == f'A3:{chr(64+len(data[0]))}{len(rows)}', '筛选范围错误 ' + name)
                for number, row in enumerate(data, 3):
                    check(values(rows[number-1]) == row, f'表格内容不符 {name} 第 {number} 行')
            for link in sheet.findall('{*}hyperlinks/{*}hyperlink'):
                match = re.fullmatch(r"'([^']+)'!A(\d+)", link.get('location', ''))
                check(match and 1 <= int(match[2]) <= sizes.get(match[1], 0), '无效跳转 ' + name + link.get('ref'))
        print('两份对照表一致，共', len(names), '张工作表')


def equipment(game):
    atlas = json.loads((game / 'local-assets/atlas/manifest.json').read_bytes())
    by_id = {row['id']: row for row in atlas['items']}
    held, worn = [table(title)[1:] for title in ['主手与盾牌', '防具']]
    check(len(held)+len(worn) == len(by_id) and set(by_id) == {r[1] for r in held+worn}, '装备 ID 与游戏不符')
    reverse = table('素材反查')[1:]
    pieces = table('服装部件')[1:]
    for row in held + worn:
        name, key = row[:2]
        item = by_id[key]
        check(item['name'] == name, '名称不符 ' + key)
        if 'file' in item:
            check(row[3] == item['file'] and any(r[1] == row[5] and name in r[4].split('、') and
                  item['file'] in r[3].split('、') for r in reverse), '手持模型或反查不符 ' + key)
        else:
            for index, sex in enumerate(['male', 'female'], 5):
                ref = item['worn'][sex]
                model = 'outfits-v2/' + ref['file']
                check(row[index] == model and row[7].split(' + ') == ref['parts'], '服装模型或节点不符 ' + key)
                for node in ref['parts']:
                    paths = {p[5] for p in pieces if p[2:4] == [model, node]}
                    matched = {r[1] for r in reverse if r[2:4] == [node, model] and name in r[4].split('、')}
                    check(paths and paths == matched, '服装部件反查不符 ' + key + ' ' + node)
    steel = atlas['steel']
    props = [row for row in table('背包道具')[1:] if row[1] == steel['id']]
    check(len(props) == 1 and props[0][0] == steel['name'] and props[0][3] == steel['file'] and
          any(r[1] == props[0][5] and r[3] == steel['file'] and steel['name'] in r[4].split('、')
              for r in reverse), '军用钢锭模型或反查不符')
    for row in worn:
        item = by_id[row[1]]
        if item.get('set'):
            check(('不计套装件数' in row[8]) == (item['countsForSet'] is False), '套装计数说明不符 ' + row[1])
            check(row[8].endswith(f"{item['requiredLevel']} 级 · {item['rank']}") and
                  (not item.get('style') or row[8].startswith(item['style'] + ' · ')), '军衔或配色不符 ' + row[1])
    harvest = json.loads((game / 'packages/client/public/models/mining-manifest.json').read_bytes())
    lookup = {entry[1]: entry for entry in table('背包道具')[1:]}
    actions = {entry[2]: entry for entry in table('场景交互')[1:]}
    for entry in harvest['assets']:
        key = entry['id']
        ref = lookup.get(key) or actions.get(key)
        check(ref and ref[3] == entry['output'] and ref[5] == entry['source'] and
              any(row[1] == ref[5] and row[3] == ref[3] and ref[0] in row[4].split('、') for row in reverse),
              '采集模型或反查不符 ' + key)
    print('与游戏装配表一致，共', len(by_id), '件装备和军用钢锭，另核对', len(harvest['assets']), '份采集模型')


def village(game):
    manifest = json.loads((game / 'packages/client/public/models/village/manifest.json').read_bytes())
    parts = table('建筑部件')[1:]
    reverse = table('素材反查')[1:]
    sources = {s['source']: Path(s['input']).name for s in manifest['sources']}
    check(len(sources) == len(parts) and set(sources) == {r[5] for r in parts}, '建筑部件与村庄清单不符')
    for name, _, model, group, original, path, _ in parts:
        check(sources[path] == original and any(row[1:4] == [path, group, model] and
              name in row[4].split('、') and row[6] == '建筑部件' for row in reverse), '建筑部件或反查不符 ' + name)
    print('核对村庄清单与反查，共', len(sources), '种建筑部件')


if __name__ == '__main__':
    workbook()
    if len(sys.argv) > 1:
        equipment(Path(sys.argv[1]))
        village(Path(sys.argv[1]))
