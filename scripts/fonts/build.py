"""从游戏传来的分组字符生成可独立预览的网页字体。原件和产物只存放在离线工作区。"""
import io
import json
import sys
from hashlib import sha256
from pathlib import Path
from urllib.parse import quote
from urllib.request import urlopen

from fontTools import subset
from fontTools.ttLib import TTFont

HERE = Path(__file__).resolve().parent
WORK = HERE.parents[1] / ".material-work" / "fonts"
SOURCES = json.loads((HERE / "sources.json").read_text("utf-8"))


def safe_path(relative):
    path = WORK / relative
    if path.resolve() != path or (path.exists() and path.stat().st_nlink != 1):
        raise ValueError(f"拒绝写入链接 {path}")
    path.parent.mkdir(exist_ok=True, parents=True)
    return path


def source(url, name, digest):
    path = safe_path("sources/" + name)
    if path.exists():
        data = path.read_bytes()
    else:
        with urlopen(quote(url, safe="/:"), timeout=90) as response:
            data = response.read()
    if sha256(data).hexdigest() != digest:
        raise ValueError(f"原始文件摘要不符 {path}")
    if not path.exists():
        path.write_bytes(data)
    return data


def make_font(data, chars, family, group):
    font = TTFont(io.BytesIO(data), recalcTimestamp=False)
    points = set(map(ord, chars))
    missing = points - font.getBestCmap().keys()
    if missing:
        raise ValueError(f"{family} 缺字 {''.join(map(chr, sorted(missing)))}")
    options = subset.Options()
    options.hinting = False
    options.bidi_closure = False
    options.layout_features = ["kern", "liga", "mark", "tnum"]
    options.name_IDs += [13, 14]
    builder = subset.Subsetter(options=options)
    builder.populate(unicodes=points)
    builder.subset(font)

    # OFL 保留原名。重命名派生字体及可变实例，保留原版权、作者和许可。
    name = f"{family} {group.title()}"
    ps = name.replace(" ", "")
    names = font["name"]
    for key in (1, 3, 4, 6, 16, 25):
        names.removeNames(nameID=key)
        names.setName(ps if key in (6, 25) else name, key, 3, 1, 0x409)
    if "fvar" in font:
        for instance in font["fvar"].instances:
            if instance.postscriptNameID != 0xFFFF:
                names.removeNames(nameID=instance.postscriptNameID)
                instance.postscriptNameID = 0xFFFF
    font.flavor = "woff2"
    out = io.BytesIO()
    font.save(out)
    out.seek(0)
    restored = TTFont(out)
    if points != restored.getBestCmap().keys():
        raise ValueError(f"{name} 字符表不一致 {sorted(points ^ restored.getBestCmap().keys())[:20]}")
    if family != "Renren Symbols":
        axis = next(a for a in restored["fvar"].axes if a.axisTag == "wght")
        if axis.minValue > 400 or axis.maxValue < 900:
            raise ValueError(f"{name} 字重范围不完整")
    return out.getvalue()


def face_rule(face):
    ranges = []
    for code in sorted(map(ord, face["characters"])):
        if ranges and ranges[-1][1] + 1 == code:
            ranges[-1][1] = code
        else:
            ranges.append([code, code])
    points = ",".join(f"U+{a:X}-{b:X}" if a != b else f"U+{a:X}" for a, b in ranges)
    return (f'@font-face {{\n  font-family: "{face["family"]}";\n'
            f'  src: url("./{face["file"]}") format("woff2");\n'
            f'  font-weight: 400 900;\n  font-display: swap;\n  unicode-range: {points};\n}}\n')


def build(groups):
    symbols = set("".join(s.get("characters", "") for s in SOURCES.values()))
    files = {}
    faces = []
    for key, src in SOURCES.items():
        data = source(src["base"] + src["path"], Path(src["path"]).name, src["sha256"])
        license_file = src["licenseFile"]
        files[license_file] = source(src["base"] + src["license"], license_file, src["licenseSha256"])
        icon = "characters" in src
        family = "Renren Symbols" if icon else "Renren " + key.title()
        parts = {key: src["characters"]} if icon else groups
        for group, text in parts.items():
            chars = text if icon else "".join(sorted(set(text) - symbols))
            filename = (key if icon else f"{key}-{group}") + ".woff2"
            files[filename] = make_font(data, chars, family, group)
            faces.append(dict(file=filename, family=family, group=group, characters=chars))
            print(filename, len(chars), "字", len(files[filename]), "字节", flush=True)
    files["fonts.css"] = "\n".join(map(face_rule, faces)).encode()
    manifest = dict(sources=SOURCES, faces=faces,
                    sha256={name: sha256(data).hexdigest() for name, data in files.items()})
    files["manifest.json"] = (json.dumps(manifest, ensure_ascii=False, indent=2) + "\n").encode()
    safe_path("release/index.html").write_bytes((HERE / "preview.html").read_bytes())
    for name, data in files.items():
        safe_path("release/" + name).write_bytes(data)


if __name__ == "__main__":
    request = json.load(sys.stdin)
    build({name: request[name] for name in ("first", "game", "story")})
